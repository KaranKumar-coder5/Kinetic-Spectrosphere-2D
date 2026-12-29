export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;

export const SCENES = {
  BOOT: 'BootScene',
  MENU: 'MenuScene',
  GAME: 'GameScene',
} as const;

export const PALETTE = {
  // Deep Twilight Observatory backdrop
  bgZenith: 0x070a18,
  bgMid: 0x0e1530,
  bgHorizon: 0x172247,
  bgVignette: 0x03040a,

  // Celestial linework & brass hardware
  astrolabeLine: 0x4b6399,
  astrolabeGold: 0xd9b36c,
  brassHighlight: 0xf4d89b,
  brassMid: 0xc2934b,
  brassShadow: 0x6f4f20,
  bronzeDark: 0x3b2a14,
  slateMetal: 0x263352,
  slateEdge: 0x455a85,

  // Glass prism & starlight
  starlightCore: 0xfff8e7,
  starlightHalo: 0xbfd8ff,
  glassTint: 0x99c9ff,

  // Text & HUD
  textPrimary: '#f6ebd2',
  textMuted: '#9db0d8',
  textGold: '#e9c472',
  hudPanelBg: 0x0c1329,
  hudPanelBorder: 0x6c7fa8,

  // Status feedback
  safe: 0x34d399,
  warn: 0xf59e0b,
  danger: 0xf43f5e,
  windCyan: 0x7dd3fc,
} as const;

export type ElementId = 'crimson' | 'amber' | 'emerald' | 'cyan' | 'violet';

export interface SpectralBandStyle {
  id: ElementId;
  symbol: string;
  label: string;
  wavelength: string;
  color: number;
  hex: string;
  glow: number;
  /** Normalized notch positions (0..1) representing dark Fraunhofer absorption lines */
  absorptionNotches: number[];
}

export const SPECTRAL_BANDS: Record<ElementId, SpectralBandStyle> = {
  crimson: {
    id: 'crimson',
    symbol: 'H-α',
    label: 'Hydrogen',
    wavelength: '656 nm',
    color: 0xff4b6e,
    hex: '#ff4b6e',
    glow: 0xff8fa3,
    absorptionNotches: [0.24, 0.56, 0.78],
  },
  amber: {
    id: 'amber',
    symbol: 'Na-D',
    label: 'Sodium',
    wavelength: '589 nm',
    color: 0xffc845,
    hex: '#ffc845',
    glow: 0xffe296,
    absorptionNotches: [0.41, 0.51],
  },
  emerald: {
    id: 'emerald',
    symbol: 'Cu-I',
    label: 'Copper',
    wavelength: '518 nm',
    color: 0x35e69a,
    hex: '#35e69a',
    glow: 0x8ef5c8,
    absorptionNotches: [0.19, 0.44, 0.69],
  },
  cyan: {
    id: 'cyan',
    symbol: 'Hg-I',
    label: 'Mercury',
    wavelength: '472 nm',
    color: 0x38d2ff,
    hex: '#38d2ff',
    glow: 0x9ce9ff,
    absorptionNotches: [0.3, 0.62, 0.84],
  },
  violet: {
    id: 'violet',
    symbol: 'He-I',
    label: 'Helium',
    wavelength: '412 nm',
    color: 0xb178ff,
    hex: '#b178ff',
    glow: 0xd8bdff,
    absorptionNotches: [0.22, 0.48, 0.74, 0.88],
  },
};
