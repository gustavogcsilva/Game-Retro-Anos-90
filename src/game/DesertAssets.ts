import Phaser from 'phaser';

export const DESERT_TEXTURES = {
  roadTile: 'desert-road-tile',
  platformTile: 'desert-platform-tile',
  tape: 'desert-cassette-tape',
  extraLifeTape: 'desert-extra-life-tape',
  checkpointOff: 'desert-checkpoint-off',
  checkpointOn: 'desert-checkpoint-on',
  roadSign: 'desert-road-sign',
  cactusSmall: 'desert-cactus-small',
  cactusTall: 'desert-cactus-tall',
  goat1: 'desert-goat-1',
  goat2: 'desert-goat-2',
  scorpion1: 'desert-scorpion-1',
  scorpion2: 'desert-scorpion-2',
  vulture1: 'desert-vulture-1',
  vulture2: 'desert-vulture-2',
  brasilia: 'desert-brasilia-amarela',
  blondeGirl: 'desert-blonde-girl',
  smokePuff: 'desert-smoke-puff',
  exhaustPuff: 'desert-exhaust-puff',
  headlightBeam: 'desert-headlight-beam',
  victorySpark: 'desert-victory-spark',
} as const;

/**
 * Gera todas as texturas 16-bit do deserto, estrada, placas, obstáculos,
 * animais e cena final da Brasília Amarela via Phaser Graphics.
 */
export function generateDesertTextures(scene: Phaser.Scene): void {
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

function createRoadTile(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.roadTile)) return;
  const g = scene.add.graphics();

  // Acostamento superior de areia / terra batida
  g.fillStyle(0xd97706, 1);
  g.fillRect(0, 0, 64, 10);
  g.fillStyle(0xf59e0b, 1);
  g.fillRect(0, 0, 64, 4);
  // Pedrinhas na terra
  g.fillStyle(0x92400e, 1);
  g.fillRect(6, 5, 4, 2);
  g.fillRect(28, 6, 5, 2);
  g.fillRect(50, 4, 4, 2);

  // Borda branca da pista
  g.fillStyle(0xe5e7eb, 1);
  g.fillRect(0, 10, 64, 3);

  // Asfalto cinza-chumbo pixelado
  g.fillStyle(0x374151, 1);
  g.fillRect(0, 13, 64, 48);
  // Granulado sutil do asfalto
  g.fillStyle(0x4b5563, 1);
  g.fillRect(4, 18, 4, 2);
  g.fillRect(22, 24, 3, 2);
  g.fillRect(44, 19, 4, 2);
  g.fillRect(14, 46, 5, 2);
  g.fillRect(52, 50, 4, 2);
  g.fillStyle(0x1f2937, 1);
  g.fillRect(34, 42, 4, 2);
  g.fillRect(8, 52, 3, 2);

  // Faixa central amarela tracejada
  g.fillStyle(0xfacc15, 1);
  g.fillRect(8, 34, 34, 5);
  g.fillStyle(0xca8a04, 1);
  g.fillRect(8, 38, 34, 1);

  // Acostamento inferior de terra/subsolo
  g.fillStyle(0x92400e, 1);
  g.fillRect(0, 61, 64, 23);
  g.fillStyle(0x78350f, 1);
  g.fillRect(0, 68, 64, 16);
  g.fillStyle(0xb45309, 1);
  g.fillRect(10, 64, 12, 3);
  g.fillRect(38, 72, 16, 4);

  g.generateTexture(DESERT_TEXTURES.roadTile, 64, 84);
  g.destroy();
}

function createPlatformTile(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.platformTile)) return;
  const g = scene.add.graphics();

  // Bloco de tijolo árido estilo Super Mario World
  g.fillStyle(0x451a03, 1);
  g.fillRect(0, 0, 32, 22);
  g.fillStyle(0xc2410c, 1);
  g.fillRect(2, 2, 28, 18);
  g.fillStyle(0xf59e0b, 1);
  g.fillRect(2, 2, 28, 4);
  // Divisórias de tijolos
  g.fillStyle(0x7c2d12, 1);
  g.fillRect(2, 10, 28, 2);
  g.fillRect(15, 2, 2, 8);
  g.fillRect(7, 12, 2, 8);
  g.fillRect(23, 12, 2, 8);

  g.generateTexture(DESERT_TEXTURES.platformTile, 32, 22);
  g.destroy();
}

