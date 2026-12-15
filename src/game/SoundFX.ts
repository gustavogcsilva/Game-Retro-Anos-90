/**
 * Sintetizador retrô (8-bit / 16-bit) baseado na Web Audio API.
 * Dispensa arquivos .mp3 externos para o protótipo inicial.
 */
class SoundFXEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  /**
   * Deve ser chamado dentro de um gesto do usuário (clique/toque)
   * para destravar o áudio nos navegadores Desktop e Mobile.
   */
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
    if (!ctx) return;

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
    gain.gain.linearRampToValueAtTime(peakVolume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + options.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + options.duration + 0.02);
  }

  /** Efeito ao clicar em "Dar Play / Inserir Fita" */
  public playInsertTape(): void {
    this.unlock();
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((freq, i) => {
      this.playTone({
        type: 'square',
        startFreq: freq,
        duration: 0.08,
        delay: i * 0.055,
        volume: 0.1,
      });
    });
  }

  /** Pulo clássico com varredura ascendente em onda quadrada */
  public playJump(): void {
    this.playTone({
      type: 'square',
      startFreq: 210,
      endFreq: 560,
      duration: 0.14,
      volume: 0.11,
    });
  }

  /** Coleta da Fita K7 dourada (estilo moeda 16-bit) */
  public playCollectTape(): void {
    this.playTone({
      type: 'square',
      startFreq: 987.77, // B5
      duration: 0.075,
      delay: 0,
      volume: 0.11,
    });
    this.playTone({
      type: 'triangle',
      startFreq: 1318.51, // E6
      duration: 0.18,
      delay: 0.07,
      volume: 0.14,
    });
  }

  /** Queda em buraco */
  public playFall(): void {
    this.playTone({
      type: 'sawtooth',
      startFreq: 340,
      endFreq: 85,
      duration: 0.28,
      volume: 0.11,
    });
  }

  /** Fanfarra retrô ao alcançar a Brasília Amarela */
  public playStageClear(): void {
    const melody: Array<{ freq: number; delay: number; duration: number }> = [
      { freq: 523.25, delay: 0.0, duration: 0.11 }, // C5
      { freq: 659.25, delay: 0.11, duration: 0.11 }, // E5
      { freq: 783.99, delay: 0.22, duration: 0.11 }, // G5
      { freq: 1046.5, delay: 0.33, duration: 0.2 }, // C6
      { freq: 783.99, delay: 0.54, duration: 0.1 }, // G5
      { freq: 1046.5, delay: 0.65, duration: 0.36 }, // C6
    ];

    melody.forEach((note) => {
      this.playTone({
        type: 'square',
        startFreq: note.freq,
        duration: note.duration,
        delay: note.delay,
        volume: 0.12,
      });
      this.playTone({
        type: 'triangle',
        startFreq: note.freq / 2,
        duration: note.duration,
        delay: note.delay,
        volume: 0.08,
      });
    });
  }
}

export const soundFX = new SoundFXEngine();
