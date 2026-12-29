import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { PRESET_MANTRAS } from '../utils/mantras.js';

export default function MantrasView({
  profile,
  onSelectMantra,
  onAddCustomMantra,
  onRemoveCustomMantra,
  onUpdateBeadsPerMala,
  onRequireSignIn,
  user,
}) {
  const [newMantra, setNewMantra] = useState('');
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
    if (!user) {
      onRequireSignIn();
      return;
    }
    await onAddCustomMantra(trimmed);
    setNewMantra('');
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
        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            maxLength={120}
            value={newMantra}
            onChange={(e) => setNewMantra(e.target.value)}
            placeholder="e.g., Om Gum Ganapatayei Namaha"
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl text-sm focus:outline-none"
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
        </form>
        {error && (
          <p className="text-xs mt-2 font-medium" style={{ color: 'var(--danger)' }}>
            {error}
          </p>
        )}

        {profile.customMantras.length > 0 && (
          <div className="mt-4 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Your Saved Mantras
            </div>
            {profile.customMantras.map((m) => {
              const active = profile.activeMantra === m;
              return (
                <div
                  key={m}
                  className="flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5"
                  style={{
                    background: active ? 'var(--accent-soft)' : 'var(--bg-soft)',
                    border: active ? '1px solid var(--accent)' : '1px solid transparent',
                  }}
                >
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
                    onClick={() => (user ? onRemoveCustomMantra(m) : onRequireSignIn())}
                    aria-label={`Remove ${m}`}
                    className="p-2 rounded-lg cursor-pointer opacity-70 hover:opacity-100"
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
        <h3 className="text-sm font-semibold mb-3">Sacred Presets</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PRESET_MANTRAS.map((preset) => {
            const active = profile.activeMantra === preset.text;
            return (
              <button
                key={preset.text}
                type="button"
                onClick={() => (user ? onSelectMantra(preset.text) : onRequireSignIn())}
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
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
