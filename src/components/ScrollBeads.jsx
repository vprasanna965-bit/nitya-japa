import React, { useRef, useState, useCallback, useEffect } from 'react';
import { ChevronUp, CircleDot, Rows3 } from 'lucide-react';
import { getMalaTheme } from '../utils/themes.js';

const BEAD_SPACING = 66; // px between bead centers on the vertical cord
const BEAD_SIZE = 54; // px diameter of each bead
const VISIBLE_HALF_HEIGHT = 178; // shows ~5 beads cleanly with soft top/bottom fade

// Subtle spherical material palettes matching MALA_THEMES
const BEAD_SHADES = {
  classic: {
    highlight: '#f4a261',
    mid: '#d96b27',
    deep: '#6b2c0d',
    cord: '#c79438',
    knot: '#9d7229',
  },
  rudraksha: {
    highlight: '#b8764b',
    mid: '#7a3f1d',
    deep: '#2f1609',
    cord: '#a87d4b',
    knot: '#785630',
  },
  tulsi: {
    highlight: '#92b69b',
    mid: '#567d61',
    deep: '#223628',
    cord: '#c7a454',
    knot: '#947838',
  },
  sandalwood: {
    highlight: '#f0cc8e',
    mid: '#c68b3c',
    deep: '#684314',
    cord: '#d4a65e',
    knot: '#9b7438',
  },
  crystal: {
    highlight: '#dcecf7',
    mid: '#6b9ac4',
    deep: '#244564',
    cord: '#9db4c8',
    knot: '#6c879e',
  },
};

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
  const shade = BEAD_SHADES[malaTheme] || BEAD_SHADES.classic;

  // Offset tracks continuous drag/scroll displacement in px (negative = moved up = +1)
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const [lastDelta, setLastDelta] = useState(0); // +1 or -1 for subtle badge flash
  const [beadIndex, setBeadIndex] = useState(0); // integer virtual bead offset for smooth infinite strand

  const dragStartYRef = useRef(0);
  const lastYRef = useRef(0);
  const accumRef = useRef(0);
  const movedRef = useRef(false);
  const wheelAccumRef = useRef(0);
  const wheelTimerRef = useRef(null);
  const activePointerIdRef = useRef(null);
  const flashTimerRef = useRef(null);

  const triggerStep = useCallback(
    (direction) => {
      if (disabled) return;
      if (direction > 0) {
        setBeadIndex((prev) => prev + 1);
        setLastDelta(1);
        setFlashKey((k) => k + 1);
        if (onTap) onTap();
      } else if (direction < 0 && todayCount > 0) {
        setBeadIndex((prev) => prev - 1);
        setLastDelta(-1);
        setFlashKey((k) => k + 1);
        if (onUndo) onUndo();
      }
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      flashTimerRef.current = setTimeout(() => setLastDelta(0), 650);
    },
    [disabled, onTap, onUndo, todayCount]
  );

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, []);

  const handlePointerDown = (e) => {
    if (disabled) return;
    if (activePointerIdRef.current !== null) return;
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture issues
    }
    dragStartYRef.current = e.clientY;
    lastYRef.current = e.clientY;
    accumRef.current = 0;
    movedRef.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    const dy = e.clientY - lastYRef.current;
    lastYRef.current = e.clientY;

    if (Math.abs(e.clientY - dragStartYRef.current) > 8) {
      movedRef.current = true;
    }

    accumRef.current += dy;

    // Swiping UP (negative accum) crosses the count line -> +1
    while (accumRef.current <= -BEAD_SPACING) {
      accumRef.current += BEAD_SPACING;
      triggerStep(1);
    }

    // Swiping DOWN (positive accum) rolls back a bead -> -1 (if count > 0)
    while (accumRef.current >= BEAD_SPACING) {
      accumRef.current -= BEAD_SPACING;
      if (todayCount > 0) {
        triggerStep(-1);
      } else {
        accumRef.current = 0;
        break;
      }
    }

    // Gentle resistance when trying to pull down at 0
    const clamped = todayCount === 0 && accumRef.current > 0 ? accumRef.current * 0.25 : accumRef.current;
    setDragOffset(clamped);
  };

  const finishPointer = (e) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    activePointerIdRef.current = null;
    setIsDragging(false);

    if (!movedRef.current) {
      // Quick tap counts +1 just like the circular ring
      triggerStep(1);
    } else if (accumRef.current <= -BEAD_SPACING * 0.42) {
      // Commit partial upward flick cleanly
      triggerStep(1);
    } else if (accumRef.current >= BEAD_SPACING * 0.5 && todayCount > 0) {
      triggerStep(-1);
    }

    accumRef.current = 0;
    setDragOffset(0);
  };

  const handleWheel = (e) => {
    if (disabled) return;
    e.preventDefault();
    wheelAccumRef.current += e.deltaY;
    // Standard scroll down (deltaY > 0) moves strand upward like natural content scroll
    while (wheelAccumRef.current >= 56) {
      wheelAccumRef.current -= 56;
      triggerStep(1);
    }
    while (wheelAccumRef.current <= -56) {
      wheelAccumRef.current += 56;
      if (todayCount > 0) triggerStep(-1);
      else {
        wheelAccumRef.current = 0;
        break;
      }
    }
    if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    wheelTimerRef.current = setTimeout(() => {
      wheelAccumRef.current = 0;
    }, 180);
  };

  // Render 7 beads (5 clearly visible + 2 entering/exiting smoothly through fade mask)
  const slots = [-3, -2, -1, 0, 1, 2, 3];
  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((todayCount / dailyGoal) * 100)) : 0;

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
            className="font-serif-display tabular-nums text-[clamp(2.8rem,12vw,4.5rem)] leading-none font-semibold animate-soft-pulse"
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

        {/* Center: Vertical 5-Bead Scrolling Strand */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Scroll or swipe up to count one bead"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointer}
          onPointerCancel={finishPointer}
          onWheel={handleWheel}
          className="relative flex items-center justify-center cursor-grab active:cursor-grabbing focus:outline-none"
          style={{
            width: '108px',
            height: `${VISIBLE_HALF_HEIGHT * 2}px`,
            touchAction: 'none',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, black 15%, black 85%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 15%, black 85%, transparent 100%)',
          }}
        >
          {/* Vertical Silk Cord */}
          <div
            className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[3px] pointer-events-none"
            style={{
              background: `linear-gradient(to bottom, transparent, ${shade.cord} 12%, ${shade.cord} 88%, transparent)`,
              opacity: 0.72,
            }}
          />

          {/* Subtle Glowing Horizontal Count Notch Line (upper-middle) */}
          <div
            className="absolute left-0 right-0 pointer-events-none transition-all duration-150"
            style={{
              top: 'calc(50% - 33px)',
              height: lastDelta !== 0 ? '2px' : '1px',
              background: `linear-gradient(to right, transparent, ${
                goalMet ? 'var(--sage)' : theme.beadGuru
              }, transparent)`,
              boxShadow:
                lastDelta !== 0
                  ? `0 0 14px 2px ${goalMet ? 'var(--sage)' : theme.beadGuru}`
                  : 'none',
              opacity: lastDelta !== 0 ? 1 : 0.65,
            }}
          />

          {/* Subtle Focus Halo around center bead */}
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
            style={{
              width: `${BEAD_SIZE + 16}px`,
              height: `${BEAD_SIZE + 16}px`,
              border: `1.5px solid ${goalMet ? 'var(--sage)' : theme.beadGuru}`,
              opacity: isDragging ? 0.8 : 0.42,
              boxShadow: isDragging ? `0 0 22px ${goalMet ? 'var(--sage)' : theme.beadGuru}44` : 'none',
              transition: 'opacity 0.2s ease, box-shadow 0.2s ease',
            }}
          />

          {/* Moving Bead Strand */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              transform: `translateY(${dragOffset}px)`,
              transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {slots.map((slot) => {
              const virtualIdx = beadIndex + slot;
              const actualBeadNum = todayCount + slot;
              const isGuru =
                beadsPerMala > 0 &&
                actualBeadNum > 0 &&
                actualBeadNum % beadsPerMala === 0;
              const y = VISIBLE_HALF_HEIGHT + slot * BEAD_SPACING;
              const distFromCenter = Math.abs(slot * BEAD_SPACING + dragOffset);
              const scale = Math.max(0.84, 1 - distFromCenter / 900);
              const isCenter = slot === 0;

              return (
                <React.Fragment key={virtualIdx}>
                  {/* Small silk knot between beads */}
                  <div
                    className="absolute left-1/2 rounded-full"
                    style={{
                      width: '8px',
                      height: '8px',
                      top: `${y - BEAD_SPACING / 2}px`,
                      transform: 'translate(-50%, -50%)',
                      background: `radial-gradient(circle at 35% 35%, ${shade.cord}, ${shade.knot})`,
                      opacity: 0.9,
                    }}
                  />

                  {/* Spherical Tactile Bead */}
                  <div
                    className="absolute left-1/2 rounded-full"
                    style={{
                      width: `${isGuru ? BEAD_SIZE + 4 : BEAD_SIZE}px`,
                      height: `${isGuru ? BEAD_SIZE + 4 : BEAD_SIZE}px`,
                      top: `${y}px`,
                      transform: `translate(-50%, -50%) scale(${scale})`,
                      background: isGuru
                        ? `radial-gradient(circle at 32% 28%, #f8e3a3 0%, ${theme.beadGuru} 42%, #755013 100%)`
                        : goalMet && isCenter
                          ? 'radial-gradient(circle at 32% 28%, #9fd4ac 0%, var(--sage) 45%, #233f2a 100%)'
                          : `radial-gradient(circle at 32% 28%, ${shade.highlight} 0%, ${shade.mid} 46%, ${shade.deep} 100%)`,
                      boxShadow: isCenter
                        ? `0 10px 24px rgba(0,0,0,0.4), inset 0 -4px 10px rgba(0,0,0,0.35), 0 0 18px ${
                            isGuru ? theme.beadGuru : shade.mid
                          }44`
                        : '0 6px 14px rgba(0,0,0,0.28), inset 0 -3px 8px rgba(0,0,0,0.32)',
                    }}
                  >
                    {/* Subtle natural wood / bead specular glint */}
                    <div
                      className="absolute rounded-full"
                      style={{
                        top: '16%',
                        left: '22%',
                        width: '32%',
                        height: '20%',
                        background: 'radial-gradient(circle, rgba(255,255,255,0.42) 0%, transparent 72%)',
                        transform: 'rotate(-24deg)',
                      }}
                    />
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          {/* Brief +1 / -1 Flash Indicator near count line */}
          {lastDelta !== 0 && (
            <span
              key={`delta-${flashKey}`}
              className="pointer-events-none absolute right-0 text-xs font-bold tabular-nums animate-float-in"
              style={{
                top: 'calc(50% - 46px)',
                color: lastDelta > 0 ? (goalMet ? 'var(--sage)' : theme.beadGuru) : 'var(--text-muted)',
              }}
            >
              {lastDelta > 0 ? '+1' : '-1'}
            </span>
          )}
        </div>

        {/* Right: Swipe Up Cue & Quick Ring/Scroll Toggle */}
        <div className="flex flex-col items-start pl-1 sm:pl-2 gap-4">
          <div className="flex flex-col items-center gap-0.5 opacity-70" style={{ color: 'var(--text-muted)' }}>
            <ChevronUp className="w-4 h-4 -mb-2" />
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
        Swipe up to count · Swipe down to undo · Tap also counts
      </p>
    </div>
  );
}
