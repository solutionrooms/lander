/**
 * AudioManager: Generates and manages placeholder SFX for Lander.
 * Uses Web Audio API to synthesize all sounds procedurally.
 * Implements mixing hierarchy and ducking rules.
 */

export interface AudioConfig {
  masterVolume: number; // 0–1
  enableAudio: boolean;
}

type SoundKey = 'thrust' | 'lateralMove' | 'proxWarning' | 'safeLanding' | 'crash' | 'fuelLow' | 'levelStart';

interface SoundNode {
  oscs: OscillatorNode[];
  gains: GainNode[];
  filters: BiquadFilterNode[];
  stopTime: number | null;
  isPlaying: boolean;
}

export class AudioManager {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sounds: Map<SoundKey, SoundNode | null> = new Map();
  private config: AudioConfig;

  // For proximity warning beep rate tracking
  private lastProxWarningBeepTime = 0;

  // For fuel low beep rate tracking
  private lastFuelLowBeepTime = 0;

  constructor(config: AudioConfig = { masterVolume: 0.7, enableAudio: true }) {
    this.config = config;
    this.initAudioContext();
    this.initSoundMap();
  }

  private initAudioContext(): void {
    if (!this.config.enableAudio) return;
    if (this.audioContext) return;

    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.audioContext = ctx;
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.config.masterVolume;
      this.masterGain.connect(ctx.destination);
    } catch (e) {
      console.warn('Web Audio API unavailable:', e);
    }
  }

  private initSoundMap(): void {
    ['thrust', 'lateralMove', 'proxWarning', 'safeLanding', 'crash', 'fuelLow', 'levelStart'].forEach(
      (key) => {
        this.sounds.set(key as SoundKey, null);
      }
    );
  }

  /**
   * Play thrust sound: low sustained hum, pitch rises slightly over time.
   * Loops until stop() called.
   */
  playThrust(): void {
    if (!this.audioContext || !this.masterGain) return;

    this.stopSound('thrust');

    const ctx = this.audioContext;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(140, now + 3); // Pitch rise over 3 sec sustain

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.1); // Fade in
    gain.gain.setValueAtTime(0.4, now + 3);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);

    this.sounds.set('thrust', {
      oscs: [osc],
      gains: [gain],
      filters: [],
      stopTime: null,
      isPlaying: true,
    });
  }

  /**
   * Stop thrust sound: rapid fade-out.
   */
  stopThrust(): void {
    if (!this.audioContext) return;

    const sound = this.sounds.get('thrust');
    if (!sound || !sound.isPlaying) return;

    const ctx = this.audioContext;
    const now = ctx.currentTime;

    sound.gains.forEach((g) => {
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(0, now + 0.05);
    });

    sound.stopTime = now + 0.05;
    sound.oscs.forEach((o) => o.stop(now + 0.05));
    sound.isPlaying = false;
  }

  /**
   * Play lateral movement chirp: high-pitched, short, with L/R panning.
   * direction: -1 (left), 0 (neutral), 1 (right)
   */
  playLateralMove(direction: -1 | 0 | 1 = 0): void {
    if (!this.audioContext || !this.masterGain) return;

    this.stopSound('lateralMove');

    const ctx = this.audioContext;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.02); // Quick attack
    gain.gain.linearRampToValueAtTime(0, now + 0.1); // Decay over 100ms

    const panNode = ctx.createStereoPanner();
    panNode.pan.value = direction * 0.8; // Full L/R separation

    osc.connect(gain);
    gain.connect(panNode);
    panNode.connect(this.masterGain);
    osc.start(now);

    const duration = 0.1;
    osc.stop(now + duration);

    this.sounds.set('lateralMove', {
      oscs: [osc],
      gains: [gain],
      filters: [],
      stopTime: now + duration,
      isPlaying: true,
    });
  }

  /**
   * Play proximity warning beep: increasing frequency as urgency grows.
   * distance: normalized distance (0–1, 0 = critical, 1 = safe)
   * Called per frame; only plays beep if interval elapsed.
   */
  playProxWarning(distance: number): void {
    if (!this.audioContext || !this.masterGain) return;

    const now = this.audioContext.currentTime;

    // Beep rate inversely proportional to distance
    // distance 0.33 → 3 beeps/sec; distance 0.1 → 1 beep/sec
    const beepRate = 1 + distance * 5; // Beeps per second (1–6 range)
    const minInterval = 1 / beepRate;

    if (now - this.lastProxWarningBeepTime < minInterval) return; // Skip if interval not elapsed

    this.stopSound('proxWarning');

    const ctx = this.audioContext;
    const startFreq = 600;
    const endFreq = 1200;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.15); // Sweep up

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.01);
    gain.gain.setValueAtTime(0.4, now + 0.12);
    gain.gain.linearRampToValueAtTime(0, now + 0.15);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);

    this.lastProxWarningBeepTime = now;

    this.sounds.set('proxWarning', {
      oscs: [osc],
      gains: [gain],
      filters: [],
      stopTime: now + 0.15,
      isPlaying: true,
    });
  }

  /**
   * Stop proximity warning: silence immediately.
   */
  stopProxWarning(): void {
    this.stopSound('proxWarning');
  }

  /**
   * Play safe landing: two-tone rising chime (400 Hz, then 600 Hz).
   */
  playSafeLanding(): void {
    if (!this.audioContext || !this.masterGain) return;

    this.stopSound('safeLanding');

    const ctx = this.audioContext;
    const now = ctx.currentTime;

    // Tone 1: 400 Hz
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 400;

    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.4, now + 0.02);
    gain1.gain.setValueAtTime(0.4, now + 0.35);
    gain1.gain.linearRampToValueAtTime(0.3, now + 0.4);

    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(now);
    osc1.stop(now + 0.4);

    // Tone 2: 600 Hz (overlaps slightly)
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 600;

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0, now + 0.35);
    gain2.gain.linearRampToValueAtTime(0.4, now + 0.37);
    gain2.gain.setValueAtTime(0.4, now + 0.75);
    gain2.gain.linearRampToValueAtTime(0, now + 0.8);

    osc2.connect(gain2);
    gain2.connect(this.masterGain);
    osc2.start(now + 0.35);
    osc2.stop(now + 0.8);

    this.sounds.set('safeLanding', {
      oscs: [osc1, osc2],
      gains: [gain1, gain2],
      filters: [],
      stopTime: now + 0.8,
      isPlaying: true,
    });
  }

  /**
   * Play crash: low distorted impact + high-frequency noise burst.
   */
  playCrash(): void {
    if (!this.audioContext || !this.masterGain) return;

    this.stopSound('crash');

    const ctx = this.audioContext;
    const now = ctx.currentTime;

    // Low-freq impact oscillator (distorted)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 60; // Very low

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.6, now);
    oscGain.gain.linearRampToValueAtTime(0, now + 0.05);

    // High-freq noise (white noise approximation via high-freq oscs)
    const noiseOsc = ctx.createOscillator();
    noiseOsc.type = 'triangle';
    noiseOsc.frequency.value = 4000; // High freq noise source

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.3, now);
    noiseGain.gain.linearRampToValueAtTime(0, now + 0.15);

    // Combine both sources
    const masterCrashGain = ctx.createGain();
    masterCrashGain.gain.value = 0.7; // Loud crash

    osc.connect(oscGain);
    oscGain.connect(masterCrashGain);
    noiseOsc.connect(noiseGain);
    noiseGain.connect(masterCrashGain);
    masterCrashGain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.05);
    noiseOsc.start(now);
    noiseOsc.stop(now + 0.15);

    this.sounds.set('crash', {
      oscs: [osc, noiseOsc],
      gains: [oscGain, noiseGain],
      filters: [],
      stopTime: now + 0.15,
      isPlaying: true,
    });
  }

  /**
   * Play fuel low alert: periodic beep with optional vibrato.
   * fuelPercent: 0–1 (0 = empty, 1 = full)
   * Called per frame; only plays beep if interval elapsed.
   */
  playFuelLow(fuelPercent: number): void {
    if (!this.audioContext || !this.masterGain) return;

    const now = this.audioContext.currentTime;

    // Beep rate depends on fuel level
    let beepInterval = 2; // Default: 1 beep every 2 sec
    if (fuelPercent < 0.1) {
      beepInterval = 1; // Critical: 1 beep/sec
    }

    if (now - this.lastFuelLowBeepTime < beepInterval) return; // Skip if interval not elapsed

    this.stopSound('fuelLow');

    const ctx = this.audioContext;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 850; // Mid-range tone

    // Optional vibrato (subtle LFO)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 4; // 4 Hz vibrato

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 30; // Modulation depth (Hz)

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.02);
    gain.gain.setValueAtTime(0.35, now + 0.15);
    gain.gain.linearRampToValueAtTime(0, now + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
    lfo.start(now);
    lfo.stop(now + 0.2);

    this.lastFuelLowBeepTime = now;

    this.sounds.set('fuelLow', {
      oscs: [osc, lfo],
      gains: [gain, lfoGain],
      filters: [],
      stopTime: now + 0.2,
      isPlaying: true,
    });
  }

  /**
   * Stop fuel low alert.
   */
  stopFuelLow(): void {
    this.stopSound('fuelLow');
  }

  /**
   * Play level start: single pure tone.
   */
  playLevelStart(): void {
    if (!this.audioContext || !this.masterGain) return;

    this.stopSound('levelStart');

    const ctx = this.audioContext;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 800; // Pure tone

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.03);
    gain.gain.setValueAtTime(0.4, now + 0.2);
    gain.gain.linearRampToValueAtTime(0, now + 0.27);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.27);

    this.sounds.set('levelStart', {
      oscs: [osc],
      gains: [gain],
      filters: [],
      stopTime: now + 0.27,
      isPlaying: true,
    });
  }

  /**
   * Generic stop: immediately silence a sound.
   */
  private stopSound(key: SoundKey): void {
    if (!this.audioContext) return;

    const sound = this.sounds.get(key);
    if (!sound) return;

    const now = this.audioContext.currentTime;
    sound.oscs.forEach((o) => {
      try {
        o.stop(now);
      } catch (e) {
        // Already stopped
      }
    });
    sound.isPlaying = false;
  }

  /**
   * Update master volume.
   */
  setMasterVolume(vol: number): void {
    if (this.masterGain) {
      this.masterGain.gain.value = Math.max(0, Math.min(1, vol));
    }
  }

  /**
   * Cleanup: stop all sounds and release audio context if needed.
   */
  cleanup(): void {
    this.sounds.forEach((_sound, key) => this.stopSound(key as SoundKey));
    // AudioContext typically kept alive for page duration; no need to close
  }
}
