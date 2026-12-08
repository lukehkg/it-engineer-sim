export interface PartStyle {
  /** vibrant card / slot color */
  color: number;
  /** emoji icon shown on the part card */
  icon: string;
}

/** Per-part look — inspired by textured computer-component packs (CPU, RAM, PSU...). */
export const PART_STYLE: Record<string, PartStyle> = {
  // ---- Level 1: PC & Wi-Fi ----
  'MOTHERBOARD': { color: 0x2ea043, icon: '🧩' },
  'CPU': { color: 0xd29922, icon: '🧠' },
  'RAM': { color: 0x1f6feb, icon: '📊' },
  'M.2 SSD': { color: 0x8957e5, icon: '💾' },
  'PSU + CABLES': { color: 0x9198a1, icon: '⚡' },
  'ROUTER': { color: 0x12a8b8, icon: '📡' },
  'RJ-45 ETHERNET': { color: 0xdba616, icon: '🟡' },
  'WI-FI SETUP': { color: 0xa371f7, icon: '📶' },
  // ---- Level 2: Rack & Windows sharing ----
  'RACK RAILS': { color: 0x9198a1, icon: '🧲' },
  'SERVER CHASSIS': { color: 0x539bf5, icon: '📦' },
  'PATCH TO SWITCH': { color: 0xdba616, icon: '🧵' },
  'WIN ADMIN ACCOUNT': { color: 0x2ea043, icon: '👤' },
  'SHARED FOLDER SMB': { color: 0xd29922, icon: '📁' },
  'SHARED PRINTER': { color: 0x8957e5, icon: '🖨️' },
  'CLIENT PC CONNECT': { color: 0x1f6feb, icon: '🖥️' },
  'SAVE & PRINT TEST': { color: 0x3fb950, icon: '📄' },
  // ---- Level 3: Web & DNS ----
  'DOMAIN NAME': { color: 0x1f6feb, icon: '🌐' },
  'DNS A RECORD': { color: 0x2ea043, icon: '🗺️' },
  'WEB SERVER NGINX': { color: 0xd29922, icon: '⚙️' },
  'FRONTEND FILES': { color: 0xa371f7, icon: '🎨' },
  'DATABASE MySQL': { color: 0x12a8b8, icon: '🧰' },
  'FIREWALL 80/443': { color: 0xda3633, icon: '🛡️' },
  'RESTART SERVICE': { color: 0x3fb950, icon: '🔄' },
  'OPEN IN BROWSER': { color: 0x539bf5, icon: '🌍' },
  // ---- decoy (fake) parts — do NOT belong anywhere ----
  'GAMING GPU': { color: 0x8e6fc0, icon: '🎯' },
  'FLOPPY DISK': { color: 0x3aa6a0, icon: '💾' },
  'SPARE CABLE': { color: 0xd94f30, icon: '🧵' },
  'COFFEE MAKER': { color: 0x6a4a3a, icon: '☕' },
  'RGB LIGHTS': { color: 0xd94f30, icon: '🌈' },
  'OLD MODEM': { color: 0xb9a98e, icon: '📠' },
  'CRYPTO MINER': { color: 0xf2b134, icon: '🪙' },
  'USB HUB': { color: 0x8e6fc0, icon: '🧮' },
  'WEB CAMERA': { color: 0x3aa6a0, icon: '📷' },
};

export const DEFAULT_STYLE: PartStyle = { color: 0x58a6ff, icon: '📦' };

/** Per-level accent color theme */
export const LEVEL_ACCENT: Record<number, number> = {
  1: 0x3fb950, // green — hardware build
  2: 0xd29922, // amber — server room
  3: 0xa371f7, // purple — web/cloud
};

export function hex(n: number): string {
  return '#' + n.toString(16).padStart(6, '0');
}
