import Phaser from 'phaser';
import {
  MARIO_TEXTURES,
  generateMarioStyleAssets,
  getProjectileTextureKey,
} from '../MarioStyleAssets';
import { musicPlayer } from '../MusicPlayer';
import { soundFX } from '../SoundFX';
import {
  BAND_MEMBERS,
  DEFAULT_BAND_MEMBER,
  type BandMemberId,
} from '../characters';
import { Player } from '../entities/Player';
import { gameEvents } from '../events/gameEvents';
import {
  StageRulesManager,
  type KombiStageSnapshot,
} from '../gameRules';
import { resetVirtualInput } from '../input/virtualInput';

const BONUS_WORLD_WIDTH = 2480;
const BONUS_WORLD_HEIGHT = 720;
const GROUND_Y = 652;
const GROUND_HEIGHT = 136;
const ROAD_SURFACE_Y = GROUND_Y - GROUND_HEIGHT / 2;
const BONUS_DURATION_SEC = 25;

interface PowerBlock {
  sprite: Phaser.Physics.Arcade.Image;
  used: boolean;
  baseY: number;
}

/**
 * Estágio Extra da Kombi: sala bônus neon anos 90 com alta concentração de Fitas K7,
 * blocos de Fita Especial de Poder, tempo limite e Kombi de retorno para a Stage1Scene.
 */
export class BonusKombiScene extends Phaser.Scene {
  private player!: Player;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private powerBlocksGroup!: Phaser.Physics.Arcade.StaticGroup;
  private powerTapes!: Phaser.Physics.Arcade.Group;
  private projectiles!: Phaser.Physics.Arcade.Group;
  private tapes!: Phaser.Physics.Arcade.Group;
  private exitKombi!: Phaser.Physics.Arcade.Image;
  private timerText!: Phaser.GameObjects.Text;
  private countdownEvent?: Phaser.Time.TimerEvent;

  private snapshot!: KombiStageSnapshot;
  private rules = new StageRulesManager();
  private selectedMember: BandMemberId = DEFAULT_BAND_MEMBER;
  private remainingSeconds = BONUS_DURATION_SEC;
  private isExiting = false;

  private unsubscribeRestart?: () => void;
  private unsubscribeSelectChar?: () => void;

  constructor() {
    super({ key: 'BonusKombiScene' });
  }

  public init(data?: KombiStageSnapshot): void {
    this.isExiting = false;
    this.remainingSeconds = BONUS_DURATION_SEC;

    if (data) {
      this.snapshot = { ...data, visitedKombiIds: [...data.visitedKombiIds] };
      this.selectedMember = data.memberId;
      this.rules.restoreFromKombiSnapshot(this.snapshot);
    } else {
      this.selectedMember = DEFAULT_BAND_MEMBER;
      this.rules.resetFull();
      this.snapshot = this.rules.createKombiSnapshot(
        this.selectedMember,
        'kombi-1',
        { x: 1680, y: 508 }
      );
    }

    resetVirtualInput();
    musicPlayer.setTempoMultiplier(1.12);
  }

  public create(): void {
    this.physics.world.setBounds(0, 0, BONUS_WORLD_WIDTH, BONUS_WORLD_HEIGHT);
    this.cameras.main.setBounds(0, 0, BONUS_WORLD_WIDTH, BONUS_WORLD_HEIGHT);
    this.cameras.main.setRoundPixels(true);

    generateMarioStyleAssets(this);

    this.buildBonusBackground();
    this.buildBonusPlatforms();
    this.buildPowerBlocks();
    this.buildBonusTapes();
    this.buildExitKombi();

    this.projectiles = this.physics.add.group();
    this.powerTapes = this.physics.add.group({ allowGravity: false, immovable: true });

    this.player = new Player(this, 140, ROAD_SURFACE_Y - 70, this.selectedMember);
    this.player.resetVisualAndInputState();
    this.player.setDepth(20);
    this.player.setControlEnabled(true);

    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.projectiles, this.platforms);
    this.physics.add.collider(
      this.player,
      this.powerBlocksGroup,
      this.handleHitPowerBlock,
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
    this.physics.add.overlap(
      this.player,
      this.exitKombi,
      this.handleReachExitKombi,
      undefined,
      this
    );

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08, -140, 30);
    this.cameras.main.setDeadzone(80, 44);

