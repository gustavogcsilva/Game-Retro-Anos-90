import Phaser from 'phaser';
import { BAND_MEMBER_LIST, type BandMemberConfig, type BandMemberId } from './characters';

export type CharacterPose = 'idle' | 'run1' | 'run2' | 'jump';

const CHARACTER_POSES: readonly CharacterPose[] = ['idle', 'run1', 'run2', 'jump'];
export const CHARACTER_WIDTH = 28;
export const CHARACTER_HEIGHT = 38;

export function getCharacterTextureKey(
  memberId: BandMemberId,
  pose: CharacterPose
): string {
  return `char-${memberId}-${pose}`;
}

/**
 * Gera via Graphics + generateTexture todas as 20 texturas pixel art (28x38)
 * para os 5 integrantes (idle, run1, run2, jump), sem imagens externas.
 */
export function generateAllCharacterTextures(scene: Phaser.Scene): void {
  BAND_MEMBER_LIST.forEach((member) => {
    CHARACTER_POSES.forEach((pose) => {
      const key = getCharacterTextureKey(member.id, pose);
      if (scene.textures.exists(key)) return;

      const g = scene.add.graphics();
      drawMemberSprite(g, member, pose);
      g.generateTexture(key, CHARACTER_WIDTH, CHARACTER_HEIGHT);
      g.destroy();
    });
  });
}

