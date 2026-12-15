/**
 * Sintetizador 16-bit estilo Super Nintendo (SNES) baseado na Web Audio API.
 * Utiliza filtro passa-baixa suave e camadas harmônicas (triangle + square filtrada)
 * para um timbre quente e encorpado, dispensando arquivos .mp3 externos.
 */
class SoundFXEngine {
  private ctx: AudioContext | null = null;
  private outputFilter: BiquadFilterNode | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Filtro passa-baixa estilo chip SPC700 (SNES 16-bit) para suavizar agudos secos
      this.outputFilter = this.ctx.createBiquadFilter();
      this.outputFilter.type = 'lowpass';
      this.outputFilter.frequency.setValueAtTime(2800, this.ctx.currentTime);
      this.outputFilter.Q.setValueAtTime(0.9, this.ctx.currentTime);
      this.outputFilter.connect(this.ctx.destination);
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
  }): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.outputFilter) return;

    const now = ctx.currentTime + (options.delay ?? 0);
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

    const peakVolume = options.volume ?? 0.12;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakVolume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + options.duration);

    osc.connect(gain);
    gain.connect(this.outputFilter);

    osc.start(now);
    osc.stop(now + options.duration + 0.02);
  }

  /** Efeito 16-bit ao clicar em "Dar Play / Inserir Fita" */
  public playInsertTape(): void {
    this.unlock();
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((freq, i) => {
      this.playTone({
        type: 'triangle',
        startFreq: freq,
        duration: 0.11,
        delay: i * 0.055,
        volume: 0.13,
      });
      this.playTone({
        type: 'square',
        startFreq: freq * 2,
        duration: 0.08,
        delay: i * 0.055,
        volume: 0.05,
      });
    });
  }

  /** Pulo 16-bit encorpado */
  public playJump(): void {
    this.playTone({
      type: 'triangle',
      startFreq: 210,
      endFreq: 560,
      duration: 0.15,
      volume: 0.15,
    });
    this.playTone({
      type: 'square',
      startFreq: 210,
      endFreq: 560,
      duration: 0.12,
      volume: 0.05,
    });
  }

  /** Coleta da Fita K7 dourada (timbre cristalino SNES) */
  public playCollectTape(): void {
    this.playTone({
      type: 'triangle',
      startFreq: 987.77,
      duration: 0.085,
      delay: 0,
      volume: 0.14,
    });
    this.playTone({
      type: 'triangle',
      startFreq: 1318.51,
      duration: 0.2,
      delay: 0.07,
      volume: 0.16,
    });
    this.playTone({
      type: 'square',
      startFreq: 659.25,
      duration: 0.16,
      delay: 0.07,
      volume: 0.045,
    });
  }

  /** Ganho de +1 Vida (Fita K7 Extra — estilo 1-UP SNES) */
  public playExtraLife(): void {
    const notes = [329.63, 392.0, 659.25, 523.25, 587.33, 783.99];
    notes.forEach((freq, i) => {
      this.playTone({
        type: 'triangle',
        startFreq: freq,
        duration: 0.11,
        delay: i * 0.07,
        volume: 0.15,
      });
      this.playTone({
        type: 'square',
        startFreq: freq,
        duration: 0.09,
        delay: i * 0.07,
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
        duration: 0.18,
        delay: i * 0.06,
        volume: 0.14,
      });
      this.playTone({
        type: 'square',
        startFreq: freq / 2,
        duration: 0.16,
        delay: i * 0.06,
        volume: 0.055,
      });
    });
  }

  /** Queda em buraco */
  public playFall(): void {
    this.playTone({
      type: 'sawtooth',
      startFreq: 340,
      endFreq: 80,
      duration: 0.3,
      volume: 0.1,
    });
    this.playTone({
      type: 'triangle',
      startFreq: 220,
      endFreq: 60,
      duration: 0.32,
      volume: 0.14,
    });
  }

  /** Pulo em cima de um bicho (stomp estilo Super Mario World) */
  public playStomp(): void {
    this.playTone({
      type: 'triangle',
      startFreq: 190,
      endFreq: 460,
      duration: 0.1,
      volume: 0.16,
    });
    this.playTone({
      type: 'square',
      startFreq: 520,
      endFreq: 780,
      duration: 0.09,
      delay: 0.05,
      volume: 0.06,
    });
  }

  /** Dano 16-bit (perda de 1 vida com invulnerabilidade temporária) */
  public playDamage(): void {
    this.playTone({
      type: 'sawtooth',
      startFreq: 260,
      endFreq: 110,
      duration: 0.16,
      volume: 0.1,
    });
    this.playTone({
      type: 'triangle',
      startFreq: 180,
      endFreq: 85,
      duration: 0.22,
      delay: 0.05,
      volume: 0.15,
    });
  }

  /** Alias mantido por compatibilidade */
  public playHit(): void {
    this.playDamage();
  }

  /** Cadência retrô 16-bit de Game Over */
  public playGameOver(): void {
    const notes = [
      { freq: 392.0, delay: 0.0, duration: 0.2 },
      { freq: 349.23, delay: 0.2, duration: 0.2 },
      { freq: 329.63, delay: 0.4, duration: 0.22 },
      { freq: 261.63, delay: 0.64, duration: 0.45 },
    ];
    notes.forEach((n) => {
      this.playTone({
        type: 'triangle',
        startFreq: n.freq,
        duration: n.duration,
        delay: n.delay,
        volume: 0.15,
      });
      this.playTone({
        type: 'square',
        startFreq: n.freq / 2,
        duration: n.duration,
        delay: n.delay,
        volume: 0.05,
      });
    });
  }

  /** Arrancada 16-bit da Brasília Amarela acelerando para fora da tela */
  public playCarRev(): void {
    this.playTone({
      type: 'sawtooth',
      startFreq: 75,
      endFreq: 240,
      duration: 0.65,
      volume: 0.09,
    });
    this.playTone({
      type: 'triangle',
      startFreq: 95,
      endFreq: 310,
      duration: 0.7,
      delay: 0.05,
      volume: 0.12,
    });
  }

  /** Fanfarra 16-bit (SNES) ao alcançar a Brasília Amarela */
  public playStageClear(): void {
    const melody: Array<{ freq: number; delay: number; duration: number }> = [
      { freq: 523.25, delay: 0.0, duration: 0.12 }, // C5
      { freq: 659.25, delay: 0.12, duration: 0.12 }, // E5
      { freq: 783.99, delay: 0.24, duration: 0.12 }, // G5
      { freq: 1046.5, delay: 0.36, duration: 0.22 }, // C6
      { freq: 783.99, delay: 0.58, duration: 0.12 }, // G5
      { freq: 1046.5, delay: 0.7, duration: 0.48 }, // C6
    ];

    melody.forEach((note) => {
      this.playTone({
        type: 'triangle',
        startFreq: note.freq,
        duration: note.duration,
        delay: note.delay,
        volume: 0.15,
      });
      this.playTone({
        type: 'square',
        startFreq: note.freq,
        duration: note.duration,
        delay: note.delay,
        volume: 0.05,
      });
      this.playTone({
        type: 'triangle',
        startFreq: note.freq / 2,
        duration: note.duration,
        delay: note.delay,
        volume: 0.11,
      });
    });
  }
}

export const soundFX = new SoundFXEngine();
