import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Brain,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flame,
  Lightbulb,
  LogIn,
  PlayCircle,
  RotateCcw,
  Trophy,
  Wrench,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import {
  SENSORS,
  formatVideoTimestamp,
  getSensorVideoUrl,
} from '../data/sensors';
import { useApp } from '../context/AppContext';
import {
  BOX_LABELS,
  buildQuizRound,
  formatNextReviewInterval,
  isSensorDue,
} from '../lib/spacedRepetition';
import type {
  AppTab,
  QuizMode,
  QuizQuestion,
  RoundAnswerRecord,
  SensorCategory,
} from '../types';
import { SENSOR_CATEGORIES } from '../types';
import { SensorImage } from './SensorImage';

interface QuizViewProps {
  initialCategory?: SensorCategory | 'Todos';
  onClearInitialCategory?: () => void;
  onZoomImage: (src: string, title: string, subtitle?: string) => void;
  onNavigateTab: (tab: AppTab) => void;
}

const QUESTION_TIME_SEC = 15;
const ROUND_SIZE = 8;

// Real automotive hardware photography featured in the Hero Studio Showcase
const HERO_SPOTLIGHT_IDS = [6, 37, 4, 35, 13, 21, 8, 45, 33];

const MODE_OPTIONS: {
  id: QuizMode;
  title: string;
  subtitle: string;
  previewSrc: string;
  trimEdge: boolean;
  icon: typeof Camera;
}[] = [
  {
    id: 'photo',
    title: 'Foto Flash',
    subtitle: 'Reconoce cada sensor por su fotografía real contrarreloj',
    previewSrc: '/assets/aistudio/sensor_06_map_93a905e3.png',
    trimEdge: true,
    icon: Camera,
  },
  {
    id: 'spaced',
    title: 'Repaso SM-2',
    subtitle: 'Refuerza los sensores pendientes o fallados en taller',
    previewSrc: '/assets/aistudio/sensor_08_presion_combustible_ab90a819.png',
    trimEdge: true,
    icon: Brain,
  },
  {
    id: 'curve',
    title: 'Oscilograma',
    subtitle: 'Identifica el componente a partir de su forma de onda',
    previewSrc: '/assets/aistudio/curva_01_ckp_aa37d882.png',
    trimEdge: false,
    icon: Activity,
  },
  {
    id: 'dtc',
    title: 'Diagnosis DTC',
    subtitle: 'Asocia síntomas de taller y códigos OBD-II con su sensor',
    previewSrc: '/assets/aistudio/sensor_15_nox_ed312885.png',
    trimEdge: true,
    icon: Wrench,
  },
];

