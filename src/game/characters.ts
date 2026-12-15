export type BandMemberId = 'dinho' | 'bento' | 'julio' | 'samuel' | 'sergio';

export interface BandMemberStats {
  maxSpeedX: number;
  jumpVelocity: number;
  dragX: number;
  scoreMultiplier: number;
}

export interface BandMemberPalette {
  /** Cores numéricas para Phaser Graphics */
  hair: number;
  skin: number;
  shirt: number;
  shirtAccent: number;
  pants: number;
  shoes: number;
  accessory: number;
  /** Cores hex CSS para UI React e mini-avatares */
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
  stats: BandMemberStats;
  palette: BandMemberPalette;
}

export const BAND_MEMBERS: Record<BandMemberId, BandMemberConfig> = {
  dinho: {
    id: 'dinho',
    name: 'Dinho',
    role: 'Vocal',
    tagline: 'Mina, seus cabelo é da hora! Equilíbrio total na fase.',
    perkLabel: 'Equilibrado',
    perkDescription: 'Velocidade, pulo e controle balanceados',
    stats: {
      maxSpeedX: 265,
      jumpVelocity: -555,
      dragX: 1350,
      scoreMultiplier: 1.0,
    },
    palette: {
      hair: 0x3b2314,
      skin: 0xfde68a,
      shirt: 0xfacc15,
      shirtAccent: 0x18181b,
      pants: 0x1d4ed8,
      shoes: 0x111827,
      accessory: 0xd4d4d8, // Microfone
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
    tagline: 'Riff veloz na guitarra! Corre mais rápido pela pista.',
    perkLabel: '+Velocidade',
    perkDescription: 'Maior velocidade horizontal de corrida',
    stats: {
      maxSpeedX: 325,
      jumpVelocity: -545,
      dragX: 1300,
      scoreMultiplier: 1.0,
    },
    palette: {
      hair: 0x18181b,
      skin: 0xfde68a,
      shirt: 0x7e22ce,
      shirtAccent: 0xf43f5e,
      pants: 0x27272a,
      shoes: 0x09090b,
      accessory: 0xef4444, // Guitarra vermelha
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
    tagline: 'Salto nas alturas no embalo do teclado anos 90!',
    perkLabel: '+Pulo Alto',
    perkDescription: 'Maior impulso vertical para plataformas altas',
    stats: {
      maxSpeedX: 255,
      jumpVelocity: -625,
      dragX: 1300,
      scoreMultiplier: 1.0,
    },
    palette: {
      hair: 0x29170c,
      skin: 0xfde68a,
      shirt: 0x06b6d4,
      shirtAccent: 0xf472b6,
      pants: 0x1e3a8a,
      shoes: 0xf59e0b,
      accessory: 0xfef08a, // Teclas / detalhe neon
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
    tagline: 'Groove firme no chão! Frenagem instantânea e precisa.',
    perkLabel: '+Controle',
    perkDescription: 'Maior frenagem e precisão nos saltos difíceis',
    stats: {
      maxSpeedX: 265,
      jumpVelocity: -555,
      dragX: 2350,
      scoreMultiplier: 1.0,
    },
    palette: {
      hair: 0x422006,
      skin: 0xfde68a,
      shirt: 0x059669,
      shirtAccent: 0xa7f3d0,
      pants: 0x1e293b,
      shoes: 0xf8fafc,
      accessory: 0x3b82f6, // Boné virado para trás + baixo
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
    tagline: 'Virada de bateria nas Fitas K7! Bônus de 1.5x pontos.',
    perkLabel: '1.5x Pontos',
    perkDescription: 'Multiplicador extra ao coletar Fitas K7',
    stats: {
      maxSpeedX: 265,
      jumpVelocity: -555,
      dragX: 1400,
      scoreMultiplier: 1.5,
    },
    palette: {
      hair: 0x3f2305,
      skin: 0xfde68a,
      shirt: 0x2563eb,
      shirtAccent: 0xf8fafc,
      pants: 0x1f2937,
      shoes: 0xdc2626,
      accessory: 0xef4444, // Faixa na testa + baquetas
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
