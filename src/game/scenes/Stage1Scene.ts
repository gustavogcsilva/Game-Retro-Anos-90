import Phaser from 'phaser';
import {
  MARIO_TEXTURES,
  generateMarioStyleAssets,
  getMarioCharacterKey,
  getProjectileTextureKey,
} from '../MarioStyleAssets';
import { musicPlayer } from '../MusicPlayer';
import { soundFX } from '../SoundFX';
import {
  BAND_MEMBERS,
  BAND_MEMBER_LIST,
  DEFAULT_BAND_MEMBER,
  type BandMemberId,
} from '../characters';
import { Player } from '../entities/Player';
import { gameEvents } from '../events/gameEvents';
import {
  DEFAULT_SPAWN_POINT,
  INVULNERABILITY_DURATION_MS,
  StageRulesManager,
  type KombiStageSnapshot,
} from '../gameRules';
import { resetVirtualInput } from '../input/virtualInput';

const WORLD_WIDTH = 5200;
const WORLD_HEIGHT = 720;
const GROUND_Y = 652;
const GROUND_HEIGHT = 136;
const ROAD_SURFACE_Y = GROUND_Y - GROUND_HEIGHT / 2; // y = 584
const CHECKPOINT_X = 2320;
const CHECKPOINT_RESPAWN_Y = ROAD_SURFACE_Y - 76;
const BRASILIA_HOME_X = 4920;
const BRASILIA_HOME_Y = ROAD_SURFACE_Y - 50;
const BLONDE_HOME_X = BRASILIA_HOME_X - 144;
const BLONDE_HOME_Y = ROAD_SURFACE_Y - 36;
const STAGE_NAME = 'FASE 1 — PELADOS EM SANTOS';

interface StageSceneData {
  autoStart?: boolean;
  memberId?: BandMemberId;
  fromCheckpoint?: boolean;
  kombiReturnSnapshot?: KombiStageSnapshot;
}

type EnemyKind = 'goat' | 'scorpion' | 'vulture';

interface DesertEnemy {
  kind: EnemyKind;
  sprite: Phaser.Physics.Arcade.Image;
  minX: number;
  maxX: number;
  speedX: number;
  direction: -1 | 1;
  baseY: number;
  wavePhase: number;
  waveAmplitude: number;
  waveSpeed: number;
  animTimer: number;
  frameToggle: boolean;
  defeated: boolean;
}

interface BonusBlock {
  sprite: Phaser.Physics.Arcade.Image;
  used: boolean;
  baseY: number;
  kind: 'tape' | 'power';
}

interface KombiEntry {
  id: string;
  sprite: Phaser.GameObjects.Image;
  promptText: Phaser.GameObjects.Text;
  x: number;
  y: number;
}

export class Stage1Scene extends Phaser.Scene {
  private player!: Player;
  private mesaParallax!: Phaser.GameObjects.TileSprite;
  private hillsParallax!: Phaser.GameObjects.TileSprite;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private bonusBlocksGroup!: Phaser.Physics.Arcade.StaticGroup;
  private bonusBlocks: BonusBlock[] = [];
  private tapes!: Phaser.Physics.Arcade.Group;
  private powerTapes!: Phaser.Physics.Arcade.Group;
  private projectiles!: Phaser.Physics.Arcade.Group;
  private extraLifeTape?: Phaser.Physics.Arcade.Image;
  private cacti!: Phaser.Physics.Arcade.StaticGroup;
  private enemiesGroup!: Phaser.Physics.Arcade.Group;
  private enemies: DesertEnemy[] = [];
  private kombis: KombiEntry[] = [];
  private checkpointSprite!: Phaser.GameObjects.Image;
  private brasiliaSprite!: Phaser.Physics.Arcade.Image;
  private blondeSprite!: Phaser.GameObjects.Image;
  private invulnBlinkTween?: Phaser.Tweens.Tween;

  // Recursos explicitamente rastreados da sequência final e fumaça
  private finalTweens: Phaser.Tweens.Tween[] = [];
  private finalTimers: Phaser.Time.TimerEvent[] = [];
  private smokeTimerEvent?: Phaser.Time.TimerEvent;
  private companionSprites: Phaser.GameObjects.Sprite[] = [];
  private finalFxObjects: Phaser.GameObjects.GameObject[] = [];
  private sequenceGeneration = 0;

  private rules = new StageRulesManager(DEFAULT_SPAWN_POINT);
  private selectedMember: BandMemberId = DEFAULT_BAND_MEMBER;
  private initialSpawnOverride?: { x: number; y: number };
  private totalTapes = 0;
  private hasStarted = false;
  private stageFinished = false;
  private isGameOver = false;
  private isHandlingFall = false;
  private isHurryUpActive = false;
  private isRestarting = false;
  private isEnteringKombi = false;
  private readonly hurryUpTriggerX = 3400;

  private unsubscribeStart?: () => void;
  private unsubscribeRestart?: () => void;
  private unsubscribeSelectCharacter?: () => void;

  constructor() {
    super({ key: 'Stage1Scene' });
  }

  public init(data?: StageSceneData): void {
    this.sequenceGeneration += 1;
    this.totalTapes = 0;
    this.enemies = [];
    this.bonusBlocks = [];
    this.kombis = [];
    this.stageFinished = false;
    this.isGameOver = false;
    this.isHandlingFall = false;
    this.isHurryUpActive = false;
    this.isRestarting = false;
    this.isEnteringKombi = false;
    this.invulnBlinkTween = undefined;
    this.initialSpawnOverride = undefined;
    this.hasStarted = Boolean(data?.autoStart);

    if (data?.memberId) {
      this.selectedMember = data.memberId;
    }

    if (data?.kombiReturnSnapshot) {
      this.rules.restoreFromKombiSnapshot(data.kombiReturnSnapshot);
      this.selectedMember = data.kombiReturnSnapshot.memberId;
      this.initialSpawnOverride = { ...data.kombiReturnSnapshot.returnPoint };
    } else if (data?.fromCheckpoint) {
      this.rules.continueFromCheckpoint({
        x: CHECKPOINT_X,
        y: CHECKPOINT_RESPAWN_Y,
      });
    } else {
      this.rules.resetFull();
    }

    resetVirtualInput();
    musicPlayer.setTempoMultiplier(1.0);
  }

  public create(): void {
    this.cleanupFinalSequence();

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT + 260);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setRoundPixels(true);

    generateMarioStyleAssets(this);

