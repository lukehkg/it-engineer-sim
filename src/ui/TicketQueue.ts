import Phaser from 'phaser';
import { ActiveTicket } from '../types';
import { C, FONT_TITLE, FONT_BODY, hex } from '../ui/theme';

const PANEL_X = 770;
const PANEL_W = 172;
const ROW_H = 74;
const MAX_ROWS = 5;

/** Right-side ticket sidebar — clickable rows, patience bar per row. */
export class TicketQueue {
  private rows: { ticket: ActiveTicket; bg: Phaser.GameObjects.Rectangle; emoji: Phaser.GameObjects.Text; label: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics }[] = [];
  private parts: Phaser.GameObjects.GameObject[] = [];
  private lastSignature = '';

  constructor(private scene: Phaser.Scene, private onPick: (deskIndex: number) => void) {
    scene.add.rectangle(PANEL_X + PANEL_W / 2 - 4, 96 + 4, PANEL_W + 8, 400, C.INK, 0.30);
    scene.add.rectangle(PANEL_X + PANEL_W / 2, 96, PANEL_W, 400, C.PANEL).setStrokeStyle(4, C.INK);
    scene.add.text(PANEL_X + PANEL_W / 2, 112, 'TICKETS', {
      fontFamily: FONT_TITLE, fontSize: '11px', color: hex(C.INK),
    }).setOrigin(0.5);
    scene.add.text(PANEL_X + PANEL_W / 2, 470, 'tap a ticket\nto serve it', {
      fontFamily: FONT_BODY, fontSize: '18px', color: hex(C.TEXT_DIM), align: 'center',
    }).setOrigin(0.5);
  }

  /** call every frame; rebuilds only when the set of tickets changed */
  sync(tickets: ActiveTicket[]): void {
    const sig = tickets.map((t) => `${t.deskIndex}:${t.def.id}`).join('|');
    if (sig !== this.lastSignature) {
      this.lastSignature = sig;
      this.rebuild(tickets);
    }
    // live patience bars
    this.rows.forEach((row) => {
      const frac = Phaser.Math.Clamp(row.ticket.patience / row.ticket.patienceMax, 0, 1);
      row.bar.clear();
      row.bar.fillStyle(C.INK, 1);
      row.bar.fillRect(PANEL_X + 10, row.bg.y + 22, PANEL_W - 20, 9);
      row.bar.fillStyle(frac > 0.5 ? C.GREEN : frac > 0.25 ? C.YELLOW : C.RED, 1);
      row.bar.fillRect(PANEL_X + 11, row.bg.y + 23, Math.max(0, (PANEL_W - 22) * frac), 7);
    });
  }

  private rebuild(tickets: ActiveTicket[]): void {
    this.parts.forEach((p) => p.destroy());
    this.parts = [];
    this.rows = [];
    const shown = tickets.slice(0, MAX_ROWS);
    shown.forEach((t, i) => {
      const y = 150 + i * ROW_H;
      const bg = this.scene.add.rectangle(PANEL_X + PANEL_W / 2, y, PANEL_W - 16, 58, C.PANEL2)
        .setStrokeStyle(3, C.INK).setInteractive({ useHandCursor: true });
      bg.on('pointerdown', () => this.onPick(t.deskIndex));
      bg.on('pointerover', () => bg.setFillStyle(C.YELLOW));
      bg.on('pointerout', () => bg.setFillStyle(C.PANEL2));
      const emoji = this.scene.add.text(PANEL_X + 26, y - 8, t.def.emoji, { fontSize: '20px' }).setOrigin(0.5);
      const label = this.scene.add.text(PANEL_X + 48, y - 10, t.def.request, {
        fontFamily: FONT_TITLE, fontSize: '7px', color: hex(C.INK), wordWrap: { width: 105 },
      }).setOrigin(0, 0.5);
      const bar = this.scene.add.graphics();
      this.rows.push({ ticket: t, bg, emoji, label, bar });
      this.parts.push(bg, emoji, label, bar);
    });
    if (shown.length === 0) {
      this.parts.push(this.scene.add.text(PANEL_X + PANEL_W / 2, 240, 'ALL CLEAR\n✨', {
        fontFamily: FONT_TITLE, fontSize: '9px', color: hex(C.TEXT_DIM), align: 'center',
      }).setOrigin(0.5));
    }
  }
}
