import { useMemo, useState } from 'react';
import {
  CheckSquare,
  RotateCcw,
  ShieldCheck,
  Square,
  ZoomIn,
} from 'lucide-react';
import { SENSORS, WORKSHOP_POSTERS } from '../data/sensors';
import type { SignalKind } from '../types';
import { SensorImage } from './SensorImage';

interface FpGuideViewProps {
  onZoomImage: (src: string, title: string, subtitle?: string) => void;
}

const PRE_REPLACEMENT_STEPS = [
  {
    id: 'power',
    step: '01',
    title: 'Verificar alimentación (+V) y masa (−) en el conector',
    detail:
      'Antes de culpar al sensor, comprueba tensión de referencia (5,0 V o 12 V) y caída de tensión en masa (<0,1 V) con polímetro en DC.',
  },
  {
    id: 'harness',
    step: '02',
    title: 'Inspeccionar conectores, pines y continuidad del mazo',
    detail:
      'Busca terminales sulfatados, pines abiertos o cables rozados. Muchos DTCs de circuito abierto (ej. P0118) son fallos de cableado.',
  },
  {
    id: 'live-data',
    step: '03',
    title: 'Contrastar valores reales en diagnosis con la realidad física',
    detail:
      'En frío con motor parado, ECT e IAT deben igualar la temperatura ambiente y el MAP debe marcar la presión atmosférica (~100 kPa).',
  },
  {
    id: 'scope',
    step: '04',
    title: 'Medir la forma de onda con el instrumento adecuado',
    detail:
      'Usa polímetro en V DC para señales analógicas lentas (NTC, MAP, TPS) y osciloscopio para señales alternas o digitales rápidas (CKP, CMP, WSS, PWM, CAN/LIN).',
  },
  {
    id: 'safety',
    step: '05',
    title: 'Aplicar PRL específica antes de desmontar (RA5)',
    detail:
      'Desconecta batería y espera descarga en conectores amarillos de airbag (SIS/SBR); no aflojes nunca tuberías Common Rail presurizadas.',
  },
];

const SIGNAL_SPECS: Record<
  SignalKind,
  {
    headline: string;
    characteristics: string;
    verification: string;
    typicalRange: string;
  }
> = {
  Analógica: {
    headline: 'Tensión Analógica Continua',
    characteristics:
      'Varía suavemente de forma proporcional a la magnitud física medida, tomando cualquier valor intermedio sin saltos bruscos.',
    verification:
      'Polímetro en tensión continua (V DC) o osciloscopio en base de tiempo lenta buscando barridos limpios sin cortes ni caídas a 0 V.',
    typicalRange: '0,5 V – 4,5 V (ratiométrica 5 V) o 0,1 V – 0,9 V (Lambda ZrO2)',
  },
  Alterna: {
    headline: 'Tensión Alterna (AC) y Frecuencia Variable',
    characteristics:
      'Presenta dos parámetros clave simultáneos: amplitud de tensión y frecuencia, ambos dependientes del régimen o la vibración.',
    verification:
      'Osciloscopio (instrumento preferente para ver huecos de sincronismo, ecos o picos de picado) o polímetro en modo V AC / Hz.',
    typicalRange: '1 V a >50 V AC (CKP inductivo), 0,1–3 V (Knock) o RF 433 MHz (TPMS)',
  },
  'Digital / Bus': {
    headline: 'Señal Digital Cuadrada, PWM y Redes Multiplexadas',
    characteristics:
      'Conmuta entre dos estados discretos (alto/bajo en tensión o corriente 7/14 mA) o transmite tramas codificadas sobre buses LIN, CAN, PSI5 o Ethernet.',
    verification:
      'Osciloscopio para ondas de alta frecuencia, duty cycle PWM o integridad física CAN/LIN; equipo de diagnosis para lectura de tramas.',
    typicalRange: '0–5 V / 0–12 V (Hall/PWM), 7/14 mA (WSS ABS), 500 kbps (CAN)',
  },
};

