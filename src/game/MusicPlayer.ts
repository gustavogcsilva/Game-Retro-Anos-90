/**
 * Sequenciador Chiptune 16-bit (estilo Super Nintendo / SNES)
 * 100% Web Audio API com lookahead scheduler baseado em audioContext.currentTime,
 * filtro passa-baixa quente e sub-harmônico em onda triangle.
 * Inspirado no ritmo animado de "Pelados em Santos (Brasília Amarela)" (anos 90).
 */

export const NOTE_FREQS = {
  REST: 0,
  G3: 196.0,
  'G#3': 207.65,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  'C#4': 277.18,
  D4: 293.66,
  'D#4': 311.13,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  'F#4': 369.99,
  G4: 392.0,
  'G#4': 415.3,
  A4: 440.0,
  'A#4': 466.16,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  'C#5': 554.37,
  D5: 587.33,
  'D#5': 622.25,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  'F#5': 739.99,
  G5: 783.99,
  A5: 880.0,
} as const;

export type NoteName = keyof typeof NOTE_FREQS;

export interface NoteStep {
  note: NoteName;
  /** Duração em tempos de semínima (1 = semínima, 0.5 = colcheia, 0.25 = semicolcheia) */
  duration: number;
}

/**
 * Motivo chiptune enérgico e saltitante (150 BPM em Sol Maior),
 * evocando o espírito festivo e cômico de "Brasília Amarela" em estética NES 8-bit.
 */
export const BRASILIA_STAGE1_MELODY: readonly NoteStep[] = [
  // Frase A — Entrada marcante estilo rock-cômico 8-bit
  { note: 'G4', duration: 0.5 },
  { note: 'B4', duration: 0.5 },
  { note: 'D5', duration: 0.5 },
  { note: 'D5', duration: 0.5 },
  { note: 'E5', duration: 0.5 },
  { note: 'D5', duration: 0.5 },
  { note: 'B4', duration: 0.5 },
  { note: 'G4', duration: 0.5 },

  { note: 'A4', duration: 0.5 },
  { note: 'A4', duration: 0.5 },
  { note: 'C5', duration: 0.5 },
  { note: 'B4', duration: 0.5 },
  { note: 'A4', duration: 0.75 },
  { note: 'F#4', duration: 0.25 },
  { note: 'D4', duration: 0.5 },
  { note: 'REST', duration: 0.5 },

  // Frase B — Resposta saltitante (staccato estilo Super Mario)
  { note: 'G4', duration: 0.5 },
  { note: 'B4', duration: 0.5 },
  { note: 'D5', duration: 0.5 },
  { note: 'G5', duration: 0.5 },
  { note: 'F#5', duration: 0.5 },
  { note: 'E5', duration: 0.5 },
  { note: 'D5', duration: 0.5 },
  { note: 'B4', duration: 0.5 },

  { note: 'C5', duration: 0.5 },
  { note: 'E5', duration: 0.5 },
  { note: 'D5', duration: 0.5 },
  { note: 'C5', duration: 0.5 },
  { note: 'B4', duration: 0.5 },
  { note: 'A4', duration: 0.5 },
  { note: 'G4', duration: 0.5 },
  { note: 'REST', duration: 0.5 },

  // Frase C — Ponte enérgica (subida cromática divertida)
  { note: 'C5', duration: 0.5 },
  { note: 'C5', duration: 0.5 },
  { note: 'E5', duration: 0.5 },
  { note: 'E5', duration: 0.5 },
  { note: 'D5', duration: 0.5 },
  { note: 'B4', duration: 0.5 },
  { note: 'G4', duration: 0.5 },
  { note: 'REST', duration: 0.5 },

  { note: 'A4', duration: 0.5 },
  { note: 'B4', duration: 0.5 },
  { note: 'C5', duration: 0.5 },
  { note: 'C#5', duration: 0.5 },
  { note: 'D5', duration: 1.0 },
  { note: 'A4', duration: 0.5 },
  { note: 'REST', duration: 0.5 },

  // Frase D — Refrão contagiante fechando o loop
  { note: 'G5', duration: 0.5 },
  { note: 'G5', duration: 0.25 },
  { note: 'F#5', duration: 0.25 },
  { note: 'E5', duration: 0.5 },
  { note: 'D5', duration: 0.5 },
  { note: 'E5', duration: 0.5 },
  { note: 'D5', duration: 0.5 },
  { note: 'B4', duration: 0.5 },
  { note: 'G4', duration: 0.5 },

  { note: 'A4', duration: 0.5 },
  { note: 'C5', duration: 0.5 },
  { note: 'B4', duration: 0.5 },
  { note: 'A4', duration: 0.5 },
  { note: 'G4', duration: 1.0 },
  { note: 'D4', duration: 0.5 },
  { note: 'REST', duration: 0.5 },
];

