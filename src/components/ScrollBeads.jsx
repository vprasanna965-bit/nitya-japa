import React, { useRef, useState, useCallback, useEffect } from 'react';
import { ChevronUp, CircleDot, Rows3 } from 'lucide-react';
import { getMalaTheme } from '../utils/themes.js';

const BEAD_SPACING = 70; // px between bead centers
const BEAD_SIZE = 56; // px base diameter
const HALF_VIEW = 186; // total viewport height = 372px (shows 5 crisp beads + 2 fading)
const SPRING_STIFFNESS = 0.22; // smooth damped glide factor per 16ms frame
const WHEEL_STEP = 58;

const BEAD_PALETTES = {
  classic: {
    light: '#ffb97d',
    mid: '#df722c',
    dark: '#6f2d0d',
    rim: '#ffddba',
    cordA: '#d4a34c',
    cordB: '#8e6520',
    glow: 'rgba(223, 114, 44, 0.45)',
    texture: 'lacquer',
  },
  rudraksha: {
    light: '#c48353',
    mid: '#7d401e',
    dark: '#2a1206',
    rim: '#e2b086',
    cordA: '#c49860',
    cordB: '#6e4c24',
    glow: 'rgba(184, 115, 51, 0.45)',
    texture: 'rudraksha',
  },
  tulsi: {
    light: '#a4caa9',
    mid: '#568061',
    dark: '#1f3626',
    rim: '#d5ead8',
    cordA: '#d1b063',
    cordB: '#856b31',
    glow: 'rgba(91, 130, 102, 0.45)',
    texture: 'wood',
  },
  sandalwood: {
    light: '#f7dba2',
    mid: '#c98e3d',
    dark: '#613c10',
    rim: '#fff0cc',
    cordA: '#e0b36a',
    cordB: '#8c662b',
    glow: 'rgba(212, 154, 69, 0.45)',
    texture: 'wood',
  },
  crystal: {
    light: '#eef6fc',
    mid: '#7ca8ce',
    dark: '#234666',
    rim: '#ffffff',
    cordA: '#c2d4e4',
    cordB: '#677f94',
    glow: 'rgba(125, 169, 209, 0.5)',
    texture: 'crystal',
  },
};