function createCassetteTape(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.tape)) return;
  const g = scene.add.graphics();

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

  g.generateTexture(DESERT_TEXTURES.tape, 26, 18);
  g.destroy();
}

function createRoadSign(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.roadSign)) return;
  const g = scene.add.graphics();

  // Poste metálico da placa
  g.fillStyle(0x52525b, 1);
  g.fillRect(58, 34, 8, 42);
  g.fillStyle(0xa1a1aa, 1);
  g.fillRect(60, 34, 3, 42);

  // Chapa verde de rodovia brasileira com borda branca
  g.fillStyle(0x052e16, 1);
  g.fillRect(0, 0, 124, 38);
  g.fillStyle(0xf8fafc, 1);
  g.fillRect(2, 2, 120, 34);
  g.fillStyle(0x15803d, 1);
  g.fillRect(4, 4, 116, 30);

  // Seta branca apontando para frente (direita) na parte inferior da placa
  g.fillStyle(0xfef08a, 1);
  g.fillRect(34, 26, 46, 3);
  g.fillRect(76, 23, 4, 9);
  g.fillRect(80, 25, 4, 5);
  g.fillRect(84, 27, 3, 1);

  g.generateTexture(DESERT_TEXTURES.roadSign, 124, 76);
  g.destroy();
}

function createCactusSmall(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.cactusSmall)) return;
  const g = scene.add.graphics();

  // Contorno verde bem escuro
  g.fillStyle(0x052e16, 1);
  g.fillRect(8, 2, 10, 32);
  g.fillRect(2, 12, 6, 12);
  g.fillRect(18, 10, 6, 12);

  // Corpo verde vibrante + sombreamento 16-bit
  g.fillStyle(0x16a34a, 1);
  g.fillRect(9, 3, 8, 30);
  g.fillRect(3, 13, 5, 9);
  g.fillRect(18, 11, 5, 9);
  g.fillRect(6, 19, 4, 4);
  g.fillRect(16, 17, 4, 4);

  // Luz lateral
  g.fillStyle(0x4ade80, 1);
  g.fillRect(10, 4, 2, 28);
  g.fillRect(4, 14, 2, 7);
  g.fillRect(19, 12, 2, 7);

  // Espinhos claros
  g.fillStyle(0xdcfce7, 1);
  g.fillRect(11, 8, 2, 1);
  g.fillRect(14, 16, 2, 1);
  g.fillRect(11, 24, 2, 1);

  g.generateTexture(DESERT_TEXTURES.cactusSmall, 26, 34);
  g.destroy();
}

function createCactusTall(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.cactusTall)) return;
  const g = scene.add.graphics();

  // Contorno
  g.fillStyle(0x052e16, 1);
  g.fillRect(11, 4, 10, 46);
  g.fillRect(2, 16, 8, 16);
  g.fillRect(22, 12, 8, 16);

  // Corpo verde
  g.fillStyle(0x15803d, 1);
  g.fillRect(12, 5, 8, 44);
  g.fillRect(3, 17, 6, 13);
  g.fillRect(7, 26, 6, 5);
  g.fillRect(23, 13, 6, 13);
  g.fillRect(19, 22, 6, 5);

  // Highlight
  g.fillStyle(0x22c55e, 1);
  g.fillRect(13, 6, 3, 42);
  g.fillRect(4, 18, 2, 11);
  g.fillRect(24, 14, 2, 11);

  // Florzinha amarela no topo
  g.fillStyle(0xfacc15, 1);
  g.fillRect(14, 1, 4, 4);
  g.fillStyle(0xfef08a, 1);
  g.fillRect(15, 2, 2, 2);

  // Espinhos
  g.fillStyle(0xdcfce7, 1);
  g.fillRect(14, 13, 2, 1);
  g.fillRect(17, 23, 2, 1);
  g.fillRect(14, 35, 2, 1);
  g.fillRect(17, 42, 2, 1);

  g.generateTexture(DESERT_TEXTURES.cactusTall, 32, 50);
  g.destroy();
}

