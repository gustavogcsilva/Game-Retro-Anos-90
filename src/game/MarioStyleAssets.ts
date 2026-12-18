import Phaser from 'phaser';
import {
  BAND_MEMBER_LIST,
  type BandMemberConfig,
  type BandMemberId,
  type PowerProjectileId,
} from './characters';

export type CharacterPose =
  | 'idle'
  | 'run1'
  | 'run2'
  | 'jump'
  | 'hurt'
  | 'crouch'
  | 'lookup';

const CHARACTER_POSES: readonly CharacterPose[] = [
  'idle',
  'run1',
  'run2',
  'jump',
  'hurt',
  'crouch',
  'lookup',
];
export const SMW_CHAR_WIDTH = 52;
export const SMW_CHAR_HEIGHT = 66;
const OUTLINE = '#121212';

export const MARIO_TEXTURES = {
  skyBg: 'smw-sky-bg',
  cloud: 'smw-cloud',
  mesaTile: 'smw-mesa-tile',
  hillsTile: 'smw-hills-tile',
  roadTile: 'smw-road-tile',
  platformTile: 'smw-platform-tile',
  bonusBlockActive: 'smw-bonus-block-active',
  bonusBlockUsed: 'smw-bonus-block-used',
  powerBlockActive: 'smw-power-block-active',
  powerBlockUsed: 'smw-power-block-used',
  tape: 'smw-cassette-tape',
  extraLifeTape: 'smw-extra-life-tape',
  powerTape: 'smw-power-tape',
  kombiVan: 'smw-kombi-van',
  checkpointOff: 'smw-checkpoint-off',
  checkpointOn: 'smw-checkpoint-on',
  roadSign: 'smw-road-sign',
  cactusSmall: 'smw-cactus-small',
  cactusTall: 'smw-cactus-tall',
  goat1: 'smw-goat-1',
  goat2: 'smw-goat-2',
  scorpion1: 'smw-scorpion-1',
  scorpion2: 'smw-scorpion-2',
  vulture1: 'smw-vulture-1',
  vulture2: 'smw-vulture-2',
  brasilia: 'smw-brasilia-amarela',
  blondeGirl: 'smw-blonde-girl',
  smokePuff: 'smw-smoke-puff',
  exhaustPuff: 'smw-exhaust-puff',
  headlightBeam: 'smw-headlight-beam',
  victorySpark: 'smw-victory-spark',
} as const;

export function getMarioCharacterKey(
  memberId: BandMemberId,
  pose: CharacterPose
): string {
  return `smw-char-${memberId}-${pose}`;
}

export function getProjectileTextureKey(powerId: PowerProjectileId): string {
  return `smw-proj-${powerId}`;
}

function makeTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): void {
  if (scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(key, width, height);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx, width, height);
  canvasTex.refresh();
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Gera todas as texturas no vocabulário visual de Super Mario World:
 * contorno escuro nítido (#121212), terrenos com "casca" superior iluminada
 * e textura pontilhada, blocos de bônus com chanfro e 5 personagens com braços articulados.
 */
export function generateMarioStyleAssets(scene: Phaser.Scene): void {
  generateAllCharactersSMW(scene);
  createSkyBg(scene);
  createCloud(scene);
  createMesaTile(scene);
  createHillsTile(scene);
  createRoadTile(scene);
  createPlatformTile(scene);
  createBonusBlocks(scene);
  createPowerBlocks(scene);
  createCassetteTape(scene);
  createExtraLifeTape(scene);
  createPowerTape(scene);
  createKombiVan(scene);
  createPowerProjectiles(scene);
  createCheckpointFrames(scene);
  createRoadSign(scene);
  createCactusSmall(scene);
  createCactusTall(scene);
  createGoatFrames(scene);
  createScorpionFrames(scene);
  createVultureFrames(scene);
  createBrasiliaAmarela(scene);
  createBlondeGirl(scene);
  createSmokePuff(scene);
  createExhaustPuff(scene);
  createHeadlightBeam(scene);
  createVictorySpark(scene);
}

// =========================================================================
// 1. OS 5 INTEGRANTES COM BRAÇOS ARTICULADOS NO PIVÔ DO OMBRO (5 POSES)
// =========================================================================
function generateAllCharactersSMW(scene: Phaser.Scene): void {
  BAND_MEMBER_LIST.forEach((member) => {
    CHARACTER_POSES.forEach((pose) => {
      const key = getMarioCharacterKey(member.id, pose);
      makeTexture(scene, key, SMW_CHAR_WIDTH, SMW_CHAR_HEIGHT, (ctx) => {
        drawMemberWithArms(ctx, member, pose);
      });
    });
  });
}

function drawMemberWithArms(
  ctx: CanvasRenderingContext2D,
  member: BandMemberConfig,
  pose: CharacterPose
): void {
  const { id, palette } = member;
  const isCrouch = pose === 'crouch';
  const isLookup = pose === 'lookup';
  const bobY =
    pose === 'run1'
      ? -2
      : pose === 'jump'
        ? -3
        : pose === 'hurt'
          ? 2
          : isCrouch
            ? 14
            : 0;
  const leanX = pose === 'hurt' ? -3 : 0;

  // Ângulos articulados em graus (braços balançam em oposição às pernas!)
  const poseAngles: Record<
    CharacterPose,
    { leftArm: number; rightArm: number; leftLeg: number; rightLeg: number }
  > = {
    idle: { leftArm: 14, rightArm: -18, leftLeg: 2, rightLeg: -2 },
    run1: { leftArm: -48, rightArm: 42, leftLeg: 32, rightLeg: -30 },
    run2: { leftArm: 44, rightArm: -46, leftLeg: -28, rightLeg: 32 },
    jump: { leftArm: -135, rightArm: -125, leftLeg: 26, rightLeg: -32 },
    hurt: { leftArm: 120, rightArm: -130, leftLeg: -22, rightLeg: 24 },
    crouch: { leftArm: 26, rightArm: -35, leftLeg: 55, rightLeg: -45 },
    lookup: { leftArm: -12, rightArm: -85, leftLeg: 0, rightLeg: 0 },
  };
  const ang = poseAngles[pose];

  const drawArm = (
    shoulderX: number,
    shoulderY: number,
    angleDeg: number,
    withProp: boolean
  ) => {
    ctx.save();
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate((angleDeg * Math.PI) / 180);

    // Manga da camisa/jaqueta com contorno #121212
    ctx.fillStyle = palette.cssShirt;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    roundedRect(ctx, -3.5, 0, 7, 9, 3);
    ctx.fill();
    ctx.stroke();

    // Antebraço e mão
    ctx.fillStyle = '#fcd34d';
    roundedRect(ctx, -3, 7, 6, 8, 3);
    ctx.fill();
    ctx.stroke();

    // Instrumento / adereço acompanhando a mão no pivô do ombro!
    if (withProp) {
      if (id === 'dinho') {
        // Microfone
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(-1.5, 13, 3, 6);
        ctx.fillStyle = '#e4e4e7';
        ctx.beginPath();
        ctx.arc(0, 21, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (id === 'sergio') {
        // Baqueta de madeira acompanhando o braço
        ctx.fillStyle = '#fde68a';
        roundedRect(ctx, -1.5, 12, 3, 13, 1.5);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  const drawLeg = (hipX: number, hipY: number, angleDeg: number) => {
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate((angleDeg * Math.PI) / 180);

    ctx.fillStyle = id === 'dinho' ? '#2563eb' : '#334155';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    roundedRect(ctx, -4, 0, 8, 13, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = id === 'julio' ? '#f59e0b' : id === 'sergio' ? '#dc2626' : '#1f2937';
    roundedRect(ctx, -4, 10, 11, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // Sombra no chão
  ctx.fillStyle = 'rgba(18, 18, 18, 0.35)';
  ctx.beginPath();
  ctx.ellipse(26, 63, pose === 'jump' ? 10 : 14, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  const torsoY = 26 + bobY;
  const hipY = 44 + bobY;

  // 1) Braço traseiro (esquerdo) ancorado no ombro traseiro
  drawArm(21 + leanX, torsoY + 4, ang.leftArm, id === 'sergio');

  // 2) Pernas articuladas (mais recolhidas no crouch)
  if (isCrouch) {
    drawLeg(21 + leanX, hipY - 6, 48);
    drawLeg(31 + leanX, hipY - 6, -42);
  } else {
    drawLeg(22 + leanX, hipY, ang.leftLeg);
    drawLeg(30 + leanX, hipY, ang.rightLeg);
  }

  // 3) Tronco com contorno #121212 e destaque de luz/sombra SMW
  ctx.fillStyle = palette.cssShirt;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  roundedRect(ctx, 16 + leanX, torsoY, 20, 20, 6);
  ctx.fill();
  ctx.stroke();

  // Sombra interna inferior + detalhe da roupa
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  roundedRect(ctx, 18 + leanX, torsoY + 13, 16, 5, 2);
  ctx.fill();

  if (id === 'dinho') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(25 + leanX, torsoY + 2, 4, 16);
  } else if (id === 'julio') {
    ctx.fillStyle = palette.cssShirtAccent;
    ctx.fillRect(18 + leanX, torsoY + 6, 16, 3);
    ctx.fillStyle = palette.cssAccessory;
    ctx.fillRect(18 + leanX, torsoY + 11, 16, 3);
  } else {
    ctx.fillStyle = palette.cssShirtAccent;
    ctx.fillRect(18 + leanX, torsoY + 7, 16, 3);
  }

  // Instrumentos de cinta (guitarra, baixo, teclado) acompanhando o tronco
  if (id === 'bento' || id === 'samuel') {
    ctx.save();
    ctx.translate(27 + leanX, torsoY + 12);
    ctx.rotate(pose === 'jump' ? -0.45 : pose === 'run1' ? -0.15 : -0.28);
    ctx.fillStyle = id === 'bento' ? '#ef4444' : '#3b82f6';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, 1, 7.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    roundedRect(ctx, 4, -2, id === 'samuel' ? 15 : 12, 3.5, 1);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (id === 'julio') {
    ctx.save();
    ctx.translate(28 + leanX, torsoY + 12);
    ctx.rotate(pose === 'jump' ? -0.25 : 0);
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.8;
    roundedRect(ctx, -6, -3, 20, 7, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -1, 16, 3);
    ctx.restore();
  }

  // 4) Cabeça com contorno #121212 (levemente erguida no lookup)
  const headX = 26 + leanX;
  const headY = 16 + bobY + (isLookup ? -2 : 0);

  if (id === 'bento') {
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(headX - 5, headY + 6, 7, 11, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (id === 'julio') {
    ctx.fillStyle = palette.cssHair;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    [
      [headX - 8, headY - 5, 6],
      [headX - 1, headY - 9, 6.5],
      [headX + 6, headY - 6, 6],
      [headX - 10, headY, 5],
    ].forEach(([cx, cy, r]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  ctx.fillStyle = '#fcd34d';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(headX, headY, 9.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cabelo frontal / acessórios
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  if (id === 'dinho') {
    ctx.fillStyle = palette.cssHair;
    ctx.beginPath();
    ctx.moveTo(headX - 9, headY - 3);
    ctx.quadraticCurveTo(headX - 4, headY - 15, headX + 4, headY - 11);
    ctx.quadraticCurveTo(headX + 10, headY - 12, headX + 10, headY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (id === 'bento') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 9.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    roundedRect(ctx, headX + 1, headY - 2, 10, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(headX + 3, headY - 1, 2.5, 1.5);
    ctx.fillRect(headX + 7.5, headY - 1, 2, 1.5);
  } else if (id === 'samuel') {
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 9.8, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, headX - 15, headY - 4, 9, 3.5, 1.5);
    ctx.fill();
    ctx.stroke();
  } else if (id === 'sergio') {
    ctx.fillStyle = palette.cssHair;
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 9.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    roundedRect(ctx, headX - 10, headY - 5, 20, 3.5, 1.5);
    ctx.fill();
    ctx.stroke();
  }

  // Olho e expressão (susto no hurt, olhando para cima no lookup)
  if (id !== 'bento') {
    const eyeY = headY - (isLookup ? 2.5 : 0.5);
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.ellipse(headX + 5, eyeY, 1.7, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(headX + 5, eyeY - 1.5, 1.3, 1.3);
  }
  if (pose === 'hurt') {
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(headX + 4, headY + 4.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(headX + 4, headY + 3.5, 2.8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // 5) Braço frontal (direito) ancorado no ombro frontal
  drawArm(31 + leanX, torsoY + 5, ang.rightArm, id === 'dinho' || id === 'sergio');
}

// =========================================================================
// 2. PARALLAX 1280x720 (CÉU, CHAPADAS, MORROS/CACTOS)
// =========================================================================
function createSkyBg(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.skyBg, 1280, 720, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0e7490');
    grad.addColorStop(0.28, '#06b6d4');
    grad.addColorStop(0.55, '#38bdf8');
    grad.addColorStop(0.74, '#f59e0b');
    grad.addColorStop(0.9, '#fb923c');
    grad.addColorStop(1, '#fde047');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sol grande estilizado
    ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
    ctx.beginPath();
    ctx.arc(1020, 220, 115, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1020, 220, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

function createCloud(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.cloud, 180, 70, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0e7490';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(52, 42, 22, 0, Math.PI * 2);
    ctx.arc(88, 30, 28, 0, Math.PI * 2);
    ctx.arc(126, 42, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    roundedRect(ctx, 34, 46, 110, 16, 8);
    ctx.fill();
  });
}

function createMesaTile(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.mesaTile, 640, 260, (ctx, _w, h) => {
    const drawMesa = (x: number, mw: number, mh: number) => {
      const grad = ctx.createLinearGradient(0, h - mh, 0, h);
      grad.addColorStop(0, '#c2410c');
      grad.addColorStop(0.75, '#9a3412');
      grad.addColorStop(1, 'rgba(251, 146, 60, 0.55)');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#431407';
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + mw * 0.22, h - mh);
      ctx.lineTo(x + mw * 0.78, h - mh);
      ctx.lineTo(x + mw, h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Faixa de luz no topo da chapada
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(x + mw * 0.24, h - mh + 4, mw * 0.52, 10);
    };

    drawMesa(20, 260, 185);
    drawMesa(310, 310, 225);
  });
}

function createHillsTile(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.hillsTile, 640, 150, (ctx, _w, h) => {
    const drawHill = (cx: number, rx: number, ry: number) => {
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, h, rx, ry, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Brilho superior SMW
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(cx, h - ry + 14, rx * 0.65, 10, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    };

    drawHill(160, 180, 96);
    drawHill(470, 210, 118);

    // Silhuetas de cactos no horizonte
    [95, 275, 420, 585].forEach((cx, i) => {
      const ch = i % 2 === 0 ? 44 : 32;
      ctx.fillStyle = '#15803d';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 2;
      roundedRect(ctx, cx - 5, h - 55 - ch, 10, ch, 4);
      ctx.fill();
      ctx.stroke();
    });
  });
}

// =========================================================================
// 3. TERRENO COM "CASCA" SUPERIOR, TEXTURA PONTILHADA E BLOCOS BÔNUS SMW
// =========================================================================
function createRoadTile(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.roadTile, 128, 136, (ctx, w, h) => {
    // 1) "Casca" superior iluminada estilo Super Mario World (acostamento + borda recortada)
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(0, 0, w, 6);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 6, w, 10);

    // Recorte ondulado com contorno #121212 na borda da casca (igual à imagem de referência!)
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    for (let x = 0; x < w; x += 16) {
      ctx.lineTo(x + 8, 22);
      ctx.lineTo(x + 16, 16);
    }
    ctx.lineTo(w, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    // Linha superior preta nítida (#121212)
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(0, 0, w, 3);
    ctx.beginPath();
    ctx.moveTo(0, 16);
    for (let x = 0; x < w; x += 16) {
      ctx.lineTo(x + 8, 22);
      ctx.lineTo(x + 16, 16);
    }
    ctx.stroke();

    // 2) Pista asfaltada com sombra interna logo abaixo da casca
    ctx.fillStyle = '#374151';
    ctx.fillRect(0, 22, w, 66);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.fillRect(0, 22, w, 6);

    // Faixa central amarela tracejada com contorno escuro
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    roundedRect(ctx, 18, 49, 64, 10, 3);
    ctx.fill();
    ctx.stroke();

    // 3) Subsolo de terra pontilhada estilo Super Mario World!
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 88, w, h - 88);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(0, 87, w, 3);

    // Textura pontilhada característica da terra SMW (pontos claros + escuros)
    for (let y = 96; y < h - 4; y += 10) {
      for (let x = (y % 20 === 0 ? 6 : 12); x < w - 4; x += 14) {
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(x, y, 4, 4);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(x + 4, y + 4, 4, 4);
      }
    }
  });
}

function createPlatformTile(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.platformTile, 64, 36, (ctx, w, h) => {
    // Corpo de terra pontilhada com contorno #121212
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    roundedRect(ctx, 1.5, 1.5, w - 3, h - 3, 5);
    ctx.fill();
    ctx.stroke();

    // Casca superior verde/dourada iluminada com recorte
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(3, 3, w - 6, 9);
    ctx.fillStyle = '#86efac';
    ctx.fillRect(3, 3, w - 6, 3);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(3, 12, w - 6, 2.5);

    // Pontilhado interno estilo SMW
    for (let x = 8; x < w - 8; x += 12) {
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(x, 18, 4, 4);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x + 4, 24, 4, 4);
    }
  });
}

function createBonusBlocks(scene: Phaser.Scene): void {
  // Bloco Bônus Amarelo estilo Super Mario World (com chanfro, brilho e olhinhos/fita)
  makeTexture(scene, MARIO_TEXTURES.bonusBlockActive, 44, 44, (ctx, w, h) => {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    roundedRect(ctx, 2, 2, w - 4, h - 4, 6);
    ctx.fill();
    ctx.stroke();

    // Chanfro iluminado (topo e esquerda) + sombra interna (base e direita)
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(5, 5, w - 10, 4);
    ctx.fillRect(5, 5, 4, h - 10);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(5, h - 9, w - 10, 4);
    ctx.fillRect(w - 9, 5, 4, h - 10);

    // Olhinhos clássicos de bloco SMW
    ctx.fillStyle = OUTLINE;
    roundedRect(ctx, 14, 13, 5, 15, 2);
    ctx.fill();
    roundedRect(ctx, 25, 13, 5, 15, 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(15, 15, 2, 4);
    ctx.fillRect(26, 15, 2, 4);
  });

  // Bloco Usado Marrom (igual ao bloco marrom ao lado do amarelo na imagem!)
  makeTexture(scene, MARIO_TEXTURES.bonusBlockUsed, 44, 44, (ctx, w, h) => {
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    roundedRect(ctx, 2, 2, w - 4, h - 4, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#b45309';
    ctx.fillRect(5, 5, w - 10, 4);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(5, h - 9, w - 10, 4);

    // Parafusos nos 4 cantos
    ctx.fillStyle = OUTLINE;
    [
      [9, 9],
      [w - 12, 9],
      [9, h - 12],
      [w - 12, h - 12],
    ].forEach(([px, py]) => ctx.fillRect(px, py, 3, 3));
  });
}

function createPowerBlocks(scene: Phaser.Scene): void {
  // Bloco de Poder / Interrogação 32-bit com contorno #121212
  makeTexture(scene, MARIO_TEXTURES.powerBlockActive, 44, 44, (ctx, w, h) => {
    ctx.fillStyle = '#7c3aed';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    roundedRect(ctx, 2, 2, w - 4, h - 4, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#c4b5fd';
    ctx.fillRect(5, 5, w - 10, 4);
    ctx.fillRect(5, 5, 4, h - 10);
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(5, h - 9, w - 10, 4);
    ctx.fillRect(w - 9, 5, 4, h - 10);

    // Símbolo "?" dourado estilizado
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.fillRect(15, 11, 14, 4);
    ctx.fillRect(25, 15, 4, 6);
    ctx.fillRect(20, 20, 9, 4);
    ctx.fillRect(20, 24, 4, 4);
    ctx.fillRect(20, 31, 4, 4);
  });

  makeTexture(scene, MARIO_TEXTURES.powerBlockUsed, 44, 44, (ctx, w, h) => {
    ctx.fillStyle = '#3f3f46';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.5;
    roundedRect(ctx, 2, 2, w - 4, h - 4, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#71717a';
    ctx.fillRect(5, 5, w - 10, 4);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(5, h - 9, w - 10, 4);
  });
}

function createPowerTape(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.powerTape, 46, 32, (ctx) => {
    ctx.fillStyle = '#ec4899';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    roundedRect(ctx, 2, 2, 42, 28, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f9a8d4';
    ctx.fillRect(5, 5, 36, 4);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(8, 10, 30, 5);

    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(15, 21, 4, 0, Math.PI * 2);
    ctx.arc(31, 21, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(21, 17, 4, 8);
  });
}

function createKombiVan(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.kombiVan, 168, 96, (ctx) => {
    ctx.fillStyle = 'rgba(18,18,18,0.38)';
    ctx.beginPath();
    ctx.ellipse(84, 90, 74, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;

    // Parte superior branca clássica da Kombi
    ctx.fillStyle = '#f8fafc';
    roundedRect(ctx, 10, 12, 148, 36, 12);
    ctx.fill();
    ctx.stroke();

    // Parte inferior azul-turquesa vibrante anos 90
    ctx.fillStyle = '#0891b2';
    roundedRect(ctx, 10, 44, 148, 34, 8);
    ctx.fill();
    ctx.stroke();

    // Faixa laranja retrô divisória
    ctx.fillStyle = '#f97316';
    ctx.fillRect(12, 43, 144, 6);

    // 3 janelas laterais + para-brisa
    ctx.fillStyle = '#7dd3fc';
    roundedRect(ctx, 20, 18, 32, 22, 4);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 58, 18, 36, 22, 4);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 100, 18, 32, 22, 4);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 138, 18, 16, 22, 4);
    ctx.fill();
    ctx.stroke();

    // Farol redondo dianteiro + lanterna traseira
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(154, 60, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(11, 56, 5, 10);

    // Para-choques cromados
    ctx.fillStyle = '#e4e4e7';
    roundedRect(ctx, 4, 70, 14, 7, 3);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 150, 70, 14, 7, 3);
    ctx.fill();
    ctx.stroke();

    // Rodas clássicas
    [42, 126].forEach((cx) => {
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(cx, 78, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f4f4f5';
      ctx.beginPath();
      ctx.arc(cx, 78, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  });
}

function createPowerProjectiles(scene: Phaser.Scene): void {
  // 1) Dinho — Microfone giratório
  makeTexture(scene, getProjectileTextureKey('microphone'), 32, 32, (ctx) => {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#52525b';
    roundedRect(ctx, 6, 13, 14, 6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f4f4f5';
    ctx.beginPath();
    ctx.arc(22, 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a1a1aa';
    ctx.fillRect(20, 11, 2, 10);
  });

  // 2) Bento — Nota musical dourada/magenta
  makeTexture(scene, getProjectileTextureKey('guitar-note'), 32, 32, (ctx) => {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(11, 23, 6.5, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    roundedRect(ctx, 15, 6, 4.5, 17, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(19, 6);
    ctx.quadraticCurveTo(29, 9, 25, 18);
    ctx.lineTo(19, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // 3) Júlio — Keytar miniatura + pulso harmônico
  makeTexture(scene, getProjectileTextureKey('keytar-wave'), 32, 32, (ctx) => {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#22d3ee';
    roundedRect(ctx, 3, 9, 26, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(6, 12, 20, 8);
    ctx.fillStyle = OUTLINE;
    [9, 14, 19, 23].forEach((kx) => ctx.fillRect(kx, 12, 2, 5));
  });

  // 4) Samuel — Nota musical grave ciano/esmeralda
  makeTexture(scene, getProjectileTextureKey('bass-note'), 32, 32, (ctx) => {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.ellipse(10, 23, 6, 4.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(22, 21, 6, 4.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.fillRect(14, 7, 3.5, 16);
    ctx.fillRect(25, 5, 3.5, 16);
    ctx.fillRect(14, 5, 14.5, 5);
  });

  // 5) Sérgio — Baqueta quicante
  makeTexture(scene, getProjectileTextureKey('drumstick'), 32, 32, (ctx) => {
    ctx.save();
    ctx.translate(16, 16);
    ctx.rotate(-0.45);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#fde68a';
    roundedRect(ctx, -13, -3, 22, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(10, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
}

// =========================================================================
// 4. FITAS K7, PLACAS, CHECKPOINT, CACTOS, BICHOS E BRASÍLIA AMARELA
// =========================================================================
function createCassetteTape(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.tape, 42, 28, (ctx) => {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    roundedRect(ctx, 2, 2, 38, 24, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(6, 5, 30, 6);
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(14, 17, 4, 0, Math.PI * 2);
    ctx.arc(28, 17, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(13, 16, 2, 2);
    ctx.fillRect(27, 16, 2, 2);
  });
}

function createExtraLifeTape(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.extraLifeTape, 46, 32, (ctx) => {
    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    roundedRect(ctx, 2, 2, 42, 28, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#a7f3d0';
    ctx.fillRect(5, 5, 36, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(8, 10, 30, 5);
    ctx.fillStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(15, 21, 4, 0, Math.PI * 2);
    ctx.arc(31, 21, 4, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createCheckpointFrames(scene: Phaser.Scene): void {
  const drawCP = (key: string, active: boolean) => {
    makeTexture(scene, key, 64, 108, (ctx) => {
      ctx.fillStyle = '#a1a1aa';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.5;
      roundedRect(ctx, 27, 42, 10, 60, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#52525b';
      roundedRect(ctx, 16, 98, 32, 8, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = active ? '#facc15' : '#64748b';
      roundedRect(ctx, 8, 10, 48, 34, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = active ? '#fef9c3' : '#cbd5e1';
      ctx.fillRect(13, 15, 38, 7);

      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(22, 31, 4.5, 0, Math.PI * 2);
      ctx.arc(42, 31, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  };
  drawCP(MARIO_TEXTURES.checkpointOff, false);
  drawCP(MARIO_TEXTURES.checkpointOn, true);
}

function createRoadSign(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.roadSign, 200, 122, (ctx) => {
    ctx.fillStyle = '#a1a1aa';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.8;
    roundedRect(ctx, 94, 54, 12, 64, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#15803d';
    roundedRect(ctx, 4, 4, 192, 58, 9);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundedRect(ctx, 9, 9, 182, 48, 6);
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    roundedRect(ctx, 56, 42, 72, 5, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(124, 37);
    ctx.lineTo(138, 44.5);
    ctx.lineTo(124, 52);
    ctx.closePath();
    ctx.fill();
  });
}

function createCactusSmall(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.cactusSmall, 44, 58, (ctx) => {
    ctx.fillStyle = '#16a34a';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    roundedRect(ctx, 5, 22, 10, 18, 5);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 29, 18, 10, 18, 5);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 15, 6, 14, 49, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(18, 10, 3, 40);
  });
}

function createCactusTall(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.cactusTall, 54, 84, (ctx) => {
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.6;
    roundedRect(ctx, 6, 28, 12, 24, 6);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 36, 22, 12, 24, 6);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 19, 10, 16, 71, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(22, 14, 4, 60);

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(27, 8, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

function createGoatFrames(scene: Phaser.Scene): void {
  const drawGoat = (key: string, stride: number, headDip: number) => {
    makeTexture(scene, key, 68, 54, (ctx) => {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.4;

      const drawLeg = (x: number, dx: number) => {
        ctx.fillStyle = '#e7e5e4';
        roundedRect(ctx, x + dx - 3, 33, 6, 16, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(x + dx - 3, 45, 6, 5);
      };
      drawLeg(24, -stride);
      drawLeg(32, stride);
      drawLeg(45, -stride);
      drawLeg(53, stride);

      ctx.fillStyle = '#f5f5f4';
      ctx.beginPath();
      ctx.ellipse(39, 28, 20, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const hy = 18 + headDip;
      ctx.fillStyle = '#e7e5e4';
      ctx.beginPath();
      ctx.ellipse(15, hy, 10, 7.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(18, hy - 5);
      ctx.quadraticCurveTo(25, hy - 16, 33, hy - 9);
      ctx.stroke();

      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.moveTo(9, hy + 6);
      ctx.lineTo(14, hy + 15);
      ctx.lineTo(17, hy + 7);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(13, hy - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  };
  drawGoat(MARIO_TEXTURES.goat1, -3, 0);
  drawGoat(MARIO_TEXTURES.goat2, 3, 2);
}

function createScorpionFrames(scene: Phaser.Scene): void {
  const drawScorpion = (key: string, legPhase: number) => {
    makeTexture(scene, key, 52, 36, (ctx) => {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.4;
      [18, 24, 30, 35].forEach((lx, i) => {
        const shift = i % 2 === 0 ? legPhase : -legPhase;
        ctx.beginPath();
        ctx.moveTo(lx, 25);
        ctx.lineTo(lx + shift, 33);
        ctx.stroke();
      });

      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(38, 22);
      ctx.bezierCurveTo(49, 19, 46, 5, 31, 7);
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(31, 5);
      ctx.lineTo(24, 9);
      ctx.lineTo(31, 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(27, 23, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  };
  drawScorpion(MARIO_TEXTURES.scorpion1, -2);
  drawScorpion(MARIO_TEXTURES.scorpion2, 2);
}

function createVultureFrames(scene: Phaser.Scene): void {
  const drawVulture = (key: string, wingsUp: boolean) => {
    makeTexture(scene, key, 64, 42, (ctx) => {
      ctx.fillStyle = '#27272a';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (wingsUp) {
        ctx.moveTo(22, 20);
        ctx.quadraticCurveTo(36, 2, 58, 8);
        ctx.quadraticCurveTo(46, 20, 34, 24);
      } else {
        ctx.moveTo(22, 20);
        ctx.quadraticCurveTo(36, 40, 58, 34);
        ctx.quadraticCurveTo(46, 24, 34, 18);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.ellipse(34, 21, 15, 7.5, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(13, 19, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(8, 18);
      ctx.lineTo(2, 22);
      ctx.lineTo(8, 21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  };
  drawVulture(MARIO_TEXTURES.vulture1, true);
  drawVulture(MARIO_TEXTURES.vulture2, false);
}

function createBrasiliaAmarela(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.brasilia, 224, 108, (ctx) => {
    ctx.fillStyle = 'rgba(18,18,18,0.4)';
    ctx.beginPath();
    ctx.ellipse(112, 99, 98, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;

    // Cabine
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(42, 48);
    ctx.quadraticCurveTo(54, 14, 78, 14);
    ctx.lineTo(148, 14);
    ctx.quadraticCurveTo(172, 14, 184, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vidros com contorno #121212 e brilho
    ctx.fillStyle = '#38bdf8';
    roundedRect(ctx, 56, 20, 48, 24, 5);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 110, 20, 56, 24, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(62, 23, 10, 10);
    ctx.fillRect(118, 23, 12, 10);

    // Carroceria principal
    ctx.fillStyle = '#facc15';
    roundedRect(ctx, 12, 46, 200, 40, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(18, 49, 188, 6);
    ctx.fillStyle = '#f4f4f5';
    ctx.fillRect(16, 65, 192, 5);

    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(204, 53, 6, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(14, 53, 6, 12);

    ctx.fillStyle = '#d4d4d8';
    roundedRect(ctx, 4, 76, 18, 9, 4);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 202, 76, 18, 9, 4);
    ctx.fill();
    ctx.stroke();

    // Rodas com contorno #121212 e calota cromada
    [56, 168].forEach((cx) => {
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(cx, 85, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e4e4e7';
      ctx.beginPath();
      ctx.arc(cx, 85, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  });
}

function createBlondeGirl(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.blondeGirl, 44, 72, (ctx) => {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2.2;

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(23, 18, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fcd34d';
    roundedRect(ctx, 17, 48, 5, 17, 2);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, 25, 48, 5, 17, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2563eb';
    roundedRect(ctx, 15, 39, 16, 13, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ec4899';
    roundedRect(ctx, 15, 24, 16, 17, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(23, 15, 7.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = OUTLINE;
    roundedRect(ctx, 15, 12, 14, 4.5, 2);
    ctx.fill();

    // Cigarro
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, 21.5, 8, 2.5);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(1, 21.5, 2, 2.5);
  });
}

function createSmokePuff(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.smokePuff, 20, 20, (ctx) => {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(10, 10, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createExhaustPuff(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.exhaustPuff, 24, 24, (ctx) => {
    ctx.fillStyle = 'rgba(229,231,235,0.85)';
    ctx.strokeStyle = 'rgba(82,82,91,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(12, 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

function createHeadlightBeam(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.headlightBeam, 110, 48, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, h / 2, w, h / 2);
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.36);
    ctx.lineTo(w, 2);
    ctx.lineTo(w, h - 2);
    ctx.lineTo(0, h * 0.64);
    ctx.closePath();
    ctx.fill();
  });
}

function createVictorySpark(scene: Phaser.Scene): void {
  makeTexture(scene, MARIO_TEXTURES.victorySpark, 16, 16, (ctx) => {
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(8, 1);
    ctx.lineTo(10, 6);
    ctx.lineTo(15, 8);
    ctx.lineTo(10, 10);
    ctx.lineTo(8, 15);
    ctx.lineTo(6, 10);
    ctx.lineTo(1, 8);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
}
