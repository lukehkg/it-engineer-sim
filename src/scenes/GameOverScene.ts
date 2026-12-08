import Phaser from 'phaser';
import { WorkerStat } from '../types';
import { C, FONT_TITLE, FONT_BODY, hex } from '../ui/theme';

const W = 960;
const H = 640;
const SCORES_KEY = 'it-sim-desk-scores';

/** persistent leaderboard row ??ranked by CASES FIXED */
interface DeskScoreRow { name: string; fixes: number; points: number; at: number }

/** Shift result: who fixed most cases (YOU vs the bots), persistent TOP 10. */
export class GameOverScene extends Phaser.Scene {
  private score = 0;
  private fired = false;
  private viewOnly = false;
  private stats: WorkerStat[] = [];

  constructor() {
    super('GameOver');
  }

  init(data: { score?: number; fired?: boolean; viewOnly?: boolean; stats?: WorkerStat[] }): void {
    this.score = Math.max(0, Math.round(data.score ?? 0));
    this.fired = Boolean(data.fired);
    this.viewOnly = Boolean(data.viewOnly);
    this.stats = Array.isArray(data.stats) ? data.stats : [];
  }

  create(): void {
    this.add.rectangle(W / 2, H / 2, W, H, C.CREAM);
    this.add.rectangle(W / 2, H / 2, W - 24, H - 24).setStrokeStyle(5, C.INK);

    const title = this.viewOnly ? 'TOP 10 ??MOST CASES FIXED' : 'WHO FIXED MOST?';
    this.add.text(W / 2, 64, title, {
      fontFamily: FONT_TITLE, fontSize: '20px', color: hex(C.RED),
    }).setOrigin(0.5).setShadow(4, 4, hex(C.INK));

    if (!this.viewOnly) {
      this.add.text(W / 2, 106, this.fired ? 'Shift over!' : 'Shift complete!', {
        fontFamily: FONT_BODY, fontSize: '24px', color: this.fired ? hex(C.RED) : hex(C.GREEN),
      }).setOrigin(0.5);
      const labelY = 150;
      this.add.text(W / 2 - 80, labelY - 20, 'SCORE', {
        fontFamily: FONT_TITLE, fontSize: '11px', color: hex(C.INK),
      }).setOrigin(0.5);
      this.add.text(W / 2 - 80, labelY + 16, String(this.score), {
        fontFamily: FONT_TITLE, fontSize: '26px', color: hex(C.BLUE),
      }).setOrigin(0.5);
      this.add.text(W / 2 + 80, labelY - 20, 'GRADE', {
        fontFamily: FONT_TITLE, fontSize: '11px', color: hex(C.INK),
      }).setOrigin(0.5);
      this.add.text(W / 2 + 80, labelY + 16, this.gradeFor(this.score), {
        fontFamily: FONT_TITLE, fontSize: '30px', color: hex(C.RED),
      }).setOrigin(0.5);

      this.saveStats();
      this.renderTable(210);
    } else {
      this.renderTable(120);
    }
    this.makeBackButton();
  }

  private gradeFor(score: number): string {
    if (score >= 3000) return 'S';
    if (score >= 2000) return 'A';
    if (score >= 1200) return 'B';
    return 'C';
  }

  /** merge this run's workers into the persistent TOP 10 (aggregated per worker, ranked by cases fixed) */
  private saveStats(): void {
    let rows: DeskScoreRow[] = [];
    try {
      rows = JSON.parse(localStorage.getItem(SCORES_KEY) ?? '[]') as DeskScoreRow[];
    } catch { rows = []; }
    // self-heal legacy data: collapse any duplicate-name rows first
    const healed: DeskScoreRow[] = [];
    for (const r of rows) {
      if (!r || typeof r.name !== 'string') continue;
      const ex = healed.find((m) => m.name === r.name);
      const f = Number.isFinite(r.fixes) ? r.fixes : 0;
      const p = Number.isFinite(r.points) ? r.points : 0;
      if (ex) {
        ex.fixes += f;
        ex.points += p;
      } else {
        healed.push({ name: r.name, fixes: f, points: p, at: r.at });
      }
    }
    rows = healed;
    for (const s of this.stats) {
      if (s.fixes <= 0 && s.points <= 0) continue;
      const prev = rows.find((r) => r.name === s.name);
      if (prev) {
        prev.fixes += s.fixes;
        prev.points += s.points;
        prev.at = Date.now();
      } else {
        rows.push({ name: s.name, fixes: s.fixes, points: s.points, at: Date.now() });
      }
    }
    rows = rows
      .filter((r) => r && typeof r.name === 'string')
      .map((r) => ({ ...r, fixes: Number.isFinite(r.fixes) ? r.fixes : 0 }))
      .sort((a, b) => b.fixes - a.fixes || b.points - a.points)
      .slice(0, 10);
    localStorage.setItem(SCORES_KEY, JSON.stringify(rows));
  }

  private renderTable(yTop: number): void {
    let rows: DeskScoreRow[] = [];
    try {
      rows = JSON.parse(localStorage.getItem(SCORES_KEY) ?? '[]') as DeskScoreRow[];
    } catch { rows = []; }
    rows = rows.slice(0, 10);

    // column headers
    this.add.text(W / 2 - 215, yTop - 24, 'WORKER', {
      fontFamily: FONT_TITLE, fontSize: '9px', color: hex(C.TEXT_DIM),
    }).setOrigin(0, 0.5);
    this.add.text(W / 2 + 180, yTop - 24, 'CASES', {
      fontFamily: FONT_TITLE, fontSize: '9px', color: hex(C.TEXT_DIM),
    }).setOrigin(1, 0.5);
    this.add.text(W / 2 + 300, yTop - 24, 'PTS', {
      fontFamily: FONT_TITLE, fontSize: '9px', color: hex(C.TEXT_DIM),
    }).setOrigin(1, 0.5);

    if (rows.length === 0) {
      this.add.text(W / 2, yTop + 120, 'NO SCORES YET - FIX SOME TICKETS!', {
        fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.TEXT_DIM),
      }).setOrigin(0.5);
      return;
    }
    const medals = [0xf2b134, 0xb9a98e, 0xd98e5a];
    rows.forEach((row, i) => {
      const y = yTop + 10 + i * 40;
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
      this.add.text(W / 2 + 180, y, `${row.fixes ?? 0}`, {
        fontFamily: FONT_TITLE, fontSize: '14px', color: hex(C.GREEN),
      }).setOrigin(1, 0.5);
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