function createGoatFrames(scene: Phaser.Scene): void {
  const drawGoat = (key: string, stepOffset: number, headDip: number) => {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();

    // Rabinho levantado (à direita — sprite olha para a esquerda por padrão)
    g.fillStyle(0xd6d3d1, 1);
    g.fillRect(35, 11, 5, 4);

    // Corpo do bode (bege claro / branco sujo)
    g.fillStyle(0x292524, 1);
    g.fillRect(12, 11, 24, 14);
    g.fillStyle(0xf5f5f4, 1);
    g.fillRect(13, 12, 22, 11);
    g.fillStyle(0xd6d3d1, 1);
    g.fillRect(13, 19, 22, 4);
    // Mancha marrom estilosa
    g.fillStyle(0xa8a29e, 1);
    g.fillRect(22, 13, 8, 5);

    // Pescoço e cabeça (com leve movimento de cabeçada)
    const hy = 6 + headDip;
    g.fillStyle(0x292524, 1);
    g.fillRect(4, hy, 12, 11);
    g.fillStyle(0xe7e5e4, 1);
    g.fillRect(5, hy + 1, 10, 9);

    // Chifres curvados para trás
    g.fillStyle(0x57534e, 1);
    g.fillRect(10, hy - 4, 3, 5);
    g.fillRect(13, hy - 5, 5, 3);
    g.fillRect(17, hy - 3, 2, 3);

    // Orelha
    g.fillStyle(0xa8a29e, 1);
    g.fillRect(13, hy + 2, 4, 2);

    // Olho atento
    g.fillStyle(0x09090b, 1);
    g.fillRect(7, hy + 3, 2, 2);
    // Focinho
    g.fillStyle(0x78716c, 1);
    g.fillRect(4, hy + 6, 3, 3);

    // Cavanhaque característico do bode!
    g.fillStyle(0x78716c, 1);
    g.fillRect(5, hy + 10, 4, 5);
    g.fillStyle(0xa8a29e, 1);
    g.fillRect(6, hy + 11, 2, 3);

    // Pernas e cascos animados
    g.fillStyle(0xd6d3d1, 1);
    g.fillRect(14 - stepOffset, 23, 4, 8);
    g.fillRect(20 + stepOffset, 23, 4, 8);
    g.fillRect(27 - stepOffset, 23, 4, 8);
    g.fillRect(32 + stepOffset, 23, 4, 8);

    // Cascos escuros
    g.fillStyle(0x1c1917, 1);
    g.fillRect(14 - stepOffset, 30, 4, 3);
    g.fillRect(20 + stepOffset, 30, 4, 3);
    g.fillRect(27 - stepOffset, 30, 4, 3);
    g.fillRect(32 + stepOffset, 30, 4, 3);

    g.generateTexture(key, 42, 34);
    g.destroy();
  };

  drawGoat(DESERT_TEXTURES.goat1, 0, 0);
  drawGoat(DESERT_TEXTURES.goat2, 2, 1);
}

function createScorpionFrames(scene: Phaser.Scene): void {
  const drawScorpion = (key: string, legShift: number) => {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();

    // Corpo segmentado marrom-avermelhado
    g.fillStyle(0x450a0a, 1);
    g.fillRect(9, 10, 16, 8);
    g.fillStyle(0xb91c1c, 1);
    g.fillRect(10, 11, 14, 6);
    g.fillStyle(0xef4444, 1);
    g.fillRect(11, 12, 10, 2);

    // Pinças frontais (esquerda)
    g.fillStyle(0x991b1b, 1);
    g.fillRect(3, 10, 6, 3);
    g.fillRect(2, 8, 4, 2);
    g.fillRect(2, 13, 4, 2);

    // Olhinho amarelo
    g.fillStyle(0xfef08a, 1);
    g.fillRect(10, 12, 2, 2);

    // Cauda curvada erguida com ferrão
    g.fillStyle(0x7f1d1d, 1);
    g.fillRect(24, 8, 4, 8);
    g.fillRect(22, 3, 5, 5);
    g.fillRect(17, 2, 5, 3);
    // Ferrão brilhante
    g.fillStyle(0xfacc15, 1);
    g.fillRect(15, 3, 3, 2);

    // Patas animadas
    g.fillStyle(0x450a0a, 1);
    g.fillRect(10 + legShift, 18, 2, 4);
    g.fillRect(15 - legShift, 18, 2, 4);
    g.fillRect(20 + legShift, 18, 2, 4);
    g.fillRect(24 - legShift, 18, 2, 4);

    g.generateTexture(key, 32, 22);
    g.destroy();
  };

  drawScorpion(DESERT_TEXTURES.scorpion1, 0);
  drawScorpion(DESERT_TEXTURES.scorpion2, 1);
}

