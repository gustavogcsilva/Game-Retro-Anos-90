import Phaser from 'phaser';
import { BAND_MEMBER_LIST, type BandMemberConfig, type BandMemberId } from './characters';

export type CharacterPose = 'idle' | 'run1' | 'run2' | 'jump';

const CHARACTER_POSES: readonly CharacterPose[] = ['idle', 'run1', 'run2', 'jump'];
export const CHAR32_WIDTH = 48;
export const CHAR32_HEIGHT = 64;

export const BIT32_TEXTURES = {
  skyBg: 'b32-sky-bg',
  cloud: 'b32-cloud',
  mesa1: 'b32-mesa-1',
  mesa2: 'b32-mesa-2',
  dune: 'b32-dune',
  roadTile: 'b32-road-tile',
  platformTile: 'b32-platform-tile',
  tape: 'b32-cassette-tape',
  extraLifeTape: 'b32-extra-life-tape',
  checkpointOff: 'b32-checkpoint-off',
  checkpointOn: 'b32-checkpoint-on',
  roadSign: 'b32-road-sign',
  cactusSmall: 'b32-cactus-small',
  cactusTall: 'b32-cactus-tall',
  goat1: 'b32-goat-1',
  goat2: 'b32-goat-2',
  scorpion1: 'b32-scorpion-1',
  scorpion2: 'b32-scorpion-2',
  vulture1: 'b32-vulture-1',
  vulture2: 'b32-vulture-2',
  brasilia: 'b32-brasilia-amarela',
  blondeGirl: 'b32-blonde-girl',
  smokePuff: 'b32-smoke-puff',
  exhaustPuff: 'b32-exhaust-puff',
  headlightBeam: 'b32-headlight-beam',
  victorySpark: 'b32-victory-spark',
} as const;

export function getBit32CharacterKey(
  memberId: BandMemberId,
  pose: CharacterPose
): string {
  return `b32-char-${memberId}-${pose}`;
}

/**
 * Helper que cria uma textura procedural via Canvas 2D com antialiasing,
 * gradientes, curvas Bézier e sombreamento direcional (estética 32-bit).
 */
