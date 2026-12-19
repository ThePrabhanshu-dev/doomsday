// Fully synthesized soundtrack and sound effects with the Web Audio API.
// No audio files are downloaded: every drum, sweep and chime is built at runtime.

export type SfxName =
  | 'ui'
  | 'uiBack'
  | 'countdown'
  | 'countdownGo'
  | 'shoot'
  | 'hit'
  | 'kill'
  | 'bigKill'
  | 'hurt'
  | 'ability'
  | 'ready'
  | 'wave'
  | 'waveClear'
  | 'boss'
  | 'summon'
  | 'victory'
  | 'defeat'
  | 'heal'
  | 'unlock';

export type MusicMode = 'menu' | 'battle' | 'boss';

interface SfxParams {
  style?: string;
  heavy?: boolean;
}

interface ToneOptions {
  type?: OscillatorType;
  vol?: number;
  to?: number;
  dest?: AudioNode;
  attack?: number;
}

interface MusicDef {
  bpm: number;
  root: number;
  scale: number[];
  bass: number[];
  arp: number[];
  kick: number[];
  snare: number[];
  hat: number[];
  padEvery: number;
  padVol: number;
}

const SCALE_MINOR = [0, 2, 3, 5, 7, 8, 10, 12, 15];

const MUSIC: Record<MusicMode, MusicDef> = {
  menu: {
    bpm: 80,
    root: 50,
    scale: SCALE_MINOR,
    bass: [0, -1, -1, -1, -1, -1, 4, -1, 0, -1, -1, -1, 5, -1, 3, -1],
    arp: [0, -1, 2, -1, 4, -1, 3, -1, 5, -1, 4, -1, 2, -1, 3, -1],
    kick: [0],
    snare: [],
    hat: [4, 12],
    padEvery: 16,
    padVol: 0.035,
  },
  battle: {
    bpm: 128,
    root: 38,
    scale: SCALE_MINOR,
    bass: [0, 0, 7, 0, 0, 3, 0, 5, 0, 0, 7, 0, 8, 7, 5, 3],
    arp: [0, 2, 4, -1, 5, 4, 2, -1, 3, 5, 7, -1, 6, 5, 4, -1],
    kick: [0, 4, 8, 12],
    snare: [4, 12],
    hat: [2, 6, 10, 14],
    padEvery: 32,
    padVol: 0.03,
  },
  boss: {
    bpm: 146,
    root: 36,
    scale: SCALE_MINOR,
    bass: [0, 0, 0, 7, 0, 0, 3, 5, 0, 0, 0, 7, 8, 7, 5, 4],
    arp: [0, 4, 2, 5, 4, 7, 5, -1, 7, 5, 4, 2, 8, 7, 5, 4],
    kick: [0, 3, 6, 8, 11, 14],
    snare: [4, 12],
    hat: [1, 2, 5, 6, 9, 10, 13, 14],
    padEvery: 32,
    padVol: 0.028,
  },
};

