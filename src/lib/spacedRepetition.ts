import type {
  QuizMode,
  QuizQuestion,
  Sensor,
  SensorCategory,
  SensorMastery,
} from '../types';

const HOUR_MS = 3600 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Leitner / SM-2 review intervals by mastery box (0..5)
export const BOX_INTERVALS_MS: Record<number, number> = {
  0: 0, // Repaso inmediato
  1: 12 * HOUR_MS, // 12 horas
  2: 1 * DAY_MS, // 1 día
  3: 3 * DAY_MS, // 3 días
  4: 7 * DAY_MS, // 7 días
  5: 21 * DAY_MS, // 21 días (Dominado)
};

export const BOX_LABELS: Record<number, string> = {
  0: 'Repaso urgente',
  1: 'Inicial',
  2: 'En progreso',
  3: 'Consolidado',
  4: 'Avanzado',
  5: 'Dominado',
};

export function formatNextReviewInterval(box: number): string {
  switch (box) {
    case 0:
      return 'Repaso inmediato';
    case 1:
      return 'En 12 horas';
    case 2:
      return 'En 1 día';
    case 3:
      return 'En 3 días';
    case 4:
      return 'En 7 días';
    default:
      return 'Dominado · 21 días';
  }
}

export function isSensorDue(mastery: SensorMastery | undefined, nowMs = Date.now()): boolean {
  if (!mastery) return true;
  return mastery.box < 4 || mastery.nextReviewMs <= nowMs;
}

export function isSensorMastered(mastery: SensorMastery | undefined): boolean {
  return Boolean(mastery && mastery.box >= 4);
}

