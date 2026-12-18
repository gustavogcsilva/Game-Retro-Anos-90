/**
 * Sintetizador 32-bit / Arcade Synth Retrô (PS1 / Sega Saturn) baseado na Web Audio API.
 * Combina filtros BiquadFilterNode suaves (lowpass + highshelf), release limpo
 * e camadas harmônicas discretas (sine + triangle + square filtrada).
 */
class SoundFXEngine {
  private ctx: AudioContext | null = null;
  private outputFilter: BiquadFilterNode | null = null;
  private warmthShelf: BiquadFilterNode | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.outputFilter = this.ctx.createBiquadFilter();
      this.outputFilter.type = 'lowpass';
      this.outputFilter.frequency.setValueAtTime(3600, this.ctx.currentTime);
      this.outputFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);

      this.warmthShelf = this.ctx.createBiquadFilter();
      this.warmthShelf.type = 'lowshelf';
      this.warmthShelf.frequency.setValueAtTime(240, this.ctx.currentTime);
      this.warmthShelf.gain.setValueAtTime(3.0, this.ctx.currentTime);

      this.outputFilter.connect(this.warmthShelf);
      this.warmthShelf.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(options: {
    type: OscillatorType;
    startFreq: number;
    endFreq?: number;
    duration: number;
    delay?: number;
    volume?: number;
    release?: number;
  }): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.outputFilter) return;

    const now = ctx.currentTime + (options.delay ?? 0);
    const release = options.release ?? 0.045;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = options.type;
    osc.frequency.setValueAtTime(options.startFreq, now);
    if (options.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, options.endFreq),
        now + options.duration
      );
    }

    const peakVolume = options.volume ?? 0.11;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakVolume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + options.duration + release);

    osc.connect(gain);
    gain.connect(this.outputFilter);

    osc.start(now);
    osc.stop(now + options.duration + release + 0.015);
  }

  /** Acorde synth 32-bit ao clicar em "Dar Play" */
  public playInsertTape(): void {
    this.unlock();
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((freq, i) => {
      this.playTone({
        type: 'triangle',
        startFreq: freq,
        duration: 0.12,
        delay: i * 0.05,
        volume: 0.12,
      });
      this.playTone({
        type: 'sine',
        startFreq: freq * 2,
        duration: 0.1,
        delay: i * 0.05,
        volume: 0.055,
      });
    });
  }

  /** Pulo suave e elástico 32-bit */
  public playJump(): void {
    this.playTone({
      type: 'triangle',
      startFreq: 220,
      endFreq: 590,
      duration: 0.14,
      volume: 0.14,
      release: 0.035,
    });
    this.playTone({
      type: 'sine',
      startFreq: 440,
      endFreq: 880,
      duration: 0.1,
      volume: 0.045,
      release: 0.03,
    });
  }

  /** Coleta de Fita K7 dourada (brilho cristalino synth 32-bit) */
  public playCollectTape(): void {
    this.playTone({
      type: 'sine',
      startFreq: 987.77,
      duration: 0.08,
      delay: 0,
      volume: 0.12,
    });
    this.playTone({
      type: 'triangle',
      startFreq: 1318.51,
      duration: 0.18,
      delay: 0.065,
      volume: 0.14,
    });
    this.playTone({
      type: 'sine',
      startFreq: 1975.53,
      duration: 0.16,
      delay: 0.065,
      volume: 0.045,
    });
  }

  /** Ganho de +1 Vida (arpejo 32-bit vibrante) */
  public playExtraLife(): void {
    const notes = [329.63, 392.0, 659.25, 523.25, 587.33, 783.99];
    notes.forEach((freq, i) => {
      this.playTone({
        type: 'triangle',
        startFreq: freq,
        duration: 0.11,
        delay: i * 0.065,
        volume: 0.13,
      });
      this.playTone({
        type: 'sine',
        startFreq: freq * 2,
        duration: 0.09,
        delay: i * 0.065,
        volume: 0.05,
      });
    });
  }

  /** Ativação do Checkpoint na estrada para Santos */
  public playCheckpoint(): void {
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((freq, i) => {
      this.playTone({
        type: 'triangle',
        startFreq: freq,
        duration: 0.19,
        delay: i * 0.055,
        volume: 0.13,
      });
      this.playTone({
        type: 'sine',
        startFreq: freq / 2,
        duration: 0.18,
        delay: i * 0.055,
        volume: 0.07,
      });
    });
  }

  /** Queda em buraco */
  public playFall(): void {
    this.playTone({
      type: 'triangle',
      startFreq: 320,
      endFreq: 75,
      duration: 0.3,
      volume: 0.14,
    });
    this.playTone({
      type: 'sawtooth',
      startFreq: 180,
      endFreq: 55,
      duration: 0.28,
      volume: 0.06,
    });
  }

  /** Stomp elástico ao pular em cima de um bicho */
  public playStomp(): void {
    this.playTone({
      type: 'triangle',
      startFreq: 200,
      endFreq: 490,
      duration: 0.1,
      volume: 0.15,
    });
    this.playTone({
      type: 'sine',
      startFreq: 540,
      endFreq: 860,
      duration: 0.09,
      delay: 0.045,
      volume: 0.07,
    });
  }

  /** Dano 32-bit com impacto grave controlado */
  public playDamage(): void {
    this.playTone({
      type: 'sawtooth',
      startFreq: 240,
      endFreq: 105,
      duration: 0.15,
      volume: 0.085,
    });
    this.playTone({
      type: 'triangle',
      startFreq: 165,
      endFreq: 75,
      duration: 0.22,
      delay: 0.04,
      volume: 0.14,
    });
  }

  public playHit(): void {
    this.playDamage();
  }

  /** Cadência synth 32-bit de Game Over */
  public playGameOver(): void {
    const notes = [
      { freq: 392.0, delay: 0.0, duration: 0.2 },
      { freq: 349.23, delay: 0.2, duration: 0.2 },
      { freq: 329.63, delay: 0.4, duration: 0.22 },
      { freq: 261.63, delay: 0.64, duration: 0.46 },
    ];
    notes.forEach((n) => {
      this.playTone({
        type: 'triangle',
        startFreq: n.freq,
        duration: n.duration,
        delay: n.delay,
        volume: 0.14,
      });
      this.playTone({
        type: 'sine',
        startFreq: n.freq / 2,
        duration: n.duration,
        delay: n.delay,
        volume: 0.08,
      });
    });
  }

  /** Arrancada 32-bit da Brasília Amarela acelerando */
  public playCarRev(): void {
    this.playTone({
      type: 'sawtooth',
      startFreq: 72,
      endFreq: 255,
      duration: 0.65,
      volume: 0.08,
    });
    this.playTone({
      type: 'triangle',
      startFreq: 100,
      endFreq: 320,
      duration: 0.72,
      delay: 0.05,
      volume: 0.12,
    });
  }

  /** Desbloqueio/recarga de poder ao coletar a Fita Especial */
  public playPowerUp(): void {
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((freq, i) => {
      this.playTone({
        type: 'triangle',
        startFreq: freq,
        duration: 0.1,
        delay: i * 0.045,
        volume: 0.13,
      });
      this.playTone({
        type: 'sine',
        startFreq: freq * 2,
        duration: 0.08,
        delay: i * 0.045,
        volume: 0.05,
      });
    });
  }

  /** Disparo do poder exclusivo de cada integrante */
  public playShootPower(): void {
    this.playTone({
      type: 'triangle',
      startFreq: 640,
      endFreq: 320,
      duration: 0.11,
      volume: 0.13,
      release: 0.03,
    });
    this.playTone({
      type: 'sine',
      startFreq: 960,
      endFreq: 480,
      duration: 0.09,
      volume: 0.06,
      release: 0.03,
    });
  }

  /** Habilidade aérea (pulo duplo do Dinho / air-dash do Bento) */
  public playAirAbility(): void {
    this.playTone({
      type: 'triangle',
      startFreq: 340,
      endFreq: 720,
      duration: 0.11,
      volume: 0.12,
      release: 0.03,
    });
  }

  /** Buzina/transição retrô ao entrar ou sair da Kombi Bônus */
  public playKombiEnter(): void {
    this.playTone({
      type: 'triangle',
      startFreq: 349.23,
      duration: 0.11,
      delay: 0,
      volume: 0.14,
    });
    this.playTone({
      type: 'triangle',
      startFreq: 440,
      duration: 0.18,
      delay: 0.12,
      volume: 0.15,
    });
    this.playTone({
      type: 'sine',
      startFreq: 523.25,
      duration: 0.22,
      delay: 0.12,
      volume: 0.08,
    });
  }

  /** Fanfarra 32-bit em acordes encorpados */
  public playStageClear(): void {
    const melody: Array<{ freq: number; delay: number; duration: number }> = [
      { freq: 523.25, delay: 0.0, duration: 0.12 },
      { freq: 659.25, delay: 0.12, duration: 0.12 },
      { freq: 783.99, delay: 0.24, duration: 0.12 },
      { freq: 1046.5, delay: 0.36, duration: 0.22 },
      { freq: 783.99, delay: 0.58, duration: 0.12 },
      { freq: 1046.5, delay: 0.7, duration: 0.5 },
    ];

    melody.forEach((note) => {
      this.playTone({
        type: 'triangle',
        startFreq: note.freq,
        duration: note.duration,
        delay: note.delay,
        volume: 0.14,
      });
      this.playTone({
        type: 'sine',
        startFreq: note.freq * 1.5,
        duration: note.duration,
        delay: note.delay,
        volume: 0.04,
      });
      this.playTone({
        type: 'sine',
        startFreq: note.freq / 2,
        duration: note.duration,
        delay: note.delay,
        volume: 0.1,
      });
    });
  }
}

export const soundFX = new SoundFXEngine();
