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

export interface CheckpointCheckResult {
  activatedNow: boolean;
  checkpointActivated: boolean;
  respawnPoint: SpawnPoint;
}

export const INITIAL_LIVES = 3;
export const MAX_LIVES = 5;
export const TAPES_PER_EXTRA_LIFE = 10;
export const INVULNERABILITY_DURATION_MS = 1500;
export const DEFAULT_SPAWN_POINT: Readonly<SpawnPoint> = { x: 140, y: 510 };

/**
 * Gerenciador puro (sem dependência de WebGL/Phaser) das regras de vidas,
 * invulnerabilidade temporária, pontuação de Fitas K7 e checkpoint.
 */
export class StageRulesManager {
  private lives: number;
  private score: number;
  private tapesCollected: number;
  private invulnerableUntilMs: number;
  private checkpointActivated: boolean;
  private respawnPoint: SpawnPoint;
  private readonly initialSpawn: SpawnPoint;

  constructor(initialSpawn: SpawnPoint = { ...DEFAULT_SPAWN_POINT }) {
    this.initialSpawn = { ...initialSpawn };
    this.lives = INITIAL_LIVES;
    this.score = 0;
    this.tapesCollected = 0;
    this.invulnerableUntilMs = 0;
    this.checkpointActivated = false;
    this.respawnPoint = { ...initialSpawn };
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

  public isCheckpointActivated(): boolean {
    return this.checkpointActivated;
  }

  public getRespawnPoint(): SpawnPoint {
    return { ...this.respawnPoint };
  }

  public isInvulnerable(nowMs: number): boolean {
    return nowMs < this.invulnerableUntilMs;
  }

  public grantInvulnerability(nowMs: number, durationMs = INVULNERABILITY_DURATION_MS): void {
    this.invulnerableUntilMs = nowMs + durationMs;
  }

  /**
   * Aplica 1 ponto de dano se o jogador não estiver na janela de invulnerabilidade (1.5s).
   */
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

  /**
   * Queda em buraco profundo: perde 1 vida (ignora invulnerabilidade) e verifica Game Over.
   */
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

  /**
   * Coleta uma Fita K7 dourada. A cada 10 fitas concede +1 vida (até MAX_LIVES = 5).
   */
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

  /**
   * Coleta uma Fita K7 especial extra-vida (até MAX_LIVES = 5).
   */
  public collectExtraLifeTape(): ExtraLifeResult {
    if (this.lives < MAX_LIVES) {
      this.lives += 1;
      return { gainedExtraLife: true, lives: this.lives };
    }
    return { gainedExtraLife: false, lives: this.lives };
  }

  public addBonusPoints(points: number): number {
    this.score += points;
    return this.score;
  }

  /**
   * Ativa o checkpoint uma única vez ao cruzar checkpointX.
   */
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

  /** Restaura estado completo para início da fase do zero */
  public resetFull(): void {
    this.lives = INITIAL_LIVES;
    this.score = 0;
    this.tapesCollected = 0;
    this.invulnerableUntilMs = 0;
    this.checkpointActivated = false;
    this.respawnPoint = { ...this.initialSpawn };
  }

  /** Continua a partir do checkpoint após Game Over, restaurando 3 vidas */
  public continueFromCheckpoint(checkpointPoint: SpawnPoint): void {
    this.lives = INITIAL_LIVES;
    this.invulnerableUntilMs = 0;
    this.checkpointActivated = true;
    this.respawnPoint = { ...checkpointPoint };
  }
}