function createVultureFrames(scene: Phaser.Scene): void {
  const drawVulture = (key: string, wingsUp: boolean) => {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();

    // Asas
    g.fillStyle(0x18181b, 1);
    if (wingsUp) {
      g.fillRect(6, 2, 12, 8);
      g.fillRect(20, 2, 14, 8);
      g.fillStyle(0x3f3f46, 1);
      g.fillRect(8, 4, 8, 4);
      g.fillRect(22, 4, 10, 4);
    } else {
      g.fillRect(6, 14, 12, 8);
      g.fillRect(20, 14, 14, 8);
      g.fillStyle(0x3f3f46, 1);
      g.fillRect(8, 16, 8, 4);
      g.fillRect(22, 16, 10, 4);
    }

    // Corpo escuro
    g.fillStyle(0x09090b, 1);
    g.fillRect(12, 9, 18, 8);
    g.fillStyle(0x27272a, 1);
    g.fillRect(14, 10, 14, 5);

    // Colarinho claro
    g.fillStyle(0xe4e4e7, 1);
    g.fillRect(10, 10, 3, 6);

    // Cabeça pelada rosada e bico curvo amarelo
    g.fillStyle(0xfda4af, 1);
    g.fillRect(5, 10, 6, 5);
    g.fillStyle(0x09090b, 1);
    g.fillRect(6, 11, 2, 2);
    g.fillStyle(0xfacc15, 1);
    g.fillRect(1, 12, 4, 2);
    g.fillRect(1, 14, 2, 2);

    g.generateTexture(key, 38, 24);
    g.destroy();
  };

  drawVulture(DESERT_TEXTURES.vulture1, true);
  drawVulture(DESERT_TEXTURES.vulture2, false);
}

function createBrasiliaAmarela(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.brasilia)) return;
  const g = scene.add.graphics();

  // Sombra no asfalto
  g.fillStyle(0x09090b, 0.4);
  g.fillRect(8, 58, 120, 7);

  // Carroceria inferior clássica da Brasília Amarela
  g.fillStyle(0x854d0e, 1);
  g.fillRect(6, 28, 124, 26);
  g.fillStyle(0xfacc15, 1);
  g.fillRect(8, 30, 120, 22);
  // Brilho superior do capô
  g.fillStyle(0xfef08a, 1);
  g.fillRect(10, 30, 116, 4);

  // Cabine e teto
  g.fillStyle(0x854d0e, 1);
  g.fillRect(26, 8, 78, 22);
  g.fillStyle(0xfde047, 1);
  g.fillRect(28, 10, 74, 20);
  g.fillStyle(0xfef9c3, 1);
  g.fillRect(30, 10, 70, 3);

  // Vidros azul-ciano com reflexo diagonal
  g.fillStyle(0x0284c7, 1);
  g.fillRect(32, 14, 28, 13);
  g.fillRect(64, 14, 32, 13);
  g.fillStyle(0x38bdf8, 1);
  g.fillRect(34, 15, 24, 10);
  g.fillRect(66, 15, 28, 10);
  g.fillStyle(0xe0f2fe, 1);
  g.fillRect(36, 16, 6, 4);
  g.fillRect(68, 16, 8, 4);

  // Friso cromado lateral e maçaneta
  g.fillStyle(0xf4f4f5, 1);
  g.fillRect(8, 40, 120, 3);
  g.fillStyle(0x18181b, 1);
  g.fillRect(60, 34, 7, 2);

  // Farol dianteiro brilhante e lanterna traseira
  g.fillStyle(0xfef9c3, 1);
  g.fillRect(124, 33, 4, 8);
  g.fillStyle(0xef4444, 1);
  g.fillRect(8, 33, 4, 8);

  // Para-choques cromados
  g.fillStyle(0xd4d4d8, 1);
  g.fillRect(2, 46, 10, 5);
  g.fillRect(124, 46, 10, 5);
  g.fillStyle(0xffffff, 1);
  g.fillRect(3, 47, 8, 2);
  g.fillRect(125, 47, 8, 2);

  // Rodas pretas + calotas cromadas
  g.fillStyle(0x18181b, 1);
  g.fillRect(22, 44, 22, 18);
  g.fillRect(92, 44, 22, 18);
  g.fillStyle(0xe4e4e7, 1);
  g.fillRect(28, 49, 10, 8);
  g.fillRect(98, 49, 10, 8);
  g.fillStyle(0x71717a, 1);
  g.fillRect(31, 51, 4, 4);
  g.fillRect(101, 51, 4, 4);

  g.generateTexture(DESERT_TEXTURES.brasilia, 136, 66);
  g.destroy();
}

