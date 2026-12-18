import type { BandMemberId } from './characters';

export interface SpawnPoint {
  x: number;
  y: number;
}

export interface DamageResult {
  damaged: boolean;
  isGameOver: boolean;
  lives: number;
}

export interface TapeCollectResult {
  gainedPoints: number;
  gainedExtraLife: boolean;
  lives: number;
  score: number;
  tapesCollected: number;
}

export interface ExtraLifeResult {
  gainedExtraLife: boolean;
  lives: number;
}

export interface PowerTapeResult {
  unlocked: boolean;
  charges: number;
  maxCharges: number;
}

export interface CheckpointCheckResult {
  activatedNow: boolean;
  checkpointActivated: boolean;
  respawnPoint: SpawnPoint;
}

export interface KombiStageSnapshot {
  memberId: BandMemberId;
  kombiId: string;
  returnPoint: SpawnPoint;
  lives: number;
  score: number;
  tapesCollected: number;
  powerCharges: number;
  checkpointActivated: boolean;
  respawnPoint: SpawnPoint;
  visitedKombiIds: string[];
}

export const INITIAL_LIVES = 3;
export const MAX_LIVES = 5;
export const TAPES_PER_EXTRA_LIFE = 10;
export const MAX_POWER_CHARGES = 8;
export const CHARGES_PER_POWER_TAPE = 4;
export const INVULNERABILITY_DURATION_MS = 1500;
export const DEFAULT_SPAWN_POINT: Readonly<SpawnPoint> = { x: 140, y: 510 };

/**
 * Gerenciador puro (sem dependência de WebGL/Phaser) das regras de vidas,
 * invulnerabilidade, pontuação, poder especial, checkpoint e transição de Kombi.
 */
export class StageRulesManager {
  private lives: number;
  private score: number;
  private tapesCollected: number;
  private powerCharges: number;
  private invulnerableUntilMs: number;
  private checkpointActivated: boolean;
  private respawnPoint: SpawnPoint;
  private visitedKombiIds: Set<string>;
  private readonly initialSpawn: SpawnPoint;

  constructor(initialSpawn: SpawnPoint = { ...DEFAULT_SPAWN_POINT }) {
    this.initialSpawn = { ...initialSpawn };
    this.lives = INITIAL_LIVES;
    this.score = 0;
    this.tapesCollected = 0;
    this.powerCharges = 0;
    this.invulnerableUntilMs = 0;
    this.checkpointActivated = false;
    this.respawnPoint = { ...initialSpawn };
    this.visitedKombiIds = new Set<string>();
  }

  public getLives(): number {
    return this.lives;
  }

  public getMaxLives(): number {
    return MAX_LIVES;
  }

  public getScore(): number {
    return this.score;
  }

  public getTapesCollected(): number {
    return this.tapesCollected;
  }

  public getPowerCharges(): number {
    return this.powerCharges;
  }

  public getMaxPowerCharges(): number {
    return MAX_POWER_CHARGES;
  }

  public hasPower(): boolean {
    return this.powerCharges > 0;
  }

  public isCheckpointActivated(): boolean {
    return this.checkpointActivated;
  }

  public getRespawnPoint(): SpawnPoint {
    return { ...this.respawnPoint };
  }

  public hasVisitedKombi(kombiId: string): boolean {
    return this.visitedKombiIds.has(kombiId);
  }

  public getVisitedKombiIds(): string[] {
    return Array.from(this.visitedKombiIds);
  }

  public isInvulnerable(nowMs: number): boolean {
    return nowMs < this.invulnerableUntilMs;
  }

  public grantInvulnerability(nowMs: number, durationMs = INVULNERABILITY_DURATION_MS): void {
    this.invulnerableUntilMs = nowMs + durationMs;
  }

  public takeDamage(nowMs: number): DamageResult {
    if (this.isInvulnerable(nowMs)) {
      return {
        damaged: false,
        isGameOver: this.lives <= 0,
        lives: this.lives,
      };
    }

    this.lives = Math.max(0, this.lives - 1);
    if (this.lives > 0) {
      this.invulnerableUntilMs = nowMs + INVULNERABILITY_DURATION_MS;
    }

    return {
      damaged: true,
      isGameOver: this.lives <= 0,
      lives: this.lives,
    };
  }

  public handlePitFall(nowMs: number): DamageResult {
    this.lives = Math.max(0, this.lives - 1);
    if (this.lives > 0) {
      this.invulnerableUntilMs = nowMs + INVULNERABILITY_DURATION_MS;
    }

    return {
      damaged: true,
      isGameOver: this.lives <= 0,
      lives: this.lives,
    };
  }