    this.buildParallaxScenery();
    this.buildRoadAndPlatforms();
    this.buildBonusAndPowerBlocks();
    this.buildRoadSigns();
    this.buildCheckpointTotem();
    this.buildKombis();
    this.buildCactiObstacles();
    this.buildDesertEnemies();
    this.buildCollectibleTapes();
    this.buildExtraLifeTape();
    this.buildBrasiliaFinale();

    this.powerTapes = this.physics.add.group({ allowGravity: false, immovable: true });
    this.projectiles = this.physics.add.group();

    const spawn = this.initialSpawnOverride ?? this.rules.getRespawnPoint();
    this.player = new Player(this, spawn.x, spawn.y, this.selectedMember);
    this.player.resetVisualAndInputState();
    this.player.setDepth(20);
    this.player.setControlEnabled(this.hasStarted);

    if (this.hasStarted) {
      musicPlayer.start();
    }

    // Colisões e sobreposições Arcade
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.projectiles, this.platforms);
    this.physics.add.collider(
      this.player,
      this.bonusBlocksGroup,
      this.handleHitBonusBlock,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.player,
      this.tapes,
      this.handleCollectTape,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.player,
      this.powerTapes,
      this.handleCollectPowerTape,
      undefined,
      this
    );
    if (this.extraLifeTape) {
      this.physics.add.overlap(
        this.player,
        this.extraLifeTape,
        this.handleCollectExtraLifeTape,
        undefined,
        this
      );
    }
    this.physics.add.overlap(
      this.player,
      this.cacti,
      this.handleHitCactus,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.player,
      this.enemiesGroup,
      this.handleEnemyOverlap,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.projectiles,
      this.cacti,
      this.handleProjectileHitCactus,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.projectiles,
      this.enemiesGroup,
      this.handleProjectileHitEnemy,
      undefined,
      this
    );
    this.physics.add.overlap(
      this.player,
      this.brasiliaSprite,
      this.handleReachGoal,
      undefined,
      this
    );

    // Câmera suave com visão antecipada à frente (-180, 30) e zona morta
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08, -180, 30);
    this.cameras.main.setDeadzone(90, 48);

    gameEvents.emit('stage-restarted', {
      stageName: STAGE_NAME,
      totalTapes: this.totalTapes,
      memberId: this.selectedMember,
      lives: this.rules.getLives(),
      maxLives: this.rules.getMaxLives(),
      hasCheckpoint: this.rules.isCheckpointActivated(),
    });
    this.emitHudSync();

    this.unregisterEventListeners();

    this.unsubscribeSelectCharacter = gameEvents.on('select-character', ({ memberId }) => {
      this.setCharacter(memberId);
    });

    this.unsubscribeStart = gameEvents.on('request-start', ({ memberId }) => {
      this.setCharacter(memberId);
      if (!this.hasStarted && !this.stageFinished && !this.isGameOver) {
        this.hasStarted = true;
        this.player.setControlEnabled(true);
      }
    });

    this.unsubscribeRestart = gameEvents.on(
      'request-restart',
      ({ memberId, fromCheckpoint }) => {
        this.restartFullStage({
          memberId,
          fromCheckpoint: Boolean(fromCheckpoint),
        });
      }
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupFinalSequence();
      this.invulnBlinkTween?.stop();
      this.invulnBlinkTween = undefined;
      resetVirtualInput();
      if (!this.isEnteringKombi) {
        musicPlayer.stop();
        musicPlayer.setTempoMultiplier(1.0);
      }
      this.unregisterEventListeners();
    });

    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.cleanupFinalSequence();
      this.unregisterEventListeners();
    });
  }

  private cleanupFinalSequence(): void {
    this.sequenceGeneration += 1;

    this.finalTweens.forEach((tween) => {
      try {
        tween.stop();
        tween.remove();
      } catch {
        // Tween já removido
      }
    });
    this.finalTweens = [];

    this.finalTimers.forEach((timer) => {
      try {
        timer.remove(false);
      } catch {
        // Timer já encerrado
      }
    });
    this.finalTimers = [];

    if (this.smokeTimerEvent) {
      try {
        this.smokeTimerEvent.remove(false);
      } catch {
        // Ignora
      }
      this.smokeTimerEvent = undefined;
    }

    this.companionSprites.forEach((sprite) => {
      if (sprite && sprite.active && sprite !== this.player) {
        sprite.destroy();
      }
    });
    this.companionSprites = [];

    this.finalFxObjects.forEach((obj) => {
      if (obj && obj.active) {
        obj.destroy();
      }
    });
    this.finalFxObjects = [];
  }

  public restartFullStage(options?: {
    memberId?: BandMemberId;
    fromCheckpoint?: boolean;
  }): void {
    if (this.isRestarting) return;
    this.isRestarting = true;

    const targetMember = options?.memberId ?? this.selectedMember;
    const fromCheckpoint = Boolean(options?.fromCheckpoint);

    if (this.scene.isPaused()) {
      this.scene.resume();
    }

    this.cleanupFinalSequence();
    this.invulnBlinkTween?.stop();
    this.invulnBlinkTween = undefined;
    resetVirtualInput();
    musicPlayer.stop();
    musicPlayer.setTempoMultiplier(1.0);

    this.stageFinished = false;
    this.isGameOver = false;
    this.isHandlingFall = false;

    if (this.player && this.player.active) {
      this.player.resetVisualAndInputState();
    }

    this.scene.restart({
      autoStart: true,
      memberId: targetMember,
      fromCheckpoint,
    });
  }

  private unregisterEventListeners(): void {
    this.unsubscribeStart?.();
    this.unsubscribeRestart?.();
    this.unsubscribeSelectCharacter?.();
    this.unsubscribeStart = undefined;
    this.unsubscribeRestart = undefined;
    this.unsubscribeSelectCharacter = undefined;
  }

  public setCharacter(memberId: BandMemberId): void {
    const changed = this.selectedMember !== memberId;
    this.selectedMember = memberId;

    if (this.player && this.player.active) {
      this.player.setCharacter(memberId);

      if (changed && this.hasStarted && !this.stageFinished && !this.isGameOver) {
        const member = BAND_MEMBERS[memberId];
        this.spawnFloatingScore(
          this.player.x,
          this.player.y - 46,
          member.name.toUpperCase(),
          member.palette.cssAccent
        );
      }
    }

    gameEvents.emit('character-changed', { memberId });
  }

  public update(time: number, delta: number): void {
    const camX = this.cameras.main.scrollX;
    this.mesaParallax.tilePositionX = camX * 0.16;
    this.hillsParallax.tilePositionX = camX * 0.34;

    this.updateDesertEnemies(delta);

    if (this.stageFinished || this.isGameOver || this.isEnteringKombi) return;

    this.player.updatePlayer(delta, WORLD_WIDTH);

    // Câmera olha para cima suavemente ao pressionar Cima/Olhar (sem conflitar com pulo)
    const targetOffsetY = this.player.isLookingUp() ? 155 : 30;
    const currentOffsetY = this.cameras.main.followOffset.y;
    this.cameras.main.setFollowOffset(
      -180,
      Phaser.Math.Linear(currentOffsetY, targetOffsetY, 0.12)
    );

    // Disparo do poder exclusivo do integrante
    if (this.player.consumePowerFireRequest()) {
      this.fireMemberPower();
    }

    // Interação com as 2 Kombis temáticas da estrada (pressionar Baixo em frente à Kombi)
    this.updateKombiInteractions();

    if (!this.rules.isInvulnerable(time) && this.invulnBlinkTween) {
      this.invulnBlinkTween.stop();
      this.invulnBlinkTween = undefined;
      this.player.setAlpha(1);
    }

    if (this.hasStarted) {
      const cp = this.rules.checkCheckpoint(
        this.player.x,
        CHECKPOINT_X,
        CHECKPOINT_RESPAWN_Y
      );
      if (cp.activatedNow) {
        this.activateCheckpointVisuals();
      }
    }

    if (this.hasStarted && !this.isHurryUpActive && this.player.x >= this.hurryUpTriggerX) {
      this.isHurryUpActive = true;
      musicPlayer.setTempoMultiplier(1.15);
    }

    if (!this.isHandlingFall && this.player.y > WORLD_HEIGHT + 70) {
      this.handlePitFall(time);
    }
  }

  // =========================================================================
  // 1. PARALLAX, ESTRADA, PLATAFORMAS E BLOCOS DE FITA / PODER
  // =========================================================================
  private buildParallaxScenery(): void {
    this.add.image(640, 360, MARIO_TEXTURES.skyBg).setScrollFactor(0).setDepth(-40);

    const clouds = [
      { x: 200, y: 112, scale: 1.0 },
      { x: 650, y: 145, scale: 1.15 },
      { x: 1120, y: 98, scale: 0.95 },
      { x: 1620, y: 132, scale: 1.1 },
    ];
    clouds.forEach((c) => {
      this.add
        .image(c.x, c.y, MARIO_TEXTURES.cloud)
        .setScale(c.scale)
        .setScrollFactor(0.08)
        .setDepth(-34);
    });

    this.mesaParallax = this.add
      .tileSprite(640, ROAD_SURFACE_Y + 6, 1280, 260, MARIO_TEXTURES.mesaTile)
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(-30);

    this.hillsParallax = this.add
      .tileSprite(640, ROAD_SURFACE_Y + 10, 1280, 150, MARIO_TEXTURES.hillsTile)
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(-22);
  }

  private buildRoadAndPlatforms(): void {
    this.platforms = this.physics.add.staticGroup();

    const roadSegments: Array<{ startX: number; endX: number }> = [
      { startX: 0, endX: 1250 },
      { startX: 1440, endX: 2430 },
      { startX: 2670, endX: 3570 },
      { startX: 3940, endX: WORLD_WIDTH },
    ];

    roadSegments.forEach((seg) => {
      const width = seg.endX - seg.startX;
      const centerX = seg.startX + width / 2;

      this.add
        .tileSprite(centerX, GROUND_Y, width, GROUND_HEIGHT, MARIO_TEXTURES.roadTile)
        .setDepth(2);

      const collider = this.add.rectangle(centerX, GROUND_Y, width, GROUND_HEIGHT);
      collider.setVisible(false);
      this.physics.add.existing(collider, true);
      this.platforms.add(collider);
    });

    const suspendedPlatforms: Array<{ x: number; y: number; w: number }> = [
      { x: 560, y: 460, w: 192 },
      { x: 865, y: 356, w: 192 },
      { x: 1345, y: 472, w: 128 },
      { x: 1745, y: 438, w: 192 },
      { x: 2095, y: 336, w: 192 },
      { x: 2550, y: 434, w: 128 },
      { x: 3010, y: 450, w: 192 },
      { x: 3310, y: 348, w: 192 },
      { x: 3680, y: 466, w: 128 },
      { x: 3865, y: 380, w: 128 },
      { x: 4255, y: 454, w: 192 },
    ];

    suspendedPlatforms.forEach((p) => {
      this.add
        .tileSprite(p.x, p.y, p.w, 36, MARIO_TEXTURES.platformTile)
        .setDepth(4);

      const collider = this.add.rectangle(p.x, p.y, p.w, 36);
      collider.setVisible(false);
      this.physics.add.existing(collider, true);
      this.platforms.add(collider);
    });
  }

  private buildBonusAndPowerBlocks(): void {
    this.bonusBlocksGroup = this.physics.add.staticGroup();

    const blockConfigs: Array<{ x: number; y: number; kind: 'tape' | 'power' }> = [
      { x: 420, y: 448, kind: 'power' }, // Primeiro bloco de poder logo no início!
      { x: 960, y: 448, kind: 'tape' },
      { x: 1850, y: 315, kind: 'power' },
      { x: 3120, y: 325, kind: 'power' },
      { x: 4160, y: 340, kind: 'tape' },
    ];

    blockConfigs.forEach((cfg) => {
      const tex =
        cfg.kind === 'power'
          ? MARIO_TEXTURES.powerBlockActive
          : MARIO_TEXTURES.bonusBlockActive;
      const sprite = this.bonusBlocksGroup.create(
        cfg.x,
        cfg.y,
        tex
      ) as Phaser.Physics.Arcade.Image;
      sprite.setDepth(7);

      const ref: BonusBlock = { sprite, used: false, baseY: cfg.y, kind: cfg.kind };
      sprite.setData('bonusRef', ref);
      this.bonusBlocks.push(ref);
    });
  }

  private handleHitBonusBlock: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    blockObj
  ) => {
    const blockSprite = blockObj as Phaser.Physics.Arcade.Image;
    const block = blockSprite.getData('bonusRef') as BonusBlock | undefined;
    if (!block || block.used || this.stageFinished || this.isGameOver) return;

    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    const blockBody = blockSprite.body as Phaser.Physics.Arcade.StaticBody;

    const hitFromBelow =
      playerBody.touching.up &&
      blockBody.touching.down &&
      playerBody.top >= blockBody.bottom - 18;

    if (!hitFromBelow) return;

    block.used = true;
    blockSprite.setTexture(
      block.kind === 'power'
        ? MARIO_TEXTURES.powerBlockUsed
        : MARIO_TEXTURES.bonusBlockUsed
    );

    this.tweens.add({
      targets: blockSprite,
      y: block.baseY - 14,
      duration: 95,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    if (block.kind === 'power') {
      // Spawna Fita Especial de Poder que o jogador pode coletar!
      soundFX.playPowerUp();
      const powerTape = this.powerTapes.create(
        blockSprite.x,
        block.baseY - 46,
        MARIO_TEXTURES.powerTape
      ) as Phaser.Physics.Arcade.Image;
      powerTape.setDepth(14);
      this.tweens.add({
        targets: powerTape,
        y: block.baseY - 60,
        duration: 620,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.spawnFloatingScore(blockSprite.x, block.baseY - 38, 'FITA PODER!', '#f472b6');
      return;
    }

    const res = this.rules.collectTape(this.player.getScoreMultiplier());
    soundFX.playCollectTape();

    const poppedTape = this.add
      .image(blockSprite.x, block.baseY - 26, MARIO_TEXTURES.tape)
      .setDepth(18);
    this.tweens.add({
      targets: poppedTape,
      y: block.baseY - 82,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => poppedTape.destroy(),
    });

    this.spawnFloatingScore(
      blockSprite.x,
      block.baseY - 40,
      `+${res.gainedPoints}`,
      '#fde047'
    );
    if (res.gainedExtraLife) {
      soundFX.playExtraLife();
      this.spawnFloatingScore(this.player.x, this.player.y - 54, '+1 FITA!', '#34d399');
    }

    this.emitHudSync();
  };

  // =========================================================================
  // 2. KOMBIS NA ESTRADA -> ESTÁGIO EXTRA (BonusKombiScene)
  // =========================================================================
  private buildKombis(): void {
    const spots: Array<{ id: string; x: number }> = [
      { id: 'kombi-1', x: 1525 },
      { id: 'kombi-2', x: 3490 },
    ];

    spots.forEach((spot) => {
      const y = ROAD_SURFACE_Y - 46;
      const visited = this.rules.hasVisitedKombi(spot.id);
      const sprite = this.add
        .image(spot.x, y, MARIO_TEXTURES.kombiVan)
        .setDepth(6)
        .setAlpha(visited ? 0.58 : 1);

      const promptText = this.add
        .text(
          spot.x,
          y - 68,
          visited ? 'BONUS CONCLUIDO' : '▼ ABAIXAR: BONUS K7',
          {
            fontFamily: '"Press Start 2P", monospace',
            fontSize: '9px',
            color: visited ? '#a1a1aa' : '#38bdf8',
            backgroundColor: '#121212',
            padding: { x: 6, y: 4 },
          }
        )
        .setOrigin(0.5)
        .setDepth(12)
        .setVisible(false);

      this.kombis.push({ id: spot.id, sprite, promptText, x: spot.x, y });
    });
  }

  private updateKombiInteractions(): void {
    if (!this.hasStarted || this.isEnteringKombi) return;

    for (const kombi of this.kombis) {
      const near =
        Math.abs(this.player.x - kombi.x) < 76 &&
        Math.abs(this.player.y - kombi.y) < 70;
      kombi.promptText.setVisible(near);

      if (
        near &&
        !this.rules.hasVisitedKombi(kombi.id) &&
        this.player.isDownHeld() &&
        (this.player.body as Phaser.Physics.Arcade.Body).blocked.down
      ) {
        this.enterKombiBonus(kombi);
        return;
      }
    }
  }

  private enterKombiBonus(kombi: KombiEntry): void {
    this.isEnteringKombi = true;
    resetVirtualInput();
    this.player.setControlEnabled(false);
    soundFX.playKombiEnter();

    const snapshot = this.rules.createKombiSnapshot(
      this.selectedMember,
      kombi.id,
      { x: kombi.x + 125, y: ROAD_SURFACE_Y - 76 }
    );

    this.cleanupFinalSequence();
    this.time.delayedCall(220, () => {
      this.scene.start('BonusKombiScene', snapshot);
    });
  }

  // =========================================================================
  // 3. DISPARO DE PODER EXCLUSIVO E COLISÃO COM CACTOS / BICHOS
  // =========================================================================
  private fireMemberPower(): void {
    if (!this.rules.consumePowerCharge()) return;

    const member = BAND_MEMBERS[this.selectedMember];
    const power = member.power;
    soundFX.playShootPower();
    this.emitHudSync();

    const dir = this.player.flipX ? -1 : 1;
    const shootUp = this.player.isLookingUp();
    const startX = this.player.x + (shootUp ? 0 : dir * 24);
    const startY = this.player.y - (shootUp ? 34 : 6);

    const proj = this.projectiles.create(
      startX,
      startY,
      getProjectileTextureKey(power.id)
    ) as Phaser.Physics.Arcade.Image;
    proj.setDepth(18);

    const body = proj.body as Phaser.Physics.Arcade.Body;
    body.allowGravity = power.bounces || power.id === 'keytar-wave';

    if (power.bounces) {
      // Sérgio: baqueta quicando pela estrada
      body.setBounce(0.92, 0.84);
      body.setVelocity(shootUp ? dir * 140 : dir * power.speedX, shootUp ? -780 : -320);
    } else if (power.id === 'keytar-wave') {
      // Júlio: keytar/pulso harmônico em arco
      body.setGravityY(-950);
      body.setVelocity(shootUp ? dir * 120 : dir * power.speedX, shootUp ? -760 : -380);
    } else if (shootUp) {
      body.setVelocity(dir * 90, -820);
    } else {
      body.setVelocity(dir * power.speedX, 0);
    }

    if (power.spins) {
      body.setAngularVelocity(dir * 540);
    }

    const lifeTimer = this.time.delayedCall(1400, () => {
      if (proj.active) proj.destroy();
    });
    this.finalTimers.push(lifeTimer);
  }

  private handleProjectileHitCactus: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    projObj,
    cactusObj
  ) => {
    const proj = projObj as Phaser.Physics.Arcade.Image;
    const cactus = cactusObj as Phaser.Physics.Arcade.Image;
    if (!proj.active || !cactus.active) return;

    proj.destroy();
    cactus.disableBody(true, true);
    soundFX.playStomp();

    const pts = Math.round(120 * this.player.getScoreMultiplier());
    this.rules.addBonusPoints(pts);
    this.spawnFloatingScore(cactus.x, cactus.y - 16, `+${pts}`, '#4ade80');
    this.emitHudSync();
  };

  private handleProjectileHitEnemy: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    projObj,
    enemyObj
  ) => {
    const proj = projObj as Phaser.Physics.Arcade.Image;
    const enemySprite = enemyObj as Phaser.Physics.Arcade.Image;
    const enemy = enemySprite.getData('enemyRef') as DesertEnemy | undefined;
    if (!proj.active || !enemy || enemy.defeated) return;

    proj.destroy();
    enemy.defeated = true;
    (enemySprite.body as Phaser.Physics.Arcade.Body).enable = false;
    soundFX.playStomp();

    const pts = Math.round(200 * this.player.getScoreMultiplier());
    this.rules.addBonusPoints(pts);
    this.spawnFloatingScore(enemySprite.x, enemySprite.y - 18, `+${pts}`, '#f472b6');
    this.emitHudSync();

    this.tweens.add({
      targets: enemySprite,
      scaleY: 0.2,
      alpha: 0,
      duration: 200,
      onComplete: () => enemySprite.destroy(),
    });
  };

  private handleCollectPowerTape: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    tapeObj
  ) => {
    const tape = tapeObj as Phaser.Physics.Arcade.Image;
    if (!tape.active || this.isGameOver || this.stageFinished) return;

    tape.disableBody(true, true);
    const res = this.rules.collectPowerTape();
    const member = BAND_MEMBERS[this.selectedMember];
    soundFX.playPowerUp();
    this.spawnFloatingScore(
      tape.x,
      tape.y - 18,
      `${member.power.name.toUpperCase()} (${res.charges})!`,
      member.power.color
    );
    this.emitHudSync();
  };

  // =========================================================================
  // 4. PLACAS, CHECKPOINT, CACTOS, BICHOS E FITAS
  // =========================================================================
  private buildRoadSigns(): void {
    const signs: Array<{ x: number; label: string }> = [
      { x: 350, label: 'SIGA EM FRENTE' },
      { x: 2175, label: 'DIRECAO: SANTOS' },
      { x: 4095, label: 'SANTOS ->' },
    ];

    signs.forEach((sign) => {
      const signY = ROAD_SURFACE_Y - 60;
      this.add.image(sign.x, signY, MARIO_TEXTURES.roadSign).setDepth(3);

      this.add
        .text(sign.x, signY - 34, sign.label, {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '10px',
          color: '#ffffff',
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(4);
    });
  }

  private buildCheckpointTotem(): void {
    const initialTex = this.rules.isCheckpointActivated()
      ? MARIO_TEXTURES.checkpointOn
      : MARIO_TEXTURES.checkpointOff;

    this.checkpointSprite = this.add
      .image(CHECKPOINT_X, ROAD_SURFACE_Y - 52, initialTex)
      .setDepth(6);
  }

  private activateCheckpointVisuals(): void {
    this.checkpointSprite.setTexture(MARIO_TEXTURES.checkpointOn);
    soundFX.playCheckpoint();

    this.tweens.add({
      targets: this.checkpointSprite,
      scaleX: 1.18,
      scaleY: 1.18,
      duration: 160,
      yoyo: true,
      ease: 'Back.easeOut',
    });

    this.spawnFloatingScore(
      CHECKPOINT_X,
      ROAD_SURFACE_Y - 122,
      'CHECKPOINT ATIVADO!',
      '#fef08a'
    );

    gameEvents.emit('checkpoint-activated', {
      activated: true,
      x: CHECKPOINT_X,
      y: CHECKPOINT_RESPAWN_Y,
    });
  }

  private buildCactiObstacles(): void {
    this.cacti = this.physics.add.staticGroup();

    const cactusConfigs: Array<{ x: number; tall: boolean }> = [
      { x: 690, tall: false },
      { x: 1110, tall: true },
      { x: 1680, tall: false },
      { x: 2030, tall: true },
      { x: 2865, tall: false },
      { x: 3340, tall: true },
      { x: 4195, tall: false },
    ];

    cactusConfigs.forEach((cfg) => {
      const texture = cfg.tall ? MARIO_TEXTURES.cactusTall : MARIO_TEXTURES.cactusSmall;
      const height = cfg.tall ? 84 : 58;
      const y = ROAD_SURFACE_Y - height / 2 + 4;

      const cactus = this.cacti.create(cfg.x, y, texture) as Phaser.Physics.Arcade.Image;
      cactus.setDepth(8);

      const body = cactus.body as Phaser.Physics.Arcade.StaticBody;
      if (cfg.tall) {
        body.setSize(22, 62);
        body.setOffset(16, 16);
      } else {
        body.setSize(22, 42);
        body.setOffset(11, 12);
      }
      body.updateFromGameObject();
    });
  }

  private buildDesertEnemies(): void {
    this.enemiesGroup = this.physics.add.group({
      allowGravity: false,
      immovable: true,
    });

    const spawns: Array<{
      kind: EnemyKind;
      x: number;
      y: number;
      minX: number;
      maxX: number;
      speedX: number;
      waveAmplitude?: number;
    }> = [
      { kind: 'scorpion', x: 910, y: ROAD_SURFACE_Y - 16, minX: 755, maxX: 1040, speedX: 105 },
      { kind: 'goat', x: 1845, y: ROAD_SURFACE_Y - 26, minX: 1730, maxX: 1975, speedX: 125 },
      {
        kind: 'vulture',
        x: 2550,
        y: 330,
        minX: 2380,
        maxX: 2770,
        speedX: 145,
        waveAmplitude: 38,
      },
      { kind: 'scorpion', x: 3120, y: ROAD_SURFACE_Y - 16, minX: 2940, maxX: 3260, speedX: 112 },
      {
        kind: 'vulture',
        x: 3740,
        y: 300,
        minX: 3550,
        maxX: 3980,
        speedX: 155,
        waveAmplitude: 42,
      },
      { kind: 'goat', x: 4460, y: ROAD_SURFACE_Y - 26, minX: 4310, maxX: 4600, speedX: 135 },
    ];

    spawns.forEach((cfg, index) => {
      const initialTexture =
        cfg.kind === 'goat'
          ? MARIO_TEXTURES.goat1
          : cfg.kind === 'scorpion'
            ? MARIO_TEXTURES.scorpion1
            : MARIO_TEXTURES.vulture1;

      const sprite = this.enemiesGroup.create(
        cfg.x,
        cfg.y,
        initialTexture
      ) as Phaser.Physics.Arcade.Image;
      sprite.setDepth(12);

      const body = sprite.body as Phaser.Physics.Arcade.Body;
      if (cfg.kind === 'goat') {
        body.setSize(48, 40);
        body.setOffset(10, 10);
      } else if (cfg.kind === 'scorpion') {
        body.setSize(38, 24);
        body.setOffset(7, 8);
      } else {
        body.setSize(44, 24);
        body.setOffset(10, 8);
      }

      const enemy: DesertEnemy = {
        kind: cfg.kind,
        sprite,
        minX: cfg.minX,
        maxX: cfg.maxX,
        speedX: cfg.speedX,
        direction: -1,
        baseY: cfg.y,
        wavePhase: index * 1.4,
        waveAmplitude: cfg.waveAmplitude ?? 0,
        waveSpeed: 0.0042,
        animTimer: 0,
        frameToggle: false,
        defeated: false,
      };

      sprite.setData('enemyRef', enemy);
      this.enemies.push(enemy);
    });
  }

  private updateDesertEnemies(delta: number): void {
    const dtSec = delta / 1000;

    this.enemies.forEach((enemy) => {
      if (enemy.defeated || !enemy.sprite.active) return;

      enemy.sprite.x += enemy.direction * enemy.speedX * dtSec;
      if (enemy.sprite.x <= enemy.minX) {
        enemy.sprite.x = enemy.minX;
        enemy.direction = 1;
      } else if (enemy.sprite.x >= enemy.maxX) {
        enemy.sprite.x = enemy.maxX;
        enemy.direction = -1;
      }

      enemy.sprite.setFlipX(enemy.direction === 1);

      if (enemy.kind === 'vulture') {
        enemy.wavePhase += delta * enemy.waveSpeed;
        enemy.sprite.y = enemy.baseY + Math.sin(enemy.wavePhase) * enemy.waveAmplitude;
      }

      enemy.animTimer += delta;
      const frameInterval = enemy.kind === 'vulture' ? 200 : 175;
      if (enemy.animTimer >= frameInterval) {
        enemy.animTimer = 0;
        enemy.frameToggle = !enemy.frameToggle;

        if (enemy.kind === 'goat') {
          enemy.sprite.setTexture(
            enemy.frameToggle ? MARIO_TEXTURES.goat2 : MARIO_TEXTURES.goat1
          );
        } else if (enemy.kind === 'scorpion') {
          enemy.sprite.setTexture(
            enemy.frameToggle ? MARIO_TEXTURES.scorpion2 : MARIO_TEXTURES.scorpion1
          );
        } else {
          enemy.sprite.setTexture(
            enemy.frameToggle ? MARIO_TEXTURES.vulture2 : MARIO_TEXTURES.vulture1
          );
        }
      }
    });
  }

  private buildCollectibleTapes(): void {
    this.tapes = this.physics.add.group({
      allowGravity: false,
      immovable: true,
    });

    const tapePositions: Array<{ x: number; y: number }> = [
      { x: 350, y: 505 },
      { x: 560, y: 398 },
      { x: 865, y: 294 },
      { x: 1110, y: 452 },
      { x: 1345, y: 406 },
      { x: 1745, y: 374 },
      { x: 2095, y: 274 },
      { x: 2550, y: 372 },
      { x: 3010, y: 388 },
      { x: 3310, y: 286 },
      { x: 3680, y: 400 },
      { x: 3865, y: 314 },
      { x: 4255, y: 388 },
      { x: 4560, y: 508 },
    ];

    const tapeBlocksCount = this.bonusBlocks.filter((b) => b.kind === 'tape').length;
    this.totalTapes = tapePositions.length + tapeBlocksCount;

    tapePositions.forEach((pos, idx) => {
      const tape = this.tapes.create(
        pos.x,
        pos.y,
        MARIO_TEXTURES.tape
      ) as Phaser.Physics.Arcade.Image;
      tape.setOrigin(0.5).setDepth(10);

      this.tweens.add({
        targets: tape,
        y: pos.y - 10,
        duration: 760,
        delay: (idx % 4) * 140,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
    });
  }

  private buildExtraLifeTape(): void {
    this.extraLifeTape = this.physics.add
      .staticImage(2095, 206, MARIO_TEXTURES.extraLifeTape)
      .setDepth(11);

    this.tweens.add({
      targets: this.extraLifeTape,
      y: 194,
      duration: 680,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  private buildBrasiliaFinale(): void {
    this.brasiliaSprite = this.physics.add
      .staticImage(BRASILIA_HOME_X, BRASILIA_HOME_Y, MARIO_TEXTURES.brasilia)
      .setDepth(15)
      .setAlpha(1)
      .setScale(1)
      .setVisible(true)
      .setActive(true);

    this.blondeSprite = this.add
      .image(BLONDE_HOME_X, BLONDE_HOME_Y, MARIO_TEXTURES.blondeGirl)
      .setDepth(10)
      .setAlpha(1)
      .setScale(1)
      .setVisible(true)
      .setActive(true);

    this.startBlondeSmokeLoop();

    this.add
      .text(BRASILIA_HOME_X, BRASILIA_HOME_Y - 88, 'BRASILIA AMARELA', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        color: '#fef08a',
        backgroundColor: '#121212',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(11);
  }

  private startBlondeSmokeLoop(): void {
    if (this.smokeTimerEvent) {
      this.smokeTimerEvent.remove(false);
      this.smokeTimerEvent = undefined;
    }

    const gen = this.sequenceGeneration;
    this.smokeTimerEvent = this.time.addEvent({
      delay: 420,
      loop: true,
      callback: () => {
        if (gen !== this.sequenceGeneration || !this.blondeSprite.active) return;
        this.emitSmokePuff(BLONDE_HOME_X - 21, BLONDE_HOME_Y - 13);
      },
    });
  }

  private emitSmokePuff(x: number, y: number): void {
    const puff = this.add
      .image(x, y, MARIO_TEXTURES.smokePuff)
      .setDepth(11)
      .setScale(0.55)
      .setAlpha(0.85);

    this.finalFxObjects.push(puff);

    const tween = this.tweens.add({
      targets: puff,
      x: x + Phaser.Math.Between(-16, 18),
      y: y - Phaser.Math.Between(42, 64),
      scale: 1.65,
      alpha: 0,
      duration: 1450,
      ease: 'Sine.easeOut',
      onComplete: () => {
        if (puff.active) puff.destroy();
      },
    });
    this.finalTweens.push(tween);
  }

  // =========================================================================
  // INTERAÇÕES E SEQUÊNCIA FINAL RASTREADA
  // =========================================================================
  private handleCollectTape: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    tapeObj
  ) => {
    const tape = tapeObj as Phaser.Physics.Arcade.Image;
    if (!tape.active || this.isGameOver || this.stageFinished) return;

    tape.disableBody(true, true);
    const res = this.rules.collectTape(this.player.getScoreMultiplier());

    soundFX.playCollectTape();
    this.spawnFloatingScore(
      tape.x,
      tape.y - 12,
      `+${res.gainedPoints}`,
      res.gainedPoints > 100 ? '#fb7185' : '#fde047'
    );

    if (res.gainedExtraLife) {
      soundFX.playExtraLife();
      this.spawnFloatingScore(this.player.x, this.player.y - 54, '+1 FITA!', '#34d399');
    }

    this.emitHudSync();
  };

  private handleCollectExtraLifeTape: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    tapeObj
  ) => {
    const tape = tapeObj as Phaser.Physics.Arcade.Image;
    if (!tape.active || this.isGameOver || this.stageFinished) return;

    tape.disableBody(true, true);
    const res = this.rules.collectExtraLifeTape();
    soundFX.playExtraLife();
    this.spawnFloatingScore(
      tape.x,
      tape.y - 18,
      res.gainedExtraLife ? '+1 FITA!' : '+250',
      '#34d399'
    );
    if (!res.gainedExtraLife) {
      this.rules.addBonusPoints(250);
    }
    this.emitHudSync();
  };

  private handleHitCactus: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = () => {
    if (this.isGameOver || this.stageFinished || !this.hasStarted) return;
    this.applyDamageFromHazard('AI! CACTO!');
  };

  private handleEnemyOverlap: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    enemyObj
  ) => {
    if (this.isGameOver || this.stageFinished || !this.hasStarted) return;

    const enemySprite = enemyObj as Phaser.Physics.Arcade.Image;
    const enemy = enemySprite.getData('enemyRef') as DesertEnemy | undefined;
    if (!enemy || enemy.defeated) return;

    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    const enemyBody = enemySprite.body as Phaser.Physics.Arcade.Body;

    const isStomping =
      playerBody.velocity.y > 50 && playerBody.bottom <= enemyBody.center.y + 18;

    if (isStomping) {
      enemy.defeated = true;
      enemyBody.enable = false;

      // Sérgio recebe bounce elástico extra (-780 vs -610)
      playerBody.setVelocityY(this.player.getStompBounceVelocity());
      soundFX.playStomp();

      const stompPoints = Math.round(200 * this.player.getScoreMultiplier());
      this.rules.addBonusPoints(stompPoints);
      this.spawnFloatingScore(enemySprite.x, enemySprite.y - 22, `+${stompPoints}`, '#4ade80');
      this.emitHudSync();

      this.tweens.add({
        targets: enemySprite,
        scaleY: 0.25,
        y: enemySprite.y + 14,
        alpha: 0,
        duration: 240,
        ease: 'Quad.easeIn',
        onComplete: () => enemySprite.destroy(),
      });
    } else {
      const label =
        enemy.kind === 'goat'
          ? 'CABECADA DO BODE!'
          : enemy.kind === 'scorpion'
            ? 'PICADA!'
            : 'URUBU!';
      this.applyDamageFromHazard(label);
    }
  };

  private applyDamageFromHazard(label: string): void {
    const now = this.time.now;
    const result = this.rules.takeDamage(now);
    if (!result.damaged) return;

    this.emitHudSync();
    this.cameras.main.shake(150, 0.008);
    this.spawnFloatingScore(this.player.x, this.player.y - 40, label, '#f87171');
    this.player.triggerHurtPose(380);

    if (result.isGameOver) {
      this.triggerGameOver();
      return;
    }

    soundFX.playDamage();
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const knockDir = this.player.flipX ? 1 : -1;
    body.setVelocity(knockDir * 250, -420);
    this.startInvulnerabilityBlink();
  }

  private handlePitFall(now: number): void {
    this.isHandlingFall = true;
    const result = this.rules.handlePitFall(now);
    this.emitHudSync();

    if (result.isGameOver) {
      this.triggerGameOver();
      return;
    }

    soundFX.playFall();
    const respawn = this.rules.getRespawnPoint();
    this.player.resetVisualAndInputState();
    this.player.setPosition(respawn.x, respawn.y);
    this.startInvulnerabilityBlink();
    this.spawnFloatingScore(
      respawn.x,
      respawn.y - 42,
      this.rules.isCheckpointActivated() ? 'CHECKPOINT!' : '-1 FITA',
      '#fde047'
    );

    const fallTimer = this.time.delayedCall(250, () => {
      this.isHandlingFall = false;
    });
    this.finalTimers.push(fallTimer);
  }

  private startInvulnerabilityBlink(): void {
    this.invulnBlinkTween?.stop();
    this.player.setAlpha(0.35);
    this.invulnBlinkTween = this.tweens.add({
      targets: this.player,
      alpha: 1,
      duration: 95,
      yoyo: true,
      repeat: Math.ceil(INVULNERABILITY_DURATION_MS / 190),
      onComplete: () => {
        if (this.player && this.player.active) {
          this.player.setAlpha(1);
        }
      },
    });
  }

  private triggerGameOver(): void {
    if (this.isGameOver) return;
    this.isGameOver = true;
    resetVirtualInput();
    this.player.setControlEnabled(false);
    this.player.triggerHurtPose(1000);
    musicPlayer.stop();
    soundFX.playGameOver();

    this.player.setTint(0xef4444);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, -340);

    const gen = this.sequenceGeneration;
    const timer = this.time.delayedCall(550, () => {
      if (gen !== this.sequenceGeneration || !this.isGameOver) return;
      gameEvents.emit('game-over', {
        score: this.rules.getScore(),
        tapesCollected: this.rules.getTapesCollected(),
        totalTapes: this.totalTapes,
        stageName: STAGE_NAME,
        memberId: this.selectedMember,
        hasCheckpoint: this.rules.isCheckpointActivated(),
      });
    });
    this.finalTimers.push(timer);
  }

  private handleReachGoal: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = () => {
    if (this.stageFinished || this.isGameOver) return;
    this.playBandEnteringBrasiliaSequence();
  };

  private playBandEnteringBrasiliaSequence(): void {
    this.stageFinished = true;
    resetVirtualInput();
    this.player.setControlEnabled(false);
    this.invulnBlinkTween?.stop();
    this.invulnBlinkTween = undefined;
    this.player.setAlpha(1);
    musicPlayer.stop();

    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    playerBody.setVelocity(0, 0);
    playerBody.setAcceleration(0, 0);
    playerBody.allowGravity = false;

    this.rules.addBonusPoints(500);
    this.emitHudSync();
    soundFX.playStageClear();

    const gen = this.sequenceGeneration;
    const carX = this.brasiliaSprite.x;
    const carY = this.brasiliaSprite.y;
    const doorX = carX - 10;
    const doorY = carY + 10;

    this.spawnFloatingScore(carX, carY - 125, 'TODOS NA BRASILIA! +500', '#fef08a');

    const companions = BAND_MEMBER_LIST.filter((m) => m.id !== this.selectedMember);
    const paradeSprites: Array<{ sprite: Phaser.GameObjects.Sprite; memberId: BandMemberId }> = [
      { sprite: this.player, memberId: this.selectedMember },
    ];

    companions.forEach((member, idx) => {
      const startX = carX - 320 - idx * 56;
      const compSprite = this.add
        .sprite(startX, ROAD_SURFACE_Y - 33, getMarioCharacterKey(member.id, 'run1'))
        .setDepth(18);
      this.companionSprites.push(compSprite);
      paradeSprites.push({ sprite: compSprite, memberId: member.id });
    });

    paradeSprites.forEach((entry, idx) => {
      const delay = idx * 240;
      const runToggleTimer = this.time.addEvent({
        delay: 110,
        repeat: 10,
        callback: () => {
          if (gen !== this.sequenceGeneration || !entry.sprite.active) return;
          const nextPose = entry.sprite.texture.key.endsWith('run1') ? 'run2' : 'run1';
          entry.sprite.setTexture(getMarioCharacterKey(entry.memberId, nextPose));
        },
      });
      this.finalTimers.push(runToggleTimer);

      const moveTween = this.tweens.add({
        targets: entry.sprite,
        x: doorX,
        y: doorY - 6,
        duration: 520 + idx * 90,
        delay,
        ease: 'Quad.easeInOut',
        onComplete: () => {
          runToggleTimer.remove(false);
          if (gen !== this.sequenceGeneration || !entry.sprite.active) return;
          entry.sprite.setTexture(getMarioCharacterKey(entry.memberId, 'jump'));

          const enterTween = this.tweens.add({
            targets: entry.sprite,
            scaleX: 0.15,
            scaleY: 0.15,
            alpha: 0,
            y: doorY + 8,
            duration: 180,
            ease: 'Back.easeIn',
            onComplete: () => {
              if (entry.sprite !== this.player && entry.sprite.active) {
                entry.sprite.destroy();
              } else if (entry.sprite === this.player) {
                entry.sprite.setVisible(false);
              }
            },
          });
          this.finalTweens.push(enterTween);

          const bounceTween = this.tweens.add({
            targets: this.brasiliaSprite,
            y: carY + 5,
            duration: 90,
            yoyo: true,
            ease: 'Quad.easeOut',
          });
          this.finalTweens.push(bounceTween);
        },
      });
      this.finalTweens.push(moveTween);
    });

    const launchDelay = paradeSprites.length * 240 + 680;
    const launchTimer = this.time.delayedCall(launchDelay, () => {
      if (gen !== this.sequenceGeneration || !this.stageFinished) return;
      soundFX.playCarRev();

      const headlight = this.add
        .image(
          this.brasiliaSprite.x + 150,
          this.brasiliaSprite.y + 8,
          MARIO_TEXTURES.headlightBeam
        )
        .setDepth(16);
      this.finalFxObjects.push(headlight);

      const exhaustTimer = this.time.addEvent({
        delay: 75,
        repeat: 12,
        callback: () => {
          if (gen !== this.sequenceGeneration || !this.brasiliaSprite.active) return;
          const puff = this.add
            .image(
              this.brasiliaSprite.x - 108,
              this.brasiliaSprite.y + 28,
              MARIO_TEXTURES.exhaustPuff
            )
            .setDepth(14)
            .setScale(0.75);
          this.finalFxObjects.push(puff);

          const puffTween = this.tweens.add({
            targets: puff,
            x: puff.x - Phaser.Math.Between(36, 80),
            y: puff.y - Phaser.Math.Between(16, 40),
            scale: 1.85,
            alpha: 0,
            duration: 480,
            ease: 'Cubic.easeOut',
            onComplete: () => {
              if (puff.active) puff.destroy();
            },
          });
          this.finalTweens.push(puffTween);
        },
      });
      this.finalTimers.push(exhaustTimer);

      for (let i = 0; i < 16; i += 1) {
        const spark = this.add
          .image(
            this.brasiliaSprite.x + Phaser.Math.Between(-64, 64),
            this.brasiliaSprite.y - Phaser.Math.Between(14, 64),
            MARIO_TEXTURES.victorySpark
          )
          .setDepth(35);
        this.finalFxObjects.push(spark);

        const sparkTween = this.tweens.add({
          targets: spark,
          x: spark.x + Phaser.Math.Between(-110, 110),
          y: spark.y - Phaser.Math.Between(60, 150),
          alpha: 0,
          scale: 1.6,
          duration: Phaser.Math.Between(550, 950),
          ease: 'Cubic.easeOut',
          onComplete: () => {
            if (spark.active) spark.destroy();
          },
        });
        this.finalTweens.push(sparkTween);
      }

      const driveOffTween = this.tweens.add({
        targets: [this.brasiliaSprite, headlight],
        x: '+=720',
        duration: 1050,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          exhaustTimer.remove(false);
          if (headlight.active) headlight.destroy();

          if (gen !== this.sequenceGeneration || !this.stageFinished) return;
          gameEvents.emit('stage-completed', {
            score: this.rules.getScore(),
            tapesCollected: this.rules.getTapesCollected(),
            totalTapes: this.totalTapes,
            stageName: STAGE_NAME,
            memberId: this.selectedMember,
          });
        },
      });
      this.finalTweens.push(driveOffTween);
    });
    this.finalTimers.push(launchTimer);
  }

  private emitHudSync(): void {
    gameEvents.emit('score-changed', {
      score: this.rules.getScore(),
      tapesCollected: this.rules.getTapesCollected(),
      totalTapes: this.totalTapes,
    });
    gameEvents.emit('lives-changed', {
      lives: this.rules.getLives(),
      maxLives: this.rules.getMaxLives(),
    });
    gameEvents.emit('power-changed', {
      charges: this.rules.getPowerCharges(),
      maxCharges: this.rules.getMaxPowerCharges(),
    });
  }

  private spawnFloatingScore(
    x: number,
    y: number,
    text: string,
    color: string
  ): void {
    const popup = this.add
      .text(x, y, text, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '13px',
        color,
        stroke: '#121212',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(40);

    this.tweens.add({
      targets: popup,
      y: popup.y - 42,
      alpha: 0,
      duration: 640,
      ease: 'Cubic.easeOut',
      onComplete: () => popup.destroy(),
    });
  }
}