function createBlondeGirl(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.blondeGirl)) return;
  const g = scene.add.graphics();

  // Cabelo loiro comprido esvoaçante anos 90
  g.fillStyle(0xd97706, 1);
  g.fillRect(6, 2, 14, 18);
  g.fillStyle(0xfde047, 1);
  g.fillRect(7, 3, 12, 16);
  g.fillRect(5, 8, 4, 11);
  g.fillRect(17, 7, 4, 10);

  // Rosto
  g.fillStyle(0xfde68a, 1);
  g.fillRect(8, 6, 9, 8);

  // Óculos escuros retrô anos 90
  g.fillStyle(0x09090b, 1);
  g.fillRect(7, 8, 10, 3);
  g.fillStyle(0x38bdf8, 1);
  g.fillRect(8, 8, 2, 1);
  g.fillRect(13, 8, 2, 1);

  // Batom vermelho sutil
  g.fillStyle(0xe11d48, 1);
  g.fillRect(10, 12, 3, 1);

  // Blusa retrô rosa/magenta anos 90
  g.fillStyle(0xbe185d, 1);
  g.fillRect(7, 15, 11, 11);
  g.fillStyle(0xf472b6, 1);
  g.fillRect(8, 16, 9, 9);

  // Braço erguido segurando o cigarro
  g.fillStyle(0xfde68a, 1);
  g.fillRect(3, 16, 4, 3);
  g.fillRect(2, 14, 3, 3);

  // Cigarro + brasa acesa (ponta esquerda em x=0, y=13)
  g.fillStyle(0xffffff, 1);
  g.fillRect(0, 13, 4, 2);
  g.fillStyle(0xf97316, 1);
  g.fillRect(0, 13, 1, 2);

  // Short/Calça jeans azul
  g.fillStyle(0x1d4ed8, 1);
  g.fillRect(8, 26, 9, 10);
  g.fillStyle(0x3b82f6, 1);
  g.fillRect(9, 27, 3, 8);

  // Pernas e sandália/bota
  g.fillStyle(0xfde68a, 1);
  g.fillRect(8, 36, 3, 5);
  g.fillRect(14, 36, 3, 5);
  g.fillStyle(0x18181b, 1);
  g.fillRect(7, 41, 5, 3);
  g.fillRect(14, 41, 5, 3);

  g.generateTexture(DESERT_TEXTURES.blondeGirl, 26, 44);
  g.destroy();
}

function createSmokePuff(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.smokePuff)) return;
  const g = scene.add.graphics();

  g.fillStyle(0xe4e4e7, 0.8);
  g.fillRect(2, 2, 6, 6);
  g.fillRect(4, 1, 4, 8);
  g.fillStyle(0xffffff, 0.9);
  g.fillRect(3, 3, 3, 3);

  g.generateTexture(DESERT_TEXTURES.smokePuff, 10, 10);
  g.destroy();
}

function createVictorySpark(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.victorySpark)) return;
  const g = scene.add.graphics();

  g.fillStyle(0xfef08a, 1);
  g.fillRect(3, 0, 2, 8);
  g.fillRect(0, 3, 8, 2);
  g.fillStyle(0xffffff, 1);
  g.fillRect(3, 3, 2, 2);

  g.generateTexture(DESERT_TEXTURES.victorySpark, 8, 8);
  g.destroy();
}