    // Banner e timer fixo da sala bônus
    this.add
      .text(640, 76, 'ESTAGIO EXTRA DA KOMBI — COLETE FITAS K7!', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '14px',
        color: '#fef08a',
        backgroundColor: '#121212',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(50);

    this.timerText = this.add
      .text(640, 114, `TEMPO: ${this.remainingSeconds}s`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '13px',
        color: '#38bdf8',
        stroke: '#121212',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(50);

    this.countdownEvent = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (this.isExiting) return;
        this.remainingSeconds -= 1;
        this.timerText.setText(`TEMPO: ${Math.max(0, this.remainingSeconds)}s`);
        if (this.remainingSeconds <= 5) {
          this.timerText.setColor('#fb7185');
        }
        if (this.remainingSeconds <= 0) {
          this.returnToStage1();
        }
      },
    });

    this.emitHudSync();

    this.unsubscribeSelectChar = gameEvents.on('select-character', ({ memberId }) => {
      this.selectedMember = memberId;
      this.player.setCharacter(memberId);
      gameEvents.emit('character-changed', { memberId });
    });

    this.unsubscribeRestart = gameEvents.on(
      'request-restart',
      ({ memberId, fromCheckpoint }) => {
        this.cleanupBonusTimers();
        this.scene.start('Stage1Scene', {
          autoStart: true,
          memberId,
          fromCheckpoint: Boolean(fromCheckpoint),
        });
      }
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupBonusTimers();
      this.unsubscribeRestart?.();
      this.unsubscribeSelectChar?.();
    });
  }

  private cleanupBonusTimers(): void {
    this.countdownEvent?.remove(false);
    this.countdownEvent = undefined;
    resetVirtualInput();
  }

  public update(_time: number, delta: number): void {
    if (this.isExiting) return;

    this.player.updatePlayer(delta, BONUS_WORLD_WIDTH);

    // Câmera olha para cima suavemente ao pressionar Cima/Olhar
    const targetOffsetY = this.player.isLookingUp() ? 145 : 30;
    const currentOffsetY = this.cameras.main.followOffset.y;
    this.cameras.main.setFollowOffset(
      -140,
      Phaser.Math.Linear(currentOffsetY, targetOffsetY, 0.14)
    );

    // Disparo de poder também funciona na sala bônus
    if (this.player.consumePowerFireRequest()) {
      this.firePowerProjectile();
    }
  }

  private buildBonusBackground(): void {
    const bgBands = [
      { y: 0, h: 180, color: 0x1e1b4b },
      { y: 180, h: 180, color: 0x312e81 },
      { y: 360, h: 180, color: 0x4c1d95 },
      { y: 540, h: 180, color: 0x581c87 },
    ];
    bgBands.forEach((b) => {
      this.add
        .rectangle(640, b.y + b.h / 2, 1280, b.h, b.color)
        .setScrollFactor(0)
        .setDepth(-40);
    });

    // Holofotes neon anos 90 ao fundo
    for (let x = 220; x < BONUS_WORLD_WIDTH; x += 380) {
      this.add
        .rectangle(x, 300, 110, 600, 0x38bdf8, 0.08)
        .setAngle(-12)
        .setDepth(-30);
      this.add
        .rectangle(x + 170, 300, 110, 600, 0xf472b6, 0.08)
        .setAngle(12)
        .setDepth(-30);
    }
  }

  private buildBonusPlatforms(): void {
    this.platforms = this.physics.add.staticGroup();

    this.add
      .tileSprite(
        BONUS_WORLD_WIDTH / 2,
        GROUND_Y,
        BONUS_WORLD_WIDTH,
        GROUND_HEIGHT,
        MARIO_TEXTURES.roadTile
      )
      .setDepth(2);

    const floorCollider = this.add.rectangle(
      BONUS_WORLD_WIDTH / 2,
      GROUND_Y,
      BONUS_WORLD_WIDTH,
      GROUND_HEIGHT
    );
    floorCollider.setVisible(false);
    this.physics.add.existing(floorCollider, true);
    this.platforms.add(floorCollider);

    const plats: Array<{ x: number; y: number; w: number }> = [
      { x: 520, y: 455, w: 256 },
      { x: 920, y: 355, w: 256 },
      { x: 1360, y: 440, w: 256 },
      { x: 1780, y: 345, w: 256 },
    ];

    plats.forEach((p) => {
      this.add
        .tileSprite(p.x, p.y, p.w, 36, MARIO_TEXTURES.platformTile)
        .setDepth(4);
      const col = this.add.rectangle(p.x, p.y, p.w, 36);
      col.setVisible(false);
      this.physics.add.existing(col, true);
      this.platforms.add(col);
    });
  }

  private buildPowerBlocks(): void {
    this.powerBlocksGroup = this.physics.add.staticGroup();
    const positions = [
      { x: 520, y: 315 },
      { x: 1360, y: 300 },
    ];
    positions.forEach((pos) => {
      const sprite = this.powerBlocksGroup.create(
        pos.x,
        pos.y,
        MARIO_TEXTURES.powerBlockActive
      ) as Phaser.Physics.Arcade.Image;
      sprite.setDepth(7);
      const ref: PowerBlock = { sprite, used: false, baseY: pos.y };
      sprite.setData('powerBlockRef', ref);
    });
  }

  private buildBonusTapes(): void {
    this.tapes = this.physics.add.group({ allowGravity: false, immovable: true });

    const coords: Array<{ x: number; y: number }> = [
      { x: 300, y: 515 },
      { x: 365, y: 475 },
      { x: 430, y: 440 },
      { x: 495, y: 395 },
      { x: 560, y: 395 },
      { x: 760, y: 320 },
      { x: 840, y: 290 },
      { x: 920, y: 290 },
      { x: 1000, y: 290 },
      { x: 1180, y: 505 },
      { x: 1260, y: 460 },
      { x: 1340, y: 380 },
      { x: 1420, y: 380 },
      { x: 1620, y: 320 },
      { x: 1710, y: 280 },
      { x: 1790, y: 280 },
      { x: 1870, y: 280 },
      { x: 2040, y: 505 },
    ];

    coords.forEach((pos, idx) => {
      const tape = this.tapes.create(
        pos.x,
        pos.y,
        MARIO_TEXTURES.tape
      ) as Phaser.Physics.Arcade.Image;
      tape.setDepth(10);
      this.tweens.add({
        targets: tape,
        y: pos.y - 10,
        duration: 700,
        delay: (idx % 4) * 110,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
    });
  }

  private buildExitKombi(): void {
    const x = 2280;
    const y = ROAD_SURFACE_Y - 46;
    this.exitKombi = this.physics.add
      .staticImage(x, y, MARIO_TEXTURES.kombiVan)
      .setDepth(12);

    this.add
      .text(x, y - 66, 'SAIDA -> ESTRADA', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '10px',
        color: '#fef08a',
        backgroundColor: '#121212',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(13);
  }

  private handleHitPowerBlock: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    blockObj
  ) => {
    const sprite = blockObj as Phaser.Physics.Arcade.Image;
    const block = sprite.getData('powerBlockRef') as PowerBlock | undefined;
    if (!block || block.used) return;

    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    const bBody = sprite.body as Phaser.Physics.Arcade.StaticBody;
    if (!(pBody.touching.up && bBody.touching.down)) return;

    block.used = true;
    sprite.setTexture(MARIO_TEXTURES.powerBlockUsed);
    soundFX.playPowerUp();

    this.tweens.add({
      targets: sprite,
      y: block.baseY - 14,
      duration: 95,
      yoyo: true,
    });

    const pTape = this.powerTapes.create(
      sprite.x,
      block.baseY - 48,
      MARIO_TEXTURES.powerTape
    ) as Phaser.Physics.Arcade.Image;
    pTape.setDepth(14);
    this.tweens.add({
      targets: pTape,
      y: block.baseY - 62,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });
  };

  private handleCollectPowerTape: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    tapeObj
  ) => {
    const tape = tapeObj as Phaser.Physics.Arcade.Image;
    if (!tape.active) return;
    tape.disableBody(true, true);
    this.rules.collectPowerTape();
    soundFX.playPowerUp();
    this.emitHudSync();
  };

  private handleCollectTape: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (
    _playerObj,
    tapeObj
  ) => {
    const tape = tapeObj as Phaser.Physics.Arcade.Image;
    if (!tape.active) return;
    tape.disableBody(true, true);

    const res = this.rules.collectTape(this.player.getScoreMultiplier());
    soundFX.playCollectTape();
    if (res.gainedExtraLife) {
      soundFX.playExtraLife();
    }
    this.emitHudSync();
  };

  private firePowerProjectile(): void {
    if (!this.rules.consumePowerCharge()) return;
    const member = BAND_MEMBERS[this.selectedMember];
    soundFX.playShootPower();
    this.emitHudSync();

    const dir = this.player.flipX ? -1 : 1;
    const shootUp = this.player.isLookingUp();
    const proj = this.projectiles.create(
      this.player.x + (shootUp ? 0 : dir * 24),
      this.player.y - (shootUp ? 34 : 6),
      getProjectileTextureKey(member.power.id)
    ) as Phaser.Physics.Arcade.Image;
    proj.setDepth(18);
    const body = proj.body as Phaser.Physics.Arcade.Body;
    body.allowGravity = member.power.bounces;
    if (member.power.bounces) {
      body.setBounce(0.9, 0.82);
    }
    if (shootUp) {
      body.setVelocity(dir * 90, -760);
    } else {
      body.setVelocity(dir * member.power.speedX, member.power.bounces ? -280 : 0);
    }
    if (member.power.spins) {
      body.setAngularVelocity(dir * 520);
    }

    this.time.delayedCall(1200, () => {
      if (proj.active) proj.destroy();
    });
  }

  private handleReachExitKombi: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = () => {
    this.returnToStage1();
  };

  private returnToStage1(): void {
    if (this.isExiting) return;
    this.isExiting = true;
    this.cleanupBonusTimers();
    this.player.setControlEnabled(false);
    soundFX.playKombiEnter();

    const updatedSnapshot: KombiStageSnapshot = {
      ...this.snapshot,
      memberId: this.selectedMember,
      lives: this.rules.getLives(),
      score: this.rules.getScore(),
      tapesCollected: this.rules.getTapesCollected(),
      powerCharges: this.rules.getPowerCharges(),
      checkpointActivated: this.rules.isCheckpointActivated(),
      respawnPoint: this.rules.getRespawnPoint(),
      visitedKombiIds: this.rules.getVisitedKombiIds(),
    };

    this.time.delayedCall(260, () => {
      this.scene.start('Stage1Scene', {
        autoStart: true,
        memberId: this.selectedMember,
        kombiReturnSnapshot: updatedSnapshot,
      });
    });
  }

  private emitHudSync(): void {
    gameEvents.emit('score-changed', {
      score: this.rules.getScore(),
      tapesCollected: this.rules.getTapesCollected(),
      totalTapes: 19,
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
}
