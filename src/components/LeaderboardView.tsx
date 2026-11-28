import { useMemo, useState } from 'react';
import { Award, Flame, LogIn, Play, Trophy, User } from 'lucide-react';
import { SENSORS } from '../data/sensors';
import { useApp } from '../context/AppContext';
import type { AppTab, FpGroup } from '../types';
import { FP_GROUPS } from '../types';

interface LeaderboardViewProps {
  onNavigateTab: (tab: AppTab) => void;
}

export function LeaderboardView({ onNavigateTab }: LeaderboardViewProps) {
  const {
    user,
    profile,
    authBusy,
    leaderboard,
    leaderboardLoading,
    signInWithGoogle,
  } = useApp();

  const [scope, setScope] = useState<'global' | 'my-group' | FpGroup>('global');

  const filteredBoard = useMemo(() => {
    if (scope === 'global') return leaderboard;
    const targetGroup = scope === 'my-group' ? profile?.fpGroup ?? 'EMV1' : scope;
    return leaderboard.filter((entry) => entry.fpGroup === targetGroup);
  }, [leaderboard, profile?.fpGroup, scope]);

  const myIndex = useMemo(
    () => (user ? filteredBoard.findIndex((entry) => entry.uid === user.uid) : -1),
    [filteredBoard, user]
  );

  const myEntry = myIndex >= 0 ? filteredBoard[myIndex] : null;
  const aboveEntry = myIndex > 0 ? filteredBoard[myIndex - 1] : null;

  if (!user) {
    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-6 md:p-10 text-center max-w-xl mx-auto space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center mx-auto">
          <Trophy className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-950">
          Tablero de puntuación en tiempo real
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Conecta tu cuenta de Google para acceder a la clasificación en vivo de tu clase de FP,
          filtrar por ciclo formativo (EMV1, EMV2, AUT1, AUT2, ICEAV) y registrar tus rachas.
        </p>
        <div className="pt-2">
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
            className="min-h-[48px] px-6 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            <span>{authBusy ? 'Conectando...' : 'Entrar con Google'}</span>
          </button>
        </div>
      </section>
    );
  }

  const topThree = filteredBoard.slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Header & Scope Filter */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 md:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-950">
              Ranking en tiempo real
            </h1>
            <p className="text-xs md:text-sm text-slate-600 mt-0.5">
              Actualización automática al finalizar cada ronda de identificación.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setScope('global')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  scope === 'global'
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Global
              </button>
              <button
                type="button"
                onClick={() => setScope('my-group')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  scope === 'my-group'
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Mi grupo ({profile?.fpGroup ?? 'EMV1'})
              </button>
            </div>

            <select
              aria-label="Filtrar por grupo de FP"
              value={scope === 'global' || scope === 'my-group' ? '' : scope}
              onChange={(e) => {
                const v = e.target.value;
                setScope(v ? (v as FpGroup) : 'global');
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="">Otro grupo...</option>
              {FP_GROUPS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Connected Student Position Strip */}
        {myEntry && (
          <div className="bg-[#F6F8FB] border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-lg font-bold text-[#1D4ED8] tabular-nums">
                #{myIndex + 1}
              </span>
              <div>
                <div className="text-sm font-bold text-slate-950">
                  Tu posición · {myEntry.alias}
                </div>
                <div className="text-xs text-slate-600">
                  {aboveEntry
                    ? `A ${(aboveEntry.totalXp - myEntry.totalXp + 1).toLocaleString('es-ES')} XP de superar a ${aboveEntry.alias}`
                    : 'Lideras actualmente esta clasificación'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
              <div>
                <span className="text-slate-500">XP </span>
                <strong className="text-slate-950">{myEntry.totalXp.toLocaleString('es-ES')}</strong>
              </div>
              <div>
                <span className="text-slate-500">Dom. </span>
                <strong className="text-slate-950">{myEntry.masteredCount}/{SENSORS.length}</strong>
              </div>
              <div>
                <span className="text-slate-500">Prec. </span>
                <strong className="text-slate-950">{myEntry.accuracy}%</strong>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Loading / Empty / Board */}
      {leaderboardLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : filteredBoard.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">
            Todavía no hay alumnos registrados en este grupo
          </p>
          <p className="text-xs text-slate-600">
            Completa una ronda de identificación para estrenar el marcador de tu clase.
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('play')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <Play className="w-4 h-4" />
            <span>Jugar ahora</span>
          </button>
        </div>
      ) : (
        <>
          {/* Top 3 Podium Cards */}
          {topThree.length > 0 && (
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {topThree.map((entry, idx) => {
                const isMe = entry.uid === user.uid;
                const rankNumber = idx + 1;
                return (
                  <div
                    key={entry.uid}
                    className={`bg-white rounded-2xl p-4 border flex items-center gap-3.5 ${
                      isMe ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]' : 'border-slate-200'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono font-bold text-sm shrink-0 ${
                        rankNumber === 1
                          ? 'bg-amber-100 text-amber-900'
                          : rankNumber === 2
                            ? 'bg-slate-200 text-slate-800'
                            : 'bg-orange-100 text-orange-900'
                      }`}
                    >
                      #{rankNumber}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-slate-950 truncate">
                          {entry.alias}
                        </span>
                        {rankNumber === 1 && (
                          <Award className="w-4 h-4 text-[#D97706] shrink-0" />
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {entry.fpGroup} · {entry.masteredCount}/{SENSORS.length} dominados
                      </div>
                      <div className="mt-1 font-mono text-sm font-bold text-[#1D4ED8] tabular-nums">
                        {entry.totalXp.toLocaleString('es-ES')} XP
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Full Real-Time Tabular Scoreboard */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4 w-12">#</th>
                    <th className="py-3 px-4">Alumno</th>
                    <th className="py-3 px-4 text-right">Dominados</th>
                    <th className="py-3 px-4 text-right hidden sm:table-cell">Precisión</th>
                    <th className="py-3 px-4 text-right hidden sm:table-cell">Racha</th>
                    <th className="py-3 px-4 text-right">XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredBoard.map((entry, idx) => {
                    const isMe = entry.uid === user.uid;
                    return (
                      <tr
                        key={entry.uid}
                        className={isMe ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'}
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-600 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            {entry.photoURL ? (
                              <img
                                src={entry.photoURL}
                                alt={entry.alias}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-lg object-cover bg-slate-200 shrink-0"
                              />
                            ) : (
                              <span className="w-8 h-8 rounded-lg bg-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                                <User className="w-4 h-4" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-950 truncate">
                                {entry.alias}
                                {isMe && (
                                  <span className="ml-1.5 text-xs font-medium text-[#1D4ED8]">
                                    (Tú)
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500">
                                {entry.fpGroup} · {entry.gamesPlayed} rondas
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums">
                          {entry.masteredCount}/{SENSORS.length}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums hidden sm:table-cell">
                          {entry.accuracy}%
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums hidden sm:table-cell">
                          <span className="inline-flex items-center gap-1 justify-end">
                            <Flame className="w-3.5 h-3.5 text-[#D97706]" />
                            {entry.bestStreak}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-sm font-bold text-[#1D4ED8] tabular-nums">
                          {entry.totalXp.toLocaleString('es-ES')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
