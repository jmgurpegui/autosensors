export type SensorCategory = 'Motor' | 'ADAS' | 'Chasis' | 'Clima' | 'Seguridad';

export type SignalKind = 'Analógica' | 'Alterna' | 'Digital / Bus';

export type QuizMode = 'photo' | 'spaced' | 'curve' | 'dtc';

export type FpGroup = 'EMV1' | 'EMV2' | 'AUT1' | 'AUT2' | 'ICEAV' | 'Otro';

export type AppTab = 'play' | 'catalog' | 'leaderboard' | 'guide' | 'profile';

export interface Sensor {
  id: number;
  name: string;
  acronym: string;
  category: SensorCategory;
  subsystem: string;
  signalKind: SignalKind;
  principle: string;
  functionDesc: string;
  location: string;
  protocol: string;
  curveDesc: string;
  diagnosis: string;
  dtcs: string[];
  workshopTip: string;
  imgSensor: string;
  imgCurve: string;
  imgDiagram?: string;
  photoSource?: { label: string; url: string };
  curveShared?: boolean;
  videoTimestampSec?: number;
}

export interface UserProfile {
  uid: string;
  alias: string;
  fpGroup: FpGroup;
  photoURL: string;
  email: string;
}

export interface SensorMastery {
  uid: string;
  sensorId: number;
  box: number; // 0 (nuevo/fallado) .. 5 (dominado)
  correctCount: number;
  wrongCount: number;
  lastResult: 'correct' | 'wrong';
  nextReviewMs: number;
}

export interface GameSession {
  id?: string;
  uid: string;
  mode: QuizMode;
  categoryFilter: string;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  maxStreak: number;
  durationSec: number;
  createdAtMs: number;
}

export interface LeaderboardEntry {
  uid: string;
  alias: string;
  photoURL: string;
  fpGroup: FpGroup;
  visibility: 'public';
  totalXp: number;
  bestStreak: number;
  accuracy: number;
  totalAnswered: number;
  totalCorrect: number;
  masteredCount: number;
  gamesPlayed: number;
}

export interface QuizQuestion {
  sensor: Sensor;
  options: Sensor[];
  mode: QuizMode;
}

export interface RoundAnswerRecord {
  sensor: Sensor;
  selectedId: number | null;
  isCorrect: boolean;
  timedOut: boolean;
  hintsUsed: number;
  pointsEarned: number;
  timeRemainingSec: number;
  newBox: number;
  nextReviewLabel: string;
}

export const FP_GROUPS: { value: FpGroup; label: string; description: string }[] = [
  { value: 'EMV1', label: '1º EMV', description: 'Electromecánica de Vehículos (1º)' },
  { value: 'EMV2', label: '2º EMV', description: 'Electromecánica de Vehículos (2º)' },
  { value: 'AUT1', label: '1º Automoción', description: 'Grado Superior Automoción (1º)' },
  { value: 'AUT2', label: '2º Automoción', description: 'Grado Superior Automoción (2º)' },
  { value: 'ICEAV', label: 'ICEAV', description: 'Circuitos Eléctricos Auxiliares' },
  { value: 'Otro', label: 'Otro / Libre', description: 'Docente u otro ciclo de FP' },
];

export const SENSOR_CATEGORIES: SensorCategory[] = [
  'Motor',
  'ADAS',
  'Chasis',
  'Clima',
  'Seguridad',
];
