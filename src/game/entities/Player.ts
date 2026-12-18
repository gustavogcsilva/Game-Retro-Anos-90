import Phaser from 'phaser';
import {
  getBit32CharacterKey,
  type CharacterPose,
} from '../Bit32Assets';
import { soundFX } from '../SoundFX';
import {
  BAND_MEMBERS,
  DEFAULT_BAND_MEMBER,
  type BandMemberId,
} from '../characters';
import { getVirtualInput } from '../input/virtualInput';

interface PlayerControls {
  cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  keyA: Phaser.Input.Keyboard.Key;
  keyD: Phaser.Input.Keyboard.Key;
  keyW: Phaser.Input.Keyboard.Key;
  keySpace: Phaser.Input.Keyboard.Key;
}

/** Fator proporcional para preservar o game feel na resolução 32-bit (1280x720) */
const SPEED_SCALE = 1.5;
const JUMP_SCALE = 1.44;
const DRAG_SCALE = 1.5;

export class Player extends Phaser.Physics.Arcade.Sprite {
  private controls: PlayerControls;
  private isControlEnabled = false;

  private memberId: BandMemberId = DEFAULT_BAND_MEMBER;
  private currentPose: CharacterPose = 'idle';
  private runAnimTimer = 0;
  private runFrameToggle = false;

  // Parâmetros dinâmicos por integrante (escalados para 1280x720)
  private maxSpeedX = BAND_MEMBERS[DEFAULT_BAND_MEMBER].stats.maxSpeedX * SPEED_SCALE;
  private jumpVelocity = BAND_MEMBERS[DEFAULT_BAND_MEMBER].stats.jumpVelocity * JUMP_SCALE;
  private groundDrag = BAND_MEMBERS[DEFAULT_BAND_MEMBER].stats.dragX * DRAG_SCALE;
  private scoreMultiplier = BAND_MEMBERS[DEFAULT_BAND_MEMBER].stats.scoreMultiplier;

  private readonly groundAccel = 2300;
  private readonly airAccel = 1650;
  private readonly turnBoostAccel = 3500;
  private readonly airDrag = 360;
  private readonly jumpCutMultiplier = 0.48;

  // Coyote Time e Jump Buffer
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private readonly coyoteDurationMs = 95;
  private readonly jumpBufferDurationMs = 110;
  private wasJumpHeld = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    initialMember: BandMemberId = DEFAULT_BAND_MEMBER
  ) {
    super(scene, x, y, getBit32CharacterKey(initialMember, 'idle'));

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(false);
    body.setSize(30, 56);
    body.setOffset(9, 5);

    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error('Phaser keyboard plugin não está disponível.');
    }

    this.controls = {
      cursors: keyboard.createCursorKeys(),
      keyA: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      keyD: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      keyW: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      keySpace: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
    };

    this.setCharacter(initialMember);
  }

  public getMemberId(): BandMemberId {
    return this.memberId;
  }

  public getScoreMultiplier(): number {
    return this.scoreMultiplier;
  }

  public setCharacter(memberId: BandMemberId): void {
    const config = BAND_MEMBERS[memberId];
    this.memberId = memberId;
    this.maxSpeedX = config.stats.maxSpeedX * SPEED_SCALE;
    this.jumpVelocity = config.stats.jumpVelocity * JUMP_SCALE;
    this.groundDrag = config.stats.dragX * DRAG_SCALE;
    this.scoreMultiplier = config.stats.scoreMultiplier;

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setMaxVelocity(this.maxSpeedX, 1380);
    this.applyPose(this.currentPose, true);
  }

  public setControlEnabled(enabled: boolean): void {
    this.isControlEnabled = enabled;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!enabled) {
      body.setAccelerationX(0);
      body.setDragX(this.groundDrag);
      this.applyPose('idle');
    }
  }

  private applyPose(pose: CharacterPose, force = false): void {
    if (!force && this.currentPose === pose) return;
    this.currentPose = pose;
    this.setTexture(getBit32CharacterKey(this.memberId, pose));
  }

  public updatePlayer(delta: number, worldWidth: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    if (this.x < 26) {
      this.x = 26;
      if (body.velocity.x < 0) body.setVelocityX(0);
    } else if (this.x > worldWidth - 26) {
      this.x = worldWidth - 26;
      if (body.velocity.x > 0) body.setVelocityX(0);
    }

    if (!this.isControlEnabled) {
      return;
    }

    const onGround = body.blocked.down;

    if (onGround) {
      this.coyoteTimer = this.coyoteDurationMs;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
    }

    const virtual = getVirtualInput();
    const leftDown =
      this.controls.cursors.left.isDown || this.controls.keyA.isDown || virtual.left;
    const rightDown =
      this.controls.cursors.right.isDown || this.controls.keyD.isDown || virtual.right;
    const jumpDown =
      this.controls.cursors.up.isDown ||
      this.controls.keyW.isDown ||
      this.controls.keySpace.isDown ||
      virtual.jump;

    const jumpJustPressed = jumpDown && !this.wasJumpHeld;
    const jumpJustReleased = !jumpDown && this.wasJumpHeld;
    this.wasJumpHeld = jumpDown;

    if (jumpJustPressed) {
      this.jumpBufferTimer = this.jumpBufferDurationMs;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
    }

    if (leftDown && !rightDown) {
      const isTurning = body.velocity.x > 35;
      const accel = isTurning
        ? this.turnBoostAccel
        : onGround
          ? this.groundAccel
          : this.airAccel;
      body.setAccelerationX(-accel);
      body.setDragX(0);
      this.setFlipX(true);
    } else if (rightDown && !leftDown) {
      const isTurning = body.velocity.x < -35;
      const accel = isTurning
        ? this.turnBoostAccel
        : onGround
          ? this.groundAccel
          : this.airAccel;
      body.setAccelerationX(accel);
      body.setDragX(0);
      this.setFlipX(false);
    } else {
      body.setAccelerationX(0);
      body.setDragX(onGround ? this.groundDrag : this.airDrag);
      if (onGround && Math.abs(body.velocity.x) < 18) {
        body.setVelocityX(0);
      }
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      body.setVelocityY(this.jumpVelocity);
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      soundFX.playJump();
    }

    if (jumpJustReleased && body.velocity.y < -220) {
      body.setVelocityY(body.velocity.y * this.jumpCutMultiplier);
    }

    if (!onGround) {
      this.applyPose('jump');
    } else if (Math.abs(body.velocity.x) > 25) {
      const animInterval = Math.max(70, 130 - Math.abs(body.velocity.x) * 0.1);
      this.runAnimTimer += delta;
      if (this.runAnimTimer >= animInterval) {
        this.runAnimTimer = 0;
        this.runFrameToggle = !this.runFrameToggle;
      }
      this.applyPose(this.runFrameToggle ? 'run1' : 'run2');
    } else {
      this.runAnimTimer = 0;
      this.applyPose('idle');
    }
  }
}