  public collectTape(scoreMultiplier = 1.0): TapeCollectResult {
    const gainedPoints = Math.round(100 * scoreMultiplier);
    this.score += gainedPoints;
    this.tapesCollected += 1;

    let gainedExtraLife = false;
    if (
      this.tapesCollected > 0 &&
      this.tapesCollected % TAPES_PER_EXTRA_LIFE === 0 &&
      this.lives < MAX_LIVES
    ) {
      this.lives += 1;
      gainedExtraLife = true;
    }

    return {
      gainedPoints,
      gainedExtraLife,
      lives: this.lives,
      score: this.score,
      tapesCollected: this.tapesCollected,
    };
  }

  public collectExtraLifeTape(): ExtraLifeResult {
    if (this.lives < MAX_LIVES) {
      this.lives += 1;
      return { gainedExtraLife: true, lives: this.lives };
    }
    return { gainedExtraLife: false, lives: this.lives };
  }

  /** Coleta Fita Especial de Poder: desbloqueia/recarrega +4 cargas (máximo 8) */
  public collectPowerTape(): PowerTapeResult {
    this.powerCharges = Math.min(
      MAX_POWER_CHARGES,
      this.powerCharges + CHARGES_PER_POWER_TAPE
    );
    return {
      unlocked: this.powerCharges > 0,
      charges: this.powerCharges,
      maxCharges: MAX_POWER_CHARGES,
    };
  }

  /** Consome 1 carga ao disparar o poder exclusivo do integrante */
  public consumePowerCharge(): boolean {
    if (this.powerCharges <= 0) return false;
    this.powerCharges -= 1;
    return true;
  }

  public addBonusPoints(points: number): number {
    this.score += points;
    return this.score;
  }

  public checkCheckpoint(
    playerX: number,
    checkpointX: number,
    checkpointY: number
  ): CheckpointCheckResult {
    if (!this.checkpointActivated && playerX >= checkpointX) {
      this.checkpointActivated = true;
      this.respawnPoint = { x: checkpointX, y: checkpointY };
      return {
        activatedNow: true,
        checkpointActivated: true,
        respawnPoint: this.getRespawnPoint(),
      };
    }

    return {
      activatedNow: false,
      checkpointActivated: this.checkpointActivated,
      respawnPoint: this.getRespawnPoint(),
    };
  }

  /** Cria snapshot completo para entrar no estágio extra da Kombi */
  public createKombiSnapshot(
    memberId: BandMemberId,
    kombiId: string,
    returnPoint: SpawnPoint
  ): KombiStageSnapshot {
    this.visitedKombiIds.add(kombiId);
    return {
      memberId,
      kombiId,
      returnPoint: { ...returnPoint },
      lives: this.lives,
      score: this.score,
      tapesCollected: this.tapesCollected,
      powerCharges: this.powerCharges,
      checkpointActivated: this.checkpointActivated,
      respawnPoint: this.getRespawnPoint(),
      visitedKombiIds: this.getVisitedKombiIds(),
    };
  }

  /** Restaura estado ao retornar do estágio extra da Kombi para a Stage1Scene */
  public restoreFromKombiSnapshot(snapshot: KombiStageSnapshot): void {
    this.lives = Math.min(MAX_LIVES, Math.max(1, snapshot.lives));
    this.score = Math.max(0, snapshot.score);
    this.tapesCollected = Math.max(0, snapshot.tapesCollected);
    this.powerCharges = Math.min(MAX_POWER_CHARGES, Math.max(0, snapshot.powerCharges));
    this.checkpointActivated = snapshot.checkpointActivated;
    this.respawnPoint = { ...snapshot.respawnPoint };
    this.visitedKombiIds = new Set(snapshot.visitedKombiIds);
    this.invulnerableUntilMs = 0;
  }

  public resetFull(): void {
    this.lives = INITIAL_LIVES;
    this.score = 0;
    this.tapesCollected = 0;
    this.powerCharges = 0;
    this.invulnerableUntilMs = 0;
    this.checkpointActivated = false;
    this.respawnPoint = { ...this.initialSpawn };
    this.visitedKombiIds.clear();
  }

  public continueFromCheckpoint(checkpointPoint: SpawnPoint): void {
    this.lives = INITIAL_LIVES;
    this.powerCharges = 0;
    this.invulnerableUntilMs = 0;
    this.checkpointActivated = true;
    this.respawnPoint = { ...checkpointPoint };
  }
}