function midiToFreq(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicMode: MusicMode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private nextNoteTime = 0;
  private lastShotAt = 0;
  private lastHitAt = 0;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(muted ? 0 : 0.62, this.ctx.currentTime, 0.02);
      }
    } catch {
      // Audio must never block the UI.
    }
  }

  unlock(): void {
    try {
      const ctx = this.ensure();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => undefined);
      }
    } catch {
      // Audio must never block the UI.
    }
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.62;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.ratio.value = 5;
      master.connect(compressor);
      compressor.connect(ctx.destination);
      const sfx = ctx.createGain();
      sfx.gain.value = 0.7;
      sfx.connect(master);
      const music = ctx.createGain();
      music.gain.value = 0.6;
      music.connect(master);
      this.ctx = ctx;
      this.master = master;
      this.sfxBus = sfx;
      this.musicBus = music;
      const length = Math.floor(ctx.sampleRate * 1);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;
      return ctx;
    } catch {
      return null;
    }
  }

  // ------------------------------------------------------------- primitives

  private tone(freq: number, when: number, dur: number, options: ToneOptions = {}): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const dest = options.dest ?? this.sfxBus;
    if (!dest) return;
    const osc = ctx.createOscillator();
    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(Math.max(20, freq), when);
    if (options.to) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.to), when + dur);
    }
    const gain = ctx.createGain();
    const vol = options.vol ?? 0.2;
    const attack = options.attack ?? 0.008;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(vol, when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(attack + 0.02, dur));
    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.04);
  }

  private noise(
    when: number,
    dur: number,
    vol: number,
    filter: BiquadFilterType,
    freq: number,
    dest?: AudioNode,
    q = 0.9,
  ): void {
    const ctx = this.ctx;
    const buffer = this.noiseBuffer;
    const out = dest ?? this.sfxBus;
    if (!ctx || !buffer || !out) return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter;
    biquad.frequency.value = freq;
    biquad.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(biquad);
    biquad.connect(gain);
    gain.connect(out);
    src.start(when, Math.random() * 0.5);
    src.stop(when + dur + 0.03);
  }

  // ------------------------------------------------------------------- sfx

  playSfx(name: SfxName, params: SfxParams = {}): void {
    try {
      this.playSfxNow(name, params);
    } catch {
      // Audio must never block the UI.
    }
  }

  private playSfxNow(name: SfxName, params: SfxParams = {}): void {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t = ctx.currentTime + 0.008;
    switch (name) {
      case 'ui':
        this.tone(560, t, 0.09, { type: 'triangle', to: 840, vol: 0.16 });
        break;
      case 'uiBack':
        this.tone(460, t, 0.1, { type: 'triangle', to: 280, vol: 0.14 });
        break;
      case 'countdown':
        this.tone(330, t, 0.16, { type: 'square', vol: 0.11 });
        this.tone(660, t, 0.12, { type: 'triangle', vol: 0.08 });
        break;
      case 'countdownGo':
        [440, 554, 659, 880].forEach((f, i) => this.tone(f, t + i * 0.02, 0.42, { type: 'triangle', vol: 0.16 }));
        this.noise(t, 0.3, 0.15, 'highpass', 1800);
        break;
      case 'shoot': {
        if (t - this.lastShotAt < 0.055) return;
        this.lastShotAt = t;
        const style = params.style ?? 'bolt';
        const map: Record<string, [number, number, OscillatorType, number]> = {
          bolt: [720, 1080, 'triangle', 0.1],
          twin: [760, 1140, 'triangle', 0.085],
          shield: [300, 460, 'sawtooth', 0.09],
          web: [520, 760, 'triangle', 0.075],
          fire: [260, 150, 'sawtooth', 0.12],
          ice: [960, 1280, 'sine', 0.1],
          hex: [620, 900, 'triangle', 0.1],
          shot: [560, 860, 'square', 0.06],
          arrow: [1160, 560, 'triangle', 0.09],
          sting: [860, 1160, 'sawtooth', 0.07],
          orb: [200, 140, 'sawtooth', 0.1],
        };
        const [from, to, type, vol] = map[style] ?? map.bolt!;
        this.tone(from, t, 0.11, { type, to, vol });
        if (params.heavy) this.tone(from * 0.5, t, 0.16, { type: 'sawtooth', to: to * 0.4, vol: 0.08 });
        break;
      }
      case 'hit': {
        if (t - this.lastHitAt < 0.045) return;
        this.lastHitAt = t;
        this.noise(t, 0.055, 0.14, 'lowpass', 1900);
        this.tone(params.heavy ? 150 : 190, t, 0.08, { type: 'square', to: 80, vol: 0.1 });
        break;
      }
      case 'kill':
        this.noise(t, 0.26, 0.22, 'lowpass', 1100);
        this.tone(230, t, 0.28, { type: 'sawtooth', to: 60, vol: 0.16 });
        this.tone(92, t + 0.02, 0.34, { type: 'sine', to: 45, vol: 0.24 });
        break;
      case 'bigKill':
        this.noise(t, 0.6, 0.32, 'lowpass', 700);
        this.tone(160, t, 0.7, { type: 'sawtooth', to: 38, vol: 0.2 });
        [220, 277, 330, 440].forEach((f, i) => this.tone(f, t + 0.08 + i * 0.07, 0.6, { type: 'triangle', vol: 0.12 }));
        break;
      case 'hurt':
        this.tone(170, t, 0.28, { type: 'sawtooth', to: 62, vol: 0.22 });
        this.noise(t, 0.12, 0.2, 'bandpass', 700);
        break;
      case 'ability':
        this.tone(190, t, 0.46, { type: 'sawtooth', to: 920, vol: 0.14 });
        this.tone(380, t, 0.46, { type: 'triangle', to: 1500, vol: 0.13 });
        this.noise(t, 0.4, 0.16, 'bandpass', 1400, undefined, 0.7);
        break;
      case 'ready':
        this.tone(880, t, 0.11, { type: 'triangle', vol: 0.1 });
        this.tone(1320, t + 0.09, 0.18, { type: 'triangle', vol: 0.11 });
        break;
      case 'wave':
        [98, 147, 196].forEach((f, i) => this.tone(f, t + i * 0.06, 0.65, { type: 'sawtooth', vol: 0.1 }));
        this.noise(t, 0.5, 0.16, 'lowpass', 500);
        break;
      case 'waveClear':
        [392, 523, 659].forEach((f, i) => this.tone(f, t + i * 0.08, 0.38, { type: 'triangle', vol: 0.14 }));
        break;
      case 'boss':
        this.tone(55, t, 1.5, { type: 'sawtooth', to: 42, vol: 0.24 });
        this.tone(110, t, 1.1, { type: 'square', to: 82, vol: 0.08 });
        this.noise(t, 1.0, 0.25, 'lowpass', 350);
        break;
      case 'summon':
        this.tone(140, t, 0.2, { type: 'square', to: 240, vol: 0.1 });
        break;
      case 'victory':
        [392, 494, 587, 784, 988, 1175].forEach((f, i) => {
          this.tone(f, t + i * 0.12, 0.7, { type: 'triangle', vol: 0.16 });
          this.tone(f / 2, t + i * 0.12, 0.6, { type: 'sine', vol: 0.08 });
        });
        this.noise(t, 0.9, 0.1, 'highpass', 3200);
        break;
      case 'defeat':
        [392, 330, 262, 196, 147].forEach((f, i) => this.tone(f, t + i * 0.16, 0.55, { type: 'sawtooth', vol: 0.12 }));
        this.noise(t, 0.8, 0.16, 'lowpass', 400);
        break;
      case 'heal':
        this.tone(660, t, 0.24, { type: 'sine', to: 990, vol: 0.13 });
        this.tone(990, t + 0.1, 0.22, { type: 'sine', to: 1320, vol: 0.08 });
        break;
      case 'unlock':
        [660, 880, 1320].forEach((f, i) => this.tone(f, t + i * 0.08, 0.35, { type: 'triangle', vol: 0.14 }));
        break;
    }
  }

  // ----------------------------------------------------------------- music

  startMusic(mode: MusicMode): void {
    try {
      if (this.musicMode === mode) return;
      this.stopMusic();
      const ctx = this.ensure();
      if (!ctx) return;
      this.musicMode = mode;
      this.musicStep = 0;
      this.nextNoteTime = ctx.currentTime + 0.08;
      this.scheduleMusic();
      this.musicTimer = window.setInterval(() => {
        try {
          this.scheduleMusic();
        } catch {
          this.stopMusic();
        }
      }, 90);
    } catch {
      this.stopMusic();
    }
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicMode = null;
  }

  private scheduleMusic(): void {
    const ctx = this.ctx;
    const mode = this.musicMode;
    if (!ctx || !mode) return;
    const def = MUSIC[mode];
    const stepDur = 60 / def.bpm / 2;
    if (this.nextNoteTime < ctx.currentTime - 0.4) this.nextNoteTime = ctx.currentTime + 0.05;
    while (this.nextNoteTime < ctx.currentTime + 0.28) {
      this.musicStepAt(mode, def, this.musicStep, this.nextNoteTime, stepDur);
      this.musicStep += 1;
      this.nextNoteTime += stepDur;
    }
  }

  private musicStepAt(mode: MusicMode, def: MusicDef, step: number, when: number, stepDur: number): void {
    const bus = this.musicBus ?? undefined;
    if (!bus) return;
    const s = ((step % 16) + 16) % 16;
    const bar = Math.floor(step / 16);
    const degree = (d: number, octave = 0): number => {
      const len = def.scale.length;
      return def.root + def.scale[((d % len) + len) % len]! + 12 * octave + Math.floor(d / len) * 12;
    };

    // Bass line.
    const bassDeg = def.bass[s] ?? -1;
    if (bassDeg >= 0) {
      const f = midiToFreq(def.root + def.scale[bassDeg % def.scale.length]!);
      this.tone(f, when, stepDur * 1.75, { type: 'sawtooth', vol: mode === 'menu' ? 0.06 : 0.085, dest: bus, attack: 0.012 });
      this.tone(f / 2, when, stepDur * 1.9, { type: 'triangle', vol: 0.11, dest: bus, attack: 0.015 });
    }

    // Drums.
    if (def.kick.includes(s)) {
      this.tone(135, when, 0.2, { type: 'sine', to: 44, vol: 0.3, dest: bus });
    }
    if (def.snare.includes(s)) {
      this.noise(when, 0.14, 0.13, 'bandpass', 1800, bus, 0.8);
      this.tone(185, when, 0.09, { type: 'triangle', to: 120, vol: 0.08, dest: bus });
    }
    if (def.hat.includes(s)) {
      this.noise(when, 0.035, s % 4 === 2 ? 0.06 : 0.035, 'highpass', 6800, bus);
    }

    // Arpeggio and bells.
    const arpDeg = def.arp[s] ?? -1;
    if (arpDeg >= 0) {
      const octave = mode === 'menu' ? 2 : 2;
      const f = midiToFreq(degree(arpDeg, octave));
      this.tone(f, when, stepDur * (mode === 'menu' ? 2.4 : 1.25), {
        type: mode === 'menu' ? 'sine' : 'triangle',
        vol: mode === 'menu' ? 0.095 : 0.075,
        dest: bus,
      });
      if (mode === 'boss' && s % 4 === 0) {
        this.tone(f * 2, when, stepDur * 0.9, { type: 'sawtooth', vol: 0.03, dest: bus });
      }
    }

    // Slow pad chords every bar or two.
    if (step % def.padEvery === 0) {
      const shift = bar % 2 === 0 ? 0 : 5;
      const chord = [0, 2, 4].map((i) => degree((shift + i * 2) % 7, 1));
      const dur = stepDur * def.padEvery * 0.94;
      for (const note of chord) {
        this.tone(midiToFreq(note), when, dur, {
          type: 'triangle',
          vol: def.padVol,
          dest: bus,
          attack: 0.35,
        });
        this.tone(midiToFreq(note) * 1.006, when, dur, {
          type: 'sawtooth',
          vol: def.padVol * 0.28,
          dest: bus,
          attack: 0.5,
        });
      }
    }
  }
}

let shared: AudioEngine | null = null;

export function getAudio(): AudioEngine {
  if (!shared) shared = new AudioEngine();
  return shared;
}
