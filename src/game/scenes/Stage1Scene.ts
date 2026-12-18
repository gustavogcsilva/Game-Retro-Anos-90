import Phaser from 'phaser';
import {
  BIT32_TEXTURES,
  generateBit32Assets,
  getBit32CharacterKey,
} from '../Bit32Assets';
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
} from '../gameRules';
import { resetVirtualInput } from '../input/virtualInput';

const WORLD_WIDTH = 5120;
const WORLD_HEIGHT = 720;
const GROUND_Y = 652;
const GROUND_HEIGHT = 136;
const ROAD_SURFACE_Y = GROUND_Y - GROUND_HEIGHT / 2; // y = 584
const CHECKPOINT_X = 2320;
const CHECKPOINT_RESPAWN_Y = ROAD_SURFACE_Y - 76;
const STAGE_NAME = 'FASE 1 — PELADOS EM SANTOS';

interface StageSceneData {
  autoStart?: boolean;
  memberId?: BandMemberId;
  fromCheckpoint?: boolean;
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

export class Stage1Scene extends Phaser.Scene {
  private player!: Player;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private tapes!: Phaser.Physics.Arcade.Group;
  private extraLifeTape?: Phaser.Physics.Arcade.Image;
  private cacti!: Phaser.Physics.Arcade.StaticGroup;
  private enemiesGroup!: Phaser.Physics.Arcade.Group;
  private enemies: DesertEnemy[] = [];
  private checkpointSprite!: Phaser.GameObjects.Image;
  private goalZone!: Phaser.Physics.Arcade.Image;
  private smokeTimer?: Phaser.Time.TimerEvent;
  private invulnBlinkTween?: Phaser.Tweens.Tween;

  private rules = new StageRulesManager(DEFAULT_SPAWN_POINT);
  private selectedMember: BandMemberId = DEFAULT_BAND_MEMBER;
  private totalTapes = 0;
  private hasStarted = false;
  private isStageCleared = false;
  private isGameOver = false;
  private isHurryUpActive = false;
  private readonly hurryUpTriggerX = 3360;

  private unsubscribeStart?: () => void;
  private unsubscribeRestart?: () => void;
  private unsubscribeSelectCharacter?: () => void;

  constructor() {
    super({ key: 'Stage1Scene' });
  }

  public init(data?: StageSceneData): void {
    this.totalTapes = 0;
    this.enemies = [];
    this.isStageCleared = false;
    this.isGameOver = false;
    this.isHurryUpActive = false;
    this.hasStarted = Boolean(data?.autoStart);

    if (data?.memberId) {
      this.selectedMember = data.memberId;
    }

    if (data?.fromCheckpoint) {
      this.rules.continueFromCheckpoint({
        x: CHECKPOINT_X,
        y: CHECKPOINT_RESPAWN_Y,
      });
    } else {
      this.rules.resetFull();
    }

    musicPlayer.setTempoMultiplier(1.0);
  }

  public create(): void {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT + 240);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Gera todos os assets 32-bit suaves via Canvas 2D procedural
    generateBit32Assets(this);

    this.buildDesertParallaxBackground();
    this.buildRoadAndPlatforms();
    this.buildRoadSigns();
    this.buildCheckpointTotem();
    this.buildCactiObstacles();
    this.buildDesertEnemies();
    this.buildCollectibleTapes();
    this.buildExtraLifeTape();
    this.buildBrasiliaFinale();

    const spawn = this.rules.getRespawnPoint();
    this.player = new Player(this, spawn.x, spawn.y, this.selectedMember);
    this.player.setDepth(20);
    this.player.setControlEnabled(this.hasStarted);

    if (this.hasStarted) {
      musicPlayer.start();
    }

    // Colisões e sobreposições Arcade
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.overlap(
      this.player,
      this.tapes,
      this.handleCollectTape,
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
      this.player,
      this.goalZone,
      this.handleReachGoal,
      undefined,
      this
    );

    // Câmera fluida com folga horizontal para ver cactos e bichos à frente
    this.cameras.main.startFollow(this.player, true, 0.11, 0.11);
    this.cameras.main.setFollowOffset(-120, 16);
    this.cameras.main.setDeadzone(110, 56);

    gameEvents.emit('stage-restarted', {
      stageName: STAGE_NAME,
      totalTapes: this.totalTapes,
      memberId: this.selectedMember,
      lives: this.rules.getLives(),
      maxLives: this.rules.getMaxLives(),
      hasCheckpoint: this.rules.isCheckpointActivated(),
    });
    this.emitHudSync();

