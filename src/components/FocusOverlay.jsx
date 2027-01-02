import React from 'react';
import { Lock, Plus, Undo2, X } from 'lucide-react';
import { getMalaTheme } from '../utils/themes.js';
import ScrollBeads from './ScrollBeads.jsx';

function formatElapsed(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function FocusOverlay({
  open,
  onClose,
  onTap,
  onUndo,
  onQuickAddMala,
  mantraDisplay,
  showMeaning,
  beadsInMala,
  beadsPerMala,
  todayCount,
  dailyGoal,
  completedMalasToday,
  goalMet,
  pulseKey,
  wakeLockActive,
  malaTheme,
  counterStyle = 'ring',
  sessionSeconds,
  sessionBeads,
}) {
  if (!open) return null;

  const theme = getMalaTheme(malaTheme);
  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((todayCount / dailyGoal) * 100)) : 0;
  const pace = sessionSeconds >= 10 ? Math.round((sessionBeads / sessionSeconds) * 60) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between select-none"
      style={{
        background: '#000000',
        color: '#e6ddd2',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* Top minimal bar */}
      <div className="flex items-center justify-between gap-2 px-4 sm:px-6 pt-4 pb-2 relative z-10">
        <div className="flex items-center gap-2 text-[11px] tabular-nums" style={{ color: '#938376' }}>
          <span className="px-2.5 py-1 rounded-full" style={{ background: '#14110f', border: '1px solid #26201b' }}>
            {formatElapsed(sessionSeconds)}
            {pace > 0 ? ` · ${pace}/min` : ''}
          </span>
          {wakeLockActive && (
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full"
              style={{ background: '#111e15', color: '#6fa67d' }}
            >
              <Lock className="w-3 h-3" />
              Screen awake
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          style={{ background: '#14110f', border: '1px solid #26201b', color: '#e6ddd2' }}
        >
          <X className="w-4 h-4" />
          Exit Focus
        </button>
      </div>

      {counterStyle === 'scroll' ? (
        <div className="flex-1 w-full flex flex-col items-center justify-center px-4 text-center overflow-hidden">
          <div className="max-w-md mb-2 space-y-1">
            <div
              className="font-serif-display text-2xl sm:text-3xl font-semibold leading-snug"
              style={{ color: goalMet ? '#6fa67d' : '#e6ddd2' }}
            >
              {mantraDisplay.primary}
            </div>
            {mantraDisplay.subtitle && (
              <div className="text-xs tracking-wide" style={{ color: '#938376' }}>
                {mantraDisplay.subtitle}
              </div>
            )}
            {showMeaning && mantraDisplay.meaning && (
              <div className="text-xs italic" style={{ color: '#786b60' }}>
                {mantraDisplay.meaning}
              </div>
            )}
          </div>

          <ScrollBeads
            beadsInMala={beadsInMala}
            beadsPerMala={beadsPerMala}
            todayCount={todayCount}
            dailyGoal={dailyGoal}
            onTap={onTap}
            onUndo={onUndo}
            goalMet={goalMet}
            malaTheme={malaTheme}
            forceDark
          />

          <div className="mt-2 w-56 h-1.5 rounded-full overflow-hidden" style={{ background: '#1c1713' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${goalPct}%`,
                background: goalMet ? '#5c916b' : theme.ringProgress,
              }}
            />
          </div>
          <div className="mt-1.5 text-xs tabular-nums" style={{ color: '#786b60' }}>
            {todayCount.toLocaleString()} / {dailyGoal.toLocaleString()} today ({goalPct}%)
          </div>
        </div>
      ) : (
        /* Giant tap-anywhere surface for eyes-closed chanting (Mala Ring mode) */
        <button
          type="button"
          onClick={onTap}
          aria-label="Tap anywhere to count one bead"
          className="flex-1 w-full flex flex-col items-center justify-center px-6 text-center cursor-pointer focus:outline-none relative overflow-hidden"
          style={{ touchAction: 'manipulation' }}
        >
          {pulseKey > 0 && (
            <div
              key={pulseKey}
              className="animate-ripple pointer-events-none absolute w-72 h-72 rounded-full border-2"
              style={{ borderColor: goalMet ? '#5c916b' : theme.beadActive }}
            />
          )}

          <div className="max-w-md mb-6 space-y-1.5">
            <div
              className="font-serif-display text-2xl sm:text-3xl font-semibold leading-snug"
              style={{ color: goalMet ? '#6fa67d' : '#e6ddd2' }}
            >
              {mantraDisplay.primary}
            </div>
            {mantraDisplay.subtitle && (
              <div className="text-xs tracking-wide" style={{ color: '#938376' }}>
                {mantraDisplay.subtitle}
              </div>
            )}
            {showMeaning && mantraDisplay.meaning && (
              <div className="text-xs italic pt-1" style={{ color: '#786b60' }}>
                {mantraDisplay.meaning}
              </div>
            )}
          </div>

          <div
            key={`focus-${beadsInMala}`}
            className="font-serif-display tabular-nums text-[clamp(5.5rem,26vw,10rem)] leading-none font-semibold animate-soft-pulse"
            style={{ color: goalMet ? '#6fa67d' : theme.beadActive }}
          >
            {beadsInMala}
          </div>

          <div className="mt-3 text-sm tabular-nums" style={{ color: '#938376' }}>
            of {beadsPerMala} beads · {completedMalasToday} {completedMalasToday === 1 ? 'mala' : 'malas'}
          </div>

          <div className="mt-6 w-56 h-1.5 rounded-full overflow-hidden" style={{ background: '#1c1713' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${goalPct}%`,
                background: goalMet ? '#5c916b' : theme.ringProgress,
              }}
            />
          </div>
          <div className="mt-2 text-xs tabular-nums" style={{ color: '#786b60' }}>
            {todayCount.toLocaleString()} / {dailyGoal.toLocaleString()} today ({goalPct}%)
          </div>

          <div className="mt-8 text-[11px] uppercase tracking-[0.22em]" style={{ color: '#5c5047' }}>
            Tap anywhere to count
          </div>
        </button>
      )}

      {/* Bottom subtle controls */}
      <div className="flex items-center justify-center gap-3 px-4 pb-6 pt-2 relative z-10">
        <button
          type="button"
          onClick={onUndo}
          disabled={todayCount === 0}
          className="px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-35"
          style={{ background: '#14110f', border: '1px solid #26201b', color: '#e6ddd2' }}
        >
          <Undo2 className="w-3.5 h-3.5" />
          Undo
        </button>
        <button
          type="button"
          onClick={onQuickAddMala}
          className="px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          style={{ background: '#1f140d', border: '1px solid #3a2a1e', color: theme.beadGuru }}
        >
          <Plus className="w-3.5 h-3.5" />
          +1 Mala ({beadsPerMala})
        </button>
      </div>
    </div>
  );
}
