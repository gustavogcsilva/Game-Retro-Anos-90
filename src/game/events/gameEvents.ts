import type { BandMemberId } from '../characters';

export interface ScorePayload {
  score: number;
  tapesCollected: number;
  totalTapes: number;
}

export interface LivesPayload {
  lives: number;
  maxLives: number;
}

export interface PowerPayload {
  charges: number;
  maxCharges: number;
}

export interface CheckpointPayload {
  activated: boolean;
  x: number;
  y: number;
}

export interface StageCompletedPayload extends ScorePayload {
  stageName: string;
  memberId: BandMemberId;
}

export interface GameOverPayload extends ScorePayload {
  stageName: string;
  memberId: BandMemberId;
  hasCheckpoint: boolean;
}

export interface StageRestartedPayload {
  stageName: string;
  totalTapes: number;
  memberId: BandMemberId;
  lives: number;
  maxLives: number;
  hasCheckpoint: boolean;
}

export interface CharacterPayload {
  memberId: BandMemberId;
}

export interface RestartRequestPayload {
  memberId: BandMemberId;
  fromCheckpoint?: boolean;
}

export interface GameEventMap {
  'score-changed': ScorePayload;
  'lives-changed': LivesPayload;
  'power-changed': PowerPayload;
  'checkpoint-activated': CheckpointPayload;
  'stage-completed': StageCompletedPayload;
  'game-over': GameOverPayload;
  'stage-restarted': StageRestartedPayload;
  'character-changed': CharacterPayload;
  'select-character': CharacterPayload;
  'request-start': CharacterPayload;
  'request-restart': RestartRequestPayload;
}

type EventKey = keyof GameEventMap;
type EventHandler<K extends EventKey> = (payload: GameEventMap[K]) => void;

class TypedGameEventBus {
  private listeners = new Map<EventKey, Set<EventHandler<EventKey>>>();

  on<K extends EventKey>(event: K, handler: EventHandler<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as EventHandler<EventKey>);

    return () => {
      this.off(event, handler);
    };
  }

  off<K extends EventKey>(event: K, handler: EventHandler<K>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(handler as EventHandler<EventKey>);
  }

  emit<K extends EventKey>(event: K, payload: GameEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((handler) => handler(payload));
  }
}

export const gameEvents = new TypedGameEventBus();