function BeadTexture({ texture, idSuffix, isGuru, isGoalCenter }) {
  if (isGuru) {
    return (
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
        <defs>
          <radialGradient id={`guru-${idSuffix}`} cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#fff4c4" />
            <stop offset="40%" stopColor="#e2b14a" />
            <stop offset="78%" stopColor="#9c6c18" />
            <stop offset="100%" stopColor="#5c3b07" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="49" fill={`url(#guru-${idSuffix})`} />
        {/* Ornamental guru band */}
        <ellipse cx="50" cy="50" rx="46" ry="8" fill="none" stroke="#fff4c4" strokeOpacity="0.45" strokeWidth="1.6" />
        <ellipse cx="50" cy="50" rx="47" ry="4" fill="none" stroke="#613d07" strokeOpacity="0.4" strokeWidth="1.2" />
        <circle cx="34" cy="28" r="11" fill="#ffffff" fillOpacity="0.34" />
      </svg>
    );
  }

  if (texture === 'rudraksha') {
    return (
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
        {/* Carved mukhi grooves radiating from top to bottom cord hole */}
        <path d="M50 4 C32 22, 32 78, 50 96" fill="none" stroke="#240e04" strokeOpacity="0.48" strokeWidth="2.4" />
        <path d="M50 4 C14 26, 14 74, 50 96" fill="none" stroke="#240e04" strokeOpacity="0.4" strokeWidth="2.1" />
        <path d="M50 4 C68 22, 68 78, 50 96" fill="none" stroke="#240e04" strokeOpacity="0.48" strokeWidth="2.4" />
        <path d="M50 4 C86 26, 86 74, 50 96" fill="none" stroke="#240e04" strokeOpacity="0.4" strokeWidth="2.1" />
        <path d="M50 4 L50 96" fill="none" stroke="#1e0b02" strokeOpacity="0.52" strokeWidth="2" />
        {/* Ridge highlights */}
        <path d="M46 10 C35 30, 35 70, 46 90" fill="none" stroke="#e2a878" strokeOpacity="0.22" strokeWidth="1.5" />
        <path d="M56 10 C67 30, 67 70, 56 90" fill="none" stroke="#e2a878" strokeOpacity="0.16" strokeWidth="1.2" />
        <path d="M22 44 Q50 38 78 44" fill="none" stroke="#240e04" strokeOpacity="0.22" strokeWidth="1.4" />
        <path d="M18 58 Q50 64 82 58" fill="none" stroke="#240e04" strokeOpacity="0.22" strokeWidth="1.4" />
        <circle cx="34" cy="27" r="9" fill="#ffffff" fillOpacity={isGoalCenter ? '0.24' : '0.18'} />
      </svg>
    );
  }

  if (texture === 'wood') {
    return (
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
        <path d="M16 32 Q50 22 84 36" fill="none" stroke="#000000" strokeOpacity="0.14" strokeWidth="2" />
        <path d="M8 50 Q50 40 92 52" fill="none" stroke="#000000" strokeOpacity="0.16" strokeWidth="2.2" />
        <path d="M14 68 Q50 60 86 70" fill="none" stroke="#000000" strokeOpacity="0.13" strokeWidth="1.8" />
        <path d="M24 22 Q52 16 76 24" fill="none" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1.5" />
        <ellipse cx="34" cy="27" rx="14" ry="8" transform="rotate(-24 34 27)" fill="#ffffff" fillOpacity="0.28" />
      </svg>
    );
  }

  if (texture === 'crystal') {
    return (
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
        <ellipse cx="33" cy="26" rx="17" ry="10" transform="rotate(-28 33 26)" fill="#ffffff" fillOpacity="0.62" />
        <ellipse cx="64" cy="73" rx="14" ry="6" transform="rotate(-26 64 73)" fill="#d6ecff" fillOpacity="0.34" />
        <circle cx="50" cy="50" r="46" fill="none" stroke="#ffffff" strokeOpacity="0.38" strokeWidth="2" />
        <circle cx="67" cy="30" r="3.2" fill="#ffffff" fillOpacity="0.72" />
      </svg>
    );
  }

  // Classic lacquered saffron bead
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
      <ellipse cx="34" cy="26" rx="15" ry="9" transform="rotate(-24 34 26)" fill="#ffffff" fillOpacity="0.4" />
      <path d="M20 72 Q50 86 80 70" fill="none" stroke="#ffd8b0" strokeOpacity="0.22" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export default function ScrollBeads({
  beadsInMala,
  beadsPerMala,
  todayCount,
  dailyGoal,
  onTap,
  onUndo,
  goalMet,
  disabled,
  malaTheme = 'classic',
  onSwitchToRing,
}) {
  const theme = getMalaTheme(malaTheme);
  const pal = BEAD_PALETTES[malaTheme] || BEAD_PALETTES.classic;

  // Continuous bead position driven by rAF spring physics (so EVERY tap, flick, drag & wheel glides smoothly!)
  const [visualPos, setVisualPos] = useState(todayCount);
  const [isDragging, setIsDragging] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [lastDelta, setLastDelta] = useState(0); // +1 | -1 | 0

  const visualPosRef = useRef(todayCount);
  const targetPosRef = useRef(todayCount);
  const velocityRef = useRef(0);
  const committedCountRef = useRef(todayCount);
  const rafRef = useRef(null);

  const draggingRef = useRef(false);
  const activePointerIdRef = useRef(null);
  const startYRef = useRef(0);
  const lastYRef = useRef(0);
  const lastTimeRef = useRef(0);
  const movedRef = useRef(false);
  const wheelAccumRef = useRef(0);
  const wheelTimerRef = useRef(null);
  const flashTimerRef = useRef(null);
  const onTapRef = useRef(onTap);
  const onUndoRef = useRef(onUndo);
  const disabledRef = useRef(disabled);

  useEffect(() => { onTapRef.current = onTap; }, [onTap]);
  useEffect(() => { onUndoRef.current = onUndo; }, [onUndo]);
  useEffect(() => { disabledRef.current = disabled; }, [disabled]);

  const fireFeedback = useCallback((dir) => {
    setLastDelta(dir);
    setPulseKey((k) => k + 1);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setLastDelta(0), 680);
  }, []);

  const stopAnim = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const startSpringLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = () => {
      if (draggingRef.current) {
        rafRef.current = null;
        return;
      }

      const curr = visualPosRef.current;
      const target = targetPosRef.current;
      const diff = target - curr;

      // Damped spring easing — silky glide with subtle organic settle
      const next = curr + diff * SPRING_STIFFNESS;

      if (Math.abs(diff) < 0.0025) {
        visualPosRef.current = target;
        setVisualPos(target);
        rafRef.current = null;
        return;
      }

      visualPosRef.current = next;
      setVisualPos(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  // Keep strand in sync with external count changes (Spacebar, Undo button, Reset, Mantra switch, +1 Mala)
  useEffect(() => {
    const prev = committedCountRef.current;
    if (todayCount === prev) return;
    committedCountRef.current = todayCount;

    const delta = todayCount - prev;
    if (Math.abs(delta) === 1 && !draggingRef.current) {
      // Smoothly glide 1 bead (e.g. Spacebar or Undo button!)
      targetPosRef.current = todayCount;
      fireFeedback(delta > 0 ? 1 : -1);
      startSpringLoop();
    } else if (!draggingRef.current) {
      // Jump cleanly on mantra switch / bulk add / reset without wild spinning
      stopAnim();
      visualPosRef.current = todayCount;
      targetPosRef.current = todayCount;
      setVisualPos(todayCount);
    }
  }, [todayCount, fireFeedback, startSpringLoop, stopAnim]);

  useEffect(() => {
    return () => {
      stopAnim();
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, [stopAnim]);

  const commitIfCrossed = useCallback(
    (pos) => {
      const snapped = Math.max(0, Math.round(pos));
      while (committedCountRef.current < snapped) {
        if (disabledRef.current) break;
        committedCountRef.current += 1;
        fireFeedback(1);
        if (onTapRef.current) onTapRef.current();
      }
      while (committedCountRef.current > snapped && committedCountRef.current > 0) {
        if (disabledRef.current) break;
        committedCountRef.current -= 1;
        fireFeedback(-1);
        if (onUndoRef.current) onUndoRef.current();
      }
    },
    [fireFeedback]
  );

  const handlePointerDown = (e) => {
    if (disabled || activePointerIdRef.current !== null) return;
    stopAnim();
    activePointerIdRef.current = e.pointerId;
    draggingRef.current = true;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    startYRef.current = e.clientY;
    lastYRef.current = e.clientY;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
    movedRef.current = false;
  };

  const handlePointerMove = (e) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    const now = performance.now();
    const dy = e.clientY - lastYRef.current;
    const dt = Math.max(8, now - lastTimeRef.current);
    lastYRef.current = e.clientY;
    lastTimeRef.current = now;

    if (Math.abs(e.clientY - startYRef.current) > 7) {
      movedRef.current = true;
    }

    // Swiping UP (negative dy) advances the strand (+pos)
    const dBeads = -dy / BEAD_SPACING;
    velocityRef.current = (dBeads / dt) * 16; // bead units per 16ms frame

    let nextPos = visualPosRef.current + dBeads;
    // Soft rubber-band resistance below 0
    if (nextPos < 0) {
      nextPos = Math.max(-0.32, nextPos * 0.35);
    }

    visualPosRef.current = nextPos;
    setVisualPos(nextPos);
    commitIfCrossed(nextPos);
  };

  const finishPointer = (e) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    activePointerIdRef.current = null;
    draggingRef.current = false;
    setIsDragging(false);

    if (!movedRef.current) {
      // Quick tap glides smoothly UP by 1 full bead!
      const nextTarget = committedCountRef.current + 1;
      targetPosRef.current = nextTarget;
      committedCountRef.current = nextTarget;
      fireFeedback(1);
      if (onTapRef.current) onTapRef.current();
      startSpringLoop();
      return;
    }

    // Momentum projection so even a quick gentle flick smoothly glides to the next bead(s)
    const momentum = Math.max(-2.5, Math.min(2.5, velocityRef.current * 5.2));
    const projected = Math.max(0, Math.round(visualPosRef.current + momentum));
    targetPosRef.current = projected;
    commitIfCrossed(projected);
    startSpringLoop();
  };

  const handleWheel = (e) => {
    if (disabled) return;
    e.preventDefault();
    wheelAccumRef.current += e.deltaY;
    while (wheelAccumRef.current >= WHEEL_STEP) {
      wheelAccumRef.current -= WHEEL_STEP;
      const next = Math.max(0, committedCountRef.current + 1);
      targetPosRef.current = next;
      committedCountRef.current = next;
      fireFeedback(1);
      if (onTapRef.current) onTapRef.current();
      startSpringLoop();
    }
    while (wheelAccumRef.current <= -WHEEL_STEP) {
      wheelAccumRef.current += WHEEL_STEP;
      if (committedCountRef.current > 0) {
        const next = committedCountRef.current - 1;
        targetPosRef.current = next;
        committedCountRef.current = next;
        fireFeedback(-1);
        if (onUndoRef.current) onUndoRef.current();
        startSpringLoop();
      } else {
        wheelAccumRef.current = 0;
        break;
      }
    }
    if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    wheelTimerRef.current = setTimeout(() => {
      wheelAccumRef.current = 0;
    }, 180);
  };

  // Render 7 beads centered around Math.floor(visualPos) so scrolling stays infinite at 60fps
  const baseIdx = Math.floor(visualPos);
  const visibleBeads = [-3, -2, -1, 0, 1, 2, 3, 4].map((offset) => baseIdx + offset);
  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((todayCount / dailyGoal) * 100)) : 0;
  const malaPct = beadsPerMala > 0 ? Math.min(1, (beadsInMala % beadsPerMala || (beadsInMala > 0 ? beadsPerMala : 0)) / beadsPerMala) : 0;
  const haloRadius = 38;
  const haloCircumference = 2 * Math.PI * haloRadius;

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center select-none py-1">
      <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 px-1">
        {/* Left: Count Display */}
        <div className="flex flex-col items-end pr-1 sm:pr-2 text-right">
          <span
            className="text-[10px] uppercase tracking-[0.2em] font-semibold mb-1"
            style={{ color: goalMet ? 'var(--sage)' : 'var(--text-muted)' }}
          >
            {goalMet ? 'Goal Met' : 'Current'}
          </span>
          <span
            key={`scroll-num-${beadsInMala}`}
            className="font-serif-display tabular-nums text-[clamp(2.9rem,12vw,4.7rem)] leading-none font-semibold animate-soft-pulse"
            style={{ color: goalMet ? 'var(--sage)' : 'var(--text)' }}
          >
            {beadsInMala}
          </span>
          <span className="text-[11px] tabular-nums mt-1" style={{ color: 'var(--text-muted)' }}>
            of {beadsPerMala} beads
          </span>
          <span
            className="mt-2.5 text-[10px] sm:text-[11px] px-2.5 py-1 rounded-full tabular-nums font-semibold"
            style={{ background: 'var(--bg-soft)', color: 'var(--text-muted)' }}
          >
            {goalPct}% today
          </span>
        </div>

        {/* Center: Smooth Infinite Vertical 5-Bead Strand */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Swipe or scroll up to count one bead"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointer}
          onPointerCancel={finishPointer}
          onWheel={handleWheel}
          className="relative flex items-center justify-center cursor-grab active:cursor-grabbing focus:outline-none"
          style={{
            width: '124px',
            height: `${HALF_VIEW * 2}px`,
            touchAction: 'none',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)',
          }}
        >
          {/* Braided Vertical Silk Cord */}
          <div
            className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[4px] rounded-full pointer-events-none"
            style={{
              background: `repeating-linear-gradient(45deg, ${pal.cordA} 0px, ${pal.cordA} 3px, ${pal.cordB} 3px, ${pal.cordB} 6px)`,
              boxShadow: 'inset 1px 0 1px rgba(255,255,255,0.22), 0 0 6px rgba(0,0,0,0.35)',
              opacity: 0.88,
            }}
          />

          {/* Glowing Horizontal Count Notch Line */}
          <div
            key={`notch-${pulseKey}`}
            className={`absolute left-1 right-1 pointer-events-none ${pulseKey > 0 ? 'animate-notch-glow' : ''}`}
            style={{
              top: '50%',
              height: pulseKey > 0 && lastDelta !== 0 ? '2px' : '1.5px',
              background: `linear-gradient(to right, transparent, ${
                goalMet ? 'var(--sage)' : theme.beadGuru
              } 50%, transparent)`,
              boxShadow: `0 0 16px 2px ${goalMet ? 'rgba(92,145,107,0.55)' : pal.glow}`,
              opacity: pulseKey > 0 ? 1 : 0.45,
            }}
          />

          {/* Ripple Pulse Burst on each bead count */}
          {pulseKey > 0 && (
            <div
              key={`ripple-${pulseKey}`}
              className="absolute left-1/2 top-1/2 rounded-full pointer-events-none animate-bead-ripple"
              style={{
                width: `${BEAD_SIZE + 14}px`,
                height: `${BEAD_SIZE + 14}px`,
                border: `2px solid ${goalMet ? 'var(--sage)' : theme.beadGuru}`,
              }}
            />
          )}

          {/* Subtle Mala Progress Halo around active center bead */}
          <svg
            viewBox="0 0 92 92"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92px] h-[92px] pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="46"
              cy="46"
              r={haloRadius}
              fill="none"
              stroke={theme.beadGuru}
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />
            <circle
              cx="46"
              cy="46"
              r={haloRadius}
              fill="none"
              stroke={goalMet ? 'var(--sage)' : theme.beadGuru}
              strokeOpacity={isDragging ? '0.95' : '0.68'}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray={haloCircumference}
              strokeDashoffset={haloCircumference * (1 - malaPct)}
              transform="rotate(-90 46 46)"
              style={{ transition: 'stroke-dashoffset 0.25s ease-out, stroke-opacity 0.2s ease' }}
            />
          </svg>

          {/* Moving Continuous Beads & Silk Knots */}
          {visibleBeads.map((idx) => {
            if (idx < -1) return null;
            const rel = idx - visualPos; // 0 = perfectly centered on the notch!
            const y = HALF_VIEW + rel * BEAD_SPACING;
            if (y < -60 || y > HALF_VIEW * 2 + 60) return null;

            const dist = Math.abs(rel);
            const scale = Math.max(0.76, 1.08 - dist * 0.14);
            const opacity = Math.max(0, 1 - Math.max(0, dist - 1.75) * 0.6);
            const isCenter = dist < 0.45;
            const isGuru = beadsPerMala > 0 && idx > 0 && idx % beadsPerMala === 0;
            const size = isGuru ? BEAD_SIZE + 5 : BEAD_SIZE;

            return (
              <React.Fragment key={idx}>
                {/* Silk knot sitting on the cord between beads */}
                <div
                  className="absolute left-1/2 rounded-full pointer-events-none"
                  style={{
                    width: '9px',
                    height: '9px',
                    top: `${y - BEAD_SPACING / 2}px`,
                    transform: `translate(-50%, -50%) scale(${Math.max(0.7, scale * 0.92)})`,
                    opacity: opacity * 0.92,
                    background: `radial-gradient(circle at 34% 30%, ${pal.cordA}, ${pal.cordB})`,
                    boxShadow: '0 2px 4px rgba(0,0,0,0.45)',
                  }}
                />

                {/* Tactile 3D Bead */}
                <div
                  className="absolute left-1/2 rounded-full overflow-hidden pointer-events-none"
                  style={{
                    width: `${size}px`,
                    height: `${size}px`,
                    top: `${y}px`,
                    opacity,
                    transform: `translate(-50%, -50%) scale(${scale})`,
                    background: isGuru
                      ? `radial-gradient(circle at 32% 28%, #fff1ba 0%, #e0ab3f 42%, #6d4708 100%)`
                      : goalMet && isCenter
                        ? 'radial-gradient(circle at 32% 28%, #a7dbb4 0%, var(--sage) 48%, #1e3b25 100%)'
                        : `radial-gradient(circle at 32% 28%, ${pal.light} 0%, ${pal.mid} 48%, ${pal.dark} 100%)`,
                    boxShadow: isCenter
                      ? `0 12px 26px rgba(0,0,0,0.45), inset 0 -5px 10px rgba(0,0,0,0.38), 0 0 22px ${
                          isGuru ? 'rgba(224,171,63,0.55)' : goalMet ? 'rgba(92,145,107,0.5)' : pal.glow
                        }`
                      : '0 6px 14px rgba(0,0,0,0.32), inset 0 -4px 8px rgba(0,0,0,0.34)',
                  }}
                >
                  {/* Top & bottom cord-hole depth shadows */}
                  <div
                    className="absolute left-1/2 -translate-x-1/2 top-0 w-3 h-1.5 rounded-b-full"
                    style={{ background: 'rgba(0,0,0,0.45)' }}
                  />
                  <div
                    className="absolute left-1/2 -translate-x-1/2 bottom-0 w-3 h-1.5 rounded-t-full"
                    style={{ background: 'rgba(0,0,0,0.52)' }}
                  />

                  <BeadTexture
                    texture={pal.texture}
                    idSuffix={`${malaTheme}-${Math.abs(idx)}`}
                    isGuru={isGuru}
                    isGoalCenter={goalMet && isCenter}
                  />
                </div>
              </React.Fragment>
            );
          })}

          {/* Floating +1 / -1 Drift Badge */}
          {lastDelta !== 0 && (
            <span
              key={`float-${pulseKey}`}
              className="pointer-events-none absolute right-0 text-sm font-bold tabular-nums animate-plus-one"
              style={{
                top: 'calc(50% - 42px)',
                color: lastDelta > 0 ? (goalMet ? 'var(--sage)' : theme.beadGuru) : 'var(--text-muted)',
                textShadow: '0 2px 8px rgba(0,0,0,0.45)',
              }}
            >
              {lastDelta > 0 ? '+1' : '-1'}
            </span>
          )}
        </div>

        {/* Right: Animated Swipe Up Cue & Quick Ring/Scroll Toggle */}
        <div className="flex flex-col items-start pl-1 sm:pl-2 gap-4">
          <div
            className="flex flex-col items-center gap-0.5 animate-swipe-cue"
            style={{ color: 'var(--text-muted)' }}
          >
            <ChevronUp className="w-4 h-4 -mb-2.5" />
            <ChevronUp className="w-4 h-4" />
            <span className="text-[10px] font-medium mt-1">Swipe up</span>
          </div>

          {onSwitchToRing && (
            <button
              type="button"
              onClick={onSwitchToRing}
              title="Switch to circular Mala Ring"
              className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              style={{
                background: 'var(--bg-soft)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
              }}
            >
              <Rows3 className="w-3 h-3" style={{ color: 'var(--accent)' }} />
              <span>Scroll</span>
              <span style={{ color: 'var(--text-muted)' }}>/</span>
              <CircleDot className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
            </button>
          )}
        </div>
      </div>

      <p className="text-[11px] mt-2 text-center" style={{ color: 'var(--text-muted)' }}>
        Swipe or flick up · Swipe down to undo · Tap also glides
      </p>
    </div>
  );
}