export function computeNextMastery(
  uid: string,
  sensorId: number,
  prev: SensorMastery | undefined,
  isCorrect: boolean,
  usedHint: boolean,
  nowMs = Date.now()
): SensorMastery {
  const prevBox = prev?.box ?? 0;
  const prevCorrect = prev?.correctCount ?? 0;
  const prevWrong = prev?.wrongCount ?? 0;

  let nextBox = prevBox;
  if (!isCorrect) {
    // Drop back to box 0 or 1 so spaced repetition reinforces weak sensors immediately
    nextBox = prevBox >= 3 ? 1 : 0;
  } else if (usedHint) {
    // Correct with hint gives gentle progress up to box 2
    nextBox = Math.min(2, Math.max(prevBox, prevBox + 1));
  } else {
    nextBox = Math.min(5, prevBox + 1);
  }

  const intervalMs = BOX_INTERVALS_MS[nextBox] ?? 0;
  return {
    uid,
    sensorId,
    box: nextBox,
    correctCount: prevCorrect + (isCorrect ? 1 : 0),
    wrongCount: prevWrong + (isCorrect ? 0 : 1),
    lastResult: isCorrect ? 'correct' : 'wrong',
    nextReviewMs: nowMs + intervalMs,
  };
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildQuizRound(
  allSensors: Sensor[],
  masteryMap: Record<number, SensorMastery>,
  mode: QuizMode,
  categoryFilter: SensorCategory | 'Todos',
  roundSize = 8
): QuizQuestion[] {
  const nowMs = Date.now();
  const availableSensors = mode === 'curve'
    ? allSensors.filter((sensor) => sensor.imgCurve && !sensor.curveShared)
    : allSensors;
  const pool =
    categoryFilter === 'Todos'
      ? availableSensors
      : availableSensors.filter((s) => s.category === categoryFilter);

  const effectivePool = mode === 'curve'
    ? pool
    : pool.length >= 4 ? pool : availableSensors;
  const count = Math.min(roundSize, effectivePool.length);

  let ordered: Sensor[];
  if (mode === 'spaced') {
    // Prioritize overdue, lowest box, and previously missed sensors
    ordered = [...effectivePool].sort((a, b) => {
      const ma = masteryMap[a.id];
      const mb = masteryMap[b.id];
      const scoreA =
        (ma ? ma.box * 10 : 15) +
        (ma && ma.nextReviewMs <= nowMs ? -25 : 0) +
        (ma && ma.lastResult === 'wrong' ? -15 : 0) +
        Math.random() * 6;
      const scoreB =
        (mb ? mb.box * 10 : 15) +
        (mb && mb.nextReviewMs <= nowMs ? -25 : 0) +
        (mb && mb.lastResult === 'wrong' ? -15 : 0) +
        Math.random() * 6;
      return scoreA - scoreB;
    });
  } else {
    // Mix unmastered sensors with shuffled variety
    const weak = shuffleArray(
      effectivePool.filter((s) => !isSensorMastered(masteryMap[s.id]))
    );
    const mastered = shuffleArray(
      effectivePool.filter((s) => isSensorMastered(masteryMap[s.id]))
    );
    ordered = [...weak, ...mastered];
  }

  const chosen = ordered.slice(0, count);

  return chosen.map((target) => {
    // Prefer distractors from the same category so identification requires real technical recognition
    const sameCategory = shuffleArray(
      allSensors.filter((s) => s.id !== target.id && s.category === target.category)
    );
    const otherCategory = shuffleArray(
      allSensors.filter((s) => s.id !== target.id && s.category !== target.category)
    );

    const distractors: Sensor[] = [];
    for (const candidate of [...sameCategory.slice(0, 2), ...otherCategory, ...sameCategory.slice(2)]) {
      if (distractors.length >= 3) break;
      if (!distractors.some((d) => d.id === candidate.id)) {
        distractors.push(candidate);
      }
    }

    return {
      sensor: target,
      options: shuffleArray([target, ...distractors]),
      mode,
    };
  });
}

export interface WorkshopRank {
  title: string;
  minXp: number;
  nextXp: number | null;
  level: number;
}

export const WORKSHOP_RANKS: WorkshopRank[] = [
  { level: 1, title: 'Aprendiz de Taller', minXp: 0, nextXp: 800 },
  { level: 2, title: 'Auxiliar Electromecánico', minXp: 800, nextXp: 2200 },
  { level: 3, title: 'Técnico de Diagnosis', minXp: 2200, nextXp: 4500 },
  { level: 4, title: 'Especialista en Osciloscopio', minXp: 4500, nextXp: 8000 },
  { level: 5, title: 'Maestro de Automoción', minXp: 8000, nextXp: null },
];

export function getRankForXp(xp: number): WorkshopRank {
  let current = WORKSHOP_RANKS[0];
  for (const rank of WORKSHOP_RANKS) {
    if (xp >= rank.minXp) current = rank;
  }
  return current;
}

export interface AchievementBadge {
  id: string;
  title: string;
  criteria: string;
  unlocked: boolean;
  progressLabel: string;
}

export function computeBadges(
  allSensors: Sensor[],
  masteryMap: Record<number, SensorMastery>,
  bestStreak: number,
  gamesPlayed: number
): AchievementBadge[] {
  const countMasteredByCategory = (cat: SensorCategory) => {
    const catSensors = allSensors.filter((s) => s.category === cat);
    const mastered = catSensors.filter((s) => isSensorMastered(masteryMap[s.id])).length;
    return { mastered, total: catSensors.length };
  };

  const motor = countMasteredByCategory('Motor');
  const adas = countMasteredByCategory('ADAS');
  const chasis = countMasteredByCategory('Chasis');
  const totalMastered = allSensors.filter((s) => isSensorMastered(masteryMap[s.id])).length;

  return [
    {
      id: 'first-round',
      title: 'Primera Diagnosis',
      criteria: 'Completa tu primera ronda de identificación',
      unlocked: gamesPlayed >= 1,
      progressLabel: `${Math.min(gamesPlayed, 1)}/1 rondas`,
    },
    {
      id: 'streak-5',
      title: 'Pulso de Osciloscopio',
      criteria: 'Alcanza una racha de 5 aciertos seguidos',
      unlocked: bestStreak >= 5,
      progressLabel: `${Math.min(bestStreak, 5)}/5 racha`,
    },
    {
      id: 'motor-expert',
      title: 'Especialista en Motor',
      criteria: 'Domina al menos 10 sensores de gestión de motor',
      unlocked: motor.mastered >= 10,
      progressLabel: `${motor.mastered}/10 Motor`,
    },
    {
      id: 'adas-expert',
      title: 'Técnico ADAS',
      criteria: 'Domina 6 sensores de asistencia y visión',
      unlocked: adas.mastered >= 6,
      progressLabel: `${adas.mastered}/6 ADAS`,
    },
    {
      id: 'chasis-expert',
      title: 'Control de Chasis',
      criteria: `Domina los ${chasis.total} sensores de chasis y ESP`,
      unlocked: chasis.mastered >= chasis.total,
      progressLabel: `${chasis.mastered}/${chasis.total} Chasis`,
    },
    {
      id: 'full-catalog',
      title: `Catálogo Maestro (${allSensors.length}/${allSensors.length})`,
      criteria: `Domina los ${allSensors.length} sensores del temario completo`,
      unlocked: totalMastered >= allSensors.length,
      progressLabel: `${totalMastered}/${allSensors.length}`,
    },
  ];
}