export function QuizView({
  initialCategory,
  onClearInitialCategory,
  onZoomImage,
  onNavigateTab,
}: QuizViewProps) {
  const {
    user,
    authBusy,
    masteryMap,
    myStats,
    signInWithGoogle,
    recordSensorAnswer,
    recordRoundComplete,
  } = useApp();

  const [selectedMode, setSelectedMode] = useState<QuizMode>('photo');
  const [selectedCategory, setSelectedCategory] = useState<SensorCategory | 'Todos'>('Todos');
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  const [phase, setPhase] = useState<'lobby' | 'playing' | 'summary'>('lobby');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState(QUESTION_TIME_SEC * 1000);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [roundScore, setRoundScore] = useState(0);
  const [answers, setAnswers] = useState<RoundAnswerRecord[]>([]);
  const [currentRecord, setCurrentRecord] = useState<RoundAnswerRecord | null>(null);
  const [savingRound, setSavingRound] = useState(false);

  const roundStartRef = useRef<number>(Date.now());
  const questionLockedRef = useRef<boolean>(false);

  const spotlightSensors = useMemo(
    () =>
      HERO_SPOTLIGHT_IDS.map((id) => SENSORS.find((s) => s.id === id)).filter(
        (s): s is (typeof SENSORS)[number] => Boolean(s)
      ),
    []
  );

  const activeSpotlight = spotlightSensors[spotlightIdx % spotlightSensors.length] ?? SENSORS[0];

  const dueSensors = useMemo(
    () => SENSORS.filter((s) => isSensorDue(masteryMap[s.id])),
    [masteryMap]
  );
  const dueCount = dueSensors.length;

  // Gently cycle the hero spotlight photo every 6s while in lobby
  useEffect(() => {
    if (phase !== 'lobby') return;
    const id = window.setInterval(() => {
      setSpotlightIdx((idx) => (idx + 1) % spotlightSensors.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [phase, spotlightSensors.length]);

  const startRound = useCallback(
    (modeOverride?: QuizMode, categoryOverride?: SensorCategory | 'Todos') => {
      const mode = modeOverride ?? selectedMode;
      const cat = categoryOverride ?? selectedCategory;
      const generated = buildQuizRound(SENSORS, masteryMap, mode, cat, ROUND_SIZE);
      if (!generated.length) return;
      setSelectedMode(mode);
      setSelectedCategory(cat);
      setQuestions(generated);
      setCurrentIdx(0);
      setTimeLeftMs(QUESTION_TIME_SEC * 1000);
      setHintsUsed(0);
      setStreak(0);
      setMaxStreak(0);
      setRoundScore(0);
      setAnswers([]);
      setCurrentRecord(null);
      questionLockedRef.current = false;
      roundStartRef.current = Date.now();
      setPhase('playing');
    },
    [masteryMap, selectedCategory, selectedMode]
  );

  useEffect(() => {
    if (initialCategory) {
      startRound('photo', initialCategory);
      onClearInitialCategory?.();
    }
  }, [initialCategory, onClearInitialCategory, startRound]);

  const currentQuestion = questions[currentIdx] ?? null;

  const finalizeAnswer = useCallback(
    async (selectedSensorId: number | null, timedOut: boolean) => {
      if (questionLockedRef.current || !currentQuestion) return;
      questionLockedRef.current = true;

      const target = currentQuestion.sensor;
      const isCorrect = !timedOut && selectedSensorId === target.id;
      const remainingSec = Math.max(0, timeLeftMs / 1000);

      let pointsEarned = 0;
      let nextStreak = 0;
      if (isCorrect) {
        nextStreak = streak + 1;
        const speedBonus = Math.round((remainingSec / QUESTION_TIME_SEC) * 50);
        const streakBonus = Math.min(40, (nextStreak - 1) * 10);
        const hintPenalty = hintsUsed * 30;
        pointsEarned = Math.max(40, 100 + speedBonus + streakBonus - hintPenalty);
      }

      setStreak(nextStreak);
      setMaxStreak((prev) => Math.max(prev, nextStreak));
      setRoundScore((prev) => prev + pointsEarned);

      const updatedMastery = await recordSensorAnswer(target.id, isCorrect, hintsUsed > 0);
      const record: RoundAnswerRecord = {
        sensor: target,
        selectedId: selectedSensorId,
        isCorrect,
        timedOut,
        hintsUsed,
        pointsEarned,
        timeRemainingSec: remainingSec,
        newBox: updatedMastery.box,
        nextReviewLabel: formatNextReviewInterval(updatedMastery.box),
      };
      setCurrentRecord(record);
      setAnswers((prev) => [...prev, record]);
    },
    [currentQuestion, hintsUsed, recordSensorAnswer, streak, timeLeftMs]
  );

  // Smooth countdown timer during active question
  useEffect(() => {
    if (phase !== 'playing' || currentRecord !== null) return;
    const startedAt = Date.now();
    const initialMs = timeLeftMs;

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const next = Math.max(0, initialMs - elapsed);
      setTimeLeftMs(next);
      if (next <= 0) {
        window.clearInterval(timer);
        void finalizeAnswer(null, true);
      }
    }, 100);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, currentIdx, currentRecord]);

  const handleNextQuestion = async () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((idx) => idx + 1);
      setTimeLeftMs(QUESTION_TIME_SEC * 1000);
      setHintsUsed(0);
      setCurrentRecord(null);
      questionLockedRef.current = false;
      return;
    }

    setPhase('summary');
    setSavingRound(true);
    try {
      const durationSec = Math.max(1, Math.round((Date.now() - roundStartRef.current) / 1000));
      const correctCount = answers.filter((a) => a.isCorrect).length;
      await recordRoundComplete({
        mode: selectedMode,
        categoryFilter: selectedCategory,
        score: roundScore,
        correctAnswers: correctCount,
        totalQuestions: questions.length,
        maxStreak,
        durationSec,
      });
    } finally {
      setSavingRound(false);
    }
  };

  // === LOBBY VIEW (PHOTO-FIRST STUDIO) ===
  if (phase === 'lobby') {
    const activeModeMeta = MODE_OPTIONS.find((m) => m.id === selectedMode) ?? MODE_OPTIONS[0];
    const galleryStrip = selectedCategory === 'Todos'
      ? spotlightSensors
      : SENSORS.filter((s) => s.category === selectedCategory);

    return (
      <div className="space-y-7">
        {/* Photo-Led Dark Studio Hero */}
        <section className="bg-[#0B1120] text-white rounded-3xl overflow-hidden shadow-lg shadow-slate-900/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Visual Centerpiece: Large Backlit Sensor Photograph (First on Mobile, Right on Desktop) */}
            <div className="lg:col-span-6 lg:order-2 p-4 sm:p-6 flex flex-col justify-between bg-gradient-to-br from-[#131C31] to-[#0B1120]">
              <div className="relative bg-white rounded-2xl overflow-hidden h-[250px] sm:h-[310px] lg:h-[340px] photo-stage flex items-center justify-center p-4 sm:p-6 shadow-inner">
                <SensorImage
                  src={activeSpotlight.imgSensor}
                  alt={activeSpotlight.name}
                  priority
                  trimEdge
                  containerClassName="w-full h-full flex items-center justify-center cursor-zoom-in"
                  className="max-h-full max-w-full object-contain transition-transform duration-300 hover:scale-[1.03]"
                  onClick={() =>
                    onZoomImage(
                      activeSpotlight.imgSensor,
                      `${activeSpotlight.acronym} — ${activeSpotlight.name}`,
                      activeSpotlight.location
                    )
                  }
                />

                {/* Subtle top-right zoom button */}
                <button
                  type="button"
                  onClick={() =>
                    onZoomImage(
                      activeSpotlight.imgSensor,
                      `${activeSpotlight.acronym} — ${activeSpotlight.name}`,
                      activeSpotlight.location
                    )
                  }
                  aria-label="Ampliar fotografía del sensor"
                  className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-950/75 text-white hover:bg-slate-950 backdrop-blur-sm transition-colors"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                {/* Prev / Next arrows */}
                <button
                  type="button"
                  aria-label="Sensor anterior"
                  onClick={() =>
                    setSpotlightIdx(
                      (idx) => (idx - 1 + spotlightSensors.length) % spotlightSensors.length
                    )
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/90 text-slate-800 border border-slate-200/80 hover:bg-white shadow-sm transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Sensor siguiente"
                  onClick={() =>
                    setSpotlightIdx((idx) => (idx + 1) % spotlightSensors.length)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/90 text-slate-800 border border-slate-200/80 hover:bg-white shadow-sm transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Clean photo caption + quick thumbnail switcher */}
              <div className="mt-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-slate-400 flex items-center gap-2">
                    <span className="font-mono font-semibold text-blue-400">
                      {activeSpotlight.acronym}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{activeSpotlight.category}</span>
                  </div>
                  <div className="text-sm font-semibold text-white truncate">
                    {activeSpotlight.name}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {spotlightSensors.slice(0, 6).map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSpotlightIdx(idx)}
                      aria-label={`Ver ${s.acronym}`}
                      className={`w-9 h-9 rounded-lg bg-white p-1 overflow-hidden transition-all ${
                        spotlightIdx % spotlightSensors.length === idx
                          ? 'ring-2 ring-[#3B82F6] scale-105 opacity-100'
                          : 'opacity-55 hover:opacity-90'
                      }`}
                    >
                      <SensorImage
                        src={s.imgSensor}
                        alt={s.acronym}
                        trimEdge
                        containerClassName="w-full h-full flex items-center justify-center"
                        className="max-h-full max-w-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Editorial Copy + Single Primary CTA + Clean Unboxed Metrics */}
            <div className="lg:col-span-6 lg:order-1 p-5 sm:p-7 lg:p-9 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-400">
                  <span>FP Automoción</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {SENSORS.length} sensores reales
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-amber-400">
                    {dueCount} para repasar
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-[1.12]">
                  Identifica cada sensor del automóvil por su imagen real
                </h1>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg">
                  Entrena el reconocimiento visual de taller contrarreloj con piezas reales,
                  oscilogramas y códigos DTC.
                </p>

                {/* Primary CTA */}
                <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => startRound()}
                    className="min-h-[50px] px-6 py-3 rounded-xl bg-[#1D4ED8] text-white font-semibold text-sm sm:text-base hover:bg-[#2563EB] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-md shadow-blue-950/40"
                  >
                    <span>Iniciar {activeModeMeta.title}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-slate-400 font-mono tabular-nums">
                    {ROUND_SIZE} fotos · {QUESTION_TIME_SEC}s · {selectedCategory}
                  </span>
                </div>
              </div>

              {/* Clean Unboxed Tabular Stats Row */}
              <div className="pt-5 border-t border-white/10 grid grid-cols-4 gap-3">
                <div>
                  <div className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums">
                    {myStats.masteredCount}
                    <span className="text-xs text-slate-400 font-normal">/{SENSORS.length}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">Dominados</div>
                </div>
                <div>
                  <div className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums">
                    {myStats.totalXp.toLocaleString('es-ES')}
                  </div>
                  <div className="text-[11px] text-slate-400">XP total</div>
                </div>
                <div>
                  <div className="font-mono text-lg sm:text-xl font-bold text-white tabular-nums">
                    {myStats.accuracy}%
                  </div>
                  <div className="text-[11px] text-slate-400">Precisión</div>
                </div>
                <div>
                  <div className="font-mono text-lg sm:text-xl font-bold text-amber-400 tabular-nums">
                    ×{myStats.bestStreak}
                  </div>
                  <div className="text-[11px] text-slate-400">Racha</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Non-blocking Google Sync Bar for Guests */}
        {!user && (
          <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-slate-600">
              <strong className="text-slate-950">Práctica local activa.</strong> Conecta con Google
              para guardar tu progreso SM-2 y competir en el ranking de tu grupo de FP.
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-semibold hover:bg-slate-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4 text-[#1D4ED8]" />
              <span>Conectar Google</span>
            </button>
          </div>
        )}

        {/* Photo-Led Mode Selector */}
        <section className="space-y-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-slate-950">Modo de entrenamiento</h2>
            <span className="text-xs text-slate-500">Elige formato y pulsa Iniciar</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {MODE_OPTIONS.map((mode) => {
              const Icon = mode.icon;
              const active = selectedMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setSelectedMode(mode.id)}
                  className={`text-left rounded-2xl overflow-hidden border transition-all flex flex-col bg-white group ${
                    active
                      ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="relative h-28 sm:h-32 w-full photo-stage border-b border-slate-100 p-3 flex items-center justify-center">
                    <SensorImage
                      src={mode.previewSrc}
                      alt={mode.title}
                      trimEdge={mode.trimEdge}
                      containerClassName="w-full h-full flex items-center justify-center"
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                    />
                    <span
                      className={`absolute top-2.5 left-2.5 w-8 h-8 rounded-xl flex items-center justify-center shadow-xs ${
                        active ? 'bg-[#1D4ED8] text-white' : 'bg-white/95 text-slate-700 border border-slate-200/80'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    {mode.id === 'spaced' && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-white/95 border border-slate-200/80 font-mono text-[11px] font-semibold text-[#D97706] tabular-nums">
                        {dueCount} hoy
                      </span>
                    )}
                  </div>
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div className="text-sm font-bold text-slate-950">{mode.title}</div>
                    <p className="text-xs text-slate-500 mt-1 leading-snug line-clamp-2">
                      {mode.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* System Filter + Visual Strip of Sensors */}
        <section className="space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h2 className="text-lg sm:text-xl font-bold text-slate-950">
              Sistema del vehículo
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('catalog')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline self-start sm:self-auto"
            >
              Explorar galería completa ({SENSORS.length})
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {(['Todos', ...SENSOR_CATEGORIES] as const).map((cat) => {
              const count =
                cat === 'Todos'
                  ? SENSORS.length
                  : SENSORS.filter((s) => s.category === cat).length;
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                    active
                      ? 'bg-[#0B1120] text-white border-[#0B1120]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {cat}{' '}
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-slate-400' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Horizontal Photo Strip */}
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
            {galleryStrip.slice(0, 10).map((sensor) => (
              <button
                key={sensor.id}
                type="button"
                onClick={() =>
                  onZoomImage(
                    sensor.imgSensor,
                    `${sensor.acronym} — ${sensor.name}`,
                    `${sensor.category} · ${sensor.location}`
                  )
                }
                className="w-44 sm:w-52 shrink-0 text-left bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#1D4ED8] transition-all group"
              >
                <div className="h-32 sm:h-36 photo-stage p-3 flex items-center justify-center border-b border-slate-100">
                  <SensorImage
                    src={sensor.imgSensor}
                    alt={sensor.name}
                    trimEdge
                    containerClassName="w-full h-full flex items-center justify-center"
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="p-3">
                  <div className="font-mono text-[11px] font-bold text-[#1D4ED8]">
                    {sensor.acronym}
                  </div>
                  <div className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                    {sensor.name}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // === SUMMARY VIEW (PHOTO GALLERY REVIEW) ===
  if (phase === 'summary') {
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const accuracyPct =
      answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : 0;
    const missedCount = answers.length - correctCount;

    return (
      <div className="space-y-6">
        <section className="bg-[#0B1120] text-white rounded-3xl p-6 md:p-8 shadow-lg shadow-slate-900/10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-medium text-slate-400">
                Ronda completada · {selectedCategory}
              </div>
              <h1 className="mt-1 text-2xl md:text-3xl font-bold text-white">
                {accuracyPct >= 80
                  ? 'Excelente ojo clínico de taller'
                  : accuracyPct >= 50
                    ? 'Buen progreso técnico'
                    : 'Buen entrenamiento para fijar conceptos'}
              </h1>
              <p className="mt-1.5 text-sm text-slate-300">
                {savingRound
                  ? 'Sincronizando puntuación con el ranking en vivo...'
                  : user
                    ? 'Puntuación y calendario SM-2 guardados en tiempo real.'
                    : 'Inicia sesión con Google para guardar estos puntos en el tablero de clase.'}
              </p>
            </div>

            <div className="flex items-center gap-6 shrink-0">
              <div>
                <div className="text-xs text-slate-400">Puntos</div>
                <div className="font-mono text-3xl font-bold text-blue-400 tabular-nums">
                  +{roundScore}
                </div>
              </div>
              <div className="h-10 w-px bg-white/15" />
              <div>
                <div className="text-xs text-slate-400">Aciertos</div>
                <div className="font-mono text-3xl font-bold text-white tabular-nums">
                  {correctCount}/{answers.length}
                </div>
              </div>
              <div className="h-10 w-px bg-white/15 hidden sm:block" />
              <div className="hidden sm:block">
                <div className="text-xs text-slate-400">Racha</div>
                <div className="font-mono text-3xl font-bold text-amber-400 tabular-nums">
                  ×{maxStreak}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => startRound()}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#2563EB] inline-flex items-center gap-2 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Jugar otra ronda</span>
            </button>

            {missedCount > 0 && (
              <button
                type="button"
                onClick={() => startRound('spaced', 'Todos')}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white text-slate-950 text-sm font-semibold hover:bg-slate-100 inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Brain className="w-4 h-4 text-[#D97706]" />
                <span>Repasar fallados</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigateTab('leaderboard')}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white/10 text-white text-sm font-semibold hover:bg-white/15 inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Ver ranking</span>
            </button>
          </div>
        </section>

        {/* Visual Photo Grid Review of Round Sensors */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base sm:text-lg font-bold text-slate-950">
              Sensores de esta ronda
            </h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              Precisión {accuracyPct}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {answers.map((rec, idx) => (
              <button
                key={`${rec.sensor.id}-${idx}`}
                type="button"
                onClick={() =>
                  onZoomImage(
                    rec.sensor.imgSensor,
                    `${rec.sensor.acronym} — ${rec.sensor.name}`,
                    rec.sensor.workshopTip
                  )
                }
                className="text-left bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#1D4ED8] transition-all group flex flex-col"
              >
                <div className="relative aspect-[4/3] w-full photo-stage p-3 flex items-center justify-center border-b border-slate-100">
                  <SensorImage
                    src={rec.sensor.imgSensor}
                    alt={rec.sensor.name}
                    trimEdge
                    containerClassName="w-full h-full flex items-center justify-center"
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-200"
                  />
                  <span
                    className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-lg flex items-center justify-center shadow-xs ${
                      rec.isCorrect
                        ? 'bg-emerald-600 text-white'
                        : 'bg-red-600 text-white'
                    }`}
                  >
                    {rec.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                  </span>
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-xs font-bold text-[#1D4ED8]">
                        {rec.sensor.acronym}
                      </span>
                      <span
                        className={`font-mono text-[11px] font-semibold tabular-nums ${
                          rec.isCorrect ? 'text-[#047857]' : 'text-[#DC2626]'
                        }`}
                      >
                        {rec.isCorrect ? `+${rec.pointsEarned}` : rec.timedOut ? 'Tiempo' : 'Fallo'}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-950 line-clamp-2 mt-0.5 leading-snug">
                      {rec.sensor.name}
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                    Caja {rec.newBox}/5 · {BOX_LABELS[rec.newBox]}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // === ACTIVE QUESTION VIEW (FULL-STAGE PHOTO PRIORITY) ===
  if (!currentQuestion) return null;

  const target = currentQuestion.sensor;
  const timerPct = Math.max(0, Math.min(100, (timeLeftMs / (QUESTION_TIME_SEC * 1000)) * 100));
  const timerUrgent = timeLeftMs <= 4500 && !currentRecord;
  const showCurveAsPrompt = currentQuestion.mode === 'curve';
  const showDtcAsPrompt = currentQuestion.mode === 'dtc';

  return (
    <div className="space-y-4">
      {/* Slim Dark HUD Strip */}
      <div className="bg-[#0B1120] text-white rounded-2xl px-3.5 py-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPhase('lobby')}
              className="min-h-[36px] px-2.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white font-medium transition-colors"
            >
              Salir
            </button>
            <span className="font-mono font-semibold text-white tabular-nums">
              {currentIdx + 1} / {questions.length}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-slate-200">
              <Flame className={`w-4 h-4 ${streak > 0 ? 'text-amber-400' : 'text-slate-600'}`} />
              <span>×{streak}</span>
            </div>
            <div className="font-mono font-semibold text-blue-400 tabular-nums">
              {roundScore} XP
            </div>
            <div
              className={`inline-flex items-center gap-1 font-mono font-semibold tabular-nums ${
                timerUrgent ? 'text-red-400' : 'text-white'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{(timeLeftMs / 1000).toFixed(1)}s</span>
            </div>
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="mt-2 h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] duration-100 ease-linear ${
              timerUrgent ? 'bg-red-500' : 'bg-[#3B82F6]'
            }`}
            style={{ width: `${timerPct}%` }}
          />
        </div>
      </div>

      {/* Main Stage: Giant Photo Left/Top + Ergonomic Options Right/Bottom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-3">
          {showDtcAsPrompt ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs">
              <div className="text-xs font-semibold text-slate-500">
                Diagnosis OBD-II — Identifica el sensor averiado
              </div>
              <div className="bg-[#0B1120] text-white rounded-2xl p-5 space-y-4">
                <div>
                  <div className="text-xs text-slate-400">Códigos registrados en UCE</div>
                  <div className="mt-2 flex flex-wrap gap-2 font-mono text-lg font-bold text-red-400 tabular-nums">
                    {target.dtcs.map((code) => (
                      <span
                        key={code}
                        className="px-3 py-1 bg-red-500/15 border border-red-500/30 rounded-lg"
                      >
                        {code}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Síntomas en taller</div>
                  <p className="mt-1 text-sm sm:text-base font-medium text-slate-100 leading-relaxed">
                    {target.diagnosis}
                  </p>
                </div>
                <div className="text-xs text-slate-400 pt-3 border-t border-white/10">
                  Señal eléctrica: <strong className="text-white">{target.signalKind}</strong>
                </div>
              </div>
            </div>
          ) : (
            /* Giant Full-Focus Pure White Studio Photo Stage */
            <div className="relative bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
              <div className="photo-stage h-[290px] sm:h-[370px] lg:h-[450px] w-full p-4 sm:p-6 flex items-center justify-center">
                <SensorImage
                  src={showCurveAsPrompt ? target.imgCurve : target.imgSensor}
                  alt="Sensor de automoción por identificar"
                  priority
                  trimEdge={!showCurveAsPrompt}
                  containerClassName="w-full h-full flex items-center justify-center cursor-zoom-in"
                  className="max-h-full max-w-full object-contain"
                  onClick={() =>
                    onZoomImage(
                      showCurveAsPrompt ? target.imgCurve : target.imgSensor,
                      currentRecord
                        ? `${target.acronym} — ${target.name}`
                        : 'Inspección ampliada del sensor'
                    )
                  }
                />
              </div>

              {/* Floating minimal top-right zoom trigger */}
              <button
                type="button"
                onClick={() =>
                  onZoomImage(
                    showCurveAsPrompt ? target.imgCurve : target.imgSensor,
                    currentRecord
                      ? `${target.acronym} — ${target.name}`
                      : 'Inspección ampliada del sensor'
                  )
                }
                aria-label="Ampliar fotografía"
                className="absolute top-3.5 right-3.5 min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-950/75 text-white text-xs font-semibold hover:bg-slate-950 backdrop-blur-sm transition-colors"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Ampliar</span>
              </button>

              {/* Subtle bottom prompt caption inside the frame */}
              <div className="px-4 py-2.5 bg-white border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  {showCurveAsPrompt
                    ? '¿A qué sensor pertenece este oscilograma?'
                    : '¿Qué sensor de automoción aparece en la fotografía?'}
                </span>
                {!currentRecord && (
                  <button
                    type="button"
                    disabled={hintsUsed >= 2}
                    onClick={() => setHintsUsed((h) => Math.min(2, h + 1))}
                    className="min-h-[36px] px-3 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-semibold hover:bg-amber-100 disabled:opacity-45 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>
                      {hintsUsed === 0
                        ? 'Pista 1 (-30)'
                        : hintsUsed === 1
                          ? 'Pista 2 (-30)'
                          : '2/2 pistas'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* DTC Mode Hint Trigger */}
          {showDtcAsPrompt && !currentRecord && (
            <div className="flex items-center justify-between gap-3 px-1">
              <button
                type="button"
                disabled={hintsUsed >= 2}
                onClick={() => setHintsUsed((h) => Math.min(2, h + 1))}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100 disabled:opacity-45 inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Lightbulb className="w-4 h-4 text-[#D97706]" />
                <span>
                  {hintsUsed === 0
                    ? 'Pedir pista 1: Ubicación (-30 pts)'
                    : hintsUsed === 1
                      ? 'Pedir pista 2: Foto del sensor (-30 pts)'
                      : 'Máximo de pistas usadas'}
                </span>
              </button>
              <span className="text-xs text-slate-500 font-mono tabular-nums">{hintsUsed}/2</span>
            </div>
          )}

          {/* Revealed Hints */}
          {!currentRecord && hintsUsed >= 1 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 text-xs sm:text-sm text-slate-700 space-y-2.5">
              <div>
                <span className="font-semibold text-slate-950">Pista 1 · Ubicación: </span>
                {target.category} · {target.location}
              </div>
              {hintsUsed >= 2 && (
                <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                  <div>
                    <span className="font-semibold text-slate-950">Pista 2 · Principio: </span>
                    {target.principle} Señal {target.signalKind.toLowerCase()}.
                  </div>
                  {showDtcAsPrompt && (
                    <div className="h-40 bg-white rounded-xl border border-slate-200 photo-stage p-2 flex items-center justify-center">
                      <SensorImage
                        src={target.imgSensor}
                        alt="Pista visual del sensor"
                        trimEdge
                        containerClassName="w-full h-full flex items-center justify-center"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Post-Answer Immediate Workshop Micro-Card + Dual Photo/Curve Comparison */}
          {currentRecord && (
            <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-4 shadow-xs">
              <div
                className={`rounded-2xl p-3.5 border flex items-start gap-3 ${
                  currentRecord.isCorrect
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-red-50 border-red-200 text-red-950'
                }`}
              >
                {currentRecord.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-[#047857] shrink-0 mt-0.5" />
                ) : currentRecord.timedOut ? (
                  <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {currentRecord.isCorrect
                        ? `Correcto · ${target.acronym}`
                        : currentRecord.timedOut
                          ? `Tiempo agotado · Era ${target.acronym}`
                          : `Incorrecto · Era ${target.acronym}`}
                    </span>
                    <span className="font-mono text-xs tabular-nums">
                      {currentRecord.isCorrect ? `+${currentRecord.pointsEarned} XP` : '0 XP'}
                    </span>
                  </div>
                  <p className="text-xs mt-1 leading-relaxed opacity-90">
                    <strong>Comprobación en taller:</strong> {target.workshopTip}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono opacity-85">
                    <span>
                      SM-2: Caja {currentRecord.newBox}/5 ({BOX_LABELS[currentRecord.newBox]}) · {currentRecord.nextReviewLabel}
                    </span>
                    {target.videoTimestampSec !== undefined && (
                      <a
                        href={getSensorVideoUrl(target.videoTimestampSec)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-sans font-semibold text-red-700 hover:text-red-800 hover:underline"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">
                          Vídeo {formatVideoTimestamp(target.videoTimestampSec)}
                        </span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Generous Side-by-Side Photo + Curve Inspection */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onZoomImage(
                      target.imgSensor,
                      `${target.acronym} — Componente Físico`,
                      target.location
                    )
                  }
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden text-left hover:border-[#1D4ED8] transition-colors group"
                >
                  <div className="h-32 sm:h-36 photo-stage p-2.5 flex items-center justify-center">
                    <SensorImage
                      src={target.imgSensor}
                      alt={`Foto ${target.name}`}
                      trimEdge
                      containerClassName="w-full h-full flex items-center justify-center"
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="py-2 px-3 border-t border-slate-100 text-[11px] font-semibold text-slate-700 text-center">
                    Imagen del componente
                  </div>
                </button>
                {target.imgCurve && (
                  <button
                    type="button"
                    onClick={() =>
                      onZoomImage(
                        target.imgCurve,
                        `${target.acronym} — Curva Característica`,
                        target.curveDesc
                      )
                    }
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden text-left hover:border-[#1D4ED8] transition-colors group"
                  >
                    <div className="h-32 sm:h-36 photo-stage p-2.5 flex items-center justify-center">
                      <SensorImage
                        src={target.imgCurve}
                        alt={`Curva ${target.name}`}
                        containerClassName="w-full h-full flex items-center justify-center"
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="py-2 px-3 border-t border-slate-100 text-[11px] font-semibold text-slate-700 text-center">
                      {target.curveShared ? 'Curva genérica' : 'Oscilograma / Curva'}
                    </div>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right / Bottom Stage (Thumb Reach Zone): 4 Answer Options + Next CTA */}
        <div className="lg:col-span-5 space-y-3">
          <div className="grid grid-cols-1 gap-2.5">
            {currentQuestion.options.map((option) => {
              const isTarget = option.id === target.id;
              const isSelected = currentRecord?.selectedId === option.id;

              let stateClasses =
                'bg-white border-slate-200 hover:border-[#1D4ED8] hover:shadow-xs text-slate-950';
              if (currentRecord) {
                if (isTarget) {
                  stateClasses = 'bg-emerald-50 border-[#047857] text-emerald-950 ring-1 ring-[#047857]';
                } else if (isSelected && !isTarget) {
                  stateClasses = 'bg-red-50 border-[#DC2626] text-red-950';
                } else {
                  stateClasses = 'bg-slate-50 border-slate-200 text-slate-400 opacity-70';
                }
              }

              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={currentRecord !== null}
                  onClick={() => void finalizeAnswer(option.id, false)}
                  className={`min-h-[64px] w-full text-left px-4 py-3.5 rounded-2xl border transition-all active:scale-[0.99] flex items-center justify-between gap-3 ${stateClasses}`}
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold tracking-tight text-[#1D4ED8]">
                      {option.acronym}
                    </div>
                    <div className="text-sm sm:text-[15px] font-semibold leading-snug mt-0.5">
                      {option.name}
                    </div>
                  </div>
                  {currentRecord && isTarget && (
                    <CheckCircle2 className="w-5 h-5 text-[#047857] shrink-0" />
                  )}
                  {currentRecord && isSelected && !isTarget && (
                    <XCircle className="w-5 h-5 text-[#DC2626] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {currentRecord && (
            <button
              type="button"
              onClick={() => void handleNextQuestion()}
              className="w-full min-h-[54px] px-5 py-3 rounded-2xl bg-[#0B1120] text-white font-semibold text-sm sm:text-base hover:bg-slate-800 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shadow-md"
            >
              <span>
                {currentIdx + 1 < questions.length
                  ? 'Siguiente sensor'
                  : 'Ver resumen de ronda'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
