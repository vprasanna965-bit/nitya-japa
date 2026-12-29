import React, { useState } from 'react';
import { Check, CheckCircle2, Plus, Target, Trash2 } from 'lucide-react';
import { PRESET_MANTRAS } from '../utils/mantras.js';

function MantraLimitEditor({
  mantra,
  currentGoal,
  beadsPerMala,
  onSave,
  onCancel,
}) {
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

      <div className="flex flex-wrap gap-1">
        {[1, 2, 3, 5, 10, 16].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setGoalMode('malas');
              setGoalInput(String(m));
            }}
            className="px-2 py-0.5 rounded-md text-[10px] font-medium cursor-pointer tabular-nums"
            style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
          >
            {m}m
          </button>
        ))}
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
          {saving ? 'Saving…' : 'Save Limit'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer"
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
  getTodayMantraCount,
  onSelectMantra,
  onAddCustomMantra,
  onRemoveCustomMantra,
  onUpdateMantraGoal,
  onUpdateBeadsPerMala,
  onRequireSignIn,
  user,
}) {
  const [newMantra, setNewMantra] = useState('');
  const [newGoalBeads, setNewGoalBeads] = useState('');
  const [editingMantra, setEditingMantra] = useState(null);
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
    setEditingMantra((prev) => (prev === mantra ? null : mantra));
  };

  const renderMantraProgress = (mantra) => {
    const count = getTodayMantraCount(mantra);
    const goal = getMantraGoal(mantra);
    const pct = goal > 0 ? Math.min(100, Math.round((count / goal) * 100)) : 0;
    const met = count >= goal && count > 0;
    return { count, goal, pct, met };
  };

  return (
    <div className="space-y-5 animate-float-in">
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
                Add & Select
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
                const { count, goal, pct, met } = renderMantraProgress(m);
                const isEditing = editingMantra === m;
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
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                        style={{ background: 'var(--bg-elevated)', color: 'var(--text)' }}
                      >
                        <Target className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                        {goal}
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
                      <span>{pct}%</span>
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

                    {isEditing && (
                      <MantraLimitEditor
                        mantra={m}
                        currentGoal={goal}
                        beadsPerMala={profile.beadsPerMala}
                        onSave={onUpdateMantraGoal}
                        onCancel={() => setEditingMantra(null)}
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
            Each mantra keeps its own count &amp; daily limit
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PRESET_MANTRAS.map((preset) => {
            const active = profile.activeMantra === preset.text;
            const { count, goal, pct, met } = renderMantraProgress(preset.text);
            const isEditing = editingMantra === preset.text;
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
                      {preset.sanskrit}
                    </div>
                    <div className="text-sm font-semibold mt-0.5">{preset.text}</div>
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

                <div className="mt-3 pt-2.5 space-y-1.5" style={{ borderTop: '1px solid var(--border)' }}>
                  <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                    <span className="flex items-center gap-1 font-medium" style={{ color: met ? 'var(--sage)' : 'var(--text)' }}>
                      {met && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {count.toLocaleString()} / {goal.toLocaleString()} today
                    </span>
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

                {isEditing && (
                  <MantraLimitEditor
                    mantra={preset.text}
                    currentGoal={goal}
                    beadsPerMala={profile.beadsPerMala}
                    onSave={onUpdateMantraGoal}
                    onCancel={() => setEditingMantra(null)}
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
