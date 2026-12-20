// PRD 4.1 palette. Every pixel of art in the app uses only these colors.
export const PALETTE = {
  bg: '#07080C',      // Almost black
  panel: '#12141A',   // Very dark gray
  border: '#1F222B',  // Dark slate
  text: '#C9C2B4',    // Dim off-white
  muted: '#5E626C',   // Dark gray
  amber: '#B9782C',   // Main accent
  red: '#8E2A25',     // Streak / alerts
};
// Single-character codes used in pixel grids.
export const CODE = { k: 'bg', p: 'panel', b: 'border', t: 'text', m: 'muted', a: 'amber', r: 'red' };
export const HEX = Object.values(PALETTE);
