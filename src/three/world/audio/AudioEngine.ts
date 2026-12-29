import { publicAsset, ASSET_DIRS } from '../../../lib/assets';
import type { AudioSettings } from '../worldStore';

/**
 * World audio built on the Web Audio API (no extra dependency).
 *
 * - Nothing plays until `start()` is called from a user gesture, so browser
 *   autoplay rules are respected and there is no unexpected sound.
 * - Ambience (wind, river) and footsteps are synthesised in the browser, so
 *   no licensed recordings are required.
 * - Optional recorded samples are picked up automatically if present:
 *     public/audio/ambience/forest.mp3        (looped ambience bed)
 *     public/audio/dinosaurs/<slug>-call.mp3  (played when an animal roars)
 *   Missing files are simply skipped. See docs/ASSET_PIPELINE.md.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private ambientBus!: GainNode;
  private fxBus!: GainNode;
  private waterGain!: GainNode;
  private windGain!: GainNode;
  private noise!: AudioBuffer;
  private samples = new Map<string, Promise<AudioBuffer | null>>();
  private settings: AudioSettings;

  constructor(settings: AudioSettings) {
    this.settings = settings;
  }

  get started(): boolean {
    return !!this.ctx;
  }

  /** Must be called from a user gesture (click / key / touch). */
  start(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const Ctor: typeof AudioContext | undefined = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.ambientBus = ctx.createGain();
    this.fxBus = ctx.createGain();
    this.ambientBus.connect(this.master);
    this.fxBus.connect(this.master);
    this.master.connect(ctx.destination);
    this.noise = this.makeNoise(ctx, 4);
    this.apply(this.settings);
    this.startWind();
    this.startWater();
    void this.startAmbienceSample();
  }

  apply(settings: AudioSettings): void {
    this.settings = settings;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(settings.muted ? 0 : settings.master, t, 0.08);
    this.ambientBus.gain.setTargetAtTime(settings.ambient, t, 0.08);
    this.fxBus.gain.setTargetAtTime(settings.effects, t, 0.08);
  }

  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    void this.ctx?.resume();
  }

  /** River loudness from the listener's distance to the river centre line. */
  setRiverDistance(d: number): void {
    if (!this.ctx) return;
    const v = Math.max(0, 1 - Math.max(0, d - 6) / 45);
    this.waterGain.gain.setTargetAtTime(v * v * 0.5, this.ctx.currentTime, 0.3);
  }

  footstep(inWater: boolean, sprinting: boolean): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.3;
    const filter = ctx.createBiquadFilter();
    filter.type = inWater ? 'bandpass' : 'lowpass';
    filter.frequency.value = inWater ? 900 + Math.random() * 400 : 380 + Math.random() * 160;
    filter.Q.value = inWater ? 1.2 : 0.7;
    const g = ctx.createGain();
    const peak = (inWater ? 0.35 : 0.5) * (sprinting ? 1.15 : 1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (inWater ? 0.28 : 0.16));
    src.connect(filter).connect(g).connect(this.fxBus);
    src.start(t, Math.random() * 3, 0.35);
  }

  /** Soft two-note chime for discoveries and UI interactions. */
  chime(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [523.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.9);
      o.connect(g).connect(this.fxBus);
      o.start(t + i * 0.09);
      o.stop(t + i * 0.09 + 1);
    });
  }

  /** Plays the species' recorded call if a sample file exists; otherwise silent. */
  async dinosaurCall(slug: string, volume: number): Promise<void> {
    if (!this.ctx || volume <= 0.01) return;
    const buffer = await this.loadSample(publicAsset(`${ASSET_DIRS.audio}/dinosaurs/${slug}-call.mp3`));
    if (!buffer || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const g = this.ctx.createGain();
    g.gain.value = Math.min(1, volume);
    src.connect(g).connect(this.fxBus);
    src.start();
  }

  dispose(): void {
    void this.ctx?.close();
    this.ctx = null;
    this.samples.clear();
  }

  // -------------------------------------------------------------------------
  private makeNoise(ctx: AudioContext, seconds: number): AudioBuffer {
    // Brown-ish noise: softer and more natural than white noise.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    return buffer;
  }

  private loopNoise(): AudioBufferSourceNode {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.start();
    return src;
  }

  private startWind(): void {
    const ctx = this.ctx!;
    const src = this.loopNoise();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.28;
    // Slow gusts modulate loudness and brightness.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.14;
    lfo.connect(lfoGain).connect(this.windGain.gain);
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.045;
    const lfo2Gain = ctx.createGain();
    lfo2Gain.gain.value = 220;
    lfo2.connect(lfo2Gain).connect(filter.frequency);
    lfo.start();
    lfo2.start();
    src.connect(filter).connect(this.windGain).connect(this.ambientBus);
  }

  private startWater(): void {
    const ctx = this.ctx!;
    const src = this.loopNoise();
    src.playbackRate.value = 1.6;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1100;
    band.Q.value = 0.6;
    const high = ctx.createBiquadFilter();
    high.type = 'highshelf';
    high.frequency.value = 3000;
    high.gain.value = -8;
    this.waterGain = ctx.createGain();
    this.waterGain.gain.value = 0;
    src.connect(band).connect(high).connect(this.waterGain).connect(this.ambientBus);
  }

  private async startAmbienceSample(): Promise<void> {
    const buffer = await this.loadSample(publicAsset(`${ASSET_DIRS.audio}/ambience/forest.mp3`));
    if (!buffer || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const g = this.ctx.createGain();
    g.gain.value = 0.6;
    src.connect(g).connect(this.ambientBus);
    src.start();
  }

  private loadSample(url: string): Promise<AudioBuffer | null> {
    let p = this.samples.get(url);
    if (!p) {
      p = fetch(url)
        .then((r) => {
          const type = r.headers.get('content-type') ?? '';
          // The dev server / GitHub Pages may answer unknown paths with HTML.
          if (!r.ok || type.includes('text/html')) return null;
          return r.arrayBuffer().then((b) => (this.ctx ? this.ctx.decodeAudioData(b) : null));
        })
        .catch(() => null);
      this.samples.set(url, p);
    }
    return p;
  }
}
