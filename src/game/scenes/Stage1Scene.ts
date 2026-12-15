import Phaser from 'phaser';
import { generateAllCharacterTextures } from '../CharacterSprites';
import { musicPlayer } from '../MusicPlayer';
import { soundFX } from '../SoundFX';
import {
  BAND_MEMBERS,
  DEFAULT_BAND_MEMBER,
  type BandMemberId,
} from '../characters';
import { Player } from '../entities/Player';
import { gameEvents } from '../events/gameEvents';
import { resetVirtualInput } from '../input/virtualInput';

const WORLD_WIDTH = 3200;
const WORLD_HEIGHT = 450;
const GROUND_Y = 408;
const GROUND_HEIGHT = 84;
const STAGE_NAME = 'FASE 1 — RUMO À BRASÍLIA AMARELA';
const TAPE_TEXTURE_KEY = 'golden-cassette-tape';
const CAR_TEXTURE_KEY = 'brasilia-amarela';

interface StageSceneData {
  autoStart?: boolean;
  memberId?: BandMemberId;
}

export class Stage1Scene extends Phaser.Scene {
  private player!: Player;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private tapes!: Phaser.Physics.Arcade.Group;
  private goalZone!: Phaser.Physics.Arcade.Image;

  private selectedMember: BandMemberId = DEFAULT_BAND_MEMBER;
  private score = 0;
  private tapesCollected = 0;
  private totalTapes = 0;
  private hasStarted = false;
  private isStageCleared = false;
  private isFalling = false;
  private isHurryUpActive = false;
  private readonly hurryUpTriggerX = 2100;

  private unsubscribeStart?: () => void;
  private unsubscribeRestart?: () => void;
  private unsubscribeSelectCharacter?: () => void;

  constructor() {
    super({ key: 'Stage1Scene' });
  }

  public init(data?: StageSceneData): void {
    this.score = 0;
    this.tapesCollected = 0;
    this.totalTapes = 0;
    this.isStageCleared = false;
    this.isFalling = false;
    this.isHurryUpActive = false;
    this.hasStarted = Boolean(data?.autoStart);
    if (data?.memberId) {
      this.selectedMember = data.memberId;
    }
    musicPlayer.setTempoMultiplier(1.0);
  }

  public create(): void {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT + 160);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setRoundPixels(true);

    // Gera texturas pixel art dos 5 integrantes (4 poses cada) + itens da fase
    generateAllCharacterTextures(this);
    this.generateLevelTextures();

    this.buildRetroBackground();
    this.buildLevelGeometry();
    this.buildCollectibleTapes();
    this.buildFinalGoal();

    this.player = new Player(this, 88, 320, this.selectedMember);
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
    this.physics.add.overlap(
      this.player,
      this.goalZone,
      this.handleReachGoal,
      undefined,
      this
    );

    // Câmera suave seguindo o jogador com folga horizontal para dar visão à frente
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setFollowOffset(-75, 10);
    this.cameras.main.setDeadzone(70, 36);

    // Sincroniza estado inicial com a camada React
    gameEvents.emit('stage-restarted', {
      stageName: STAGE_NAME,
      totalTapes: this.totalTapes,
      memberId: this.selectedMember,
    });
    gameEvents.emit('score-changed', {
      score: this.score,
      tapesCollected: this.tapesCollected,
      totalTapes: this.totalTapes,
    });

    // Comandos vindos da interface React
    this.unsubscribeSelectCharacter = gameEvents.on('select-character', ({ memberId }) => {
      this.setCharacter(memberId);
    });

    this.unsubscribeStart = gameEvents.on('request-start', ({ memberId }) => {
      this.setCharacter(memberId);
      if (!this.hasStarted && !this.isStageCleared) {
        this.hasStarted = true;
        this.player.setControlEnabled(true);
      }
    });

