// RCVEKTOR colours, taken from the logo (black, chrome silver, racing red)
export const C = {
  bg: '#0A0A0B',
  surface: '#151516',
  surfaceHi: '#1E1E20',
  line: '#2C2C2E',
  accent: '#E30613',
  accentBright: '#FF2B2B',
  accentDeep: '#B0000A',
  silver: '#D9D9DC',
  onAccent: '#FFFFFF',
  text: '#F5F5F5',
  textSecondary: '#A6A6AA',
  textMuted: '#6B6B70',
  positive: '#34C77B',
};

/** Vertical red gradient used on primary buttons. */
export const accentGradient = [C.accentBright, C.accent, C.accentDeep] as const;