const FP_BEST_PRACTICES = [
  {
    index: '01.',
    title: 'Micro-sesiones diarias de recuerdo activo (3–5 minutos)',
    body: 'Dividir el estudio en sesiones breves al inicio o final de cada clase de taller mejora la retención a largo plazo frente a estudiar todo la víspera del examen. El modo Repaso SM-2 programa automáticamente los sensores que más cuestan.',
    ra: 'Alineado con RA1 (Identificación de sensores y comunicación con UCE)',
  },
  {
    index: '02.',
    title: 'Regla de la triple asociación: Foto → Oscilograma → DTC',
    body: 'Para diagnosticar de verdad en el taller no basta con memorizar siglas. Practica primero Foto Flash, pasa después al modo Oscilograma para reconocer la forma de onda y remata con Diagnosis DTC para conectar avería con componente.',
    ra: 'Alineado con RA4 (Manejo de osciloscopio y localización guiada de averías)',
  },
  {
    index: '03.',
    title: 'Práctica intercalada entre sistemas (Motor + ADAS + Chasis)',
    body: 'Alternar sensores de gestión motor con sensores ADAS y de seguridad pasiva evita confusiones típicas en vehículos modernos (como confundir sensores inductivos pasivos con sensores Hall/AMR activos de 7/14 mA).',
    ra: 'Alineado con RA1 y RA3 (Arquitecturas multiplexadas y ADAS)',
  },
  {
    index: '04.',
    title: 'Transferencia inmediata del móvil a la maqueta o vehículo real',
    body: 'Tras completar una ronda, localiza dos de los sensores fallados directamente en el vehículo del taller, identifica sus pines en el esquema eléctrico y contrasta la curva real con la ficha del Catálogo.',
    ra: 'Alineado con RA4 y RA5 (Verificación metódica y prevención de riesgos)',
  },
];

