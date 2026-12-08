import Phaser from 'phaser';
import { ActiveTicket, TicketDef } from '../types';
import { C, FONT_TITLE, FONT_BODY, hex } from '../ui/theme';

const DESK_W = 190;
const DESK_H = 86;

/** One desk: furniture + seated coworker + speech bubble + patience bar. */
export class Coworker {
  readonly serveX: number;
  readonly serveY: number;
  ticket: ActiveTicket | null = null;

  private bubbleParts: Phaser.GameObjects.GameObject[] = [];
  private patienceBar!: Phaser.GameObjects.Graphics;
  private personG: Phaser.GameObjects.Graphics;

  constructor(
    private scene: Phaser.Scene,
    readonly deskIndex: number,
    readonly x: number,
    readonly y: number,
    private shirt: number,
  ) {
    this.serveX = x;
    this.serveY = y + 78;

    const g = scene.add.graphics();
    // chair
    g.fillStyle(0x2b1d2e, 1);
    g.fillRect(x - 26, y - 66, 52, 14);
    // person (behind desk): body + head + hair
    this.personG = scene.add.graphics();
    this.drawPerson();
    // desk top
    g.fillStyle(0x000000, 0.2);
    g.fillRect(x - DESK_W / 2 + 4, y - DESK_H / 2 + 6, DESK_W, DESK_H);
    g.fillStyle(0x9a6a43, 1);
    g.fillRect(x - DESK_W / 2, y - DESK_H / 2, DESK_W, DESK_H);
    g.lineStyle(4, C.INK, 1);
    g.strokeRect(x - DESK_W / 2, y - DESK_H / 2, DESK_W, DESK_H);
    // monitor
    g.fillStyle(0x2b1d2e, 1);
    g.fillRect(x - 30, y - 16, 60, 6);
    g.fillStyle(0x22333d, 1);
    g.fillRect(x - 34, y - 46, 68, 32);
    g.fillStyle(0x8fd3ff, 1);
    g.fillRect(x - 29, y - 41, 58, 22);
    g.lineStyle(3, C.INK, 1);
    g.strokeRect(x - 34, y - 46, 68, 32);
    // keyboard + mug
    g.fillStyle(0xd8c294, 1);
    g.fillRect(x + 44, y - 8, 34, 12);
    g.fillStyle(0xd94f30, 1);
    g.fillRect(x - 74, y - 12, 16, 16);
    scene.add.container(0, 0, [g, this.personG]);
  }

  private drawPerson(): void {
    const { x, y } = this;
    this.personG.clear();
    this.personG.fillStyle(this.shirt, 1);
    this.personG.fillRect(x - 20, y - 34, 40, 22);
    this.personG.fillStyle(0xf0c8a0, 1);
    this.personG.fillCircle(x, y - 46, 13);
    this.personG.fillStyle(0x2b1d2e, 1);
    this.personG.fillRect(x - 13, y - 60, 26, 8);
  }

  hasTicket(): boolean {
    return this.ticket !== null;
  }

  showTicket(def: TicketDef, patienceMax: number): void {
    this.clearTicket();
    const bx = this.x;
    const by = this.y - 112;
    const tail = this.scene.add.graphics();
    tail.fillStyle(C.CREAM, 1);
    tail.fillTriangle(bx - 8, by + 24, bx + 8, by + 24, bx, by + 36);
    tail.lineStyle(3, C.INK, 1);
    tail.strokeTriangle(bx - 8, by + 24, bx + 8, by + 24, bx, by + 36);
    const bg = this.scene.add.rectangle(bx, by, 140, 52, C.CREAM).setStrokeStyle(3, C.INK);
    const emoji = this.scene.add.text(bx - 46, by, def.emoji, { fontSize: '24px' }).setOrigin(0.5);
    const label = this.scene.add.text(bx + 16, by, def.request, {
      fontFamily: FONT_TITLE, fontSize: '8px', color: hex(C.INK), wordWrap: { width: 88 },
    }).setOrigin(0.5);
    this.patienceBar = this.scene.add.graphics();
    this.bubbleParts = [tail, bg, emoji, label, this.patienceBar];
    this.ticket = { def, deskIndex: this.deskIndex, patience: patienceMax, patienceMax, frozen: false };
    this.drawPatience(1);
  }

  setPatience(frac: number): void {
    if (this.patienceBar) this.drawPatience(frac);
  }

  private drawPatience(frac: number): void {
    const bx = this.x - 42;
    const by = this.y - 72;
    this.patienceBar.clear();
    this.patienceBar.fillStyle(C.INK, 1);
    this.patienceBar.fillRect(bx - 1, by - 1, 86, 10);
    const color = frac > 0.5 ? C.GREEN : frac > 0.25 ? C.YELLOW : C.RED;
    this.patienceBar.fillStyle(color, 1);
    this.patienceBar.fillRect(bx, by, Math.max(0, 84 * frac), 8);
  }

  clearTicket(): void {
    this.bubbleParts.forEach((p) => p.destroy());
    this.bubbleParts = [];
    this.patienceBar = undefined as unknown as Phaser.GameObjects.Graphics;
    this.ticket = null;
  }

  /** small celebrate wiggle when the fix succeeded */
  celebrate(): void {
    this.scene.tweens.add({
      targets: this.personG,
      y: '-=8',
      yoyo: true,
      duration: 160,
      repeat: 1,
    });
  }
}
