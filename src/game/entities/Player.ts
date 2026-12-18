import Phaser from 'phaser';
import {
  getMarioCharacterKey,
  type CharacterPose,
} from '../MarioStyleAssets';
import { soundFX } from '../SoundFX';
import {
  DEFAULT_BAND_MEMBER,
  STANDARD_AIR_CONTROL,
  STANDARD_DRAG_X,
  STANDARD_JUMP_VELOCITY,
  STANDARD_MAX_SPEED_X,
  STANDARD_SCORE_MULTIPLIER,
  STANDARD_STOMP_BOUNCE,
  type BandMemberId,
} from '../characters';
import { getVirtualInput } from '../input/virtualInput';

interface PlayerControls {
  cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  keyA: Phaser.Input.Keyboard.Key;
  keyD: Phaser.Input.Keyboard.Key;
  keyW: Phaser.Input.Keyboard.Key;
  keyS: Phaser.Input.Keyboard.Key;
  keySpace: Phaser.Input.Keyboard.Key;
  keyF: Phaser.Input.Keyboard.Key;
  keyX: Phaser.Input.Keyboard.Key;
  keyShift: Phaser.Input.Keyboard.Key;
}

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
  private hurtPoseTimer = 0;

  // Estados de postura e disparo de poder
  private crouching = false;
  private lookingUp = false;
  private downHeld = false;
  private powerCooldownTimer = 0;
  private wasPowerHeld = false;
  private pendingPowerFire = false;

  // Física 100% padronizada para todos os 5 integrantes
  private readonly maxSpeedX = STANDARD_MAX_SPEED_X * SPEED_SCALE;
  private readonly jumpVelocity = STANDARD_JUMP_VELOCITY * JUMP_SCALE;
  private readonly groundDrag = STANDARD_DRAG_X * DRAG_SCALE;
  private readonly airAccel = STANDARD_AIR_CONTROL;
  private readonly scoreMultiplier = STANDARD_SCORE_MULTIPLIER;

  private readonly groundAccel = 2300;
  private readonly turnBoostAccel = 3500;
  private readonly airDrag = 360;
  private readonly jumpCutMultiplier = 0.48;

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
    super(scene, x, y, getMarioCharacterKey(initialMember, 'idle'));

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(false);
    body.setMaxVelocity(this.maxSpeedX, 1380);
    this.applyStandingHitbox();

    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error('Phaser keyboard plugin não está disponível.');
    }

    this.controls = {
      cursors: keyboard.createCursorKeys(),
      keyA: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      keyD: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      keyW: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      keyS: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      keySpace: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      keyF: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      keyX: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.X),
      keyShift: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
    };

    this.setCharacter(initialMember);
    this.resetVisualAndInputState();
  }

  public getMemberId(): BandMemberId {
    return this.memberId;
  }

  public getScoreMultiplier(): number {
    return this.scoreMultiplier;
  }

  public getStompBounceVelocity(): number {
    return STANDARD_STOMP_BOUNCE;
  }

  public isCrouching(): boolean {
    return this.crouching;
  }

  public isDownHeld(): boolean {
    return this.downHeld;
  }

  public isLookingUp(): boolean {
    return this.lookingUp;
  }

  public consumePowerFireRequest(): boolean {
    if (!this.pendingPowerFire) return false;
    this.pendingPowerFire = false;
    return true;
  }

  private applyStandingHitbox(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(30, 56);
    body.setOffset(11, 7);
  }

  private applyCrouchingHitbox(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(30, 34);
    body.setOffset(11, 29);
  }

  /** Restaura estado ativo, escala, visibilidade, gravidade e flags de input */
  public resetVisualAndInputState(): void {
    this.wasJumpHeld = false;
    this.wasPowerHeld = false;
    this.pendingPowerFire = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.hurtPoseTimer = 0;
    this.runAnimTimer = 0;
    this.runFrameToggle = false;
    this.crouching = false;
    this.lookingUp = false;
    this.downHeld = false;
    this.powerCooldownTimer = 0;

    this.setActive(true);
    this.setAlpha(1);
    this.setScale(1);
    this.setVisible(true);
    this.clearTint();
    this.setFlipX(false);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.allowGravity = true;
    body.setMaxVelocity(this.maxSpeedX, 1380);
    body.setVelocity(0, 0);
    body.setAcceleration(0, 0);
    this.applyStandingHitbox();
    this.applyPose('idle', true);
  }

  public triggerHurtPose(durationMs = 380): void {
    this.hurtPoseTimer = durationMs;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.allowGravity = true;
    this.applyPose('hurt', true);
  }

  /** Troca o visual (sprite e instrumento) mantendo física padronizada idêntica */
  public setCharacter(memberId: BandMemberId): void {
    this.memberId = memberId;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setMaxVelocity(this.maxSpeedX, 1380);
    this.applyPose(this.currentPose, true);
  }

  public setControlEnabled(enabled: boolean): void {
    this.isControlEnabled = enabled;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!enabled) {
      this.wasJumpHeld = false;
      this.wasPowerHeld = false;
      this.pendingPowerFire = false;
      this.jumpBufferTimer = 0;
      this.crouching = false;
      this.lookingUp = false;
      this.downHeld = false;
      body.allowGravity = true;
      body.setAccelerationX(0);
      body.setDragX(this.groundDrag);
      this.applyStandingHitbox();
      if (this.hurtPoseTimer <= 0) {
        this.applyPose('idle');
      }
    }
  }

  private applyPose(pose: CharacterPose, force = false): void {
    if (!force && this.currentPose === pose) return;
    this.currentPose = pose;
    this.setTexture(getMarioCharacterKey(this.memberId, pose));
  }

  public updatePlayer(delta: number, worldWidth: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    if (this.hurtPoseTimer > 0) {
      this.hurtPoseTimer = Math.max(0, this.hurtPoseTimer - delta);
    }
    if (this.powerCooldownTimer > 0) {
      this.powerCooldownTimer = Math.max(0, this.powerCooldownTimer - delta);
    }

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
    const downDown =
      this.controls.cursors.down.isDown || this.controls.keyS.isDown || virtual.down;
    const upLookDown =
      this.controls.cursors.up.isDown || this.controls.keyW.isDown || virtual.up;
    const jumpDown = this.controls.keySpace.isDown || virtual.jump;
    const powerDown =
      this.controls.keyF.isDown ||
      this.controls.keyX.isDown ||
      this.controls.keyShift.isDown ||
      virtual.power;

    this.downHeld = downDown;

    const jumpJustPressed = jumpDown && !this.wasJumpHeld;
    const jumpJustReleased = !jumpDown && this.wasJumpHeld;
    this.wasJumpHeld = jumpDown;

    const powerJustPressed = powerDown && !this.wasPowerHeld;
    this.wasPowerHeld = powerDown;

    if (powerJustPressed && this.powerCooldownTimer <= 0) {
      this.pendingPowerFire = true;
      this.powerCooldownTimer = 260;
    }

    if (jumpJustPressed) {
      this.jumpBufferTimer = this.jumpBufferDurationMs;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
    }

    // Agachar (chão) e Olhar para cima (chão parado)
    const nextCrouch = onGround && downDown;
    if (nextCrouch !== this.crouching) {
      this.crouching = nextCrouch;
      if (this.crouching) {
        this.applyCrouchingHitbox();
      } else {
        this.applyStandingHitbox();
      }
    }

    this.lookingUp = onGround && !this.crouching && upLookDown && Math.abs(body.velocity.x) < 40;

    // Movimento horizontal padronizado
    if (this.crouching) {
      body.setAccelerationX(0);
      body.setDragX(this.groundDrag * 1.4);
      if (Math.abs(body.velocity.x) < 20) body.setVelocityX(0);
    } else if (leftDown && !rightDown) {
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

    // Pulo padronizado idêntico para todos os 5 integrantes (coyote time + jump buffer)
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      body.setVelocityY(this.jumpVelocity);
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      soundFX.playJump();
    }

    // Pulo variável padronizado (pulo curto ao soltar cedo, pulo alto ao segurar)
    if (jumpJustReleased && body.velocity.y < -220) {
      body.setVelocityY(body.velocity.y * this.jumpCutMultiplier);
    }

    // Descida acelerada padrão igual para todos ao apertar Baixo no ar
    if (!onGround && downDown && body.velocity.y < 760) {
      body.setVelocityY(Math.max(body.velocity.y + 80, 560));
    }

    // Pose articulada (hurt > jump > crouch > lookup > run1/run2 > idle)
    if (this.hurtPoseTimer > 0) {
      this.applyPose('hurt');
    } else if (!onGround) {
      this.applyPose('jump');
    } else if (this.crouching) {
      this.applyPose('crouch');
    } else if (this.lookingUp) {
      this.applyPose('lookup');
    } else if (Math.abs(body.velocity.x) > 25) {
      const animInterval = Math.max(70, 125 - Math.abs(body.velocity.x) * 0.1);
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
