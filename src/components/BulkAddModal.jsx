import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';

export default function BulkAddModal({ open, onClose, mantra, beadsPerMala, onAddCount }) {
  const [customCount, setCustomCount] = useState(String(beadsPerMala));
  const [error, setError] = useState('');

  if (!open) return null;

  const handleQuick = async (amount) => {
    setError('');
    await onAddCount(amount);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const num = Number(customCount);
    if (!Number.isInteger(num) || num < 1 || num > 108000) {
      setError('Enter a whole number between 1 and 108,000.');
      return;
    }
    await onAddCount(num);
    onClose();
  };

  const quickPresets = [
    { label: '+1 Mala', value: beadsPerMala },
    { label: '+2 Malas', value: beadsPerMala * 2 },
    { label: '+5 Malas', value: beadsPerMala * 5 },
    { label: '+27 beads', value: 27 },
    { label: '+54 beads', value: 54 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0, 0, 0, 0.55)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl p-5 space-y-4 animate-float-in"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold">Quick-Add Beads</h3>
            <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Log chanting completed on a physical mala for <strong style={{ color: 'var(--text)' }}>{mantra}</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-full cursor-pointer"
            style={{ background: 'var(--bg-soft)', color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {quickPresets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => handleQuick(p.value)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer tabular-nums"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              {p.label} ({p.value})
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
          <label className="block">
            <span className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--text-muted)' }}>
              Or enter custom beads
            </span>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                max={108000}
                value={customCount}
                onChange={(e) => setCustomCount(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl text-sm tabular-nums focus:outline-none"
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-1 cursor-pointer shrink-0"
                style={{ background: 'var(--accent)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </label>
          {error && (
            <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
