import { useMemo, useState } from 'react';
import {
  Activity,
  Camera,
  ExternalLink,
  LayoutGrid,
  List,
  Play,
  PlayCircle,
  Search,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  SENSORS,
  formatVideoTimestamp,
  getSensorVideoUrl,
} from '../data/sensors';
import { useApp } from '../context/AppContext';
import { BOX_LABELS, isSensorDue, isSensorMastered } from '../lib/spacedRepetition';
import type { Sensor, SensorCategory } from '../types';
import { SENSOR_CATEGORIES } from '../types';
import { SensorImage } from './SensorImage';

interface CatalogViewProps {
  onZoomImage: (src: string, title: string, subtitle?: string) => void;
  onPracticeCategory: (category: SensorCategory) => void;
}

type DetailImageTab = 'sensor' | 'diagram' | 'curve';

type MasteryFilter = 'all' | 'due' | 'progress' | 'mastered';

export function CatalogView({ onZoomImage, onPracticeCategory }: CatalogViewProps) {
  const { masteryMap } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<SensorCategory | 'Todos'>('Todos');
  const [masteryFilter, setMasteryFilter] = useState<MasteryFilter>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [flippedCurves, setFlippedCurves] = useState<Record<number, boolean>>({});
  const [selectedSensor, setSelectedSensor] = useState<Sensor | null>(null);
  const [detailImageTab, setDetailImageTab] = useState<DetailImageTab>('sensor');

  const filteredSensors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SENSORS.filter((s) => {
      if (category !== 'Todos' && s.category !== category) return false;
      const m = masteryMap[s.id];
      if (masteryFilter === 'mastered' && !isSensorMastered(m)) return false;
      if (masteryFilter === 'due' && !isSensorDue(m)) return false;
      if (masteryFilter === 'progress' && (!m || m.box === 0 || m.box >= 4)) return false;

      if (!q) return true;
      const haystack = `${s.name} ${s.acronym} ${s.category} ${s.subsystem} ${s.principle} ${s.dtcs.join(' ')} ${s.diagnosis}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [category, masteryFilter, masteryMap, search]);

  const openSensorDetail = (sensor: Sensor, initialTab: 'sensor' | 'curve' = 'sensor') => {
    setSelectedSensor(sensor);
    setDetailImageTab(initialTab);
  };

  const toggleCardCurve = (sensorId: number) => {
    setFlippedCurves((prev) => ({ ...prev, [sensorId]: !prev[sensorId] }));
  };

  const detailImages = selectedSensor ? [
    { tab: 'sensor' as const, src: selectedSensor.imgSensor, label: 'Componente' },
    { tab: 'diagram' as const, src: selectedSensor.imgDiagram, label: 'Esquema' },
    { tab: 'curve' as const, src: selectedSensor.imgCurve, label: 'Curva' },
  ].filter((image) => image.src) : [];
  const detailImage = detailImages.find((image) => image.tab === detailImageTab);
  const openDetailImage = () => {
    if (!selectedSensor || !detailImage?.src) return;
    onZoomImage(
      detailImage.src,
      `${selectedSensor.acronym} — ${detailImage.label}`,
      detailImage.tab === 'curve'
        ? selectedSensor.curveDesc
        : selectedSensor.name
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Search */}
      <section className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-950">
              Galería técnica de sensores
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {SENSORS.length} componentes reales — toca cualquier fotografía para abrir la ficha completa o cambia a su curva.
            </p>
          </div>

          {/* Search + Layout Toggle */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar CKP, MAP, P0335, Hall..."
                className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-xl border border-slate-200 bg-[#F3F5F9] text-sm text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:bg-white transition-colors"
              />
            </div>

            <div className="flex items-center p-1 bg-slate-100 rounded-xl shrink-0">
              <button
                type="button"
                aria-label="Vista galería"
                onClick={() => setViewMode('cards')}
                className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors ${
                  viewMode === 'cards' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Vista lista"
                onClick={() => setViewMode('list')}
                className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors ${
                  viewMode === 'list' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category & Mastery Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(['Todos', ...SENSOR_CATEGORIES] as const).map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0B1120] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'due', label: 'Repaso' },
                { id: 'progress', label: 'En curso' },
                { id: 'mastered', label: 'Dominados' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMasteryFilter(opt.id)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  masteryFilter === opt.id
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Results Count */}
      <div className="flex items-center justify-between px-1 text-xs text-slate-500">
        <span className="font-mono tabular-nums">
          Mostrando {filteredSensors.length} de {SENSORS.length} sensores
        </span>
        {category !== 'Todos' && (
          <button
            type="button"
            onClick={() => onPracticeCategory(category)}
            className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Practicar {category}</span>
          </button>
        )}
      </div>

      {/* Empty State */}
      {filteredSensors.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">
            No se encontraron sensores con estos filtros
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('Todos');
              setMasteryFilter('all');
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B1120] text-white text-xs font-semibold"
          >
            Restablecer filtros
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        /* Photo-First Gallery Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredSensors.map((sensor) => {
            const mastery = masteryMap[sensor.id];
            const box = mastery?.box ?? 0;
            const showingCurve = Boolean(flippedCurves[sensor.id]);
            return (
              <article
                key={sensor.id}
                className="bg-white border border-slate-200 rounded-3xl overflow-hidden hover:border-[#1D4ED8] hover:shadow-md hover:shadow-slate-900/5 transition-all flex flex-col group"
              >
                {/* Dominant Edge-to-Edge Studio Photo Frame */}
                <div className="relative aspect-[4/3] w-full photo-stage border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => openSensorDetail(sensor, showingCurve ? 'curve' : 'sensor')}
                    aria-label={`Ver ficha de ${sensor.name}`}
                    className="w-full h-full px-4 pt-3 pb-12 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1D4ED8]"
                  >
                    <SensorImage
                      src={showingCurve ? sensor.imgCurve : sensor.imgSensor}
                      alt={showingCurve ? `Curva ${sensor.name}` : sensor.name}
                      trimEdge={!showingCurve}
                      containerClassName="w-full h-full flex items-center justify-center"
                      className="max-h-full max-w-full object-contain group-hover:scale-[1.04] transition-transform duration-200"
                    />
                  </button>

                  {sensor.imgCurve && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCardCurve(sensor.id);
                      }}
                      aria-label={showingCurve ? 'Ver componente' : 'Ver curva'}
                      className="absolute bottom-3 right-3 min-h-[36px] px-2.5 py-1 rounded-xl bg-white/95 border border-slate-200 text-slate-800 text-[11px] font-semibold shadow-xs hover:border-[#1D4ED8] hover:text-[#1D4ED8] inline-flex items-center gap-1.5 backdrop-blur-xs transition-colors"
                    >
                      {showingCurve ? (
                        <>
                          <Camera className="w-3.5 h-3.5" />
                          <span>Ver componente</span>
                        </>
                      ) : (
                        <>
                          <Activity className="w-3.5 h-3.5" />
                          <span>Ver curva</span>
                        </>
                      )}
                    </button>
                  )}

                  {/* Quick Zoom Trigger */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onZoomImage(
                        showingCurve ? sensor.imgCurve : sensor.imgSensor,
                        `${sensor.acronym} — ${sensor.name}`,
                        showingCurve ? sensor.curveDesc : sensor.location
                      );
                    }}
                    aria-label={`Ampliar imagen de ${sensor.name}`}
                    className="absolute top-3 right-3 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-slate-950/70 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-slate-950 transition-all"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>

                {/* Minimal Clean Caption Below Photo */}
                <button
                  type="button"
                  onClick={() => openSensorDetail(sensor, showingCurve ? 'curve' : 'sensor')}
                  className="text-left p-4 flex-1 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-[#1D4ED8]">
                        #{String(sensor.id).padStart(2, '0')} · {sensor.acronym}
                      </span>
                      <span className="truncate">
                        {sensor.category} · {sensor.signalKind}
                      </span>
                    </div>

                    <h3 className="mt-1 text-base font-bold text-slate-950 group-hover:text-[#1D4ED8] transition-colors leading-snug">
                      {sensor.name}
                    </h3>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono text-slate-400 tabular-nums">
                        {sensor.dtcs.slice(0, 2).join(' · ')}
                      </span>
                      <span
                        className={`font-medium ${
                          box >= 4
                            ? 'text-[#047857]'
                            : box >= 2
                              ? 'text-[#1D4ED8]'
                              : 'text-slate-500'
                        }`}
                      >
                        {BOX_LABELS[box]} ({box}/5)
                      </span>
                    </div>
                    <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          box >= 4 ? 'bg-[#047857]' : 'bg-[#1D4ED8]'
                        }`}
                        style={{ width: `${Math.max(4, Math.round((box / 5) * 100))}%` }}
                      />
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        /* Photo-Enhanced List View */
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden divide-y divide-slate-100">
          {filteredSensors.map((sensor) => {
            const box = masteryMap[sensor.id]?.box ?? 0;
            return (
              <button
                key={sensor.id}
                type="button"
                onClick={() => openSensorDetail(sensor)}
                className="w-full min-h-[80px] px-4 py-3 text-left flex items-center gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="w-20 h-16 rounded-2xl photo-stage border border-slate-200 p-1.5 shrink-0 flex items-center justify-center">
                  <SensorImage
                    src={sensor.imgSensor}
                    alt={sensor.name}
                    trimEdge
                    containerClassName="w-full h-full flex items-center justify-center"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#1D4ED8]">
                      {sensor.acronym}
                    </span>
                    <span className="text-sm font-semibold text-slate-950 truncate">
                      {sensor.name}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 truncate mt-0.5">
                    {sensor.category} · {sensor.signalKind} · {sensor.dtcs.join(', ')}
                  </div>
                </div>
                <div className="text-right shrink-0 font-mono text-xs text-slate-600 tabular-nums">
                  Caja {box}/5
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail Bottom Sheet (Mobile) / Modal (Desktop) with Giant Studio Photo Stage */}
      {selectedSensor && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1120]/70 backdrop-blur-sm flex items-end md:items-center justify-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedSensor.name}
          onClick={() => setSelectedSensor(null)}
        >
          <div
            className="w-full md:max-w-3xl bg-white rounded-t-3xl md:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="md:hidden pt-2.5 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs text-slate-500 font-mono">
                  #{String(selectedSensor.id).padStart(2, '0')} · {selectedSensor.acronym} ·{' '}
                  {selectedSensor.category}
                </div>
                <h2 className="text-lg md:text-xl font-bold text-slate-950 mt-0.5 leading-snug">
                  {selectedSensor.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSensor(null)}
                aria-label="Cerrar ficha"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div role="group" aria-label="Imagen de la ficha" className="flex flex-wrap p-1 bg-slate-100 rounded-xl">
                    {detailImages.map((image) => (
                      <button
                        key={image.tab}
                        type="button"
                        aria-pressed={detailImageTab === image.tab}
                        onClick={() => setDetailImageTab(image.tab)}
                        className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold ${
                          detailImageTab === image.tab
                            ? 'bg-white text-slate-950 shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        {image.label}
                      </button>
                    ))}
                  </div>

                  {detailImage?.src && (
                    <button
                      type="button"
                      onClick={openDetailImage}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800"
                    >
                      <ZoomIn className="w-4 h-4" />
                      Ampliar
                    </button>
                  )}
                </div>

                {detailImage?.src && (
                  <button
                    type="button"
                    onClick={openDetailImage}
                    aria-label={`Ampliar ${detailImage.label.toLowerCase()} de ${selectedSensor.name}`}
                    className="w-full h-64 sm:h-80 md:h-[360px] rounded-2xl photo-stage border border-slate-200 p-2 sm:p-4 cursor-zoom-in"
                  >
                    <SensorImage
                      src={detailImage.src}
                      alt={`${detailImage.label} de ${selectedSensor.name}`}
                      priority
                      containerClassName="w-full h-full flex items-center justify-center"
                      className="max-h-full max-w-full object-contain"
                    />
                  </button>
                )}
                {detailImageTab === 'sensor' && selectedSensor.photoSource && (
                  <a
                    href={selectedSensor.photoSource.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 text-xs text-slate-700 underline underline-offset-2 hover:text-blue-700"
                  >
                    {selectedSensor.photoSource.label}
                    <ExternalLink aria-hidden="true" className="size-3" />
                  </a>
                )}
                {detailImageTab === 'curve' && selectedSensor.curveShared && (
                  <p className="text-xs text-slate-600">Curva genérica de un termistor NTC. Consulta los valores del sensor del vehículo.</p>
                )}
                {!selectedSensor.imgCurve && (
                  <p className="text-xs text-slate-600">Curva específica pendiente de incorporar.</p>
                )}
              </div>

              {/* Technical Specs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-500">Principio físico</div>
                  <p className="text-slate-900 leading-relaxed">{selectedSensor.principle}</p>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-500">Ubicación habitual</div>
                  <p className="text-slate-900 leading-relaxed">{selectedSensor.location}</p>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-500">Función técnica</div>
                  <p className="text-slate-900 leading-relaxed">{selectedSensor.functionDesc}</p>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-500">
                    Señal eléctrica ({selectedSensor.signalKind})
                  </div>
                  <p className="text-slate-900 leading-relaxed">{selectedSensor.protocol}</p>
                </div>
              </div>

              <div className="bg-[#F3F5F9] border border-slate-200 rounded-2xl p-4 space-y-2">
                <div className="text-xs font-semibold text-slate-500">
                  Oscilograma y curva característica
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">{selectedSensor.curveDesc}</p>
              </div>

              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-950">
                    Diagnosis en taller y códigos DTC
                  </span>
                  <span className="font-mono text-xs font-semibold text-red-700">
                    {selectedSensor.dtcs.join(' · ')}
                  </span>
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {selectedSensor.diagnosis}
                </p>
                <p className="text-xs text-amber-950 pt-2 border-t border-amber-200/80 leading-relaxed">
                  <strong>Recomendación práctica:</strong> {selectedSensor.workshopTip}
                </p>
              </div>

              {selectedSensor.videoTimestampSec !== undefined && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">
                      Explicación en vídeo de referencia
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Salta directamente al minuto{' '}
                      <span className="font-mono font-semibold text-slate-950 tabular-nums">
                        {formatVideoTimestamp(selectedSensor.videoTimestampSec)}
                      </span>{' '}
                      para ver el funcionamiento real de {selectedSensor.acronym}.
                    </p>
                  </div>
                  <a
                    href={getSensorVideoUrl(selectedSensor.videoTimestampSec)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span className="font-mono tabular-nums">
                      Ver en vídeo · {formatVideoTimestamp(selectedSensor.videoTimestampSec)}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </a>
                </div>
              )}
            </div>

            {/* Pinned Sheet Footer Action */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                Nivel SM-2:{' '}
                <strong className="font-mono text-slate-950">
                  Caja {masteryMap[selectedSensor.id]?.box ?? 0}/5
                </strong>
              </div>
              <button
                type="button"
                onClick={() => {
                  const cat = selectedSensor.category;
                  setSelectedSensor(null);
                  onPracticeCategory(cat);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs md:text-sm font-semibold hover:bg-[#1E40AF] inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                <span>Practicar {selectedSensor.category}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
