import React, { useMemo } from 'react';
import { getMalaTheme } from '../utils/themes.js';

export default function MalaRing({
  beadsInMala,
  beadsPerMala,
  todayCount,
  dailyGoal,
  onTap,
  pulseKey,
  goalMet,
  disabled,
  malaTheme = 'classic',
}) {
  const theme = getMalaTheme(malaTheme);

  // Cap visually rendered beads to 108 for crisp geometry if a user picks a larger cycle
  const visualTotal = Math.min(Math.max(beadsPerMala, 9), 108);
  const progressRatio = beadsPerMala > 0 ? (beadsInMala % beadsPerMala) / beadsPerMala : 0;
  const activeBeads =
    beadsInMala > 0 && beadsInMala % beadsPerMala === 0
      ? visualTotal
      : Math.round(progressRatio * visualTotal);

  const radius = 128;
  const center = 156;

  const beads = useMemo(() => {
    const items = [];
    for (let i = 0; i < visualTotal; i += 1) {
      const angle = (i / visualTotal) * Math.PI * 2 - Math.PI / 2;
      const x = center + radius * Math.cos(angle);
      const y = center + radius * Math.sin(angle);
      const isGuru = i === 0;
      const isMarker = visualTotal === 108 && (i === 27 || i === 54 || i === 81);
      items.push({ i, x, y, isGuru, isMarker });
    }
    return items;
  }, [visualTotal]);

  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((todayCount / dailyGoal) * 100)) : 0;

  return (
    <div className="relative flex flex-col items-center justify-center select-none w-full">
      <div className="relative w-[min(84vw,308px)] h-[min(84vw,308px)] sm:w-[356px] sm:h-[356px] lg:w-[404px] lg:h-[404px] flex items-center justify-center">
        {/* Ripple feedback ring */}
        {pulseKey > 0 && (
          <div
            key={pulseKey}
            className="animate-ripple pointer-events-none absolute inset-[5%] rounded-full border-2"
            style={{ borderColor: goalMet ? 'var(--sage)' : theme.beadActive }}
          />
        )}

        {/* SVG Mala Circle */}
        <svg
          viewBox="0 0 312 312"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          {/* Subtle thread */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={theme.beadInactive}
            strokeWidth="1.5"
            strokeDasharray="3 4"
          />

          {/* Progress arc inside beads */}
          <circle
            cx={center}
            cy={center}
            r={radius - 16}
            fill="none"
            stroke="var(--bg-soft)"
            strokeWidth="3.5"
          />
          <circle
            cx={center}
            cy={center}
            r={radius - 16}
            fill="none"
            stroke={goalMet ? 'var(--sage)' : theme.ringProgress}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * (radius - 16)}
            strokeDashoffset={2 * Math.PI * (radius - 16) * (1 - goalPct / 100)}
            transform={`rotate(-90 ${center} ${center})`}
            style={{ transition: 'stroke-dashoffset 0.28s ease-out, stroke 0.3s ease' }}
          />

          {/* Individual Mala Beads */}
          {beads.map(({ i, x, y, isGuru, isMarker }) => {
            const filled = i < activeBeads;
            const beadRadius = isGuru ? 5.6 : isMarker ? 4.2 : 2.9;
            const fill = filled
              ? goalMet
                ? 'var(--sage)'
                : isGuru
                  ? theme.beadGuru
                  : theme.beadActive
              : isGuru
                ? theme.beadGuru
                : theme.beadInactive;

            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={beadRadius}
                fill={fill}
                opacity={filled ? 1 : isGuru ? 0.72 : 0.65}
                style={{ transition: 'fill 0.18s ease, opacity 0.18s ease' }}
              />
            );
          })}
        </svg>

        {/* Central Tactile Tap Button */}
        <button
          type="button"
          onClick={onTap}
          disabled={disabled}
          aria-label="Count one bead"
          className="group relative z-10 flex flex-col items-center justify-center rounded-full w-[66%] h-[66%] cursor-pointer transition-transform duration-100 active:scale-[0.95] focus:outline-none focus-visible:ring-4"
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow)',
            touchAction: 'manipulation',
          }}
        >
          <span
            className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] mb-1"
            style={{ color: goalMet ? 'var(--sage)' : 'var(--text-muted)' }}
          >
            {goalMet ? 'Goal Complete' : 'Current Mala'}
          </span>

          <span
            key={`num-${beadsInMala}`}
            className="font-serif-display tabular-nums text-[clamp(3.25rem,14vw,5.75rem)] leading-none font-semibold animate-soft-pulse"
            style={{ color: 'var(--text)' }}
          >
            {beadsInMala}
          </span>

          <span
            className="text-[11px] sm:text-xs mt-1 tabular-nums font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            of {beadsPerMala} beads
          </span>

          <span
            className="mt-2.5 sm:mt-4 text-[10px] sm:text-[11px] px-3 py-1 rounded-full font-medium transition-colors"
            style={{
              background: 'var(--bg-soft)',
              color: 'var(--text-muted)',
            }}
          >
            <span className="sm:hidden">Tap to count</span>
            <span className="hidden sm:inline">Tap or press Space</span>
          </span>
        </button>
      </div>
    </div>
  );
}
