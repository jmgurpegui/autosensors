import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  LogIn,
  LogOut,
  Save,
  User,
} from 'lucide-react';
import { SENSORS } from '../data/sensors';
import { useApp } from '../context/AppContext';
import {
  computeBadges,
  getRankForXp,
  isSensorMastered,
} from '../lib/spacedRepetition';
import type { FpGroup, QuizMode } from '../types';
import { FP_GROUPS, SENSOR_CATEGORIES } from '../types';

const MODE_LABELS: Record<QuizMode, string> = {
  photo: 'Foto Flash',
  spaced: 'Repaso SM-2',
  curve: 'Oscilograma',
  dtc: 'Diagnosis DTC',
};

export function ProfileView() {
  const {
    user,
    profile,
    authBusy,
    authError,
    masteryMap,
    sessions,
    myStats,
    signInWithGoogle,
    signOutUser,
    updateProfileInfo,
  } = useApp();

  const [aliasInput, setAliasInput] = useState(profile?.alias ?? '');
  const [groupInput, setGroupInput] = useState<FpGroup>(profile?.fpGroup ?? 'EMV1');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (profile) {
      setAliasInput(profile.alias);
      setGroupInput(profile.fpGroup);
    }
  }, [profile]);

  const rank = useMemo(() => getRankForXp(myStats.totalXp), [myStats.totalXp]);
  const badges = useMemo(
    () => computeBadges(SENSORS, masteryMap, myStats.bestStreak, myStats.gamesPlayed),
    [masteryMap, myStats.bestStreak, myStats.gamesPlayed]
  );

  const categoryProgress = useMemo(
    () =>
      SENSOR_CATEGORIES.map((category) => {
        const list = SENSORS.filter((s) => s.category === category);
        const mastered = list.filter((s) => isSensorMastered(masteryMap[s.id])).length;
        return {
          category,
          mastered,
          total: list.length,
          pct: Math.round((mastered / list.length) * 100),
        };
      }),
    [masteryMap]
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || aliasInput.trim().length < 2) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      await updateProfileInfo(aliasInput, groupInput);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const rankProgressPct = rank.nextXp
    ? Math.min(
        100,
        Math.round(((myStats.totalXp - rank.minXp) / (rank.nextXp - rank.minXp)) * 100)
      )
    : 100;

  return (
    <div className="space-y-6">
      {/* Connected Student Identity Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6">
        {!user ? (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <h1 className="text-xl md:text-2xl font-bold text-slate-950">
                Perfil de alumno de FP
              </h1>
              <p className="text-sm text-slate-600 max-w-xl">
                Inicia sesión con Google para personalizar tu alias de taller, elegir tu grupo de FP
                (EMV1, EMV2, AUT1, AUT2, ICEAV) y guardar tu historial en la nube.
              </p>
              {authError && (
                <p className="text-xs font-medium text-[#DC2626] pt-1">{authError}</p>
              )}
            </div>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4" />
              <span>{authBusy ? 'Conectando...' : 'Entrar con Google'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {profile?.photoURL || user.photoURL ? (
                  <img
                    src={profile?.photoURL || user.photoURL || ''}
                    alt={profile?.alias || 'Alumno'}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                    <User className="w-7 h-7" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">
                    Nivel {rank.level} · {rank.title} · Grupo {profile?.fpGroup ?? 'EMV1'}
                  </div>
                  <h1 className="text-xl md:text-2xl font-bold text-slate-950 truncate">
                    {profile?.alias ?? user.displayName ?? 'Alumno FP'}
                  </h1>
                  <div className="text-xs text-slate-500 truncate">{user.email}</div>
                </div>
              </div>

              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signOutUser()}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4" />
                <span>Cerrar sesión</span>
              </button>
            </div>

            {/* Editable Alias & FP Group Form */}
            <form
              onSubmit={(e) => void handleSaveProfile(e)}
              className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-5">
                <label
                  htmlFor="profile-alias"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Alias visible en el ranking (2–40 caracteres)
                </label>
                <input
                  id="profile-alias"
                  type="text"
                  minLength={2}
                  maxLength={40}
                  required
                  value={aliasInput}
                  onChange={(e) => setAliasInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F6F8FB] text-sm text-slate-950 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="profile-group"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Grupo / Ciclo de FP
                </label>
                <select
                  id="profile-group"
                  value={groupInput}
                  onChange={(e) => setGroupInput(e.target.value as FpGroup)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F6F8FB] text-sm text-slate-950 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                >
                  {FP_GROUPS.map((g) => (
                    <option key={g.value} value={g.value}>
                      {g.label} — {g.description}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3 flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving || aliasInput.trim().length < 2}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Guardando...' : 'Guardar'}</span>
                </button>
              </div>

              {savedNotice && (
                <div className="sm:col-span-12 text-xs font-medium text-[#047857] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Perfil actualizado y sincronizado con el ranking en tiempo real.</span>
                </div>
              )}
            </form>
          </div>
        )}
      </section>

      {/* Rank Progress & Category Mastery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Rank Card */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950">Rango técnico</h2>
            <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
              Nivel {rank.level}/5
            </span>
          </div>

          <div>
            <div className="text-xl font-bold text-slate-950">{rank.title}</div>
            <div className="mt-1 flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
              <span>{myStats.totalXp.toLocaleString('es-ES')} XP</span>
              <span>
                {rank.nextXp
                  ? `Próximo rango: ${rank.nextXp.toLocaleString('es-ES')} XP`
                  : 'Rango máximo alcanzado'}
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] rounded-full transition-all duration-300"
                style={{ width: `${rankProgressPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
            <div>
              <div className="font-mono text-lg font-bold text-slate-950 tabular-nums">
                {myStats.masteredCount}/{SENSORS.length}
              </div>
              <div className="text-[11px] text-slate-500">Dominados</div>
            </div>
            <div>
              <div className="font-mono text-lg font-bold text-slate-950 tabular-nums">
                {myStats.accuracy}%
              </div>
              <div className="text-[11px] text-slate-500">Precisión</div>
            </div>
            <div>
              <div className="font-mono text-lg font-bold text-[#D97706] tabular-nums">
                {myStats.bestStreak}
              </div>
              <div className="text-[11px] text-slate-500">Racha máx.</div>
            </div>
          </div>
        </section>

        {/* System Mastery Breakdown */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950">Dominio por sistema del vehículo</h2>
            <span className="text-xs text-slate-500">Caja SM-2 ≥ 4</span>
          </div>
          <div className="space-y-3">
            {categoryProgress.map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{item.category}</span>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {item.mastered}/{item.total} ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#047857] rounded-full transition-all duration-300"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Achievements / Medals */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-950">Insignias de taller</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-2xl p-4 border flex items-start gap-3 ${
                badge.unlocked
                  ? 'bg-white border-emerald-200'
                  : 'bg-[#F6F8FB] border-slate-200 opacity-75'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  badge.unlocked
                    ? 'bg-emerald-50 text-[#047857]'
                    : 'bg-slate-200/80 text-slate-500'
                }`}
              >
                <Award className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-950 truncate">{badge.title}</span>
                  <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums shrink-0">
                    {badge.progressLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 leading-snug">{badge.criteria}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Rounds Log */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-950">Historial reciente de rondas</h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {sessions.length} registradas
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Aún no has completado ninguna ronda. Juega tu primera partida para registrar tu evolución.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F6F8FB] border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 px-4">Modo</th>
                  <th className="py-2.5 px-4">Sistema</th>
                  <th className="py-2.5 px-4 text-right">Aciertos</th>
                  <th className="py-2.5 px-4 text-right hidden sm:table-cell">Racha</th>
                  <th className="py-2.5 px-4 text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.slice(0, 10).map((s, idx) => (
                  <tr key={s.id ?? idx} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {MODE_LABELS[s.mode] ?? s.mode}
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs">{s.categoryFilter}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-800 tabular-nums">
                      {s.correctAnswers}/{s.totalQuestions}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums hidden sm:table-cell">
                      ×{s.maxStreak}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                      +{s.score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
