/**
 * Retro sound effects synthesised with the Web Audio API: no audio files.
 * The context starts on the first user gesture (browsers require it).
 * Volume and mute persist in localStorage.
 */
export type SfxName =
  | 'pickup'
  | 'done'
  | 'coin'
  | 'tip'
  | 'discover'
  | 'unlock'
  | 'call'
  | 'relay'
  | 'full'
  | 'ui'
  | 'buy'
  | 'deny'
  | 'objective'
  | 'record';

const STORE_KEY = 'paseador.audio';

interface AudioSettings {
  volume: number;
  muted: boolean;
}

function loadSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<AudioSettings>;
      return { volume: typeof s.volume === 'number' ? s.volume : 0.5, muted: s.muted === true };
    }
  } catch {
    // Storage unavailable: defaults.
  }
  return { volume: 0.5, muted: false };
}

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private settings = loadSettings();
  private noise: AudioBuffer | null = null;

  /** Call from a user gesture. Safe to call repeatedly. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.applyVolume();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  get muted(): boolean {
    return this.settings.muted;
  }

  get volume(): number {
    return this.settings.volume;
  }

  setMuted(m: boolean): void {
    this.settings.muted = m;
    this.persist();
  }

  setVolume(v: number): void {
    this.settings.volume = Math.max(0, Math.min(1, v));
    this.persist();
  }

  private persist(): void {
    this.applyVolume();
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore: settings just won't stick.
    }
  }

  private applyVolume(): void {
    if (this.master) this.master.gain.value = this.settings.muted ? 0 : this.settings.volume * 0.35;
  }

  private ready(): AudioContext | null {
    if (!this.ctx || !this.master || this.settings.muted || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  /** One enveloped oscillator note. */
  private tone(type: OscillatorType, freq: number, start: number, dur: number, gain = 0.5, slideTo?: number): void {
    const ctx = this.ctx!;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master!);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  play(name: SfxName): void {
    if (!this.ready()) return;
    const sq = (f: number, s: number, d: number, g = 0.3) => this.tone('square', f, s, d, g);
    const tri = (f: number, s: number, d: number, g = 0.5) => this.tone('triangle', f, s, d, g);
    switch (name) {
      case 'pickup':
        sq(523, 0, 0.07, 0.22);
        sq(784, 0.07, 0.1, 0.22);
        break;
      case 'done':
        tri(880, 0, 0.12);
        tri(1319, 0.09, 0.22);
        break;
      case 'coin':
        sq(988, 0, 0.06, 0.2);
        sq(1319, 0.06, 0.22, 0.2);
        break;
      case 'tip':
        sq(1319, 0.3, 0.06, 0.16);
        sq(1760, 0.36, 0.2, 0.16);
        break;
      case 'discover':
        [523, 659, 784, 1047].forEach((f, i) => tri(f, i * 0.09, i === 3 ? 0.35 : 0.1));
        break;
      case 'unlock':
        tri(659, 0, 0.09, 0.4);
        tri(988, 0.09, 0.18, 0.4);
        break;
      case 'relay':
        this.tone('triangle', 1800, 0.08, 0.028, 0.25, 210);
        this.tone('triangle', 1300, 0.21, 0.035, 0.24, 180);
        break;
      case 'call':
        // A two-tone whistle.
        this.tone('sine', 1500, 0, 0.12, 0.35, 2100);
        this.tone('sine', 1700, 0.15, 0.18, 0.35, 2300);
        break;
      case 'full':
        tri(330, 0, 0.1, 0.35);
        tri(262, 0.1, 0.16, 0.35);
        break;
      case 'ui':
        sq(1200, 0, 0.03, 0.12);
        break;
      case 'buy':
        sq(784, 0, 0.05, 0.2);
        sq(1047, 0.05, 0.05, 0.2);
        sq(1568, 0.1, 0.16, 0.2);
        break;
      case 'deny':
        sq(196, 0, 0.08, 0.18);
        break;
      case 'objective':
        [784, 988, 1175, 1568].forEach((f, i) => tri(f, i * 0.07, i === 3 ? 0.3 : 0.08, 0.45));
        break;
      case 'record':
        tri(1047, 0, 0.08, 0.4);
        tri(1047, 0.14, 0.08, 0.4);
        break;
    }
  }

  /** A short "wuf". Pitch varies per dog: big dogs bark low. */
  bark(pitch = 1): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const base = 260 * pitch;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(base * 1.6, t0);
    osc.frequency.exponentialRampToValueAtTime(base, t0 + 0.09);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.14, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    osc.connect(lp).connect(g).connect(this.master!);
    osc.start(t0);
    osc.stop(t0 + 0.14);
    // Breathy noise on top.
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900 * pitch;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.12, t0);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
    n.connect(bp).connect(ng).connect(this.master!);
    n.start(t0);
    n.stop(t0 + 0.1);
  }

  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }
}

export const sfx = new Sfx();
