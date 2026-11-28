import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { FpGroup } from '../types';
import { FP_GROUPS } from '../types';

export function OnboardingModal() {
  const { needsOnboarding, profile, updateProfileInfo, dismissOnboarding } = useApp();
  const [alias, setAlias] = useState<string | null>(null);
  const [group, setGroup] = useState<FpGroup | null>(null);
  const [saving, setSaving] = useState(false);

  if (!needsOnboarding || !profile) return null;

  const currentAlias = alias ?? profile.alias;
  const currentGroup = group ?? profile.fpGroup;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentAlias.trim().length < 2) return;
    setSaving(true);
    try {
      await updateProfileInfo(currentAlias, currentGroup);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Configura tu perfil de FP"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-5">
        <div>
          <div className="text-xs font-semibold text-[#1D4ED8]">Bienvenido a SensorQuiz FP</div>
          <h2 className="text-xl font-bold text-slate-950 mt-1">
            Configura tu ficha de alumno
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Elige el alias y el grupo con los que aparecerás en el ranking en tiempo real de clase.
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="onboard-alias" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Alias de taller
            </label>
            <input
              id="onboard-alias"
              type="text"
              minLength={2}
              maxLength={40}
              required
              value={currentAlias}
              onChange={(e) => setAlias(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F6F8FB] text-sm text-slate-950 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="onboard-group" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Grupo de Formación Profesional
            </label>
            <select
              id="onboard-group"
              value={currentGroup}
              onChange={(e) => setGroup(e.target.value as FpGroup)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-[#F6F8FB] text-sm text-slate-950 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
            >
              {FP_GROUPS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label} — {g.description}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={dismissOnboarding}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Más tarde
            </button>
            <button
              type="submit"
              disabled={saving || currentAlias.trim().length < 2}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{saving ? 'Guardando...' : 'Confirmar perfil'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