function drawMemberSprite(
  g: Phaser.GameObjects.Graphics,
  member: BandMemberConfig,
  pose: CharacterPose
): void {
  const { palette, id } = member;
  const bobY = pose === 'run1' ? -1 : pose === 'jump' ? -2 : 0;

  // --- CABEÇA E CABELO / ACESSÓRIOS DE CABEÇA ---
  const headY = 5 + bobY;

  // Cabelo específico de cada integrante
  if (id === 'julio') {
    // Cabelo cacheado volumoso
    g.fillStyle(palette.hair, 1);
    g.fillRect(5, headY - 4, 16, 8);
    g.fillRect(4, headY - 2, 18, 9);
    g.fillRect(7, headY - 5, 12, 3);
  } else if (id === 'bento') {
    // Cabelo comprido caindo nos ombros
    g.fillStyle(palette.hair, 1);
    g.fillRect(6, headY - 2, 14, 6);
    g.fillRect(5, headY + 2, 4, 12);
    g.fillRect(16, headY + 2, 3, 10);
  } else if (id === 'samuel') {
    // Boné virado para trás (aba apontando para a esquerda)
    g.fillStyle(palette.hair, 1);
    g.fillRect(7, headY + 1, 12, 4);
    g.fillStyle(palette.accessory, 1);
    g.fillRect(7, headY - 2, 12, 5);
    g.fillRect(3, headY + 1, 5, 2); // Aba para trás
  } else if (id === 'sergio') {
    // Cabelo + faixa vermelha na testa
    g.fillStyle(palette.hair, 1);
    g.fillRect(6, headY - 2, 14, 6);
    g.fillStyle(palette.accessory, 1);
    g.fillRect(6, headY + 2, 14, 2);
    g.fillRect(3, headY + 3, 3, 2); // Pontinha da faixa atrás
  } else {
    // Dinho: cabelo espetado animado
    g.fillStyle(palette.hair, 1);
    g.fillRect(6, headY - 2, 14, 5);
    g.fillRect(8, headY - 4, 4, 2);
    g.fillRect(14, headY - 3, 4, 2);
  }

  // Rosto
  g.fillStyle(palette.skin, 1);
  g.fillRect(8, headY + 3, 11, 8);

  // Olhos / Óculos escuros
  if (id === 'bento') {
    // Óculos escuros estilosos
    g.fillStyle(0x09090b, 1);
    g.fillRect(11, headY + 5, 8, 3);
    g.fillStyle(0x38bdf8, 1);
    g.fillRect(12, headY + 5, 2, 1);
    g.fillRect(16, headY + 5, 2, 1);
  } else {
    g.fillStyle(0x0f172a, 1);
    g.fillRect(15, headY + 5, 2, 3);
  }

  // Sorriso sutil
  g.fillStyle(0x9a3412, 1);
  g.fillRect(14, headY + 9, 3, 1);

  // --- TRONCO (JAQUETA / CAMISA) ---
  const torsoY = 16 + bobY;
  g.fillStyle(0x0f172a, 1);
  g.fillRect(6, torsoY - 1, 14, 13);

  g.fillStyle(palette.shirt, 1);
  g.fillRect(7, torsoY, 12, 11);

  // Detalhes da roupa por integrante
  if (id === 'julio') {
    // Camisa colorida listrada anos 90
    g.fillStyle(palette.shirtAccent, 1);
    g.fillRect(7, torsoY + 3, 12, 2);
    g.fillStyle(palette.accessory, 1);
    g.fillRect(7, torsoY + 7, 12, 2);
  } else if (id === 'dinho') {
    // Jaqueta amarela aberta com gola/faixa escura
    g.fillStyle(palette.shirtAccent, 1);
    g.fillRect(12, torsoY, 2, 11);
    g.fillRect(7, torsoY + 9, 12, 2);
  } else {
    g.fillStyle(palette.shirtAccent, 1);
    g.fillRect(7, torsoY + 4, 12, 2);
  }

  // --- BRAÇO + INSTRUMENTO / ADEREÇO ---
  const armY = pose === 'jump' ? torsoY - 1 : torsoY + 2;
  g.fillStyle(palette.skin, 1);
  g.fillRect(18, armY, 4, 3);

  if (id === 'dinho') {
    // Microfone na mão direita
    g.fillStyle(0x3f3f46, 1);
    g.fillRect(21, armY - 1, 2, 5);
    g.fillStyle(palette.accessory, 1);
    g.fillRect(20, armY - 4, 4, 3);
  } else if (id === 'bento') {
    // Guitarra vermelha atravessada
    g.fillStyle(palette.accessory, 1);
    g.fillRect(10, torsoY + 4, 9, 6);
    g.fillStyle(0xfef08a, 1);
    g.fillRect(19, torsoY + 3, 7, 2); // Braço da guitarra
    g.fillStyle(0x18181b, 1);
    g.fillRect(25, torsoY + 2, 2, 3);
  } else if (id === 'julio') {
    // Mini teclado/keytar portátil
    g.fillStyle(0x18181b, 1);
    g.fillRect(13, torsoY + 5, 13, 5);
    g.fillStyle(0xffffff, 1);
    g.fillRect(14, torsoY + 6, 11, 2);
    g.fillStyle(0x18181b, 1);
    g.fillRect(16, torsoY + 6, 1, 1);
    g.fillRect(19, torsoY + 6, 1, 1);
    g.fillRect(22, torsoY + 6, 1, 1);
  } else if (id === 'samuel') {
    // Baixo elétrico mais comprido
    g.fillStyle(palette.accessory, 1);
    g.fillRect(9, torsoY + 4, 8, 6);
    g.fillStyle(0xe2e8f0, 1);
    g.fillRect(17, torsoY + 3, 9, 2);
    g.fillStyle(0x0f172a, 1);
    g.fillRect(25, torsoY + 2, 3, 3);
  } else if (id === 'sergio') {
    // Par de baquetas de madeira
    g.fillStyle(0xfde68a, 1);
    g.fillRect(20, armY - 3, 6, 2);
    g.fillRect(4, armY - 2, 4, 2);
    g.fillStyle(0xf59e0b, 1);
    g.fillRect(25, armY - 3, 2, 2);
  }

  // --- PERNAS E TÊNIS (4 POSES) ---
  const legBaseY = 27 + bobY;

  if (pose === 'idle') {
    // Pernas retas
    g.fillStyle(palette.pants, 1);
    g.fillRect(8, legBaseY, 4, 7);
    g.fillRect(14, legBaseY, 4, 7);
    g.fillStyle(palette.shoes, 1);
    g.fillRect(7, legBaseY + 7, 6, 3);
    g.fillRect(14, legBaseY + 7, 6, 3);
  } else if (pose === 'run1') {
    // Passo aberto (perna esquerda atrás, direita à frente)
    g.fillStyle(palette.pants, 1);
    g.fillRect(5, legBaseY, 4, 6);
    g.fillRect(16, legBaseY, 4, 6);
    g.fillStyle(palette.shoes, 1);
    g.fillRect(3, legBaseY + 6, 6, 3);
    g.fillRect(17, legBaseY + 6, 6, 3);
  } else if (pose === 'run2') {
    // Passo intermediário (uma perna apoiada, outra recolhida)
    g.fillStyle(palette.pants, 1);
    g.fillRect(10, legBaseY, 4, 7);
    g.fillRect(15, legBaseY, 4, 4);
    g.fillStyle(palette.shoes, 1);
    g.fillRect(10, legBaseY + 7, 6, 3);
    g.fillRect(16, legBaseY + 4, 5, 3);
  } else {
    // Jump: pernas dobradas em impulsão aérea
    g.fillStyle(palette.pants, 1);
    g.fillRect(7, legBaseY, 4, 5);
    g.fillRect(15, legBaseY - 1, 5, 5);
    g.fillStyle(palette.shoes, 1);
    g.fillRect(5, legBaseY + 5, 6, 3);
    g.fillRect(17, legBaseY + 4, 6, 3);
  }
}