function createExtraLifeTape(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.extraLifeTape)) return;
  const g = scene.add.graphics();

  // Fita K7 especial extra-vida (esmeralda + brilho dourado 16-bit)
  g.fillStyle(0x064e3b, 1);
  g.fillRect(0, 0, 28, 20);
  g.fillStyle(0x10b981, 1);
  g.fillRect(2, 2, 24, 16);
  // Luz especular superior SNES
  g.fillStyle(0x6ee7b7, 1);
  g.fillRect(2, 2, 24, 3);
  // Rótulo dourado
  g.fillStyle(0xfef08a, 1);
  g.fillRect(4, 5, 20, 4);
  // Carretéis escuros
  g.fillStyle(0x09090b, 1);
  g.fillRect(6, 11, 5, 4);
  g.fillRect(17, 11, 5, 4);
  // Brilho central
  g.fillStyle(0xfacc15, 1);
  g.fillRect(12, 11, 4, 4);

  g.generateTexture(DESERT_TEXTURES.extraLifeTape, 28, 20);
  g.destroy();
}

function createCheckpointFrames(scene: Phaser.Scene): void {
  const drawCheckpoint = (key: string, active: boolean) => {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();

    // Base e poste metálico 16-bit com sombra e brilho
    g.fillStyle(0x27272a, 1);
    g.fillRect(14, 24, 8, 40);
    g.fillStyle(0xa1a1aa, 1);
    g.fillRect(15, 24, 3, 40);
    g.fillStyle(0x3f3f46, 1);
    g.fillRect(8, 58, 20, 6);

    // Totem de Fita K7 gigante no topo
    g.fillStyle(active ? 0x713f12 : 0x1e293b, 1);
    g.fillRect(2, 4, 32, 22);
    g.fillStyle(active ? 0xfacc15 : 0x475569, 1);
    g.fillRect(4, 6, 28, 18);
    // Luz superior em dois tons (SNES)
    g.fillStyle(active ? 0xfef08a : 0x94a3b8, 1);
    g.fillRect(4, 6, 28, 4);
    // Etiqueta superior
    g.fillStyle(active ? 0xffffff : 0xcbd5e1, 1);
    g.fillRect(7, 10, 22, 4);
    // Carretéis
    g.fillStyle(0x09090b, 1);
    g.fillRect(9, 16, 5, 5);
    g.fillRect(22, 16, 5, 5);
    if (active) {
      // Halo/estrela acesa no topo
      g.fillStyle(0xfef08a, 1);
      g.fillRect(16, 0, 4, 4);
      g.fillStyle(0x22c55e, 1);
      g.fillRect(16, 17, 4, 3);
    }

    g.generateTexture(key, 36, 64);
    g.destroy();
  };

  drawCheckpoint(DESERT_TEXTURES.checkpointOff, false);
  drawCheckpoint(DESERT_TEXTURES.checkpointOn, true);
}

function createExhaustPuff(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.exhaustPuff)) return;
  const g = scene.add.graphics();

  g.fillStyle(0x9ca3af, 0.85);
  g.fillRect(2, 2, 8, 8);
  g.fillRect(4, 1, 5, 10);
  g.fillStyle(0xe5e7eb, 0.9);
  g.fillRect(3, 3, 4, 4);

  g.generateTexture(DESERT_TEXTURES.exhaustPuff, 12, 12);
  g.destroy();
}

function createHeadlightBeam(scene: Phaser.Scene): void {
  if (scene.textures.exists(DESERT_TEXTURES.headlightBeam)) return;
  const g = scene.add.graphics();

  g.fillStyle(0xfef08a, 0.45);
  g.fillRect(0, 7, 14, 8);
  g.fillStyle(0xfef08a, 0.28);
  g.fillRect(14, 4, 18, 14);
  g.fillStyle(0xfef9c3, 0.16);
  g.fillRect(32, 1, 20, 20);

  g.generateTexture(DESERT_TEXTURES.headlightBeam, 52, 22);
  g.destroy();
}
