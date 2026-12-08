// Efectos de sonido sintetizados con Web Audio: no hay archivos de audio ni licencias de terceros.
// El navegador solo deja sonar audio tras un gesto del usuario: se desbloquea en la portada.

export type SoundName =
  | 'swing' | 'heavySwing' | 'hit' | 'heavyHit' | 'zombieDie' | 'robotDie' | 'heroHurt' | 'poison' | 'bleed'
  | 'roll' | 'down' | 'revive' | 'roundStart' | 'roundEnd' | 'victory' | 'defeat' | 'select' | 'confirm'
  | 'groan' | 'start';

const STORAGE_KEY = 'aipocalypse-muted';

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private last = new Map<SoundName, number>();
  muted = localStorage.getItem(STORAGE_KEY) === '1';
  volume = 0.5;

  /** Crea o reanuda el contexto de audio. Llamar desde un gesto del usuario. */
  unlock(): void {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
    return this.muted;
  }

  // ── Piezas básicas ──

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, filter: BiquadFilterType, f0: number, f1 = f0, delay = 0): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bq = ctx.createBiquadFilter();
    bq.type = filter;
    bq.frequency.setValueAtTime(f0, t);
    bq.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bq).connect(g).connect(this.master!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  private notes(type: OscillatorType, freqs: number[], step: number, vol: number): void {
    freqs.forEach((f, i) => this.tone(type, f, f * 0.98, step * 1.6, vol, i * step));
  }

  /** Reproduce un efecto. Repeticiones muy seguidas del mismo efecto se ignoran. */
  play(name: SoundName): void {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const gap = name === 'zombieDie' || name === 'robotDie' || name === 'hit' ? 0.05 : 0.03;
    if (now - (this.last.get(name) ?? -1) < gap) return;
    this.last.set(name, now);

    switch (name) {
      case 'swing': this.noise(0.09, 0.12, 'bandpass', 1400, 3200); break;
      case 'heavySwing': this.noise(0.2, 0.18, 'bandpass', 500, 1800); break;
      case 'hit':
        this.tone('square', 190, 70, 0.07, 0.12);
        this.noise(0.05, 0.15, 'lowpass', 2500, 600);
        break;
      case 'heavyHit':
        this.tone('sawtooth', 130, 40, 0.16, 0.18);
        this.noise(0.12, 0.22, 'lowpass', 1800, 300);
        break;
      case 'zombieDie':
        this.tone('sawtooth', 150 + Math.random() * 40, 45, 0.38, 0.14);
        this.noise(0.2, 0.1, 'lowpass', 700, 200);
        break;
      case 'robotDie':
        this.tone('square', 900, 90, 0.22, 0.08);
        this.noise(0.16, 0.12, 'highpass', 3000, 1200);
        break;
      case 'heroHurt': this.tone('square', 320, 110, 0.13, 0.12); break;
      case 'poison': this.tone('sine', 420, 240, 0.25, 0.14); break;
      case 'bleed': this.noise(0.12, 0.16, 'bandpass', 900, 400); break;
      case 'roll': this.noise(0.2, 0.1, 'lowpass', 400, 1400); break;
      case 'down': this.tone('triangle', 420, 70, 0.7, 0.22); break;
      case 'revive': this.notes('triangle', [330, 440, 660], 0.08, 0.16); break;
      case 'roundStart':
        this.notes('square', [220, 220, 330], 0.12, 0.07);
        this.noise(0.25, 0.15, 'lowpass', 300, 80);
        break;
      case 'roundEnd': this.notes('triangle', [523, 659, 784], 0.1, 0.16); break;
      case 'victory': this.notes('triangle', [523, 659, 784, 1046, 784, 1046], 0.12, 0.18); break;
      case 'defeat': this.notes('sawtooth', [330, 262, 196, 131], 0.22, 0.09); break;
      case 'select': this.tone('square', 660, 640, 0.05, 0.06); break;
      case 'confirm': this.notes('square', [660, 990], 0.05, 0.07); break;
      case 'start':
        this.notes('sawtooth', [110, 147, 196], 0.12, 0.08);
        this.noise(0.6, 0.12, 'lowpass', 600, 60);
        break;
      case 'groan': {
        const f = 80 + Math.random() * 40;
        this.tone('sawtooth', f, f * 0.7, 0.7, 0.05);
        break;
      }
    }
  }
}

export const sfx = new Sfx();