export function FpGuideView({ onZoomImage }: FpGuideViewProps) {
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [activeSignal, setActiveSignal] = useState<SignalKind>('Analógica');

  const completedCount = Object.values(checkedSteps).filter(Boolean).length;

  const toggleStep = (id: string) => {
    setCheckedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sensorsForSignal = useMemo(
    () => SENSORS.filter((s) => s.signalKind === activeSignal && s.imgCurve),
    [activeSignal]
  );

  const signalSpec = SIGNAL_SPECS[activeSignal];

  return (
    <div className="space-y-6">
      {/* Studio Dark Intro Header */}
      <section className="bg-[#0B1120] text-white rounded-3xl p-5 sm:p-7 shadow-md shadow-slate-900/10">
        <div className="text-xs font-medium text-slate-400">
          Formación Profesional Automoción · Electromecánica e ICEAV
        </div>
        <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white">
          Láminas visuales y mejores prácticas de taller
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
          Consulta a pantalla completa las láminas de referencia, asocia cada sensor físico con su
          forma de onda y aplica el protocolo previo antes de sustituir piezas.
        </p>
      </section>

      {/* Section 1 (Elevated to Top): Zoomable Workshop Reference Posters */}
      <section className="space-y-3.5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-950">
            Láminas técnicas de referencia
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Toca cualquier lámina para abrirla con zoom 2× y consultarla junto al vehículo.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {WORKSHOP_POSTERS.map((poster) => (
            <button
              key={poster.id}
              type="button"
              onClick={() => onZoomImage(poster.src, poster.title, poster.subtitle)}
              className="text-left bg-white border border-slate-200 rounded-3xl overflow-hidden hover:border-[#1D4ED8] hover:shadow-md hover:shadow-slate-900/5 transition-all group"
            >
              <div className="relative aspect-[16/10] w-full photo-stage border-b border-slate-100 p-3 flex items-center justify-center">
                <SensorImage
                  src={poster.src}
                  alt={poster.title}
                  containerClassName="w-full h-full flex items-center justify-center"
                  className="max-h-full max-w-full object-contain group-hover:scale-[1.03] transition-transform duration-200"
                />
                <span className="absolute top-3 right-3 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-slate-950/75 text-white">
                  <ZoomIn className="w-4 h-4" />
                </span>
              </div>
              <div className="p-4">
                <h3 className="text-sm sm:text-base font-bold text-slate-950 group-hover:text-[#1D4ED8] transition-colors">
                  {poster.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-snug">{poster.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 2: Interactive Electrical Signal Guide with Real Sensor Photos */}
      <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-950">
              Guía visual de señales eléctricas
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Compara cada familia de señales y toca cualquier foto para inspeccionar su oscilograma.
            </p>
          </div>

          <div className="inline-flex p-1 bg-slate-100 rounded-xl self-start">
            {(['Analógica', 'Alterna', 'Digital / Bus'] as SignalKind[]).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setActiveSignal(kind)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeSignal === kind
                    ? 'bg-white text-[#1D4ED8] shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {kind}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 bg-[#F3F5F9] border border-slate-200 rounded-2xl p-4 space-y-3">
            <h3 className="text-base font-bold text-slate-950">{signalSpec.headline}</h3>
            <div className="space-y-2.5 text-xs sm:text-sm">
              <div>
                <div className="font-semibold text-slate-500 text-xs">Características</div>
                <p className="text-slate-800 mt-0.5 leading-relaxed">
                  {signalSpec.characteristics}
                </p>
              </div>
              <div>
                <div className="font-semibold text-slate-500 text-xs">Método de comprobación</div>
                <p className="text-slate-800 mt-0.5 leading-relaxed">{signalSpec.verification}</p>
              </div>
              <div>
                <div className="font-semibold text-slate-500 text-xs">Valores de referencia</div>
                <p className="font-mono text-xs text-[#1D4ED8] font-semibold mt-0.5">
                  {signalSpec.typicalRange}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-2.5">
            <div className="text-xs font-semibold text-slate-500">
              Sensores con señal {activeSignal.toLowerCase()} — toca para abrir una curva disponible
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
              {sensorsForSignal.map((sensor) => (
                <button
                  key={sensor.id}
                  type="button"
                  onClick={() =>
                    onZoomImage(
                      sensor.imgCurve,
                      `${sensor.acronym} — ${sensor.name}`,
                      sensor.curveDesc
                    )
                  }
                  className="min-h-[68px] text-left p-2.5 rounded-2xl border border-slate-200 bg-white hover:border-[#1D4ED8] transition-colors flex items-center gap-3 group"
                >
                  <div className="w-14 h-12 rounded-xl photo-stage border border-slate-100 p-1 shrink-0 flex items-center justify-center">
                    <SensorImage
                      src={sensor.imgSensor}
                      alt={sensor.name}
                      trimEdge
                      containerClassName="w-full h-full flex items-center justify-center"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-xs font-bold text-[#1D4ED8]">
                      {sensor.acronym}
                    </div>
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {sensor.name}{sensor.curveShared ? ' · Curva genérica' : ''}
                    </div>
                  </div>
                  <ZoomIn className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Interactive Pre-Replacement Workshop Checklist */}
      <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-950">
              Protocolo antes de sustituir un sensor
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Lista interactiva de verificación metódica para evitar cambios innecesarios en taller.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
              {completedCount}/{PRE_REPLACEMENT_STEPS.length} verificados
            </span>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={() => setCheckedSteps({})}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar</span>
              </button>
            )}
          </div>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
          {PRE_REPLACEMENT_STEPS.map((item) => {
            const done = Boolean(checkedSteps[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleStep(item.id)}
                className={`w-full text-left p-4 flex items-start gap-3.5 transition-colors ${
                  done ? 'bg-emerald-50/50' : 'bg-white hover:bg-slate-50'
                }`}
              >
                <span className="mt-0.5 shrink-0">
                  {done ? (
                    <CheckSquare className="w-5 h-5 text-[#047857]" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-400">
                      {item.step}
                    </span>
                    <span
                      className={`text-sm font-semibold ${
                        done ? 'text-emerald-950 line-through' : 'text-slate-950'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.detail}</p>
                </div>
              </button>
            );
          })}
        </div>

        {completedCount === PRE_REPLACEMENT_STEPS.length && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center gap-2.5 text-xs sm:text-sm font-medium text-emerald-950">
            <ShieldCheck className="w-5 h-5 text-[#047857] shrink-0" />
            <span>
              Protocolo completo verificado: ya cuentas con evidencia técnica objetiva para emitir diagnóstico.
            </span>
          </div>
        )}
      </section>

      {/* Section 4: Pedagogical Best Practices for FP */}
      <section className="space-y-3.5">
        <div>
          <h2 className="text-lg font-bold text-slate-950">
            Claves pedagógicas para aprender más en FP
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Estrategias basadas en evidencia aplicadas al módulo ICEAV y Electromecánica de Vehículos.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FP_BEST_PRACTICES.map((item) => (
            <article
              key={item.index}
              className="bg-white border border-slate-200 rounded-3xl p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <h3 className="text-base font-bold text-slate-950">
                  <span className="font-mono text-[#1D4ED8] mr-1.5">{item.index}</span>
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.body}</p>
              </div>
              <div className="pt-3 border-t border-slate-100 text-xs font-medium text-slate-500">
                {item.ra}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