export interface ChiptunePlayerOptions {
  baseBpm?: number;
  waveform?: Extract<OscillatorType, 'square' | 'triangle'>;
  volume?: number;
  melody?: readonly NoteStep[];
}

export class ChiptuneMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private snesFilter: BiquadFilterNode | null = null;

  private readonly baseBpm: number;
  private readonly waveform: Extract<OscillatorType, 'square' | 'triangle'>;
  private readonly baseVolume: number;
  private readonly melody: readonly NoteStep[];

  private tempoMultiplier = 1.0;
  private muted = false;
  private isPlaying = false;
  private isPaused = false;

  // Lookahead scheduler (precisão via audioContext.currentTime)
  private currentStepIndex = 0;
  private nextNoteTime = 0;
  private schedulerTimerId: number | null = null;
  private readonly lookaheadMs = 25;
  private readonly scheduleAheadSec = 0.12;

  // Rastreia osciladores ativos para corte imediato no stop/pause
  private activeOscillators = new Set<OscillatorNode>();

  constructor(options: ChiptunePlayerOptions = {}) {
    this.baseBpm = options.baseBpm ?? 150;
    this.waveform = options.waveform ?? 'square';
    this.baseVolume = options.volume ?? 0.085;
    this.melody = options.melody ?? BRASILIA_STAGE1_MELODY;
  }

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.snesFilter = this.ctx.createBiquadFilter();
      this.snesFilter.type = 'lowpass';
      this.snesFilter.frequency.setValueAtTime(2200, this.ctx.currentTime);
      this.snesFilter.Q.setValueAtTime(0.8, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        this.muted ? 0 : this.baseVolume,
        this.ctx.currentTime
      );
      this.masterGain.connect(this.snesFilter);
      this.snesFilter.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public getCurrentBpm(): number {
    return this.baseBpm * this.tempoMultiplier;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Inicia (ou reinicia do compasso 0) a trilha sonora em loop.
   * Deve ser chamado após interação do usuário ("Dar Play / Inserir Fita").
   */
  public start(): void {
    const ctx = this.ensureAudioGraph();
    if (!ctx || this.melody.length === 0) return;

    this.stopActiveNotes();
    this.clearSchedulerTimer();

    this.currentStepIndex = 0;
    this.isPlaying = true;
    this.isPaused = false;
    this.nextNoteTime = ctx.currentTime + 0.04;

    this.startSchedulerLoop();
  }

  /** Para completamente a música e reseta a posição para o início */
  public stop(): void {
    this.isPlaying = false;
    this.isPaused = false;
    this.currentStepIndex = 0;
    this.clearSchedulerTimer();
    this.stopActiveNotes();
  }

  /** Pausa mantendo a posição atual da melodia */
  public pause(): void {
    if (!this.isPlaying || this.isPaused) return;
    this.isPaused = true;
    this.clearSchedulerTimer();
    this.stopActiveNotes();
  }

  /** Retoma a partir da nota onde pausou */
  public resume(): void {
    if (!this.isPlaying || !this.isPaused) return;
    const ctx = this.ensureAudioGraph();
    if (!ctx) return;

    this.isPaused = false;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.startSchedulerLoop();
  }

  /** Muta/desmuta suavemente sem interromper o andamento da música */
  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.baseVolume,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  /**
   * Ajusta o andamento dinamicamente (ex.: 1.15 acelera em 15% na reta final).
   */
  public setTempoMultiplier(multiplier: number): void {
    this.tempoMultiplier = Math.max(0.5, Math.min(2.0, multiplier));
  }

  private startSchedulerLoop(): void {
    this.clearSchedulerTimer();
    this.scheduleAhead();
    this.schedulerTimerId = window.setInterval(() => {
      this.scheduleAhead();
    }, this.lookaheadMs);
  }

  private clearSchedulerTimer(): void {
    if (this.schedulerTimerId !== null) {
      window.clearInterval(this.schedulerTimerId);
      this.schedulerTimerId = null;
    }
  }

  private scheduleAhead(): void {
    if (!this.isPlaying || this.isPaused || !this.ctx) return;

    // Se a aba ficou congelada em segundo plano, realinha para evitar rajada de notas
    if (this.nextNoteTime < this.ctx.currentTime - 0.15) {
      this.nextNoteTime = this.ctx.currentTime + 0.03;
    }

    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadSec) {
      const step = this.melody[this.currentStepIndex];
      const secondsPerBeat = 60 / this.getCurrentBpm();
      const stepDurationSec = step.duration * secondsPerBeat;

      this.scheduleNote(step.note, this.nextNoteTime, stepDurationSec);

      this.nextNoteTime += stepDurationSec;
      this.currentStepIndex = (this.currentStepIndex + 1) % this.melody.length;
    }
  }

  private scheduleNote(note: NoteName, startTime: number, durationSec: number): void {
    if (!this.ctx || !this.masterGain) return;

    const freq = NOTE_FREQS[note];
    if (freq <= 0) return; // Pausa (REST)

    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();
    const subGain = this.ctx.createGain();

    osc.type = this.waveform;
    osc.frequency.setValueAtTime(freq, startTime);

    // Sub-harmônico 16-bit em onda triangle uma oitava abaixo para corpo SNES
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq / 2, startTime);
    subGain.gain.setValueAtTime(0.55, startTime);

    // Envelope ADSR 16-bit com staccato leve (84% de gate)
    const gateDuration = Math.max(0.03, durationSec * 0.84);
    const attack = 0.01;
    const decay = Math.min(0.055, gateDuration * 0.35);
    const sustainLevel = 0.68;
    const release = 0.028;

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(1.0, startTime + attack);
    noteGain.gain.linearRampToValueAtTime(sustainLevel, startTime + attack + decay);
    noteGain.gain.setValueAtTime(sustainLevel, startTime + gateDuration);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + gateDuration + release);

    osc.connect(noteGain);
    subOsc.connect(subGain);
    subGain.connect(noteGain);
    noteGain.connect(this.masterGain);

    this.activeOscillators.add(osc);
    this.activeOscillators.add(subOsc);
    osc.onended = () => {
      this.activeOscillators.delete(osc);
      this.activeOscillators.delete(subOsc);
      osc.disconnect();
      subOsc.disconnect();
      subGain.disconnect();
      noteGain.disconnect();
    };

    osc.start(startTime);
    subOsc.start(startTime);
    osc.stop(startTime + gateDuration + release + 0.015);
    subOsc.stop(startTime + gateDuration + release + 0.015);
  }

  private stopActiveNotes(): void {
    const now = this.ctx?.currentTime ?? 0;
    this.activeOscillators.forEach((osc) => {
      try {
        osc.stop(now);
      } catch {
        // Oscilador já finalizado
      }
    });
    this.activeOscillators.clear();
  }
}

export const musicPlayer = new ChiptuneMusicPlayer({
  baseBpm: 150,
  waveform: 'square',
  volume: 0.08,
});
