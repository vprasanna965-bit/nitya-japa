import React, { useState } from 'react';
import { Check, CheckCircle2, Flame, Flag, Globe, Palette, Plus, Target, Trash2 } from 'lucide-react';
import { PRESET_MANTRAS, SCRIPT_OPTIONS } from '../utils/mantras.js';
import { MALA_THEMES } from '../utils/themes.js';
import { getLocalDateKey } from '../utils/date.js';

function MantraLimitEditor({ mantra, currentGoal, beadsPerMala, onSave, onCancel }) {
  const isMalaMultiple = currentGoal % beadsPerMala === 0;
  const [goalMode, setGoalMode] = useState(isMalaMultiple ? 'malas' : 'beads');
  const [goalInput, setGoalInput] = useState(
    String(isMalaMultiple ? Math.max(1, currentGoal / beadsPerMala) : currentGoal)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setError('');
    const num = Number(goalInput);
    if (!Number.isInteger(num) || num < 1) {
      setError('Enter a whole number of at least 1.');
      return;
    }
    const beads = goalMode === 'malas' ? num * beadsPerMala : num;
    if (beads < 1 || beads > 108000) {
      setError('Limit must be between 1 and 108,000 beads.');
      return;
    }
    setSaving(true);
    try {
      await onSave(mantra, beads);
      onCancel();
    } catch {
      setError('Could not save limit.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onClick={(e) => e.stopPropagation()}
      className="mt-3 pt-3 space-y-2.5"
      style={{ borderTop: '1px solid var(--border)' }}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setGoalMode('malas');
            setGoalInput(String(Math.max(1, Math.round((Number(goalInput) || beadsPerMala) / beadsPerMala))));
          }}
          className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
          style={{
            background: goalMode === 'malas' ? 'var(--accent)' : 'var(--bg-elevated)',
            color: goalMode === 'malas' ? '#fff' : 'var(--text-muted)',
          }}
        >
          Malas ({beadsPerMala})
        </button>
        <button
          type="button"
          onClick={() => {
            setGoalMode('beads');
            setGoalInput(String((Number(goalInput) || 1) * beadsPerMala));
          }}
          className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
          style={{
            background: goalMode === 'beads' ? 'var(--accent)' : 'var(--bg-elevated)',
            color: goalMode === 'beads' ? '#fff' : 'var(--text-muted)',
          }}
        >
          Beads
        </button>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="number"
          min={1}
          max={goalMode === 'malas' ? Math.floor(108000 / beadsPerMala) : 108000}
          value={goalInput}
          onChange={(e) => setGoalInput(e.target.value)}
          className="w-24 px-2.5 py-1.5 rounded-lg text-xs tabular-nums focus:outline-none"
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            color: 'var(--text)',
          }}
        />
        <span className="text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {goalMode === 'malas'
            ? `= ${((Number(goalInput) || 0) * beadsPerMala).toLocaleString()} beads`
            : 'beads/day'}
        </span>
      </div>

      {error && (
        <p className="text-[11px] font-medium" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      )}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={saving}
          className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white cursor-pointer disabled:opacity-60"
          style={{ background: 'var(--accent)' }}
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
          style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function SankalpaEditor({ mantra, currentGoalEntry, onSave, onCancel }) {
  const [target, setTarget] = useState(
    currentGoalEntry?.sankalpaTarget > 0 ? String(currentGoalEntry.sankalpaTarget) : '11000'
  );
  const [days, setDays] = useState(
    currentGoalEntry?.sankalpaDays > 0 ? String(currentGoalEntry.sankalpaDays) : '40'
  );
  const [startDate, setStartDate] = useState(currentGoalEntry?.sankalpaStartDate || getLocalDateKey());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const presets = [
    { label: '1,008 / 7d', target: 1008, days: 7 },
    { label: '11k / 40d', target: 11000, days: 40 },
    { label: '108k / 108d', target: 108000, days: 108 },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setError('');
    const t = Number(target);
    const d = Number(days);
    if (!Number.isInteger(t) || t < 1 || t > 10000000) {
      setError('Target must be a whole number (1–10,000,000).');
      return;
    }
    if (!Number.isInteger(d) || d < 1 || d > 3650) {
      setError('Days must be between 1 and 3,650.');
      return;
    }
    setSaving(true);
    try {
      await onSave(mantra, {
        sankalpaTarget: t,
        sankalpaDays: d,
        sankalpaStartDate: startDate || getLocalDateKey(),
      });
      onCancel();
    } catch {
      setError('Could not save sankalpa.');
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      await onSave(mantra, {
        sankalpaTarget: 0,
        sankalpaDays: 0,
        sankalpaStartDate: '',
      });
      onCancel();
    } finally {
      setSaving(false);
    }
  };

  const perDay = Number(target) > 0 && Number(days) > 0 ? Math.ceil(Number(target) / Number(days)) : 0;

  return (
    <form
      onSubmit={handleSubmit}
      onClick={(e) => e.stopPropagation()}
      className="mt-3 pt-3 space-y-2.5"
      style={{ borderTop: '1px solid var(--border)' }}
    >
      <div className="text-[11px] font-semibold" style={{ color: 'var(--text)' }}>
        Set Long-Term Sankalpa
      </div>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setTarget(String(p.target));
              setDays(String(p.days));
            }}
            className="px-2 py-1 rounded-full text-[10px] font-semibold cursor-pointer"
            style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-[10px] block mb-0.5" style={{ color: 'var(--text-muted)' }}>Total beads</span>
          <input
            type="number"
            min={1}
            max={10000000}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums focus:outline-none"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text)' }}
          />
        </label>
        <label className="block">
          <span className="text-[10px] block mb-0.5" style={{ color: 'var(--text-muted)' }}>Duration (days)</span>
          <input
            type="number"
            min={1}
            max={3650}
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums focus:outline-none"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text)' }}
          />
        </label>
      </div>
      <label className="block">
        <span className="text-[10px] block mb-0.5" style={{ color: 'var(--text-muted)' }}>Start date</span>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums focus:outline-none"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text)' }}
        />
      </label>
      {perDay > 0 && (
        <div className="text-[11px] tabular-nums" style={{ color: 'var(--gold)' }}>
          Pace: ~{perDay.toLocaleString()} beads/day
        </div>
      )}
      {error && (
        <p className="text-[11px] font-medium" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={saving}
          className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white cursor-pointer disabled:opacity-60"
          style={{ background: 'var(--gold)' }}
        >
          {saving ? 'Saving…' : 'Save Sankalpa'}
        </button>
        {currentGoalEntry?.sankalpaTarget > 0 && (
          <button
            type="button"
            disabled={saving}
            onClick={handleClear}
            className="px-3 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
            style={{ background: 'var(--bg-elevated)', color: 'var(--danger)' }}
          >
            Clear
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
          style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function MantrasView({
  profile,
  getMantraGoal,
  getMantraGoalEntry,
  getTodayMantraCount,
  getMantraLifetimeStats,
  onSelectMantra,
  onAddCustomMantra,
  onRemoveCustomMantra,
  onUpdateMantraGoal,
  onUpdateMantraMeta,
  onUpdateBeadsPerMala,
  onRequireSignIn,
  user,
  script,
  onChangeScript,
  showMeaning,
  onToggleShowMeaning,
  malaTheme,
  onChangeMalaTheme,
}) {
  const [newMantra, setNewMantra] = useState('');
  const [newGoalBeads, setNewGoalBeads] = useState('');
  const [editingLimitMantra, setEditingLimitMantra] = useState(null);
  const [editingSankalpaMantra, setEditingSankalpaMantra] = useState(null);
  const [error, setError] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = newMantra.trim();
    if (!trimmed) {
      setError('Enter a mantra name or phrase.');
      return;
    }
    if (trimmed.length > 120) {
      setError('Keep mantras under 120 characters.');
      return;
    }
    if (profile.customMantras.length >= 20) {
      setError('You can save up to 20 custom mantras.');
      return;
    }
    let initialGoal = null;
    if (newGoalBeads.trim() !== '') {
      const parsed = Number(newGoalBeads);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 108000) {
        setError('Daily limit must be a whole number between 1 and 108,000.');
        return;
      }
      initialGoal = parsed;
    }
    if (!user) {
      onRequireSignIn();
      return;
    }
    await onAddCustomMantra(trimmed, initialGoal);
    setNewMantra('');
    setNewGoalBeads('');
  };

  const openLimitEditor = (e, mantra) => {
    e.stopPropagation();
    if (!user) {
      onRequireSignIn();
      return;
    }
    setEditingSankalpaMantra(null);
    setEditingLimitMantra((prev) => (prev === mantra ? null : mantra));
  };

  const openSankalpaEditor = (e, mantra) => {
    e.stopPropagation();
    if (!user) {
      onRequireSignIn();
      return;
    }
    setEditingLimitMantra(null);
    setEditingSankalpaMantra((prev) => (prev === mantra ? null : mantra));
  };

  const renderMantraProgress = (mantra) => {
    const count = getTodayMantraCount(mantra);
    const goal = getMantraGoal(mantra);
    const pct = goal > 0 ? Math.min(100, Math.round((count / goal) * 100)) : 0;
    const met = count >= goal && count > 0;
    const lifetime = getMantraLifetimeStats ? getMantraLifetimeStats(mantra) : { currentStreak: 0, totalBeads: 0 };
    const goalEntry = getMantraGoalEntry ? getMantraGoalEntry(mantra) : null;
    return { count, goal, pct, met, lifetime, goalEntry };
  };

  return (
    <div className="space-y-5 animate-float-in">
      {/* Appearance & Script Preferences */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div
          className="rounded-2xl p-4 sm:p-5 space-y-3"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Globe className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Script &amp; Meaning
            </h3>
            <button
              type="button"
              onClick={() => onToggleShowMeaning(!showMeaning)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
              style={{
                background: showMeaning ? 'var(--sage-soft)' : 'var(--bg-soft)',
                color: showMeaning ? 'var(--sage)' : 'var(--text-muted)',
              }}
            >
              {showMeaning ? 'Meaning On' : 'Meaning Off'}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SCRIPT_OPTIONS.map((opt) => {
              const active = script === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeScript(opt.id)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    background: active ? 'var(--accent)' : 'var(--bg-soft)',
                    color: active ? '#fff' : 'var(--text)',
                  }}
                >
                  {opt.sample} {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="rounded-2xl p-4 sm:p-5 space-y-3"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            Mala Material Theme
          </h3>
          <div className="flex flex-wrap gap-2">
            {MALA_THEMES.map((t) => {
              const active = malaTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeMalaTheme(t.id)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
                  style={{
                    background: active ? 'var(--accent-soft)' : 'var(--bg-soft)',
                    border: active ? '1px solid var(--accent)' : '1px solid transparent',
                    color: 'var(--text)',
                  }}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ background: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]})` }}
                  />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Beads per Mala cycle */}
        <div
          className="rounded-2xl p-4 sm:p-5"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <h3 className="text-sm font-semibold mb-1">Beads per Mala</h3>
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
            Traditional full mala is 108 beads. Choose a shorter cycle if you prefer.
          </p>
          <div className="flex flex-wrap gap-2">
            {[27, 54, 108].map((count) => {
              const active = profile.beadsPerMala === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => (user ? onUpdateBeadsPerMala(count) : onRequireSignIn())}
                  className="flex-1 min-w-[92px] px-4 py-2.5 rounded-xl text-sm font-semibold tabular-nums cursor-pointer transition-colors"
                  style={{
                    background: active ? 'var(--accent)' : 'var(--bg-soft)',
                    color: active ? '#fff' : 'var(--text)',
                  }}
                >
                  {count} beads
                </button>
              );
            })}
          </div>
        </div>

        {/* Add Custom Mantra */}
        <div
          className="rounded-2xl p-4 sm:p-5"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <h3 className="text-sm font-semibold mb-3">Add Custom Mantra</h3>
          <form onSubmit={handleAdd} className="space-y-2.5">
            <input
              type="text"
              maxLength={120}
              value={newMantra}
              onChange={(e) => setNewMantra(e.target.value)}
              placeholder="e.g., Om Gum Ganapatayei Namaha"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm focus:outline-none"
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
              }}
            />
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="number"
                min={1}
                max={108000}
                value={newGoalBeads}
                onChange={(e) => setNewGoalBeads(e.target.value)}
                placeholder={`Daily limit (default ${profile.dailyGoal})`}
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl text-sm tabular-nums focus:outline-none"
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                style={{ background: 'var(--accent)' }}
              >
                <Plus className="w-4 h-4" />
                Add &amp; Select
              </button>
            </div>
          </form>
          {error && (
            <p className="text-xs mt-2 font-medium" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}

          {profile.customMantras.length > 0 && (
            <div className="mt-4 space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Your Saved Mantras
              </div>
              {profile.customMantras.map((m) => {
                const active = profile.activeMantra === m;
                const { count, goal, pct, met, lifetime, goalEntry } = renderMantraProgress(m);
                const isEditingLimit = editingLimitMantra === m;
                const isEditingSankalpa = editingSankalpaMantra === m;
                return (
                  <div
                    key={m}
                    className="rounded-xl px-3.5 py-3"
                    style={{
                      background: active ? 'var(--accent-soft)' : 'var(--bg-soft)',
                      border: active ? '1px solid var(--accent)' : '1px solid transparent',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => (user ? onSelectMantra(m) : onRequireSignIn())}
                        className="flex-1 min-w-0 text-left text-sm font-medium truncate cursor-pointer flex items-center gap-2"
                      >
                        {active && <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />}
                        <span className="truncate">{m}</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => openLimitEditor(e, m)}
                        className="px-2 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                        style={{ background: 'var(--bg-elevated)', color: 'var(--text)' }}
                      >
                        <Target className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                        {goal}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => openSankalpaEditor(e, m)}
                        title="Set Sankalpa"
                        className="px-2 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                        style={{
                          background: goalEntry?.sankalpaTarget > 0 ? 'var(--sage-soft)' : 'var(--bg-elevated)',
                          color: goalEntry?.sankalpaTarget > 0 ? 'var(--sage)' : 'var(--text-muted)',
                        }}
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => (user ? onRemoveCustomMantra(m) : onRequireSignIn())}
                        aria-label={`Remove ${m}`}
                        className="p-1.5 rounded-lg cursor-pointer opacity-70 hover:opacity-100 shrink-0"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      <span className="flex items-center gap-1">
                        {met && <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--sage)' }} />}
                        {count.toLocaleString()} / {goal.toLocaleString()} today
                      </span>
                      <span className="flex items-center gap-2">
                        {lifetime.currentStreak > 0 && (
                          <span className="inline-flex items-center gap-0.5" style={{ color: 'var(--accent)' }}>
                            <Flame className="w-3 h-3" />
                            {lifetime.currentStreak}d
                          </span>
                        )}
                        <span>{pct}%</span>
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-elevated)' }}>
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          background: met ? 'var(--sage)' : 'linear-gradient(90deg, var(--accent), var(--gold))',
                        }}
                      />
                    </div>

                    {isEditingLimit && (
                      <MantraLimitEditor
                        mantra={m}
                        currentGoal={goal}
                        beadsPerMala={profile.beadsPerMala}
                        onSave={onUpdateMantraGoal}
                        onCancel={() => setEditingLimitMantra(null)}
                      />
                    )}
                    {isEditingSankalpa && (
                      <SankalpaEditor
                        mantra={m}
                        currentGoalEntry={goalEntry}
                        onSave={onUpdateMantraMeta}
                        onCancel={() => setEditingSankalpaMantra(null)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Curated Presets */}
      <div
        className="rounded-2xl p-4 sm:p-5"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold">Sacred Presets</h3>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Each mantra keeps its own count, limit, streak &amp; sankalpa
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PRESET_MANTRAS.map((preset) => {
            const active = profile.activeMantra === preset.text;
            const { count, goal, pct, met, lifetime, goalEntry } = renderMantraProgress(preset.text);
            const isEditingLimit = editingLimitMantra === preset.text;
            const isEditingSankalpa = editingSankalpaMantra === preset.text;
            const scriptLine = preset.scripts?.[script] || preset.sanskrit;
            const hasSankalpa = goalEntry?.sankalpaTarget > 0;
            return (
              <div
                key={preset.text}
                onClick={() => (user ? onSelectMantra(preset.text) : onRequireSignIn())}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (user) onSelectMantra(preset.text);
                    else onRequireSignIn();
                  }
                }}
                className="text-left rounded-xl p-4 cursor-pointer transition-all"
                style={{
                  background: active ? 'var(--accent-soft)' : 'var(--bg-soft)',
                  border: active ? '1px solid var(--accent)' : '1px solid transparent',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-serif-display text-lg font-semibold leading-snug">
                      {scriptLine}
                    </div>
                    {script !== 'english' && (
                      <div className="text-sm font-semibold mt-0.5">{preset.text}</div>
                    )}
                  </div>
                  {active && (
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-white"
                      style={{ background: 'var(--accent)' }}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <p className="text-xs mt-1.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {preset.meaning}
                </p>

                {/* Per-mantra streak & lifetime summary */}
                {(lifetime.currentStreak > 0 || lifetime.totalBeads > 0 || hasSankalpa) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {lifetime.currentStreak > 0 && (
                      <span className="inline-flex items-center gap-0.5 font-semibold" style={{ color: 'var(--accent)' }}>
                        <Flame className="w-3 h-3" />
                        {lifetime.currentStreak}d streak
                      </span>
                    )}
                    {lifetime.totalBeads > 0 && (
                      <span>{lifetime.totalBeads.toLocaleString()} total</span>
                    )}
                    {hasSankalpa && (
                      <span className="font-semibold" style={{ color: 'var(--sage)' }}>
                        Sankalpa: {goalEntry.sankalpaTarget.toLocaleString()}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-3 pt-2.5 space-y-1.5" style={{ borderTop: '1px solid var(--border)' }}>
                  <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                    <span className="flex items-center gap-1 font-medium" style={{ color: met ? 'var(--sage)' : 'var(--text)' }}>
                      {met && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {count.toLocaleString()} / {goal.toLocaleString()} today
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => openSankalpaEditor(e, preset.text)}
                        className="px-2 py-1 rounded-full text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                        style={{
                          background: hasSankalpa ? 'var(--sage-soft)' : 'var(--bg-elevated)',
                          color: hasSankalpa ? 'var(--sage)' : 'var(--text-muted)',
                        }}
                        title="Set long-term Sankalpa"
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => openLimitEditor(e, preset.text)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                        style={{ background: 'var(--bg-elevated)', color: 'var(--text)' }}
                      >
                        <Target className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                        Edit limit
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-elevated)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background: met ? 'var(--sage)' : 'linear-gradient(90deg, var(--accent), var(--gold))',
                      }}
                    />
                  </div>
                </div>

                {isEditingLimit && (
                  <MantraLimitEditor
                    mantra={preset.text}
                    currentGoal={goal}
                    beadsPerMala={profile.beadsPerMala}
                    onSave={onUpdateMantraGoal}
                    onCancel={() => setEditingLimitMantra(null)}
                  />
                )}
                {isEditingSankalpa && (
                  <SankalpaEditor
                    mantra={preset.text}
                    currentGoalEntry={goalEntry}
                    onSave={onUpdateMantraMeta}
                    onCancel={() => setEditingSankalpaMantra(null)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
