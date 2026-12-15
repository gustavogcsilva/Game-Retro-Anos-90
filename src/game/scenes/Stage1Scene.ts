import Phaser from 'phaser';
import {
  generateAllCharacterTextures,
  getCharacterTextureKey,
} from '../CharacterSprites';
import { DESERT_TEXTURES, generateDesertTextures } from '../DesertAssets';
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

const WORLD_WIDTH = 3200;
const WORLD_HEIGHT = 450;
const GROUND_Y = 408;
const GROUND_HEIGHT = 84;
const ROAD_SURFACE_Y = GROUND_Y - GROUND_HEIGHT / 2; // y = 366
const CHECKPOINT_X = 1455;
const CHECKPOINT_RESPAWN_Y = ROAD_SURFACE_Y - 50;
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
  private readonly hurryUpTriggerX = 2100;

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
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT + 160);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setRoundPixels(true);

    // Gera todas as texturas 16-bit via código (personagens + deserto + checkpoint + final)
    generateAllCharacterTextures(this);
    generateDesertTextures(this);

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

    // Câmera suave seguindo o jogador com folga horizontal para ver obstáculos à frente
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setFollowOffset(-75, 10);
    this.cameras.main.setDeadzone(70, 36);

    // Sincroniza estado inicial com a camada React
    gameEvents.emit('stage-restarted', {
      stageName: STAGE_NAME,
      totalTapes: this.totalTapes,
      memberId: this.selectedMember,
      lives: this.rules.getLives(),
      maxLives: this.rules.getMaxLives(),
      hasCheckpoint: this.rules.isCheckpointActivated(),
    });
    this.emitHudSync();

    // Comandos vindos da UI React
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
        const tag = this.add
          .text(this.player.x, this.player.y - 30, member.name.toUpperCase(), {
            fontFamily: '"Press Start 2P", monospace',
            fontSize: '9px',
            color: member.palette.cssAccent,
            backgroundColor: '#09090b',
            padding: { x: 4, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(40);

        this.tweens.add({
          targets: tag,
          y: tag.y - 22,
          alpha: 0,
          duration: 650,
          ease: 'Cubic.easeOut',
          onComplete: () => tag.destroy(),
        });
      }
    }

    gameEvents.emit('character-changed', { memberId });
  }

  public update(time: number, delta: number): void {
    this.updateDesertEnemies(delta);

    if (this.isStageCleared || this.isGameOver) return;

    this.player.updatePlayer(delta, WORLD_WIDTH);

    // Finaliza o efeito de piscar assim que termina a invulnerabilidade de 1.5s
    if (!this.rules.isInvulnerable(time) && this.invulnBlinkTween) {
      this.invulnBlinkTween.stop();
      this.invulnBlinkTween = undefined;
      this.player.setAlpha(1);
    }

    // Verifica ativação do Checkpoint na metade da estrada para Santos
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

    // Acelera a música em 15% na reta final rumo à Brasília Amarela
    if (this.hasStarted && !this.isHurryUpActive && this.player.x >= this.hurryUpTriggerX) {
      this.isHurryUpActive = true;
      musicPlayer.setTempoMultiplier(1.15);
    }

    // Queda em buraco da estrada
    if (this.player.y > WORLD_HEIGHT + 45) {
      this.handlePitFall(time);
    }
  }

  // =========================================================================
  // 1. CENÁRIO DE DESERTO / SERTÃO 16-BIT (SNES) EM PARALLAX
  // =========================================================================
  private buildDesertParallaxBackground(): void {
    const skyBands = [
      { y: 0, h: 64, color: 0x0e7490 },
      { y: 64, h: 58, color: 0x0891b2 },
      { y: 122, h: 56, color: 0x38bdf8 },
      { y: 178, h: 56, color: 0xf59e0b },
      { y: 234, h: 64, color: 0xfb923c },
      { y: 298, h: 76, color: 0xfde047 },
      { y: 374, h: 76, color: 0xf59e0b },
    ];

    skyBands.forEach((band) => {
      this.add
        .rectangle(400, band.y + band.h / 2, 800, band.h, band.color)
        .setScrollFactor(0)
        .setDepth(-40);
    });

    // Sol estilizado 16-bit no horizonte
    const sunX = 635;
    const sunY = 148;
    this.add.circle(sunX, sunY, 54, 0xfef9c3, 0.92).setScrollFactor(0.04).setDepth(-38);
    this.add.circle(sunX, sunY, 44, 0xfacc15, 0.96).setScrollFactor(0.04).setDepth(-37);
    this.add.rectangle(sunX, sunY + 18, 110, 4, 0xfb923c).setScrollFactor(0.04).setDepth(-36);
    this.add.rectangle(sunX, sunY + 28, 110, 6, 0xfb923c).setScrollFactor(0.04).setDepth(-36);
    this.add.rectangle(sunX, sunY + 40, 110, 7, 0xfde047).setScrollFactor(0.04).setDepth(-36);

    const clouds = [
      { x: 130, y: 60, w: 90 },
      { x: 420, y: 86, w: 112 },
      { x: 780, y: 54, w: 84 },
      { x: 1160, y: 80, w: 102 },
    ];
    clouds.forEach((c) => {
      this.add
        .rectangle(c.x, c.y, c.w, 12, 0xfef9c3, 0.7)
        .setScrollFactor(0.08)
        .setDepth(-35);
      this.add
        .rectangle(c.x - 10, c.y - 8, c.w * 0.55, 10, 0xffffff, 0.7)
        .setScrollFactor(0.08)
        .setDepth(-35);
    });

    // Camada Parallax 1: Montanhas e chapadas áridas com sombreamento 16-bit
    const mesas = [
      { x: 90, w: 150, h: 96 },
      { x: 260, w: 190, h: 122 },
      { x: 470, w: 140, h: 86 },
      { x: 660, w: 210, h: 130 },
      { x: 900, w: 160, h: 100 },
      { x: 1120, w: 195, h: 118 },
      { x: 1340, w: 160, h: 92 },
    ];

    mesas.forEach((m) => {
      this.add
        .rectangle(m.x, 366 - m.h / 2, m.w, m.h, 0xb45309, 0.88)
        .setScrollFactor(0.15)
        .setDepth(-30);
      this.add
        .rectangle(m.x, 366 - m.h + 10, m.w * 0.72, 20, 0xc2410c, 0.92)
        .setScrollFactor(0.15)
        .setDepth(-29);
      this.add
        .rectangle(m.x, 366 - m.h + 3, m.w * 0.72, 6, 0xfb923c, 0.92)
        .setScrollFactor(0.15)
        .setDepth(-28);
    });

    // Camada Parallax 2: Dunas de areia, vegetação seca e cactos distantes
    const dunes = [
      { x: 110, w: 220, h: 42 },
      { x: 380, w: 260, h: 52 },
      { x: 690, w: 240, h: 38 },
      { x: 980, w: 280, h: 56 },
      { x: 1280, w: 240, h: 44 },
      { x: 1580, w: 270, h: 48 },
      { x: 1880, w: 240, h: 40 },
    ];

    dunes.forEach((d) => {
      this.add
        .rectangle(d.x, 366 - d.h / 2, d.w, d.h, 0xd97706, 0.92)
        .setScrollFactor(0.32)
        .setDepth(-22);
      this.add
        .rectangle(d.x, 366 - d.h + 4, d.w * 0.85, 6, 0xf59e0b, 0.92)
        .setScrollFactor(0.32)
        .setDepth(-21);
    });

    const bgCactiX = [170, 340, 560, 810, 1060, 1290, 1520, 1740];
    bgCactiX.forEach((x, idx) => {
      const h = idx % 2 === 0 ? 28 : 20;
      const baseY = 342;
      this.add.rectangle(x, baseY - h / 2, 6, h, 0x166534, 0.75).setScrollFactor(0.35).setDepth(-20);
      this.add.rectangle(x - 6, baseY - h * 0.55, 6, 4, 0x166534, 0.75).setScrollFactor(0.35).setDepth(-20);
      this.add.rectangle(x + 6, baseY - h * 0.65, 6, 4, 0x166534, 0.75).setScrollFactor(0.35).setDepth(-20);
      this.add
        .rectangle(x + 26, baseY - 4, 18, 8, 0x92400e, 0.8)
        .setScrollFactor(0.35)
        .setDepth(-20);
    });
  }

  // =========================================================================
  // 2. ESTRADA ASFALTADA 16-BIT E PLATAFORMAS SUSPENSAS
  // =========================================================================
  private buildRoadAndPlatforms(): void {
    this.platforms = this.physics.add.staticGroup();

    const roadSegments: Array<{ startX: number; endX: number }> = [
      { startX: 0, endX: 780 },
      { startX: 900, endX: 1520 },
      { startX: 1670, endX: 2230 },
      { startX: 2460, endX: WORLD_WIDTH },
    ];

    roadSegments.forEach((seg) => {
      const width = seg.endX - seg.startX;
      const centerX = seg.startX + width / 2;

      this.add
        .tileSprite(centerX, GROUND_Y, width, GROUND_HEIGHT, DESERT_TEXTURES.roadTile)
        .setDepth(2);

      const collider = this.add.rectangle(centerX, GROUND_Y, width, GROUND_HEIGHT);
      collider.setVisible(false);
      this.physics.add.existing(collider, true);
      this.platforms.add(collider);
    });

    const suspendedPlatforms: Array<{ x: number; y: number; w: number }> = [
      { x: 350, y: 288, w: 128 },
      { x: 540, y: 224, w: 128 },
      { x: 840, y: 296, w: 96 },
      { x: 1090, y: 274, w: 128 },
      { x: 1310, y: 210, w: 128 },
      { x: 1595, y: 272, w: 96 },
      { x: 1880, y: 282, w: 128 },
      { x: 2070, y: 218, w: 128 },
      { x: 2300, y: 292, w: 96 },
      { x: 2415, y: 238, w: 96 },
      { x: 2660, y: 284, w: 128 },
    ];

    suspendedPlatforms.forEach((p) => {
      this.add
        .tileSprite(p.x, p.y, p.w, 22, DESERT_TEXTURES.platformTile)
        .setDepth(4);

      const collider = this.add.rectangle(p.x, p.y, p.w, 22);
      collider.setVisible(false);
      this.physics.add.existing(collider, true);
      this.platforms.add(collider);
    });
  }

  // =========================================================================
  // 3. PLACAS DE RODOVIA E MARCO DE CHECKPOINT
  // =========================================================================
  private buildRoadSigns(): void {
    const signs: Array<{ x: number; label: string }> = [
      { x: 230, label: 'SIGA EM FRENTE' },
      { x: 1370, label: 'DIRECAO: SANTOS' },
      { x: 2560, label: 'SANTOS ->' },
    ];

    signs.forEach((sign) => {
      const signY = ROAD_SURFACE_Y - 38;
      this.add.image(sign.x, signY, DESERT_TEXTURES.roadSign).setDepth(3);

      this.add
        .text(sign.x, signY - 22, sign.label, {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: '7px',
          color: '#ffffff',
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(4);
    });
  }

  private buildCheckpointTotem(): void {
    const initialTex = this.rules.isCheckpointActivated()
      ? DESERT_TEXTURES.checkpointOn
      : DESERT_TEXTURES.checkpointOff;

    this.checkpointSprite = this.add
      .image(CHECKPOINT_X, ROAD_SURFACE_Y - 32, initialTex)
      .setDepth(6);
  }

  private activateCheckpointVisuals(): void {
    this.checkpointSprite.setTexture(DESERT_TEXTURES.checkpointOn);
    soundFX.playCheckpoint();

    this.tweens.add({
      targets: this.checkpointSprite,
      scaleX: 1.18,
      scaleY: 1.18,
      duration: 150,
      yoyo: true,
      ease: 'Back.easeOut',
    });

    this.spawnFloatingScore(
      CHECKPOINT_X,
      ROAD_SURFACE_Y - 76,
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
  // 4. CACTOS E BICHOS DO DESERTO
  // =========================================================================
  private buildCactiObstacles(): void {
    this.cacti = this.physics.add.staticGroup();

    const cactusConfigs: Array<{ x: number; tall: boolean }> = [
      { x: 430, tall: false },
      { x: 695, tall: true },
      { x: 1005, tall: false },
      { x: 1270, tall: true },
      { x: 1790, tall: false },
      { x: 2145, tall: true },
      { x: 2620, tall: false },
    ];

    cactusConfigs.forEach((cfg) => {
      const texture = cfg.tall ? DESERT_TEXTURES.cactusTall : DESERT_TEXTURES.cactusSmall;
      const height = cfg.tall ? 50 : 34;
      const y = ROAD_SURFACE_Y - height / 2 + 2;

      const cactus = this.cacti.create(cfg.x, y, texture) as Phaser.Physics.Arcade.Image;
      cactus.setDepth(8);

      const body = cactus.body as Phaser.Physics.Arcade.StaticBody;
      if (cfg.tall) {
        body.setSize(14, 38);
        body.setOffset(9, 10);
      } else {
        body.setSize(14, 24);
        body.setOffset(6, 8);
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
      { kind: 'scorpion', x: 570, y: ROAD_SURFACE_Y - 11, minX: 470, maxX: 650, speedX: 68 },
      { kind: 'goat', x: 1140, y: ROAD_SURFACE_Y - 17, minX: 1050, maxX: 1230, speedX: 82 },
      {
        kind: 'vulture',
        x: 1595,
        y: 205,
        minX: 1490,
        maxX: 1730,
        speedX: 95,
        waveAmplitude: 24,
      },
      { kind: 'scorpion', x: 1970, y: ROAD_SURFACE_Y - 11, minX: 1850, maxX: 2090, speedX: 74 },
      {
        kind: 'vulture',
        x: 2340,
        y: 188,
        minX: 2210,
        maxX: 2490,
        speedX: 102,
        waveAmplitude: 26,
      },
      // Bode Guardião na reta final antes da Brasília Amarela
      { kind: 'goat', x: 2770, y: ROAD_SURFACE_Y - 17, minX: 2680, maxX: 2850, speedX: 88 },
    ];

    spawns.forEach((cfg, index) => {
      const initialTexture =
        cfg.kind === 'goat'
          ? DESERT_TEXTURES.goat1
          : cfg.kind === 'scorpion'
            ? DESERT_TEXTURES.scorpion1
            : DESERT_TEXTURES.vulture1;

      const sprite = this.enemiesGroup.create(
        cfg.x,
        cfg.y,
        initialTexture
      ) as Phaser.Physics.Arcade.Image;
      sprite.setDepth(12);

      const body = sprite.body as Phaser.Physics.Arcade.Body;
      if (cfg.kind === 'goat') {
        body.setSize(32, 26);
        body.setOffset(5, 6);
      } else if (cfg.kind === 'scorpion') {
        body.setSize(24, 16);
        body.setOffset(4, 5);
      } else {
        body.setSize(28, 16);
        body.setOffset(5, 4);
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
      const frameInterval = enemy.kind === 'vulture' ? 210 : 180;
      if (enemy.animTimer >= frameInterval) {
        enemy.animTimer = 0;
        enemy.frameToggle = !enemy.frameToggle;

        if (enemy.kind === 'goat') {
          enemy.sprite.setTexture(
            enemy.frameToggle ? DESERT_TEXTURES.goat2 : DESERT_TEXTURES.goat1
          );
        } else if (enemy.kind === 'scorpion') {
          enemy.sprite.setTexture(
            enemy.frameToggle ? DESERT_TEXTURES.scorpion2 : DESERT_TEXTURES.scorpion1
          );
        } else {
          enemy.sprite.setTexture(
            enemy.frameToggle ? DESERT_TEXTURES.vulture2 : DESERT_TEXTURES.vulture1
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
      { x: 230, y: 315 },
      { x: 350, y: 248 },
      { x: 540, y: 184 },
      { x: 695, y: 282 },
      { x: 840, y: 254 },
      { x: 1090, y: 234 },
      { x: 1310, y: 170 },
      { x: 1595, y: 232 },
      { x: 1880, y: 242 },
      { x: 2070, y: 178 },
      { x: 2300, y: 250 },
      { x: 2415, y: 196 },
      { x: 2660, y: 242 },
      { x: 2835, y: 318 },
    ];

    this.totalTapes = tapePositions.length;

    tapePositions.forEach((pos, idx) => {
      const tape = this.tapes.create(
        pos.x,
        pos.y,
        DESERT_TEXTURES.tape
      ) as Phaser.Physics.Arcade.Image;
      tape.setOrigin(0.5).setDepth(10);

      this.tweens.add({
        targets: tape,
        y: pos.y - 7,
        duration: 750,
        delay: (idx % 4) * 140,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
    });
  }

  private buildExtraLifeTape(): void {
    // Fita K7 especial (+1 Vida) numa plataforma alta recompensando exploração
    this.extraLifeTape = this.physics.add
      .staticImage(1310, 128, DESERT_TEXTURES.extraLifeTape)
      .setDepth(11);

    this.tweens.add({
      targets: this.extraLifeTape,
      y: 120,
      duration: 680,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  // =========================================================================
  // 6. CENA FINAL: BRASÍLIA AMARELA + LOIRA + OS 5 INTEGRANTES ENTRANDO
  // =========================================================================
  private buildBrasiliaFinale(): void {
    const carX = 3035;
    const carY = ROAD_SURFACE_Y - 31;

    this.goalZone = this.physics.add
      .staticImage(carX, carY, DESERT_TEXTURES.brasilia)
      .setDepth(15);

    const girlX = carX - 88;
    const girlY = ROAD_SURFACE_Y - 22;
    this.add.image(girlX, girlY, DESERT_TEXTURES.blondeGirl).setDepth(10);

    const cigaretteTipX = girlX - 13;
    const cigaretteTipY = girlY - 9;

    this.smokeTimer = this.time.addEvent({
      delay: 460,
      loop: true,
      callback: () => {
        const puff = this.add
          .image(cigaretteTipX, cigaretteTipY, DESERT_TEXTURES.smokePuff)
          .setDepth(11)
          .setScale(0.65)
          .setAlpha(0.85);

        this.tweens.add({
          targets: puff,
          x: cigaretteTipX + Phaser.Math.Between(-10, 12),
          y: cigaretteTipY - Phaser.Math.Between(26, 40),
          scale: 1.35,
          alpha: 0,
          duration: 1350,
          ease: 'Sine.easeOut',
          onComplete: () => puff.destroy(),
        });
      },
    });

    this.add
      .text(carX, carY - 58, 'BRASILIA AMARELA', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        color: '#fef08a',
        backgroundColor: '#18181b',
        padding: { x: 6, y: 4 },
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
      tape.y - 8,
      `+${res.gainedPoints}`,
      res.gainedPoints > 100 ? '#fb7185' : '#fde047'
    );

    if (res.gainedExtraLife) {
      soundFX.playExtraLife();
      this.spawnFloatingScore(this.player.x, this.player.y - 34, '+1 FITA!', '#34d399');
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
      tape.y - 12,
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
      playerBody.velocity.y > 35 && playerBody.bottom <= enemyBody.center.y + 12;

    if (isStomping) {
      enemy.defeated = true;
      enemyBody.enable = false;

      playerBody.setVelocityY(-420);
      soundFX.playStomp();

      const stompPoints = Math.round(200 * this.player.getScoreMultiplier());
      this.rules.addBonusPoints(stompPoints);
      this.spawnFloatingScore(enemySprite.x, enemySprite.y - 14, `+${stompPoints}`, '#4ade80');
      this.emitHudSync();

      this.tweens.add({
        targets: enemySprite,
        scaleY: 0.25,
        y: enemySprite.y + 10,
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
    if (!result.damaged) return; // Ainda invulnerável

    this.emitHudSync();
    this.cameras.main.shake(150, 0.009);
    this.spawnFloatingScore(this.player.x, this.player.y - 24, label, '#f87171');

    if (result.isGameOver) {
      this.triggerGameOver();
      return;
    }

    // Perdeu 1 vida, mas continua jogando com recuo + 1.5s de invulnerabilidade piscando
    soundFX.playDamage();
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const knockDir = this.player.flipX ? 1 : -1;
    body.setVelocity(knockDir * 170, -290);
    this.startInvulnerabilityBlink();
  }

  private handlePitFall(now: number): void {
    const result = this.rules.handlePitFall(now);
    this.emitHudSync();

    if (result.isGameOver) {
      this.triggerGameOver();
      return;
    }

    // Renasce no Checkpoint (se ativado) ou no início, mantendo as fitas já coletadas!
    soundFX.playFall();
    const respawn = this.rules.getRespawnPoint();
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.setAcceleration(0, 0);
    this.player.setPosition(respawn.x, respawn.y);
    this.startInvulnerabilityBlink();
    this.spawnFloatingScore(
      respawn.x,
      respawn.y - 26,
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
    body.setVelocity(0, -240);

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

  /**
   * Sequência Final 16-bit: Os 5 integrantes entram um por um na Brasília Amarela,
   * os faróis acendem e o carro arranca acelerando para fora da tela!
   */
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
    const doorX = carX - 8;
    const doorY = carY + 6;

    this.spawnFloatingScore(carX, carY - 82, 'TODOS NA BRASILIA! +500', '#fef08a');

    // Cria fila dos 5 integrantes: o jogador atual + os outros 4 surgindo correndo
    const companions = BAND_MEMBER_LIST.filter((m) => m.id !== this.selectedMember);
    const paradeSprites: Array<{ sprite: Phaser.GameObjects.Sprite; memberId: BandMemberId }> = [
      { sprite: this.player, memberId: this.selectedMember },
    ];

    companions.forEach((member, idx) => {
      const startX = carX - 210 - idx * 36;
      const compSprite = this.add
        .sprite(startX, ROAD_SURFACE_Y - 19, getCharacterTextureKey(member.id, 'run1'))
        .setDepth(18);
      paradeSprites.push({ sprite: compSprite, memberId: member.id });
    });

    // Anima cada um dos 5 integrantes correndo/pulando e entrando na Brasília
    paradeSprites.forEach((entry, idx) => {
      const delay = idx * 240;
      const runToggleEvent = this.time.addEvent({
        delay: 110,
        repeat: 10,
        callback: () => {
          if (!entry.sprite.active) return;
          const nextPose =
            entry.sprite.texture.key.endsWith('run1') ? 'run2' : 'run1';
          entry.sprite.setTexture(getCharacterTextureKey(entry.memberId, nextPose));
        },
      });

      this.tweens.add({
        targets: entry.sprite,
        x: doorX,
        y: doorY - 4,
        duration: 520 + idx * 90,
        delay,
        ease: 'Quad.easeInOut',
        onComplete: () => {
          runToggleEvent.remove(false);
          entry.sprite.setTexture(getCharacterTextureKey(entry.memberId, 'jump'));

          // Entrando na porta da Brasília + balanço na suspensão do carro
          this.tweens.add({
            targets: entry.sprite,
            scaleX: 0.15,
            scaleY: 0.15,
            alpha: 0,
            y: doorY + 4,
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
            y: carY + 3,
            duration: 90,
            yoyo: true,
            ease: 'Quad.easeOut',
          });
        },
      });
    });

    // Após os 5 entrarem: acende farol, ronca motor e arranca para fora da tela!
    const launchDelay = paradeSprites.length * 240 + 680;
    this.time.delayedCall(launchDelay, () => {
      soundFX.playCarRev();

      const headlight = this.add
        .image(this.goalZone.x + 86, this.goalZone.y + 4, DESERT_TEXTURES.headlightBeam)
        .setDepth(16);

      // Fumaça 16-bit do escapamento durante a arrancada
      const exhaustEvent = this.time.addEvent({
        delay: 75,
        repeat: 12,
        callback: () => {
          const puff = this.add
            .image(this.goalZone.x - 66, this.goalZone.y + 18, DESERT_TEXTURES.exhaustPuff)
            .setDepth(14)
            .setScale(0.75);

          this.tweens.add({
            targets: puff,
            x: puff.x - Phaser.Math.Between(24, 52),
            y: puff.y - Phaser.Math.Between(10, 26),
            scale: 1.7,
            alpha: 0,
            duration: 460,
            ease: 'Cubic.easeOut',
            onComplete: () => puff.destroy(),
          });
        },
      });

      // Estrelas comemorativas
      for (let i = 0; i < 14; i += 1) {
        const spark = this.add
          .image(
            this.goalZone.x + Phaser.Math.Between(-40, 40),
            this.goalZone.y - Phaser.Math.Between(10, 40),
            DESERT_TEXTURES.victorySpark
          )
          .setDepth(35);

        this.tweens.add({
          targets: spark,
          x: spark.x + Phaser.Math.Between(-70, 70),
          y: spark.y - Phaser.Math.Between(40, 100),
          alpha: 0,
          scale: 1.5,
          duration: Phaser.Math.Between(550, 950),
          ease: 'Cubic.easeOut',
          onComplete: () => spark.destroy(),
        });
      }

      // Brasília Amarela acelera para fora da tela à direita!
      this.tweens.add({
        targets: [this.goalZone, headlight],
        x: '+=460',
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
        fontSize: '9px',
        color,
        stroke: '#09090b',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(40);

    this.tweens.add({
      targets: popup,
      y: popup.y - 28,
      alpha: 0,
      duration: 620,
      ease: 'Cubic.easeOut',
      onComplete: () => popup.destroy(),
    });
  }
}
