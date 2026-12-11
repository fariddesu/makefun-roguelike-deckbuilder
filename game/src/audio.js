// Procedural Web Audio API sound effects for TIDECRAFT (zero external audio files).

export function createSoundEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noiseBurst(duration = 0.16, filterFreq = 650, gainPeak = 0.16, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start(now);
  }

  return {
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playCardSnap() {
      tone(320, 560, 0.09, 'triangle', 0.11);
      noiseBurst(0.05, 1800, 0.05);
    },
    playCannon() {
      tone(135, 42, 0.24, 'sawtooth', 0.2);
      noiseBurst(0.24, 520, 0.22);
    },
    playBlock() {
      tone(420, 290, 0.14, 'square', 0.09);
      tone(640, 520, 0.12, 'triangle', 0.08, 0.03);
    },
    playTideShift(delta) {
      const start = delta > 0 ? 260 : 420;
      const end = delta > 0 ? 520 : 210;
      tone(start, end, 0.24, 'sine', 0.12);
      noiseBurst(0.18, 900, 0.06);
    },
    playEnemyHit() {
      tone(180, 68, 0.18, 'sawtooth', 0.18);
      noiseBurst(0.14, 460, 0.14);
    },
    playTurnBell() {
      tone(587.3, 584, 0.36, 'sine', 0.11);
      tone(880, 876, 0.28, 'triangle', 0.06, 0.02);
    },
    playCoin() {
      tone(880, 1320, 0.12, 'sine', 0.1);
      tone(1320, 1760, 0.14, 'sine', 0.08, 0.06);
    },
    playVictory() {
      tone(392, 392, 0.2, 'triangle', 0.12, 0);
      tone(493.9, 493.9, 0.2, 'triangle', 0.12, 0.14);
      tone(587.3, 587.3, 0.25, 'triangle', 0.14, 0.28);
      tone(784, 784, 0.45, 'triangle', 0.16, 0.42);
    },
  };
}
