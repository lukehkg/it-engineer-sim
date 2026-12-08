import Phaser from 'phaser';
import { C, FONT_TITLE, FONT_BODY, hex } from '../ui/theme';

const W = 960;
const H = 640;
const MAX_NAME = 10;
const SCORES_KEY = 'it-sim-desk-scores';

interface DeskScoreRow { name: string; points: number; at: number }

/** Shift result: grade, local TOP 10 leaderboard, name entry. */
export class GameOverScene extends Phaser.Scene {
  private score = 0;
  private fired = false;
  private viewOnly = false;
  private name = '';
  private nameText?: Phaser.GameObjects.Text;
  private entryParts: Phaser.GameObjects.GameObject[] = [];
  private keyHandler?: (e: KeyboardEvent) => void;
  private blinkOn = true;

  constructor() {
    super('GameOver');
  }

  init(data: { score?: number; fired?: boolean; viewOnly?: boolean }): void {
    this.score = Math.max(0, Math.round(data.score ?? 0));
    this.fired = Boolean(data.fired);
    this.viewOnly = Boolean(data.viewOnly);
    this.name = (localStorage.getItem('it-sim-player') ?? '').slice(0, MAX_NAME);
    this.entryParts = [];
    this.keyHandler = undefined;
  }

  create(): void {
    this.add.rectangle(W / 2, H / 2, W, H, C.CREAM);
    this.add.rectangle(W / 2, H / 2, W - 24, H - 24).setStrokeStyle(5, C.INK);

    if (this.viewOnly) {
      this.add.text(W / 2, 64, 'TOP 10 — OFFICE HELP DESK', {
        fontFamily: FONT_TITLE, fontSize: '20px', color: hex(C.RED),
      }).setOrigin(0.5).setShadow(4, 4, hex(C.INK));
    } else {
      const grade = this.gradeFor(this.score);
      this.add.text(W / 2, 66, this.fired ? 'SHIFT OVER!' : 'SHIFT COMPLETE!', {
        fontFamily: FONT_TITLE, fontSize: '22px', color: this.fired ? hex(C.RED) : hex(C.GREEN),
      }).setOrigin(0.5).setShadow(4, 4, hex(C.INK));
      this.add.text(W / 2 - 60, 130, 'SCORE', {
        fontFamily: FONT_TITLE, fontSize: '11px', color: hex(C.INK),
      }).setOrigin(0.5);
      this.add.text(W / 2 - 60, 172, String(this.score), {
        fontFamily: FONT_TITLE, fontSize: '30px', color: hex(C.BLUE),
      }).setOrigin(0.5);
      this.add.text(W / 2 + 80, 118, 'GRADE', {
        fontFamily: FONT_TITLE, fontSize: '11px', color: hex(C.INK),
      }).setOrigin(0.5);
      this.add.text(W / 2 + 80, 172, grade, {
        fontFamily: FONT_TITLE, fontSize: '34px', color: hex(C.RED),
      }).setOrigin(0.5);

      this.buildNameEntry();
    }

    this.renderTable(this.viewOnly ? 120 : 260);
    this.makeBackButton();
  }

  private gradeFor(score: number): string {
    if (score >= 3000) return 'S';
    if (score >= 2000) return 'A';
    if (score >= 1200) return 'B';
    return 'C';
  }