function makeCanvasTexture(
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
  ctx.imageSmoothingEnabled = true;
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
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Gera todas as texturas 32-bit (personagens, céu, montanhas, estrada,
 * placas, cactos, bichos e cena final da Brasília Amarela).
 */
export function generateBit32Assets(scene: Phaser.Scene): void {
  generateAllCharacters32(scene);
  createSkyBackground(scene);
  createCloud(scene);
  createMesas(scene);
  createDune(scene);
  createRoadTile(scene);
  createPlatformTile(scene);
  createCassetteTape(scene);
  createExtraLifeTape(scene);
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
// 1. OS 5 INTEGRANTES DOS MAMONAS ASSASSINAS (PROPORÇÕES ORGÂNICAS 32-BIT)
// =========================================================================
function generateAllCharacters32(scene: Phaser.Scene): void {
  BAND_MEMBER_LIST.forEach((member) => {
    CHARACTER_POSES.forEach((pose) => {
      const key = getBit32CharacterKey(member.id, pose);
      makeCanvasTexture(scene, key, CHAR32_WIDTH, CHAR32_HEIGHT, (ctx) => {
        drawMember32(ctx, member, pose);
      });
    });
  });
}

function drawMember32(
  ctx: CanvasRenderingContext2D,
  member: BandMemberConfig,
  pose: CharacterPose
): void {
  const { id, palette } = member;
  const bobY = pose === 'run1' ? -2 : pose === 'jump' ? -3 : 0;

  // Sombra projetada suave no asfalto (mais fraca no pulo)
  ctx.fillStyle = pose === 'jump' ? 'rgba(9,9,11,0.18)' : 'rgba(9,9,11,0.34)';
  ctx.beginPath();
  ctx.ellipse(24, 61, pose === 'jump' ? 10 : 14, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- PERNAS ARTICULADAS E TÊNIS ARREDONDADOS ---
  const hipY = 43 + bobY;
  const drawLeg = (x: number, y: number, angleDeg: number, length: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((angleDeg * Math.PI) / 180);

    // Calça com volume cilíndrico
    const legGrad = ctx.createLinearGradient(-4, 0, 4, 0);
    legGrad.addColorStop(0, '#1e293b');
    legGrad.addColorStop(0.45, id === 'dinho' ? '#2563eb' : '#334155');
    legGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = legGrad;
    roundedRect(ctx, -4, 0, 8, length, 3.5);
    ctx.fill();

    // Tênis arredondado com sola branca
    ctx.fillStyle = id === 'julio' ? '#f59e0b' : id === 'sergio' ? '#dc2626' : '#18181b';
    roundedRect(ctx, -4, length - 2, 11, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    roundedRect(ctx, -3.5, length + 2.5, 10, 2, 1);
    ctx.fill();
    ctx.restore();
  };

  if (pose === 'idle') {
    drawLeg(19, hipY, 2, 13);
    drawLeg(27, hipY, -2, 13);
  } else if (pose === 'run1') {
    drawLeg(19, hipY, 26, 13);
    drawLeg(27, hipY, -28, 13);
  } else if (pose === 'run2') {
    drawLeg(19, hipY, -16, 12);
    drawLeg(27, hipY, 20, 12);
  } else {
    drawLeg(19, hipY - 1, 22, 11);
    drawLeg(28, hipY - 2, -32, 11);
  }

  // --- TRONCO COM CURVAS, DOBRAS E SOMBREAMENTO DIRECIONAL ---
  const torsoY = 25 + bobY;
  const shirtGrad = ctx.createLinearGradient(14, torsoY, 34, torsoY + 20);
  shirtGrad.addColorStop(0, palette.cssShirt);
  shirtGrad.addColorStop(0.75, palette.cssShirt);
  shirtGrad.addColorStop(1, 'rgba(9,9,11,0.55)');

  ctx.fillStyle = shirtGrad;
  roundedRect(ctx, 14, torsoY, 19, 20, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.75)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Detalhes da roupa por integrante
  if (id === 'dinho') {
    // Jaqueta amarela aberta com camiseta preta por baixo e brilho no ombro
    ctx.fillStyle = '#18181b';
    roundedRect(ctx, 22, torsoY + 1, 5, 18, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    roundedRect(ctx, 16, torsoY + 2, 5, 4, 2);
    ctx.fill();
  } else if (id === 'julio') {
    // Camisa colorida listrada suave anos 90
    ctx.fillStyle = palette.cssShirtAccent;
    roundedRect(ctx, 15, torsoY + 6, 17, 3.5, 1.5);
    ctx.fill();
    ctx.fillStyle = palette.cssAccessory;
    roundedRect(ctx, 15, torsoY + 12, 17, 3.5, 1.5);
    ctx.fill();
  } else {
    ctx.fillStyle = palette.cssShirtAccent;
    roundedRect(ctx, 15, torsoY + 8, 17, 3.5, 1.5);
    ctx.fill();
  }

  // --- CABEÇA ARREDONDADA E CABELO EM MECHAS ORGÂNICAS ---
  const headX = 24;
  const headY = 16 + bobY;

  // Cabelo traseiro (Bento comprido / Júlio cacheado)
  if (id === 'bento') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(headX - 4, headY + 6, 8, 12, 0.15, 0, Math.PI * 2);
    ctx.ellipse(headX + 5, headY + 5, 5, 10, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'julio') {
    ctx.fillStyle = palette.cssHair;
    const curls = [
      [16, headY - 6, 6],
      [22, headY - 9, 6.5],
      [29, headY - 7, 6],
      [14, headY - 1, 5.5],
      [32, headY - 1, 5],
    ];
    curls.forEach(([cx, cy, cr]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Rosto com gradiente quente de pele
  const skinGrad = ctx.createRadialGradient(headX + 2, headY - 2, 2, headX, headY, 11);
  skinGrad.addColorStop(0, '#fef3c7');
  skinGrad.addColorStop(0.75, '#fcd34d');
  skinGrad.addColorStop(1, '#d97706');
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.ellipse(headX, headY, 9.2, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,53,15,0.45)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Cabelo frontal / acessórios de cabeça
  if (id === 'dinho') {
    // Topete expressivo em camadas
    ctx.fillStyle = palette.cssHair;
    ctx.beginPath();
    ctx.moveTo(15, headY - 3);
    ctx.quadraticCurveTo(18, headY - 14, 26, headY - 11);
    ctx.quadraticCurveTo(32, headY - 13, 33, headY - 4);
    ctx.quadraticCurveTo(25, headY - 6, 15, headY - 3);
    ctx.fill();
  } else if (id === 'bento') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 9.5, Math.PI, Math.PI * 2);
    ctx.fill();
    // Óculos escuros refletivos
    ctx.fillStyle = '#09090b';
    roundedRect(ctx, headX + 1, headY - 2, 10, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(headX + 3, headY - 1, 2.5, 1.5);
    ctx.fillRect(headX + 7.5, headY - 1, 2, 1.5);
  } else if (id === 'samuel') {
    // Boné arredondado virado para trás
    const capGrad = ctx.createLinearGradient(14, headY - 10, 32, headY - 2);
    capGrad.addColorStop(0, '#60a5fa');
    capGrad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 9.8, Math.PI, Math.PI * 2);
    ctx.fill();
    // Aba virada para a esquerda
    ctx.fillStyle = '#1e40af';
    roundedRect(ctx, 8, headY - 4, 9, 3.2, 1.5);
    ctx.fill();
  } else if (id === 'sergio') {
    // Cabelo + faixa vermelha fluida na testa
    ctx.fillStyle = palette.cssHair;
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 9.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    roundedRect(ctx, 14, headY - 4.5, 19, 3.2, 1.5);
    ctx.fill();
    // Pontas da faixa esvoaçando atrás
    ctx.beginPath();
    ctx.moveTo(14, headY - 3);
    ctx.quadraticCurveTo(9, headY - 1, 7, headY + 2);
    ctx.lineTo(10, headY + 3);
    ctx.quadraticCurveTo(12, headY, 15, headY - 2);
    ctx.fill();
  }

  // Olho e sorriso expressivo (exceto Bento que usa óculos escuros)
  if (id !== 'bento') {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(headX + 5, headY - 0.5, 1.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(headX + 5.4, headY - 1.2, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(headX + 4, headY + 3.5, 3, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // --- BRAÇO E INSTRUMENTO / ADEREÇO 32-BIT ---
  const armY = pose === 'jump' ? torsoY + 2 : torsoY + 6;
  ctx.fillStyle = '#fcd34d';
  roundedRect(ctx, 29, armY, 7, 4.5, 2.2);
  ctx.fill();

  if (id === 'dinho') {
    // Microfone prateado com brilho
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(35, armY + 2);
    ctx.lineTo(39, armY - 5);
    ctx.stroke();
    const micGrad = ctx.createRadialGradient(39, armY - 7, 0.8, 39, armY - 6, 3.8);
    micGrad.addColorStop(0, '#ffffff');
    micGrad.addColorStop(1, '#71717a');
    ctx.fillStyle = micGrad;
    ctx.beginPath();
    ctx.arc(39.5, armY - 6.5, 3.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'bento') {
    // Guitarra elétrica vermelha com corpo curvo
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(25, torsoY + 13, 8, 5.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.save();
    ctx.translate(31, torsoY + 10);
    ctx.rotate(-0.25);
    roundedRect(ctx, 0, -1.5, 13, 3, 1);
    ctx.fill();
    ctx.restore();
  } else if (id === 'julio') {
    // Keytar / teclado portátil 32-bit
    ctx.fillStyle = '#18181b';
    roundedRect(ctx, 22, torsoY + 10, 21, 7, 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    roundedRect(ctx, 24, torsoY + 11.5, 17, 3.5, 1);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    [26, 30, 34, 38].forEach((kx) => ctx.fillRect(kx, torsoY + 11.5, 1.5, 2));
  } else if (id === 'samuel') {
    // Baixo elétrico azul-metálico
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.ellipse(23, torsoY + 13, 8, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.save();
    ctx.translate(29, torsoY + 10);
    ctx.rotate(-0.2);
    roundedRect(ctx, 0, -1.5, 16, 2.8, 1);
    ctx.fill();
    ctx.restore();
  } else if (id === 'sergio') {
    // Par de baquetas de madeira
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(33, armY + 2);
    ctx.lineTo(44, armY - 5);
    ctx.moveTo(15, armY + 3);
    ctx.lineTo(6, armY - 4);
    ctx.stroke();
  }
}

// =========================================================================
// 2. CÉU, NUVENS VOLUMOSAS, CHAPADAS COM NÉVOA ATMOSFÉRICA E DUNAS
// =========================================================================
function createSkyBackground(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.skyBg, 1280, 720, (ctx, w, h) => {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#0a4f6e');
    skyGrad.addColorStop(0.26, '#0891b2');
    skyGrad.addColorStop(0.52, '#38bdf8');
    skyGrad.addColorStop(0.7, '#f59e0b');
    skyGrad.addColorStop(0.86, '#fb923c');
    skyGrad.addColorStop(1, '#fde047');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Sol grande 32-bit com aura atmosférica radial suave
    const sunX = 1010;
    const sunY = 235;
    const halo = ctx.createRadialGradient(sunX, sunY, 30, sunX, sunY, 170);
    halo.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
    halo.addColorStop(0.35, 'rgba(250, 204, 21, 0.55)');
    halo.addColorStop(0.7, 'rgba(251, 146, 60, 0.18)');
    halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 170, 0, Math.PI * 2);
    ctx.fill();

    const sunDisk = ctx.createLinearGradient(sunX, sunY - 62, sunX, sunY + 62);
    sunDisk.addColorStop(0, '#fef9c3');
    sunDisk.addColorStop(0.65, '#facc15');
    sunDisk.addColorStop(1, '#f97316');
    ctx.fillStyle = sunDisk;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 64, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createCloud(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.cloud, 190, 70, (ctx) => {
    const grad = ctx.createLinearGradient(0, 10, 0, 62);
    grad.addColorStop(0, 'rgba(255,255,255,0.88)');
    grad.addColorStop(0.7, 'rgba(254,243,199,0.75)');
    grad.addColorStop(1, 'rgba(251,191,36,0.38)');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.ellipse(55, 42, 42, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(96, 30, 46, 24, 0, 0, Math.PI * 2);
    ctx.ellipse(138, 42, 38, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createMesas(scene: Phaser.Scene): void {
  const drawMesa = (key: string, width: number, height: number, peakOffset: number) => {
    makeCanvasTexture(scene, key, width, height, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#ea580c');
      grad.addColorStop(0.35, '#c2410c');
      grad.addColorStop(0.8, '#9a3412');
      grad.addColorStop(1, 'rgba(251, 146, 60, 0.55)'); // Névoa atmosférica na base

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.quadraticCurveTo(w * 0.14, h * 0.55, w * 0.25 + peakOffset, h * 0.16);
      ctx.lineTo(w * 0.72 + peakOffset * 0.5, h * 0.14);
      ctx.quadraticCurveTo(w * 0.86, h * 0.5, w, h);
      ctx.closePath();
      ctx.fill();

      // Iluminação quente no topo da chapada
      ctx.fillStyle = 'rgba(254, 215, 170, 0.35)';
      ctx.beginPath();
      ctx.moveTo(w * 0.25 + peakOffset, h * 0.16);
      ctx.lineTo(w * 0.72 + peakOffset * 0.5, h * 0.14);
      ctx.lineTo(w * 0.68 + peakOffset * 0.5, h * 0.24);
      ctx.lineTo(w * 0.28 + peakOffset, h * 0.25);
      ctx.closePath();
      ctx.fill();
    });
  };

  drawMesa(BIT32_TEXTURES.mesa1, 340, 210, 0);
  drawMesa(BIT32_TEXTURES.mesa2, 420, 240, 18);
}

function createDune(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.dune, 420, 110, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(0.55, '#d97706');
    grad.addColorStop(1, '#92400e');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.bezierCurveTo(w * 0.22, h * 0.12, w * 0.45, h * 0.08, w * 0.65, h * 0.45);
    ctx.bezierCurveTo(w * 0.8, h * 0.72, w * 0.9, h * 0.3, w, h);
    ctx.closePath();
    ctx.fill();
  });
}

// =========================================================================
// 3. ESTRADA ASFALTADA 32-BIT, PLATAFORMAS E PLACAS ARREDONDADAS
// =========================================================================
function createRoadTile(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.roadTile, 128, 136, (ctx, w, h) => {
    // Acostamento superior orgânico de areia/terra batida
    const sandTop = ctx.createLinearGradient(0, 0, 0, 18);
    sandTop.addColorStop(0, '#f59e0b');
    sandTop.addColorStop(1, '#b45309');
    ctx.fillStyle = sandTop;
    ctx.fillRect(0, 0, w, 18);

    // Pedrinhas suaves na areia
    ctx.fillStyle = 'rgba(120,53,15,0.45)';
    [
      [14, 7, 5, 2.5],
      [54, 11, 6, 2.5],
      [96, 6, 5, 2.5],
    ].forEach(([x, y, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Faixa branca lateral da pista
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 17, w, 4);

    // Asfalto com gradiente de profundidade e textura granulada
    const asphaltGrad = ctx.createLinearGradient(0, 21, 0, 96);
    asphaltGrad.addColorStop(0, '#4b5563');
    asphaltGrad.addColorStop(0.45, '#374151');
    asphaltGrad.addColorStop(1, '#1f2937');
    ctx.fillStyle = asphaltGrad;
    ctx.fillRect(0, 21, w, 75);

    // Granulado orgânico do asfalto
    for (let i = 0; i < 42; i += 1) {
      const gx = (i * 29 + 7) % w;
      const gy = 25 + ((i * 19) % 66);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.arc(gx, gy, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Faixa central amarela tracejada arredondada
    const stripeGrad = ctx.createLinearGradient(0, 52, 0, 62);
    stripeGrad.addColorStop(0, '#fef08a');
    stripeGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = stripeGrad;
    roundedRect(ctx, 18, 53, 66, 8, 3);
    ctx.fill();

    // Base de terra batida / barranco inferior
    const earthGrad = ctx.createLinearGradient(0, 96, 0, h);
    earthGrad.addColorStop(0, '#92400e');
    earthGrad.addColorStop(0.5, '#78350f');
    earthGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = earthGrad;
    ctx.fillRect(0, 96, w, h - 96);
  });
}

function createPlatformTile(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.platformTile, 64, 36, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(0.25, '#d97706');
    grad.addColorStop(0.85, '#9a3412');
    grad.addColorStop(1, '#451a03');

    ctx.fillStyle = grad;
    roundedRect(ctx, 1, 1, w - 2, h - 2, 7);
    ctx.fill();

    // Brilho especular no topo
    ctx.fillStyle = 'rgba(254, 243, 199, 0.45)';
    roundedRect(ctx, 4, 3, w - 8, 5, 3);
    ctx.fill();

    ctx.strokeStyle = 'rgba(69, 26, 3, 0.85)';
    ctx.lineWidth = 2;
    roundedRect(ctx, 1, 1, w - 2, h - 2, 7);
    ctx.stroke();
  });
}

function createRoadSign(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.roadSign, 200, 122, (ctx) => {
    // Sombra na base do poste
    ctx.fillStyle = 'rgba(9,9,11,0.32)';
    ctx.beginPath();
    ctx.ellipse(100, 118, 18, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Poste metálico cilíndrico
    const poleGrad = ctx.createLinearGradient(94, 0, 106, 0);
    poleGrad.addColorStop(0, '#52525b');
    poleGrad.addColorStop(0.45, '#e4e4e7');
    poleGrad.addColorStop(1, '#3f3f46');
    ctx.fillStyle = poleGrad;
    roundedRect(ctx, 94, 54, 12, 64, 3);
    ctx.fill();

    // Sombra projetada da chapa
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    roundedRect(ctx, 7, 7, 190, 58, 10);
    ctx.fill();

    // Chapa verde rodoviária com borda branca arredondada
    const plateGrad = ctx.createLinearGradient(0, 4, 0, 62);
    plateGrad.addColorStop(0, '#16a34a');
    plateGrad.addColorStop(1, '#14532d');
    ctx.fillStyle = plateGrad;
    roundedRect(ctx, 4, 4, 190, 58, 10);
    ctx.fill();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3.5;
    roundedRect(ctx, 8, 8, 182, 50, 7);
    ctx.stroke();

    // Seta amarela suave apontando para a direita
    ctx.fillStyle = '#fef08a';
    roundedRect(ctx, 56, 42, 72, 5, 2.5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(124, 37);
    ctx.lineTo(138, 44.5);
    ctx.lineTo(124, 52);
    ctx.closePath();
    ctx.fill();
  });
}

// =========================================================================
// 4. FITAS K7 E CHECKPOINT LUMINOSO 32-BIT
// =========================================================================
function createCassetteTape(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.tape, 42, 28, (ctx) => {
    const grad = ctx.createLinearGradient(0, 2, 0, 26);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.45, '#f59e0b');
    grad.addColorStop(1, '#b45309');
    ctx.fillStyle = grad;
    roundedRect(ctx, 2, 2, 38, 24, 5);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Etiqueta clara
    ctx.fillStyle = '#fefce8';
    roundedRect(ctx, 6, 5, 30, 7, 2);
    ctx.fill();

    // Carretéis circulares
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(14, 17, 4, 0, Math.PI * 2);
    ctx.arc(28, 17, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(14, 17, 1.5, 0, Math.PI * 2);
    ctx.arc(28, 17, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createExtraLifeTape(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.extraLifeTape, 46, 32, (ctx) => {
    const grad = ctx.createLinearGradient(0, 2, 0, 30);
    grad.addColorStop(0, '#6ee7b7');
    grad.addColorStop(0.5, '#10b981');
    grad.addColorStop(1, '#047857');
    ctx.fillStyle = grad;
    roundedRect(ctx, 2, 2, 42, 28, 6);
    ctx.fill();
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    roundedRect(ctx, 7, 6, 32, 7, 2.5);
    ctx.fill();

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(15, 20, 4.5, 0, Math.PI * 2);
    ctx.arc(31, 20, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createCheckpointFrames(scene: Phaser.Scene): void {
  const drawCP = (key: string, active: boolean) => {
    makeCanvasTexture(scene, key, 64, 108, (ctx) => {
      if (active) {
        const glow = ctx.createRadialGradient(32, 26, 6, 32, 26, 32);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
        glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(32, 26, 32, 0, Math.PI * 2);
        ctx.fill();
      }

      // Poste metálico arredondado
      const pole = ctx.createLinearGradient(27, 0, 37, 0);
      pole.addColorStop(0, '#3f3f46');
      pole.addColorStop(0.5, '#d4d4d8');
      pole.addColorStop(1, '#27272a');
      ctx.fillStyle = pole;
      roundedRect(ctx, 27, 40, 10, 62, 4);
      ctx.fill();

      ctx.fillStyle = '#3f3f46';
      roundedRect(ctx, 16, 98, 32, 8, 4);
      ctx.fill();

      // Totem Fita K7 arredondado
      const topGrad = ctx.createLinearGradient(0, 10, 0, 44);
      if (active) {
        topGrad.addColorStop(0, '#fef08a');
        topGrad.addColorStop(0.5, '#facc15');
        topGrad.addColorStop(1, '#ca8a04');
      } else {
        topGrad.addColorStop(0, '#94a3b8');
        topGrad.addColorStop(1, '#334155');
      }
      ctx.fillStyle = topGrad;
      roundedRect(ctx, 8, 10, 48, 34, 8);
      ctx.fill();
      ctx.strokeStyle = active ? '#854d0e' : '#1e293b';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = active ? '#ffffff' : '#cbd5e1';
      roundedRect(ctx, 14, 16, 36, 7, 2.5);
      ctx.fill();

      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(22, 31, 4.5, 0, Math.PI * 2);
      ctx.arc(42, 31, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  drawCP(BIT32_TEXTURES.checkpointOff, false);
  drawCP(BIT32_TEXTURES.checkpointOn, true);
}

// =========================================================================
// 5. CACTOS ORGÂNICOS E BICHOS ANATÔMICOS DO DESERTO
// =========================================================================
function createCactusSmall(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.cactusSmall, 44, 58, (ctx) => {
    ctx.fillStyle = 'rgba(9,9,11,0.3)';
    ctx.beginPath();
    ctx.ellipse(22, 55, 14, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(12, 0, 32, 0);
    grad.addColorStop(0, '#4ade80');
    grad.addColorStop(0.55, '#16a34a');
    grad.addColorStop(1, '#14532d');
    ctx.fillStyle = grad;

    // Tronco central arredondado
    roundedRect(ctx, 15, 6, 14, 49, 7);
    ctx.fill();
    // Braço esquerdo curvo
    roundedRect(ctx, 5, 22, 10, 18, 5);
    ctx.fill();
    roundedRect(ctx, 8, 32, 11, 8, 4);
    ctx.fill();
    // Braço direito curvo
    roundedRect(ctx, 29, 18, 10, 18, 5);
    ctx.fill();
    roundedRect(ctx, 25, 28, 11, 8, 4);
    ctx.fill();

    // Estrias verticais sutis
    ctx.strokeStyle = 'rgba(20,83,45,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(22, 10);
    ctx.lineTo(22, 52);
    ctx.stroke();
  });
}

function createCactusTall(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.cactusTall, 54, 84, (ctx) => {
    ctx.fillStyle = 'rgba(9,9,11,0.32)';
    ctx.beginPath();
    ctx.ellipse(27, 81, 17, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(17, 0, 37, 0);
    grad.addColorStop(0, '#4ade80');
    grad.addColorStop(0.5, '#15803d');
    grad.addColorStop(1, '#052e16');
    ctx.fillStyle = grad;

    roundedRect(ctx, 19, 10, 16, 71, 8);
    ctx.fill();
    roundedRect(ctx, 6, 28, 12, 24, 6);
    ctx.fill();
    roundedRect(ctx, 10, 42, 14, 10, 5);
    ctx.fill();
    roundedRect(ctx, 36, 22, 12, 24, 6);
    ctx.fill();
    roundedRect(ctx, 30, 36, 14, 10, 5);
    ctx.fill();

    // Flor amarela orgânica no topo
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(27, 8, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(27, 7, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createGoatFrames(scene: Phaser.Scene): void {
  const drawGoat = (key: string, stride: number, headDip: number) => {
    makeCanvasTexture(scene, key, 68, 54, (ctx) => {
      // Sombra no chão
      ctx.fillStyle = 'rgba(9,9,11,0.3)';
      ctx.beginPath();
      ctx.ellipse(36, 51, 22, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pernas anatômicas com cascos
      const drawLeg = (x: number, dx: number) => {
        ctx.strokeStyle = '#d6d3d1';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, 34);
        ctx.lineTo(x + dx, 47);
        ctx.stroke();
        ctx.fillStyle = '#1c1917';
        roundedRect(ctx, x + dx - 3, 46, 6, 4, 2);
        ctx.fill();
      };

      drawLeg(25, -stride);
      drawLeg(32, stride);
      drawLeg(45, -stride);
      drawLeg(52, stride);

      // Rabinho levantado
      ctx.fillStyle = '#e7e5e4';
      ctx.beginPath();
      ctx.ellipse(60, 21, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // Corpo ovalado com sombreamento 32-bit
      const bodyGrad = ctx.createLinearGradient(0, 18, 0, 38);
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.65, '#e7e5e4');
      bodyGrad.addColorStop(1, '#a8a29e');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(39, 28, 20, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(41,37,36,0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Pescoço e cabeça (olhando para a esquerda)
      const hy = 18 + headDip;
      ctx.fillStyle = '#e7e5e4';
      ctx.beginPath();
      ctx.ellipse(21, hy + 5, 7, 9, 0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(15, hy, 10, 7.5, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Chifres curvados em arco
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(18, hy - 5);
      ctx.quadraticCurveTo(25, hy - 16, 33, hy - 9);
      ctx.stroke();

      // Cavanhaque estiloso
      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.moveTo(9, hy + 6);
      ctx.quadraticCurveTo(11, hy + 16, 16, hy + 13);
      ctx.quadraticCurveTo(15, hy + 7, 9, hy + 6);
      ctx.fill();

      // Olho e focinho
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(13, hy - 1, 2, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  drawGoat(BIT32_TEXTURES.goat1, -3, 0);
  drawGoat(BIT32_TEXTURES.goat2, 3, 2);
}

function createScorpionFrames(scene: Phaser.Scene): void {
  const drawScorpion = (key: string, legPhase: number) => {
    makeCanvasTexture(scene, key, 52, 36, (ctx) => {
      ctx.fillStyle = 'rgba(9,9,11,0.28)';
      ctx.beginPath();
      ctx.ellipse(26, 33, 18, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Patas articuladas
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 2.2;
      [18, 24, 30, 35].forEach((lx, i) => {
        const shift = i % 2 === 0 ? legPhase : -legPhase;
        ctx.beginPath();
        ctx.moveTo(lx, 25);
        ctx.lineTo(lx + shift, 32);
        ctx.stroke();
      });

      // Cauda segmentada em arco com ferrão dourado
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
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

      // Carapaça ovalada brilhante
      const bodyGrad = ctx.createLinearGradient(0, 16, 0, 29);
      bodyGrad.addColorStop(0, '#ef4444');
      bodyGrad.addColorStop(0.6, '#b91c1c');
      bodyGrad.addColorStop(1, '#450a0a');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(27, 23, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pinças curvas frontais
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(15, 22);
      ctx.quadraticCurveTo(7, 16, 4, 20);
      ctx.moveTo(15, 24);
      ctx.quadraticCurveTo(7, 28, 4, 24);
      ctx.stroke();
    });
  };

  drawScorpion(BIT32_TEXTURES.scorpion1, -2);
  drawScorpion(BIT32_TEXTURES.scorpion2, 2);
}

function createVultureFrames(scene: Phaser.Scene): void {
  const drawVulture = (key: string, wingsUp: boolean) => {
    makeCanvasTexture(scene, key, 64, 42, (ctx) => {
      // Asas curvas com penas
      const wingGrad = ctx.createLinearGradient(0, 4, 0, 36);
      wingGrad.addColorStop(0, '#3f3f46');
      wingGrad.addColorStop(1, '#09090b');
      ctx.fillStyle = wingGrad;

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

      // Corpo
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.ellipse(34, 21, 15, 7.5, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Colarinho branco
      ctx.fillStyle = '#f4f4f5';
      ctx.beginPath();
      ctx.ellipse(19, 20, 4, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabeça rosada e bico adunco
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(13, 19, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(8, 18);
      ctx.quadraticCurveTo(2, 18, 3, 24);
      ctx.lineTo(8, 21);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(12, 18, 1.4, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  drawVulture(BIT32_TEXTURES.vulture1, true);
  drawVulture(BIT32_TEXTURES.vulture2, false);
}

// =========================================================================
// 6. CENA FINAL 32-BIT: BRASÍLIA AMARELA CURVA + MULHER LOIRA + FUMAÇA
// =========================================================================
function createBrasiliaAmarela(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.brasilia, 224, 108, (ctx) => {
    // Sombra realista projetada no asfalto
    ctx.fillStyle = 'rgba(9,9,11,0.42)';
    ctx.beginPath();
    ctx.ellipse(112, 99, 98, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cabine arredondada
    const roofGrad = ctx.createLinearGradient(0, 14, 0, 52);
    roofGrad.addColorStop(0, '#fef9c3');
    roofGrad.addColorStop(0.3, '#fde047');
    roofGrad.addColorStop(1, '#eab308');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(42, 48);
    ctx.quadraticCurveTo(54, 14, 78, 14);
    ctx.lineTo(148, 14);
    ctx.quadraticCurveTo(172, 14, 184, 48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Vidros com gradiente azul-céu e reflexo diagonal branco
    const glassGrad = ctx.createLinearGradient(0, 18, 0, 46);
    glassGrad.addColorStop(0, '#7dd3fc');
    glassGrad.addColorStop(0.5, '#0284c7');
    glassGrad.addColorStop(1, '#0c4a6e');

    ctx.fillStyle = glassGrad;
    roundedRect(ctx, 56, 20, 48, 24, 6);
    ctx.fill();
    roundedRect(ctx, 110, 20, 56, 24, 6);
    ctx.fill();

    // Reflexos diagonais nos vidros
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(64, 21);
    ctx.lineTo(76, 21);
    ctx.lineTo(66, 43);
    ctx.lineTo(58, 43);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(122, 21);
    ctx.lineTo(138, 21);
    ctx.lineTo(124, 43);
    ctx.lineTo(114, 43);
    ctx.closePath();
    ctx.fill();

    // Carroceria principal amarela curva
    const bodyGrad = ctx.createLinearGradient(0, 44, 0, 88);
    bodyGrad.addColorStop(0, '#fef08a');
    bodyGrad.addColorStop(0.25, '#facc15');
    bodyGrad.addColorStop(0.75, '#eab308');
    bodyGrad.addColorStop(1, '#a16207');
    ctx.fillStyle = bodyGrad;
    roundedRect(ctx, 12, 46, 200, 40, 12);
    ctx.fill();
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Friso cromado lateral + maçaneta
    const chromeGrad = ctx.createLinearGradient(0, 64, 0, 70);
    chromeGrad.addColorStop(0, '#ffffff');
    chromeGrad.addColorStop(0.5, '#d4d4d8');
    chromeGrad.addColorStop(1, '#71717a');
    ctx.fillStyle = chromeGrad;
    roundedRect(ctx, 16, 65, 192, 5, 2.5);
    ctx.fill();

    ctx.fillStyle = '#27272a';
    roundedRect(ctx, 102, 55, 12, 3.5, 1.5);
    ctx.fill();

    // Farol dianteiro brilhante e lanterna traseira
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.ellipse(208, 59, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    roundedRect(ctx, 13, 53, 6, 13, 2);
    ctx.fill();

    // Para-choques cromados arredondados
    ctx.fillStyle = chromeGrad;
    roundedRect(ctx, 4, 76, 18, 9, 4);
    ctx.fill();
    roundedRect(ctx, 202, 76, 18, 9, 4);
    ctx.fill();

    // Para-lamas recortados e rodas circulares com aro e calota cromada
    const drawWheel = (cx: number) => {
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(cx, 85, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.arc(cx, 85, 15, 0, Math.PI * 2);
      ctx.fill();

      const rimGrad = ctx.createRadialGradient(cx - 3, 82, 1, cx, 85, 10);
      rimGrad.addColorStop(0, '#ffffff');
      rimGrad.addColorStop(0.7, '#d4d4d8');
      rimGrad.addColorStop(1, '#71717a');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(cx, 85, 9.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#52525b';
      ctx.beginPath();
      ctx.arc(cx, 85, 3, 0, Math.PI * 2);
      ctx.fill();
    };

    drawWheel(56);
    drawWheel(168);
  });
}

function createBlondeGirl(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.blondeGirl, 44, 72, (ctx) => {
    ctx.fillStyle = 'rgba(9,9,11,0.32)';
    ctx.beginPath();
    ctx.ellipse(23, 69, 13, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cabelo loiro ondulado anos 90 (fundo)
    const hairGrad = ctx.createLinearGradient(0, 4, 0, 36);
    hairGrad.addColorStop(0, '#fef08a');
    hairGrad.addColorStop(0.55, '#facc15');
    hairGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    ctx.ellipse(23, 18, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pernas e sandália
    ctx.fillStyle = '#fcd34d';
    roundedRect(ctx, 17, 48, 5, 17, 2.5);
    ctx.fill();
    roundedRect(ctx, 25, 48, 5, 17, 2.5);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    roundedRect(ctx, 15, 63, 8, 5, 2.5);
    ctx.fill();
    roundedRect(ctx, 24, 63, 8, 5, 2.5);
    ctx.fill();

    // Short jeans azul
    const jeansGrad = ctx.createLinearGradient(15, 39, 31, 52);
    jeansGrad.addColorStop(0, '#3b82f6');
    jeansGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = jeansGrad;
    roundedRect(ctx, 15, 39, 16, 13, 4);
    ctx.fill();

    // Blusa magenta anos 90 com volume
    const topGrad = ctx.createLinearGradient(15, 23, 31, 41);
    topGrad.addColorStop(0, '#f472b6');
    topGrad.addColorStop(1, '#be185d');
    ctx.fillStyle = topGrad;
    roundedRect(ctx, 15, 24, 16, 17, 5);
    ctx.fill();

    // Rosto + óculos escuros refletivos
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(23, 15, 7.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09090b';
    roundedRect(ctx, 15, 12, 14, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(17, 13, 3, 1.5);
    ctx.fillRect(23, 13, 3, 1.5);

    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.ellipse(22, 19.5, 2.5, 1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Braço erguido segurando o cigarro aceso
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, 28);
    ctx.lineTo(9, 24);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    roundedRect(ctx, 1, 21.5, 8, 2.5, 1);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(1.5, 22.7, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createSmokePuff(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.smokePuff, 24, 24, (ctx) => {
    const grad = ctx.createRadialGradient(12, 12, 2, 12, 12, 11);
    grad.addColorStop(0, 'rgba(255,255,255,0.75)');
    grad.addColorStop(0.55, 'rgba(228,228,231,0.45)');
    grad.addColorStop(1, 'rgba(228,228,231,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(12, 12, 11, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createExhaustPuff(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.exhaustPuff, 28, 28, (ctx) => {
    const grad = ctx.createRadialGradient(14, 14, 2, 14, 14, 13);
    grad.addColorStop(0, 'rgba(229,231,235,0.85)');
    grad.addColorStop(0.6, 'rgba(156,163,175,0.5)');
    grad.addColorStop(1, 'rgba(156,163,175,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(14, 14, 13, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createHeadlightBeam(scene: Phaser.Scene): void {
  makeCanvasTexture(scene, BIT32_TEXTURES.headlightBeam, 110, 48, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, h / 2, w, h / 2);
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
    grad.addColorStop(0.5, 'rgba(254, 240, 138, 0.32)');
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
  makeCanvasTexture(scene, BIT32_TEXTURES.victorySpark, 18, 18, (ctx) => {
    const grad = ctx.createRadialGradient(9, 9, 1, 9, 9, 8);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, '#fef08a');
    grad.addColorStop(1, 'rgba(250,204,21,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(9, 9, 8, 0, Math.PI * 2);
    ctx.fill();
  });
}
