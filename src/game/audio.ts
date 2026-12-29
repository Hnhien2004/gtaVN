import { RadioStationId } from './types';

export class ViceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private radioGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private masterVol = 0.55;
  private sfxVol = 0.85;
  private radioVol = 0.65;
  private station: RadioStationId = 'synthwave';
  private radioTimer: number | null = null;
  private radioStep = 0;
  private sirenPhase = 0;
  private initialized = false;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVol;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;
      this.sfxGain.connect(this.masterGain);

      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 1.5;
      this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Engine loop
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 260;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 110;

      this.engineOsc.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);

      this.engineOsc.start();
      this.engineOsc2.start();

      // Drift screech loop
      const screechSrc = this.ctx.createBufferSource();
      screechSrc.buffer = this.noiseBuffer;
      screechSrc.loop = true;
      const screechFilter = this.ctx.createBiquadFilter();
      screechFilter.type = 'bandpass';
      screechFilter.frequency.value = 1380;
      screechFilter.Q.value = 6;
      this.screechGain = this.ctx.createGain();
      this.screechGain.gain.value = 0;
      screechSrc.connect(screechFilter);
      screechFilter.connect(this.screechGain);
      this.screechGain.connect(this.sfxGain);
      screechSrc.start();

      // Police siren loop
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'triangle';
      this.sirenOsc.frequency.value = 680;
      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.value = 0;
      const sirenFilter = this.ctx.createBiquadFilter();
      sirenFilter.type = 'lowpass';
      sirenFilter.frequency.value = 1800;
      this.sirenOsc.connect(sirenFilter);
      sirenFilter.connect(this.sirenGain);
      this.sirenGain.connect(this.sfxGain);
      this.sirenOsc.start();

      // Radio bus
      this.radioGain = this.ctx.createGain();
      this.radioGain.gain.value = 0.22;
      this.radioGain.connect(this.masterGain);

      this.initialized = true;
      this.startRadioScheduler();
    } catch {
      // Web Audio blocked or unavailable
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVol, this.ctx.currentTime, 0.04);
    }
  }

  public setVolumes(master: number, sfx: number, radio: number): void {
    this.masterVol = Math.max(0, Math.min(1, master));
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.radioVol = Math.max(0, Math.min(1, radio));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.masterVol, this.ctx.currentTime, 0.04);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.04);
    }
  }

  public playReload(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [280, 420].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'square';
      osc.frequency.value = freq;
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      const g = this.ctx!.createGain();
      const t = now + i * 0.14;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.08);
    });
  }

  public playRoll(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.26);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setRadioStation(station: RadioStationId): void {
    this.station = station;
    this.radioStep = 0;
    this.startRadioScheduler();
  }

  public updateContinuous(
    inVehicle: boolean,
    speedNorm: number,
    isDrifting: boolean,
    nitroActive: boolean,
    policeProximity: number,
    dt: number,
    paused: boolean,
    isBike = false,
    focusSlow = false,
    isAirboat = false
  ): void {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const pitchScale = focusSlow ? 0.65 : 1.0;

    if (this.engineGain && this.engineOsc && this.engineOsc2 && this.engineFilter) {
      if (inVehicle && !paused) {
        const clamped = Math.max(0, Math.min(1.3, speedNorm));
        const baseFreq =
          (isAirboat
            ? 38 + clamped * 92
            : isBike
              ? 82 + clamped * 168
              : 48 + clamped * 118) + (nitroActive ? 32 : 0);
        this.engineOsc.frequency.setTargetAtTime(baseFreq * pitchScale, now, 0.05);
        this.engineOsc2.frequency.setTargetAtTime(
          baseFreq * (isAirboat ? 2.45 : isBike ? 1.5 : 1.98) * pitchScale,
          now,
          0.05
        );
        this.engineFilter.frequency.setTargetAtTime(
          (220 + clamped * 560 + (nitroActive ? 420 : 0) + (isAirboat ? 260 : 0)) *
            (focusSlow ? 0.55 : 1),
          now,
          0.06
        );
        this.engineGain.gain.setTargetAtTime(
          (isAirboat ? 0.11 : 0.08) + clamped * 0.11 + (nitroActive ? 0.05 : 0),
          now,
          0.06
        );
      } else {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    if (this.screechGain) {
      const vol = inVehicle && isDrifting && !paused ? Math.min(0.11, speedNorm * 0.12) : 0;
      this.screechGain.gain.setTargetAtTime(vol, now, 0.05);
    }

    if (this.sirenGain && this.sirenOsc) {
      if (policeProximity > 0.02 && !paused) {
        this.sirenPhase += dt * (focusSlow ? 1.2 : 2.1);
        const wail = (610 + Math.sin(this.sirenPhase * Math.PI) * 290) * pitchScale;
        this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(policeProximity * 0.095, now, 0.08);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.12);
      }
    }

    if (this.radioGain) {
      const targetRadio = (paused ? 0.06 : inVehicle ? 0.34 : 0.14) * this.radioVol;
      this.radioGain.gain.setTargetAtTime(targetRadio, now, 0.15);
    }
  }

  public playGunshot(kind: 'pistol' | 'smg' | 'rifle'): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = kind === 'smg' ? 1650 : kind === 'rifle' ? 780 : 1080;
    filter.Q.value = kind === 'rifle' ? 0.85 : 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(kind === 'rifle' ? 0.42 : kind === 'smg' ? 0.24 : 0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'smg' ? 0.07 : kind === 'rifle' ? 0.16 : 0.12));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.18);

    const punch = this.ctx.createOscillator();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(kind === 'rifle' ? 145 : kind === 'smg' ? 220 : 180, now);
    punch.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    const pGain = this.ctx.createGain();
    pGain.gain.setValueAtTime(kind === 'rifle' ? 0.36 : 0.28, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    punch.connect(pGain);
    pGain.connect(this.sfxGain);
    punch.start(now);
    punch.stop(now + 0.11);
  }

  public playPunch(hit: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    // Air whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(hit ? 680 : 950, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.11);
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(hit ? 0.28 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.13);

    if (hit) {
      // Heavy body thud impact
      const thud = this.ctx.createOscillator();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(160, now);
      thud.frequency.exponentialRampToValueAtTime(48, now + 0.1);
      const tGain = this.ctx.createGain();
      tGain.gain.setValueAtTime(0.42, now);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      thud.connect(tGain);
      tGain.connect(this.sfxGain);
      thud.start(now);
      thud.stop(now + 0.12);
    }
  }

  public playHitmarker(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1950, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playNearMiss(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.26);
    filter.Q.value = 3;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.3);
  }

  public playCharacterSwitch(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [330, 493.88, 659.25].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx!.createGain();
      const t = now + i * 0.055;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playGarageSpray(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2600;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.48);
  }

  public playExplosion(distanceScale = 1): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const att = Math.max(0.18, Math.min(1.0, distanceScale));

    // Wide mid-low blast roar
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400 * (0.65 + att * 0.35), now);
    filter.frequency.exponentialRampToValueAtTime(85, now + 0.95);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.8 * att, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 1.2);

    // Punchy chest sub-bass shockwave
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(138, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.62);
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.75 * att, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.72);

    // Sharp metallic crack transient
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 1.4;
    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(0.32 * att, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    crack.connect(bp);
    bp.connect(cGain);
    cGain.connect(this.sfxGain);
    crack.start(now);
    crack.stop(now + 0.16);
  }

  public playThunder(intensity = 0.85): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.6, Math.max(0.15, intensity * 0.48));

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(120, now + 1.8);
    lp.frequency.exponentialRampToValueAtTime(65, now + 3.1);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.12);
    g.gain.exponentialRampToValueAtTime(vol * 0.42, now + 0.9);
    g.gain.linearRampToValueAtTime(vol * 0.65, now + 1.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 3.2);

    src.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 3.3);
  }

  public playShellClink(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(3400 + Math.random() * 900, now);
    osc.frequency.exponentialRampToValueAtTime(1900, now + 0.04);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.032, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playCrash(intensity = 0.6): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.52, Math.max(0.1, intensity * 0.4));

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540 + intensity * 480;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.25);

    // Metallic crunch body clang
    const clang = this.ctx.createOscillator();
    clang.type = 'sawtooth';
    clang.frequency.setValueAtTime(180 + Math.random() * 90, now);
    clang.frequency.exponentialRampToValueAtTime(58, now + 0.14);
    const cFilter = this.ctx.createBiquadFilter();
    cFilter.type = 'bandpass';
    cFilter.frequency.value = 620;
    cFilter.Q.value = 2.6;
    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(vol * 0.48, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    clang.connect(cFilter);
    cFilter.connect(cGain);
    cGain.connect(this.sfxGain);
    clang.start(now);
    clang.stop(now + 0.16);
  }

  public playHorn(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [392, 493.88].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      const gain = this.ctx!.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
      gain.gain.setValueAtTime(0.11, now + 0.24);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }

  public playPickup(tone: 'cash' | 'heal' | 'mission'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes =
      tone === 'cash'
        ? [587.33, 880]
        : tone === 'heal'
          ? [440, 554.37, 659.25]
          : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const gain = this.ctx!.createGain();
      const t = now + idx * 0.075;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playWantedUp(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.setValueAtTime(560, now + 0.09);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playDoorOpen(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    // Metallic latch click
    const latch = this.ctx.createOscillator();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(980, now);
    latch.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    const lGain = this.ctx.createGain();
    lGain.gain.setValueAtTime(0.18, now);
    lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    latch.connect(lGain);
    lGain.connect(this.sfxGain);
    latch.start(now);
    latch.stop(now + 0.055);
    // Light hinge swing whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now + 0.02);
    bp.frequency.exponentialRampToValueAtTime(760, now + 0.16);
    bp.Q.value = 1.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now + 0.02);
    g.gain.linearRampToValueAtTime(0.09, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now + 0.02);
    src.stop(now + 0.2);
  }

  public playDoorSlam(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    // Deep heavy car-door body thump
    const thud = this.ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(148, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    const tGain = this.ctx.createGain();
    tGain.gain.setValueAtTime(0.42, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    thud.connect(tGain);
    tGain.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.17);
    // Crisp door-seal clack transient
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(880, now);
    lp.frequency.exponentialRampToValueAtTime(190, now + 0.11);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.13);
  }

  public playEngineStart(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Short starter crank + rev catch
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(64, now);
    osc.frequency.linearRampToValueAtTime(155, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.42);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(380, now);
    lp.frequency.linearRampToValueAtTime(920, now + 0.16);
    lp.frequency.exponentialRampToValueAtTime(280, now + 0.44);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playCarjackScuffle(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    // Grappling fabric swoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(740, now);
    bp.frequency.exponentialRampToValueAtTime(240, now + 0.18);
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.21);
    // Heavy body impact hitting asphalt slightly delayed
    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(125, now + 0.22);
    thump.frequency.exponentialRampToValueAtTime(36, now + 0.36);
    const tGain = this.ctx.createGain();
    tGain.gain.setValueAtTime(0.001, now + 0.22);
    tGain.gain.linearRampToValueAtTime(0.32, now + 0.24);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.39);
    thump.connect(tGain);
    tGain.connect(this.sfxGain);
    thump.start(now + 0.22);
    thump.stop(now + 0.4);
  }

  private startRadioScheduler(): void {
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
    if (!this.initialized || this.station === 'off') return;

    const bpm = this.station === 'synthwave' ? 114 : this.station === 'lofi' ? 84 : 106;
    const intervalMs = (60 / bpm / 2) * 1000;

    this.radioTimer = window.setInterval(() => {
      if (!this.ctx || !this.radioGain || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.radioStep++;

      if (this.station === 'synthwave') {
        const bassPattern = [110, 110, 110, 110, 87.31, 87.31, 98, 98];
        const leadPattern = [440, 0, 523.25, 0, 659.25, 587.33, 523.25, 392];
        const bassFreq = bassPattern[Math.floor(step / 2) % bassPattern.length];
        if (step % 2 === 0) this.playSynthNote(bassFreq, 'sawtooth', 0.16, 0.22, 420, now);
        const leadFreq = leadPattern[step % leadPattern.length];
        if (leadFreq > 0) this.playSynthNote(leadFreq, 'triangle', 0.08, 0.18, 1900, now);
        if (step % 4 === 0) this.playKick(now, 0.18);
      } else if (this.station === 'lofi') {
        const chords = [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 349.23],
          [196.0, 246.94, 293.66, 392.0],
        ];
        if (step % 8 === 0) {
          const chord = chords[Math.floor(step / 8) % chords.length];
          for (const f of chord) this.playSynthNote(f, 'sine', 0.06, 1.1, 950, now);
        }
        if (step % 4 === 0) this.playKick(now, 0.1);
      } else if (this.station === 'latin') {
        const bassNotes = [130.81, 0, 0, 196.0, 0, 0, 146.83, 196.0];
        const b = bassNotes[step % bassNotes.length];
        if (b > 0) this.playSynthNote(b, 'triangle', 0.18, 0.24, 600, now);
        if (step % 4 === 0 || step % 8 === 6) this.playKick(now, 0.14);
        if (step % 2 === 1) this.playSynthNote(step % 4 === 1 ? 523.25 : 659.25, 'sine', 0.05, 0.11, 2200, now);
      }
    }, intervalMs);
  }

  private playSynthNote(
    freq: number,
    type: OscillatorType,
    vol: number,
    dur: number,
    cutoff: number,
    time: number
  ): void {
    if (!this.ctx || !this.radioGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.radioGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playKick(time: number, vol: number): void {
    if (!this.ctx || !this.radioGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    osc.connect(gain);
    gain.connect(this.radioGain);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  public playTicketBeep(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.setValueAtTime(1560, now + 0.065);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.24);
    // Paper ticket print click
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 2400;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.08, now + 0.14);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.sfxGain);
      src.start(now + 0.14);
      src.stop(now + 0.3);
    }
  }

  public playBarrierMotor(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(210, now + 0.35);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 500;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.44);
  }

  public playFerryHorn(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Deep dual-tone steel ferry foghorn
    for (const freq of [108, 136]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.96, now + 1.55);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 340;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.14);
      gain.gain.setValueAtTime(0.16, now + 1.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.7);
      osc.connect(filt);
      filt.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.75);
    }
  }

  public playRampClank(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playDieselChug(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(64, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 520;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.035, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      src.connect(filt);
      filt.connect(ng);
      ng.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.3);
    }
  }

  public dispose(): void {
    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