  private buildNameEntry(): void {
    const label = this.add.text(W / 2, 222, 'ENTER YOUR NAME FOR THE RANKING', {
      fontFamily: FONT_TITLE, fontSize: '10px', color: hex(C.INK),
    }).setOrigin(0.5);
    this.nameText = this.add.text(W / 2, 262, '', {
      fontFamily: FONT_TITLE, fontSize: '18px', color: hex(C.BLUE),
    }).setOrigin(0.5);
    const submitBtn = this.add.rectangle(W / 2, 322, 240, 52, C.GREEN).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true });
    submitBtn.on('pointerdown', () => this.submitAndShow());
    const submitTx = this.add.text(W / 2, 322, 'SAVE MY SCORE', {
      fontFamily: FONT_TITLE, fontSize: '12px', color: '#fffdf4',
    }).setOrigin(0.5);
    this.entryParts = [label, this.nameText, submitBtn, submitTx];
    this.refreshName();

    this.keyHandler = (e: KeyboardEvent) => {
      if (/^[a-zA-Z0-9]$/.test(e.key) && this.name.length < MAX_NAME) {
        this.name += e.key.toUpperCase();
        this.refreshName();
      } else if (e.key === 'Backspace') {
        this.name = this.name.slice(0, -1);
        this.refreshName();
      } else if (e.key === 'Enter') {
        this.submitAndShow();
      }
    };
    window.addEventListener('keydown', this.keyHandler);
    this.events.once('shutdown', () => {
      if (this.keyHandler) window.removeEventListener('keydown', this.keyHandler);
    });
    // blink cursor
    this.time.addEvent({
      delay: 450, loop: true,
      callback: () => {
        if (this.nameText) {
          this.blinkOn = !this.blinkOn;
          this.refreshName();
        }
      },
    });
  }

  private refreshName(): void {
    const filled = this.name.padEnd(MAX_NAME, '_');
    const cursor = this.blinkOn && this.name.length < MAX_NAME ? '|' : ' ';
    this.nameText?.setText(filled.split('').join(' ') + cursor);
  }

  private submitAndShow(): void {
    const name = (this.name || 'TRAINER').slice(0, MAX_NAME);
    localStorage.setItem('it-sim-player', name);
    let rows: DeskScoreRow[] = [];
    try {
      rows = JSON.parse(localStorage.getItem(SCORES_KEY) ?? '[]') as DeskScoreRow[];
    } catch { rows = []; }
    rows.push({ name, points: this.score, at: Date.now() });
    rows.sort((a, b) => b.points - a.points);
    localStorage.setItem(SCORES_KEY, JSON.stringify(rows.slice(0, 10)));
    this.entryParts.forEach((p) => p.destroy());
    this.entryParts = [];
    if (this.keyHandler) window.removeEventListener('keydown', this.keyHandler);
    this.keyHandler = undefined;
    this.renderTable(180);
  }

  private renderTable(yTop: number): void {
    let rows: DeskScoreRow[] = [];
    try {
      rows = JSON.parse(localStorage.getItem(SCORES_KEY) ?? '[]') as DeskScoreRow[];
    } catch { rows = []; }
    rows = rows.slice(0, 10);

    if (rows.length === 0) {
      this.add.text(W / 2, yTop + 120, 'NO SCORES YET - FIX SOME TICKETS!', {
        fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.TEXT_DIM),
      }).setOrigin(0.5);
      return;
    }
    const medals = [0xf2b134, 0xb9a98e, 0xd98e5a];
    rows.forEach((row, i) => {
      const y = yTop + 30 + i * 40;
      const g = this.add.graphics();
      g.fillStyle(C.INK, 0.30);
      g.fillRect(W / 2 - 320 + 4, y - 17 + 4, 640, 34);
      g.fillStyle(i < 3 ? C.YELLOW : C.PANEL, i < 3 ? 0.9 : 1);
      g.fillRect(W / 2 - 320, y - 17, 640, 34);
      g.lineStyle(3, C.INK, 1);
      g.strokeRect(W / 2 - 320, y - 17, 640, 34);
      if (i < 3) {
        this.add.rectangle(W / 2 - 296, y, 14, 14, medals[i]).setStrokeStyle(3, C.INK).setOrigin(0.5);
      }
      this.add.text(W / 2 - 270, y, `#${i + 1}`, {
        fontFamily: FONT_TITLE, fontSize: '11px', color: hex(C.INK),
      }).setOrigin(0, 0.5);
      this.add.text(W / 2 - 215, y, row.name, {
        fontFamily: FONT_BODY, fontSize: '26px', color: hex(C.INK),
      }).setOrigin(0, 0.5);
      this.add.text(W / 2 + 300, y, `${row.points}`, {
        fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.RED),
      }).setOrigin(1, 0.5);
    });
  }

  private makeBackButton(): void {
    const shadow = this.add.rectangle(W / 2 + 4, 606 + 4, 200, 44, C.INK, 0.45);
    const back = this.add.rectangle(W / 2, 606, 200, 44, C.BLUE).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2, 606, 'BACK', {
      fontFamily: FONT_TITLE, fontSize: '12px', color: '#fffdf4',
    }).setOrigin(0.5);
    back.on('pointerdown', () => this.scene.start('Menu'));
    back.on('pointerover', () => back.setFillStyle(0x5d9ccb));
    back.on('pointerout', () => back.setFillStyle(C.BLUE));
    void shadow;
  }
}
