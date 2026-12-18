export type BandMemberId = 'dinho' | 'bento' | 'julio' | 'samuel' | 'sergio';

export type PowerProjectileId =
  | 'microphone'
  | 'guitar-note'
  | 'keytar-wave'
  | 'bass-note'
  | 'drumstick';

export interface BandMemberStats {
  maxSpeedX: number;
  jumpVelocity: number;
  dragX: number;
  scoreMultiplier: number;
}

export interface BandMemberPower {
  id: PowerProjectileId;
  name: string;
  description: string;
  color: string;
  speedX: number;
  bounces: boolean;
  spins: boolean;
}

export interface BandMemberPalette {
  hair: number;
  skin: number;
  shirt: number;
  shirtAccent: number;
  pants: number;
  shoes: number;
  accessory: number;
  cssAccent: string;
  cssHair: string;
  cssShirt: string;
  cssShirtAccent: string;
  cssAccessory: string;
}

export interface BandMemberConfig {
  id: BandMemberId;
  name: string;
  role: string;
  tagline: string;
  perkLabel: string;
  perkDescription: string;
  power: BandMemberPower;
  stats: BandMemberStats;
  palette: BandMemberPalette;
}

/**
 * Constantes globais padronizadas: todos os 5 integrantes compartilham
 * exatamente a mesma física, altura de pulo, tempo no ar e controle aéreo.
 */
export const STANDARD_GRAVITY_Y = 2150;
export const STANDARD_MAX_SPEED_X = 270;
export const STANDARD_JUMP_VELOCITY = -565;
export const STANDARD_DRAG_X = 1400;
export const STANDARD_AIR_CONTROL = 1650;
export const STANDARD_STOMP_BOUNCE = -620;
export const STANDARD_SCORE_MULTIPLIER = 1.0;

export const STANDARD_PLAYER_STATS: Readonly<BandMemberStats> = {
  maxSpeedX: STANDARD_MAX_SPEED_X,
  jumpVelocity: STANDARD_JUMP_VELOCITY,
  dragX: STANDARD_DRAG_X,
  scoreMultiplier: STANDARD_SCORE_MULTIPLIER,
};

