let audioCtx = null;

export const SOUND_PACKS = [
  { id: 'bowl', label: 'Singing Bowl', desc: 'Warm tap & resonant bowl chime' },
  { id: 'wood', label: 'Wooden Bead', desc: 'Soft hollow knock & warm wood chime' },
  { id: 'bell', label: 'Temple Bell', desc: 'Crisp brass ping & bell resonance' },
  { id: 'click', label: 'Soft Click', desc: 'Minimal tick & gentle subtle tone' },
  { id: 'chime', label: 'Crystal Chime', desc: 'Airy glassy tap & bright shimmer' },
];

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playBeadTap(pack = 'bowl') {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (pack === 'wood') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.04);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
      return;
    }

    if (pack === 'bell') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.08);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    if (pack === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.018);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
      return;
    }

    if (pack === 'chime') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1480, now);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
      return;
    }

    // Default: classic 'bowl'
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch {
    // Audio playback may be restricted by browser policy
  }
}

export function playSingingBowl(isGrand = false, pack = 'bowl') {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    let freqs;
    let duration;
    let baseVol;

    if (pack === 'wood') {
      freqs = isGrand ? [264, 396, 528] : [293, 440];
      duration = isGrand ? 1.4 : 0.9;
      baseVol = isGrand ? 0.09 : 0.07;
    } else if (pack === 'bell') {
      freqs = isGrand ? [784, 1568, 2352] : [880, 1760];
      duration = isGrand ? 2.6 : 1.7;
      baseVol = isGrand ? 0.06 : 0.045;
    } else if (pack === 'click') {
      freqs = isGrand ? [528, 792] : [587];
      duration = isGrand ? 0.65 : 0.35;
      baseVol = 0.05;
    } else if (pack === 'chime') {
      freqs = isGrand ? [1046, 1318, 1568, 2093] : [1046, 1568];
      duration = isGrand ? 2.2 : 1.3;
      baseVol = isGrand ? 0.045 : 0.035;
    } else {
      freqs = isGrand ? [396, 528, 792] : [432, 648];
      duration = isGrand ? 2.4 : 1.5;
      baseVol = isGrand ? 0.08 : 0.06;
    }

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = pack === 'wood' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const peak = baseVol / (idx + 1);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  } catch {
    // Audio playback may be restricted by browser policy
  }
}
