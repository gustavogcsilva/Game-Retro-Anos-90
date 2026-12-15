import Phaser from 'phaser';
import {
  getCharacterTextureKey,
  type CharacterPose,
} from '../CharacterSprites';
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

export class Player extends Phaser.Physics.Arcade.Sprite {
  private controls: PlayerControls;
  private isControlEnabled = false;

  private memberId: BandMemberId = DEFAULT_BAND_MEMBER;
  private currentPose: CharacterPose = 'idle';
  private runAnimTimer = 0;
  private runFrameToggle = false;

  // Parâmetros dinâmicos por integrante
  private maxSpeedX = BAND_MEMBERS[DEFAULT_BAND_MEMBER].stats.maxSpeedX;
  private jumpVelocity = BAND_MEMBERS[DEFAULT_BAND_MEMBER].stats.jumpVelocity;
  private groundDrag = BAND_MEMBERS[DEFAULT_BAND_MEMBER].stats.dragX;
  private scoreMultiplier = BAND_MEMBERS[DEFAULT_BAND_MEMBER].stats.scoreMultiplier;

  // Parâmetros base de aceleração e game feel estilo Mario 16-bit
  private readonly groundAccel = 1500;
  private readonly airAccel = 1100;
  private readonly turnBoostAccel = 2300;
  private readonly airDrag = 240;
  private readonly jumpCutMultiplier = 0.48;

  // Auxiliares de game feel (Coyote Time e Jump Buffer)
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
    super(scene, x, y, getCharacterTextureKey(initialMember, 'idle'));

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(false);
    body.setSize(20, 34);
    body.setOffset(4, 3);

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

  /** Aplica atributos e textura do integrante escolhido (Dinho, Bento, Júlio, Samuel ou Sérgio) */
  public setCharacter(memberId: BandMemberId): void {
    const config = BAND_MEMBERS[memberId];
    this.memberId = memberId;
    this.maxSpeedX = config.stats.maxSpeedX;
    this.jumpVelocity = config.stats.jumpVelocity;
    this.groundDrag = config.stats.dragX;
    this.scoreMultiplier = config.stats.scoreMultiplier;

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setMaxVelocity(this.maxSpeedX, 920);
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
    this.setTexture(getCharacterTextureKey(this.memberId, pose));
  }

  public updatePlayer(delta: number, worldWidth: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    // Limites horizontais da fase (permite cair nos buracos)
    if (this.x < 16) {
      this.x = 16;
      if (body.velocity.x < 0) body.setVelocityX(0);
    } else if (this.x > worldWidth - 16) {
      this.x = worldWidth - 16;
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

    // Movimento horizontal com aceleração suave e atrito (dragX do integrante)
    if (leftDown && !rightDown) {
      const isTurning = body.velocity.x > 25;
      const accel = isTurning
        ? this.turnBoostAccel
        : onGround
          ? this.groundAccel
          : this.airAccel;
      body.setAccelerationX(-accel);
      body.setDragX(0);
      this.setFlipX(true);
    } else if (rightDown && !leftDown) {
      const isTurning = body.velocity.x < -25;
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
      if (onGround && Math.abs(body.velocity.x) < 12) {
        body.setVelocityX(0);
      }
    }

    // Execução do pulo (com coyote time + jump buffer + jumpVelocity do integrante)
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      body.setVelocityY(this.jumpVelocity);
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      soundFX.playJump();
    }

    // Pulo variável (funciona igualmente no teclado e no botão touch)
    if (jumpJustReleased && body.velocity.y < -160) {
      body.setVelocityY(body.velocity.y * this.jumpCutMultiplier);
    }

    // Atualiza animação das 4 poses (jump / run1 / run2 / idle)
    if (!onGround) {
      this.applyPose('jump');
    } else if (Math.abs(body.velocity.x) > 18) {
      const animInterval = Math.max(75, 130 - Math.abs(body.velocity.x) * 0.14);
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