export const BAND_MEMBERS: Record<BandMemberId, BandMemberConfig> = {
  dinho: {
    id: 'dinho',
    name: 'Dinho',
    role: 'Vocal',
    tagline: 'Mina, seus cabelo é da hora! Dispara o microfone giratório.',
    perkLabel: 'Microfone',
    perkDescription: 'Poder Especial: Microfone Giratório (Bloco ?)',
    power: {
      id: 'microphone',
      name: 'Microfone Giratório',
      description: 'Lança um microfone girando que derruba cactos e bichos',
      color: '#e4e4e7',
      speedX: 660,
      bounces: false,
      spins: true,
    },
    stats: { ...STANDARD_PLAYER_STATS },
    palette: {
      hair: 0x3b2314,
      skin: 0xfde68a,
      shirt: 0xfacc15,
      shirtAccent: 0x18181b,
      pants: 0x1d4ed8,
      shoes: 0x111827,
      accessory: 0xd4d4d8,
      cssAccent: '#facc15',
      cssHair: '#3b2314',
      cssShirt: '#facc15',
      cssShirtAccent: '#18181b',
      cssAccessory: '#d4d4d8',
    },
  },
  bento: {
    id: 'bento',
    name: 'Bento',
    role: 'Guitarra',
    tagline: 'Solo afiado! Dispara notas musicais douradas/magenta.',
    perkLabel: 'Nota Guitarra',
    perkDescription: 'Poder Especial: Nota de Guitarra veloz (Bloco ?)',
    power: {
      id: 'guitar-note',
      name: 'Nota de Guitarra',
      description: 'Nota musical dourada/magenta veloz com trilha brilhante',
      color: '#f472b6',
      speedX: 780,
      bounces: false,
      spins: false,
    },
    stats: { ...STANDARD_PLAYER_STATS },
    palette: {
      hair: 0x18181b,
      skin: 0xfde68a,
      shirt: 0x7e22ce,
      shirtAccent: 0xf43f5e,
      pants: 0x27272a,
      shoes: 0x09090b,
      accessory: 0xef4444,
      cssAccent: '#c084fc',
      cssHair: '#18181b',
      cssShirt: '#7e22ce',
      cssShirtAccent: '#f43f5e',
      cssAccessory: '#ef4444',
    },
  },
  julio: {
    id: 'julio',
    name: 'Júlio',
    role: 'Teclado',
    tagline: 'Acordes anos 90! Dispara o teclado keytar em arco harmônico.',
    perkLabel: 'Keytar Arco',
    perkDescription: 'Poder Especial: Pulso Keytar em arco (Bloco ?)',
    power: {
      id: 'keytar-wave',
      name: 'Pulso Keytar',
      description: 'Teclado miniatura com pulso harmônico em arco',
      color: '#22d3ee',
      speedX: 600,
      bounces: false,
      spins: false,
    },
    stats: { ...STANDARD_PLAYER_STATS },
    palette: {
      hair: 0x29170c,
      skin: 0xfde68a,
      shirt: 0x06b6d4,
      shirtAccent: 0xf472b6,
      pants: 0x1e3a8a,
      shoes: 0xf59e0b,
      accessory: 0xfef08a,
      cssAccent: '#22d3ee',
      cssHair: '#29170c',
      cssShirt: '#06b6d4',
      cssShirtAccent: '#f472b6',
      cssAccessory: '#fef08a',
    },
  },
  samuel: {
    id: 'samuel',
    name: 'Samuel',
    role: 'Baixo',
    tagline: 'Groove pesado! Dispara a nota musical grave esmeralda.',
    perkLabel: 'Nota Grave',
    perkDescription: 'Poder Especial: Onda Grave esmeralda (Bloco ?)',
    power: {
      id: 'bass-note',
      name: 'Onda Grave',
      description: 'Nota musical ciano/esmeralda pesada que destrói obstáculos',
      color: '#34d399',
      speedX: 640,
      bounces: false,
      spins: false,
    },
    stats: { ...STANDARD_PLAYER_STATS },
    palette: {
      hair: 0x422006,
      skin: 0xfde68a,
      shirt: 0x059669,
      shirtAccent: 0xa7f3d0,
      pants: 0x1e293b,
      shoes: 0xf8fafc,
      accessory: 0x3b82f6,
      cssAccent: '#34d399',
      cssHair: '#422006',
      cssShirt: '#059669',
      cssShirtAccent: '#a7f3d0',
      cssAccessory: '#3b82f6',
    },
  },
  sergio: {
    id: 'sergio',
    name: 'Sérgio',
    role: 'Bateria',
    tagline: 'Virada de bateria! Lança baquetas quicando pela estrada.',
    perkLabel: 'Baqueta',
    perkDescription: 'Poder Especial: Baqueta Quicante (Bloco ?)',
    power: {
      id: 'drumstick',
      name: 'Baqueta Quicante',
      description: 'Baqueta giratória que quica pela estrada derrubando alvos',
      color: '#fbbf24',
      speedX: 620,
      bounces: true,
      spins: true,
    },
    stats: { ...STANDARD_PLAYER_STATS },
    palette: {
      hair: 0x3f2305,
      skin: 0xfde68a,
      shirt: 0x2563eb,
      shirtAccent: 0xf8fafc,
      pants: 0x1f2937,
      shoes: 0xdc2626,
      accessory: 0xef4444,
      cssAccent: '#fb7185',
      cssHair: '#3f2305',
      cssShirt: '#2563eb',
      cssShirtAccent: '#f8fafc',
      cssAccessory: '#ef4444',
    },
  },
};

export const BAND_MEMBER_LIST: readonly BandMemberConfig[] = [
  BAND_MEMBERS.dinho,
  BAND_MEMBERS.bento,
  BAND_MEMBERS.julio,
  BAND_MEMBERS.samuel,
  BAND_MEMBERS.sergio,
];

export const DEFAULT_BAND_MEMBER: BandMemberId = 'dinho';