    this.unsubscribeRestart = gameEvents.on('request-restart', ({ memberId }) => {
      this.scene.restart({ autoStart: true, memberId });
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      resetVirtualInput();
      musicPlayer.stop();
      musicPlayer.setTempoMultiplier(1.0);
      this.unsubscribeStart?.();
      this.unsubscribeRestart?.();
      this.unsubscribeSelectCharacter?.();
    });
  }

  /**
   * Troca o integrante ativo em tempo real (antes ou durante a fase),
   * aplicando maxSpeedX, jumpVelocity, dragX e scoreMultiplier.
   */
  public setCharacter(memberId: BandMemberId): void {
    const changed = this.selectedMember !== memberId;
    this.selectedMember = memberId;

    if (this.player && this.player.active) {
      this.player.setCharacter(memberId);

      // Feedback visual flutuante ao trocar de integrante com a fase em andamento
      if (changed && this.hasStarted && !this.isStageCleared) {
        const member = BAND_MEMBERS[memberId];
        const tag = this.add
          .text(this.player.x, this.player.y - 30, member.name.toUpperCase(), {
            fontFamily: '"Press Start 2P", monospace',
            fontSize: '9px',
            color: member.palette.cssAccent,
            backgroundColor: '#09090b',
            padding: { x: 4, y: 2 },
          })
          .setOrigin(0.5);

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

  public update(_time: number, delta: number): void {
    if (this.isStageCleared || this.isFalling) return;

    this.player.updatePlayer(delta, WORLD_WIDTH);

    // Acelera a trilha em 15% na reta final rumo à Brasília Amarela (estilo Super Mario)
    if (this.hasStarted && !this.isHurryUpActive && this.player.x >= this.hurryUpTriggerX) {
      this.isHurryUpActive = true;
      musicPlayer.setTempoMultiplier(1.15);
    }

    // Queda em buraco interrompe a trilha e reinicia a fase mantendo o integrante escolhido
    if (this.player.y > WORLD_HEIGHT + 45) {
      this.isFalling = true;
      this.player.setControlEnabled(false);
      musicPlayer.stop();
      soundFX.playFall();

      this.time.delayedCall(320, () => {
        this.scene.restart({ autoStart: true, memberId: this.selectedMember });
      });
    }
  }

  private generateLevelTextures(): void {
    // Textura da Fita K7 Dourada
    if (!this.textures.exists(TAPE_TEXTURE_KEY)) {
      const g = this.add.graphics();
      g.fillStyle(0x451a03, 1);
      g.fillRect(0, 0, 26, 18);
      g.fillStyle(0xfbbf24, 1);
      g.fillRect(2, 2, 22, 14);
      g.fillStyle(0xfef3c7, 1);
      g.fillRect(4, 4, 18, 4);
      g.fillStyle(0x18181b, 1);
      g.fillRect(6, 9, 4, 4);
      g.fillRect(16, 9, 4, 4);
      g.fillStyle(0x78350f, 1);
      g.fillRect(11, 10, 4, 2);

      g.generateTexture(TAPE_TEXTURE_KEY, 26, 18);
      g.destroy();
    }

    // Textura da "Brasília Amarela" (Objetivo Final)
    if (!this.textures.exists(CAR_TEXTURE_KEY)) {
      const g = this.add.graphics();

      g.fillStyle(0x09090b, 0.35);
      g.fillRect(6, 52, 100, 6);

      g.fillStyle(0x854d0e, 1);
      g.fillRect(4, 24, 104, 24);
      g.fillStyle(0xfacc15, 1);
      g.fillRect(6, 26, 100, 20);

      g.fillStyle(0x854d0e, 1);
      g.fillRect(22, 8, 66, 18);
      g.fillStyle(0xfde047, 1);
      g.fillRect(24, 10, 62, 16);

      g.fillStyle(0x38bdf8, 1);
      g.fillRect(28, 13, 24, 11);
      g.fillRect(56, 13, 26, 11);
      g.fillStyle(0xe0f2fe, 1);
      g.fillRect(30, 14, 6, 4);
      g.fillRect(58, 14, 6, 4);

      g.fillStyle(0xfef9c3, 1);
      g.fillRect(6, 35, 100, 3);
      g.fillStyle(0x18181b, 1);
      g.fillRect(52, 30, 6, 2);

      g.fillStyle(0xfef08a, 1);
      g.fillRect(102, 29, 4, 7);
      g.fillStyle(0xef4444, 1);
      g.fillRect(6, 29, 4, 7);

      g.fillStyle(0xd4d4d8, 1);
      g.fillRect(2, 41, 8, 4);
      g.fillRect(102, 41, 8, 4);

      g.fillStyle(0x18181b, 1);
      g.fillRect(18, 40, 18, 16);
      g.fillRect(76, 40, 18, 16);
      g.fillStyle(0xe4e4e7, 1);
      g.fillRect(23, 45, 8, 6);
      g.fillRect(81, 45, 8, 6);

      g.generateTexture(CAR_TEXTURE_KEY, 112, 58);
      g.destroy();
    }
  }

  private buildRetroBackground(): void {
    const skyBands = [
      { y: 0, h: 120, color: 0x1e1b4b },
      { y: 120, h: 100, color: 0x312e81 },
      { y: 220, h: 90, color: 0x4338ca },
      { y: 310, h: 140, color: 0x6366f1 },
    ];

    skyBands.forEach((band) => {
      this.add
        .rectangle(400, band.y + band.h / 2, 800, band.h, band.color)
        .setScrollFactor(0)
        .setDepth(-30);
    });

    this.add.circle(640, 125, 44, 0xf59e0b, 0.9).setScrollFactor(0.05).setDepth(-28);
    this.add.rectangle(640, 146, 92, 5, 0x312e81).setScrollFactor(0.05).setDepth(-27);
    this.add.rectangle(640, 156, 92, 6, 0x312e81).setScrollFactor(0.05).setDepth(-27);

    const buildings = [
      { x: 90, w: 70, h: 120 },
      { x: 180, w: 54, h: 165 },
      { x: 265, w: 86, h: 110 },
      { x: 380, w: 60, h: 190 },
      { x: 475, w: 96, h: 140 },
      { x: 600, w: 68, h: 175 },
      { x: 710, w: 82, h: 130 },
      { x: 840, w: 74, h: 185 },
      { x: 960, w: 92, h: 145 },
      { x: 1100, w: 66, h: 170 },
    ];

    buildings.forEach((b) => {
      this.add
        .rectangle(b.x, 380 - b.h / 2, b.w, b.h, 0x1e1b4b, 0.7)
        .setScrollFactor(0.2)
        .setDepth(-20);
    });

    const clouds = [
      { x: 140, y: 78, w: 76 },
      { x: 420, y: 105, w: 96 },
      { x: 760, y: 68, w: 82 },
      { x: 1120, y: 98, w: 92 },
      { x: 1520, y: 74, w: 86 },
      { x: 1920, y: 110, w: 100 },
    ];

    clouds.forEach((c) => {
      this.add
        .rectangle(c.x, c.y, c.w, 16, 0xc7d2fe, 0.45)
        .setScrollFactor(0.35)
        .setDepth(-15);
      this.add
        .rectangle(c.x, c.y - 10, c.w * 0.6, 12, 0xe0e7ff, 0.45)
        .setScrollFactor(0.35)
        .setDepth(-15);
    });
  }

  private buildLevelGeometry(): void {
    this.platforms = this.physics.add.staticGroup();

    const groundSegments: Array<{ startX: number; endX: number }> = [
      { startX: 0, endX: 760 },
      { startX: 890, endX: 1520 },
      { startX: 1690, endX: 2240 },
      { startX: 2480, endX: WORLD_WIDTH },
    ];

    groundSegments.forEach((seg) => {
      const width = seg.endX - seg.startX;
      const centerX = seg.startX + width / 2;

      const base = this.add.rectangle(centerX, GROUND_Y, width, GROUND_HEIGHT, 0x3f3f46);
      base.setStrokeStyle(2, 0x18181b);
      this.physics.add.existing(base, true);
      this.platforms.add(base);

      this.add.rectangle(centerX, GROUND_Y - GROUND_HEIGHT / 2 + 5, width, 10, 0x22c55e);
      this.add.rectangle(centerX, GROUND_Y - GROUND_HEIGHT / 2 + 12, width, 4, 0x15803d);
    });

    const suspendedPlatforms: Array<{ x: number; y: number; w: number }> = [
      { x: 320, y: 292, w: 120 },
      { x: 520, y: 230, w: 130 },
      { x: 825, y: 300, w: 96 },
      { x: 1090, y: 280, w: 140 },
      { x: 1300, y: 214, w: 130 },
      { x: 1605, y: 274, w: 110 },
      { x: 1890, y: 286, w: 120 },
      { x: 2070, y: 222, w: 120 },
      { x: 2310, y: 296, w: 92 },
      { x: 2430, y: 242, w: 92 },
      { x: 2680, y: 286, w: 140 },
    ];

    suspendedPlatforms.forEach((p) => {
      const plat = this.add.rectangle(p.x, p.y, p.w, 22, 0xd97706);
      plat.setStrokeStyle(2, 0x451a03);
      this.physics.add.existing(plat, true);
      this.platforms.add(plat);

      this.add.rectangle(p.x, p.y - 7, p.w - 6, 4, 0xfbbf24);
    });
  }

  private buildCollectibleTapes(): void {
    this.tapes = this.physics.add.group({
      allowGravity: false,
      immovable: true,
    });

    const tapePositions: Array<{ x: number; y: number }> = [
      { x: 220, y: 330 },
      { x: 320, y: 252 },
      { x: 520, y: 190 },
      { x: 670, y: 330 },
      { x: 825, y: 258 },
      { x: 1090, y: 240 },
      { x: 1300, y: 174 },
      { x: 1605, y: 232 },
      { x: 1890, y: 246 },
      { x: 2070, y: 182 },
      { x: 2310, y: 254 },
      { x: 2430, y: 200 },
      { x: 2680, y: 244 },
      { x: 2840, y: 330 },
    ];

    this.totalTapes = tapePositions.length;

    tapePositions.forEach((pos, idx) => {
      const tape = this.tapes.create(
        pos.x,
        pos.y,
        TAPE_TEXTURE_KEY
      ) as Phaser.Physics.Arcade.Image;
      tape.setOrigin(0.5);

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

  private buildFinalGoal(): void {
    const goalX = 3020;
    const goalY = GROUND_Y - GROUND_HEIGHT / 2 - 29;

    this.add.rectangle(goalX - 78, goalY - 22, 6, 104, 0xe4e4e7);
    this.add.rectangle(goalX - 54, goalY - 62, 42, 22, 0xfacc15).setStrokeStyle(2, 0x854d0e);

    this.goalZone = this.physics.add.staticImage(goalX, goalY, CAR_TEXTURE_KEY);

    this.add
      .text(goalX, goalY - 56, 'BRASILIA AMARELA', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        color: '#fef08a',
        backgroundColor: '#18181b',
        padding: { x: 6, y: 4 },
      })
      .setOrigin(0.5);
  }

  private handleCollectTape: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    tapeObj
  ) => {
    const tape = tapeObj as Phaser.Physics.Arcade.Image;
    if (!tape.active) return;

    tape.disableBody(true, true);
    this.tapesCollected += 1;

    // Aplica o scoreMultiplier do integrante (ex.: Sérgio ganha +150 por fita)
    const gainedPoints = Math.round(100 * this.player.getScoreMultiplier());
    this.score += gainedPoints;
    soundFX.playCollectTape();

    const popup = this.add
      .text(tape.x, tape.y - 8, `+${gainedPoints}`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        color: gainedPoints > 100 ? '#fb7185' : '#fde047',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: popup,
      y: popup.y - 26,
      alpha: 0,
      duration: 500,
      ease: 'Cubic.easeOut',
      onComplete: () => popup.destroy(),
    });

    gameEvents.emit('score-changed', {
      score: this.score,
      tapesCollected: this.tapesCollected,
      totalTapes: this.totalTapes,
    });
  };

  private handleReachGoal: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = () => {
    if (this.isStageCleared) return;

    this.isStageCleared = true;
    resetVirtualInput();
    this.player.setControlEnabled(false);
    musicPlayer.stop();

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.setAcceleration(0, 0);

    this.score += 500;
    soundFX.playStageClear();

    this.tweens.add({
      targets: this.goalZone,
      y: this.goalZone.y - 6,
      duration: 140,
      yoyo: true,
      repeat: 2,
      ease: 'Quad.easeOut',
    });

    gameEvents.emit('score-changed', {
      score: this.score,
      tapesCollected: this.tapesCollected,
      totalTapes: this.totalTapes,
    });

    gameEvents.emit('stage-completed', {
      score: this.score,
      tapesCollected: this.tapesCollected,
      totalTapes: this.totalTapes,
      stageName: STAGE_NAME,
      memberId: this.selectedMember,
    });
  };
}
