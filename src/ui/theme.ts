/** Labor-Power-inspired cozy pixel-art theme: warm cream + chunky ink borders. */
export const C = {
  INK: 0x2b1d2e,
  CREAM: 0xf2e3c6,
  PANEL: 0xefdcac,
  PANEL2: 0xffefcd,
  SHADE: 0xd8c294,
  RED: 0xd94f30,
  GREEN: 0x4c9f70,
  BLUE: 0x3e7cb1,
  YELLOW: 0xf2b134,
  PURPLE: 0x8e6fc0,
  TEAL: 0x3aa6a0,
  GREY: 0xb9a98e,
  TEXT_DIM: 0x6a5a6a,
} as const;

export const FONT_TITLE = '"Press Start 2P", monospace';
export const FONT_BODY = '"VT323", "Courier New", monospace';

export function hex(n: number): string {
  return '#' + n.toString(16).padStart(6, '0');
}

/** AI-generated sprite texture key for a part name (matches public/assets/parts/*.png) */
export function spriteKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

export function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