    this.unsubscribeSelectCharacter = gameEvents.on('select-character', ({ memberId }) => {
      this.setCharacter(memberId);
    });

    this.unsubscribeStart = gameEvents.on('request-start', ({ memberId }) => {
      this.setCharacter(memberId);
      if (!this.hasStarted && !this.isStageCleared && !this.isGameOver) {
        this.hasStarted = true;
        this.player.setControlEnabled(true);
      }
    });

    this.unsubscribeRestart = gameEvents.on(
      'request-restart',
      ({ memberId, fromCheckpoint }) => {
        this.scene.restart({
          autoStart: true,
          memberId,
          fromCheckpoint: Boolean(fromCheckpoint),
        });
      }
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      resetVirtualInput();
      musicPlayer.stop();
      musicPlayer.setTempoMultiplier(1.0);
      this.smokeTimer?.remove(false);
      this.invulnBlinkTween?.stop();
      this.unsubscribeStart?.();
      this.unsubscribeRestart?.();
      this.unsubscribeSelectCharacter?.();
    });
  }

  public setCharacter(memberId: BandMemberId): void {
    const changed = this.selectedMember !== memberId;
    this.selectedMember = memberId;

    if (this.player && this.player.active) {
      this.player.setCharacter(memberId);

      if (changed && this.hasStarted && !this.isStageCleared && !this.isGameOver) {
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
    this.updateDesertEnemies(delta);

    if (this.isStageCleared || this.isGameOver) return;

    this.player.updatePlayer(delta, WORLD_WIDTH);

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

    if (this.player.y > WORLD_HEIGHT + 70) {
      this.handlePitFall(time);
    }
  }

  // =========================================================================
  // 1. CENÁRIO 32-BIT COM NÉVOA ATMOSFÉRICA, NUVENS VOLUMOSAS E CHAPADAS
  // =========================================================================
  private buildDesertParallaxBackground(): void {
    // Céu em gradiente contínuo suave + sol com halo radial
    this.add.image(640, 360, BIT32_TEXTURES.skyBg).setScrollFactor(0).setDepth(-40);

    // Nuvens volumosas (parallax muito lento)
    const clouds = [
      { x: 210, y: 110, scale: 1.05 },
      { x: 640, y: 145, scale: 1.2 },
      { x: 1120, y: 95, scale: 0.95 },
      { x: 1620, y: 135, scale: 1.15 },
    ];
    clouds.forEach((c) => {
      this.add
        .image(c.x, c.y, BIT32_TEXTURES.cloud)
        .setScale(c.scale)
        .setScrollFactor(0.08)
        .setDepth(-34);
    });

    // Camada Parallax 1: Chapadas distantes com névoa atmosférica
    const mesas = [
      { x: 200, key: BIT32_TEXTURES.mesa1, scale: 1.0 },
      { x: 560, key: BIT32_TEXTURES.mesa2, scale: 1.12 },
      { x: 960, key: BIT32_TEXTURES.mesa1, scale: 0.92 },
      { x: 1360, key: BIT32_TEXTURES.mesa2, scale: 1.08 },
      { x: 1780, key: BIT32_TEXTURES.mesa1, scale: 1.04 },
      { x: 2180, key: BIT32_TEXTURES.mesa2, scale: 1.0 },
    ];
    mesas.forEach((m) => {
      this.add
        .image(m.x, ROAD_SURFACE_Y + 6, m.key)
        .setOrigin(0.5, 1)
        .setScale(m.scale)
        .setScrollFactor(0.16)
        .setDepth(-30);
    });

    // Camada Parallax 2: Dunas curvas orgânicas e cactos distantes
    for (let x = 180; x <= 2800; x += 360) {
      this.add
        .image(x, ROAD_SURFACE_Y + 12, BIT32_TEXTURES.dune)
        .setOrigin(0.5, 1)
        .setScrollFactor(0.32)
        .setDepth(-22);
    }

    const bgCactiX = [280, 560, 920, 1340, 1740, 2120, 2540];
    bgCactiX.forEach((x, idx) => {
      this.add
        .image(
          x,
          ROAD_SURFACE_Y - 22,
          idx % 2 === 0 ? BIT32_TEXTURES.cactusTall : BIT32_TEXTURES.cactusSmall
        )
        .setOrigin(0.5, 1)
        .setScale(0.58)
        .setAlpha(0.68)
        .setTint(0x92400e)
        .setScrollFactor(0.35)
        .setDepth(-20);
    });
  }

  // =========================================================================
  // 2. ESTRADA ASFALTADA 32-BIT E PLATAFORMAS SUSPENSAS ARREDONDADAS
  // =========================================================================
  private buildRoadAndPlatforms(): void {
    this.platforms = this.physics.add.staticGroup();

    const roadSegments: Array<{ startX: number; endX: number }> = [
      { startX: 0, endX: 1250 },
      // Buraco 1: 1250..1440 (190px)
      { startX: 1440, endX: 2430 },
      // Buraco 2: 2430..2670 (240px)
      { startX: 2670, endX: 3570 },
      // Buraco 3: 3570..3940 (370px - atravessável via plataformas)
      { startX: 3940, endX: WORLD_WIDTH },
    ];

    roadSegments.forEach((seg) => {
      const width = seg.endX - seg.startX;
      const centerX = seg.startX + width / 2;

      this.add
        .tileSprite(centerX, GROUND_Y, width, GROUND_HEIGHT, BIT32_TEXTURES.roadTile)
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
        .tileSprite(p.x, p.y, p.w, 36, BIT32_TEXTURES.platformTile)
        .setDepth(4);

      const collider = this.add.rectangle(p.x, p.y, p.w, 36);
      collider.setVisible(false);
      this.physics.add.existing(collider, true);
      this.platforms.add(collider);
    });
  }

  // =========================================================================
  // 3. PLACAS DE RODOVIA E CHECKPOINT LUMINOSO 32-BIT
  // =========================================================================
  private buildRoadSigns(): void {
    const signs: Array<{ x: number; label: string }> = [
      { x: 370, label: 'SIGA EM FRENTE' },
      { x: 2175, label: 'DIRECAO: SANTOS' },
      { x: 4095, label: 'SANTOS ->' },
    ];

    signs.forEach((sign) => {
      const signY = ROAD_SURFACE_Y - 60;
      this.add.image(sign.x, signY, BIT32_TEXTURES.roadSign).setDepth(3);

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
      ? BIT32_TEXTURES.checkpointOn
      : BIT32_TEXTURES.checkpointOff;

    this.checkpointSprite = this.add
      .image(CHECKPOINT_X, ROAD_SURFACE_Y - 52, initialTex)
      .setDepth(6);
  }

  private activateCheckpointVisuals(): void {
    this.checkpointSprite.setTexture(BIT32_TEXTURES.checkpointOn);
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

  // =========================================================================
  // 4. CACTOS ORGÂNICOS E BICHOS DO DESERTO
  // =========================================================================
  private buildCactiObstacles(): void {
    this.cacti = this.physics.add.staticGroup();

    const cactusConfigs: Array<{ x: number; tall: boolean }> = [
      { x: 690, tall: false },
      { x: 1110, tall: true },
      { x: 1610, tall: false },
      { x: 2030, tall: true },
      { x: 2865, tall: false },
      { x: 3430, tall: true },
      { x: 4195, tall: false },
    ];

    cactusConfigs.forEach((cfg) => {
      const texture = cfg.tall ? BIT32_TEXTURES.cactusTall : BIT32_TEXTURES.cactusSmall;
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
      { kind: 'goat', x: 1825, y: ROAD_SURFACE_Y - 26, minX: 1680, maxX: 1965, speedX: 125 },
      {
        kind: 'vulture',
        x: 2550,
        y: 330,
        minX: 2380,
        maxX: 2770,
        speedX: 145,
        waveAmplitude: 38,
      },
      { kind: 'scorpion', x: 3150, y: ROAD_SURFACE_Y - 16, minX: 2960, maxX: 3340, speedX: 112 },
      {
        kind: 'vulture',
        x: 3740,
        y: 300,
        minX: 3530,
        maxX: 3980,
        speedX: 155,
        waveAmplitude: 42,
      },
      // Bode Guardião na reta final antes da Brasília Amarela
      { kind: 'goat', x: 4430, y: ROAD_SURFACE_Y - 26, minX: 4290, maxX: 4560, speedX: 135 },
    ];

    spawns.forEach((cfg, index) => {
      const initialTexture =
        cfg.kind === 'goat'
          ? BIT32_TEXTURES.goat1
          : cfg.kind === 'scorpion'
            ? BIT32_TEXTURES.scorpion1
            : BIT32_TEXTURES.vulture1;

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
            enemy.frameToggle ? BIT32_TEXTURES.goat2 : BIT32_TEXTURES.goat1
          );
        } else if (enemy.kind === 'scorpion') {
          enemy.sprite.setTexture(
            enemy.frameToggle ? BIT32_TEXTURES.scorpion2 : BIT32_TEXTURES.scorpion1
          );
        } else {
          enemy.sprite.setTexture(
            enemy.frameToggle ? BIT32_TEXTURES.vulture2 : BIT32_TEXTURES.vulture1
          );
        }
      }
    });
  }

  // =========================================================================
  // 5. COLETÁVEIS (FITAS K7 DOURADAS + FITA K7 EXTRA-VIDA)
  // =========================================================================
  private buildCollectibleTapes(): void {
    this.tapes = this.physics.add.group({
      allowGravity: false,
      immovable: true,
    });

    const tapePositions: Array<{ x: number; y: number }> = [
      { x: 370, y: 505 },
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
      { x: 4535, y: 508 },
    ];

    this.totalTapes = tapePositions.length;

    tapePositions.forEach((pos, idx) => {
      const tape = this.tapes.create(
        pos.x,
        pos.y,
        BIT32_TEXTURES.tape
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
      .staticImage(2095, 206, BIT32_TEXTURES.extraLifeTape)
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

  // =========================================================================
  // 6. CENA FINAL 32-BIT: BRASÍLIA AMARELA + LOIRA + 5 INTEGRANTES ENTRANDO
  // =========================================================================
  private buildBrasiliaFinale(): void {
    const carX = 4860;
    const carY = ROAD_SURFACE_Y - 50;

    this.goalZone = this.physics.add
      .staticImage(carX, carY, BIT32_TEXTURES.brasilia)
      .setDepth(15);

    const girlX = carX - 142;
    const girlY = ROAD_SURFACE_Y - 36;
    this.add.image(girlX, girlY, BIT32_TEXTURES.blondeGirl).setDepth(10);

    const cigaretteTipX = girlX - 21;
    const cigaretteTipY = girlY - 13;

    this.smokeTimer = this.time.addEvent({
      delay: 420,
      loop: true,
      callback: () => {
        const puff = this.add
          .image(cigaretteTipX, cigaretteTipY, BIT32_TEXTURES.smokePuff)
          .setDepth(11)
          .setScale(0.55)
          .setAlpha(0.85);

        this.tweens.add({
          targets: puff,
          x: cigaretteTipX + Phaser.Math.Between(-16, 18),
          y: cigaretteTipY - Phaser.Math.Between(42, 64),
          scale: 1.65,
          alpha: 0,
          duration: 1450,
          ease: 'Sine.easeOut',
          onComplete: () => puff.destroy(),
        });
      },
    });

    this.add
      .text(carX, carY - 88, 'BRASILIA AMARELA', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        color: '#fef08a',
        backgroundColor: '#18181b',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(11);
  }

  // =========================================================================
  // INTERAÇÕES: FITAS, DANO + INVULNERABILIDADE, STOMP E ANIMAÇÃO DE VITÓRIA
  // =========================================================================
  private handleCollectTape: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    tapeObj
  ) => {
    const tape = tapeObj as Phaser.Physics.Arcade.Image;
    if (!tape.active || this.isGameOver || this.isStageCleared) return;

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
    if (!tape.active || this.isGameOver || this.isStageCleared) return;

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
    if (this.isGameOver || this.isStageCleared || !this.hasStarted) return;
    this.applyDamageFromHazard('AI! CACTO!');
  };

  private handleEnemyOverlap: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    enemyObj
  ) => {
    if (this.isGameOver || this.isStageCleared || !this.hasStarted) return;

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

      playerBody.setVelocityY(-610);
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
    const result = this.rules.handlePitFall(now);
    this.emitHudSync();

    if (result.isGameOver) {
      this.triggerGameOver();
      return;
    }

    soundFX.playFall();
    const respawn = this.rules.getRespawnPoint();
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.setAcceleration(0, 0);
    this.player.setPosition(respawn.x, respawn.y);
    this.startInvulnerabilityBlink();
    this.spawnFloatingScore(
      respawn.x,
      respawn.y - 42,
      this.rules.isCheckpointActivated() ? 'CHECKPOINT!' : '-1 FITA',
      '#fde047'
    );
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
    musicPlayer.stop();
    soundFX.playGameOver();

    this.player.setTint(0xef4444);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, -340);

    this.time.delayedCall(550, () => {
      gameEvents.emit('game-over', {
        score: this.rules.getScore(),
        tapesCollected: this.rules.getTapesCollected(),
        totalTapes: this.totalTapes,
        stageName: STAGE_NAME,
        memberId: this.selectedMember,
        hasCheckpoint: this.rules.isCheckpointActivated(),
      });
    });
  }

  private handleReachGoal: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = () => {
    if (this.isStageCleared || this.isGameOver) return;

    this.isStageCleared = true;
    resetVirtualInput();
    this.player.setControlEnabled(false);
    this.invulnBlinkTween?.stop();
    this.player.setAlpha(1);
    musicPlayer.stop();

    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    playerBody.setVelocity(0, 0);
    playerBody.setAcceleration(0, 0);
    playerBody.allowGravity = false;

    this.rules.addBonusPoints(500);
    this.emitHudSync();
    soundFX.playStageClear();

    const carX = this.goalZone.x;
    const carY = this.goalZone.y;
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
        .sprite(startX, ROAD_SURFACE_Y - 32, getBit32CharacterKey(member.id, 'run1'))
        .setDepth(18);
      paradeSprites.push({ sprite: compSprite, memberId: member.id });
    });

    paradeSprites.forEach((entry, idx) => {
      const delay = idx * 240;
      const runToggleEvent = this.time.addEvent({
        delay: 110,
        repeat: 10,
        callback: () => {
          if (!entry.sprite.active) return;
          const nextPose = entry.sprite.texture.key.endsWith('run1') ? 'run2' : 'run1';
          entry.sprite.setTexture(getBit32CharacterKey(entry.memberId, nextPose));
        },
      });

      this.tweens.add({
        targets: entry.sprite,
        x: doorX,
        y: doorY - 6,
        duration: 520 + idx * 90,
        delay,
        ease: 'Quad.easeInOut',
        onComplete: () => {
          runToggleEvent.remove(false);
          entry.sprite.setTexture(getBit32CharacterKey(entry.memberId, 'jump'));

          this.tweens.add({
            targets: entry.sprite,
            scaleX: 0.15,
            scaleY: 0.15,
            alpha: 0,
            y: doorY + 8,
            duration: 180,
            ease: 'Back.easeIn',
            onComplete: () => {
              if (entry.sprite !== this.player) {
                entry.sprite.destroy();
              } else {
                entry.sprite.setVisible(false);
              }
            },
          });

          this.tweens.add({
            targets: this.goalZone,
            y: carY + 5,
            duration: 90,
            yoyo: true,
            ease: 'Quad.easeOut',
          });
        },
      });
    });

    const launchDelay = paradeSprites.length * 240 + 680;
    this.time.delayedCall(launchDelay, () => {
      soundFX.playCarRev();

      const headlight = this.add
        .image(this.goalZone.x + 150, this.goalZone.y + 8, BIT32_TEXTURES.headlightBeam)
        .setDepth(16);

      const exhaustEvent = this.time.addEvent({
        delay: 75,
        repeat: 12,
        callback: () => {
          const puff = this.add
            .image(this.goalZone.x - 108, this.goalZone.y + 28, BIT32_TEXTURES.exhaustPuff)
            .setDepth(14)
            .setScale(0.75);

          this.tweens.add({
            targets: puff,
            x: puff.x - Phaser.Math.Between(36, 80),
            y: puff.y - Phaser.Math.Between(16, 40),
            scale: 1.85,
            alpha: 0,
            duration: 480,
            ease: 'Cubic.easeOut',
            onComplete: () => puff.destroy(),
          });
        },
      });

      for (let i = 0; i < 16; i += 1) {
        const spark = this.add
          .image(
            this.goalZone.x + Phaser.Math.Between(-64, 64),
            this.goalZone.y - Phaser.Math.Between(14, 64),
            BIT32_TEXTURES.victorySpark
          )
          .setDepth(35);

        this.tweens.add({
          targets: spark,
          x: spark.x + Phaser.Math.Between(-110, 110),
          y: spark.y - Phaser.Math.Between(60, 150),
          alpha: 0,
          scale: 1.6,
          duration: Phaser.Math.Between(550, 950),
          ease: 'Cubic.easeOut',
          onComplete: () => spark.destroy(),
        });
      }

      this.tweens.add({
        targets: [this.goalZone, headlight],
        x: '+=720',
        duration: 1050,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          exhaustEvent.remove(false);
          headlight.destroy();

          gameEvents.emit('stage-completed', {
            score: this.rules.getScore(),
            tapesCollected: this.rules.getTapesCollected(),
            totalTapes: this.totalTapes,
            stageName: STAGE_NAME,
            memberId: this.selectedMember,
          });
        },
      });
    });
  };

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
        stroke: '#09090b',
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
