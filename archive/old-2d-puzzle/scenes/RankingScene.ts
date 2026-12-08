import Phaser from 'phaser';
import { C, FONT_TITLE, FONT_BODY, hex, fmtTime } from '../ui/theme';
import { ScoreRow, mergeScores } from '../ui/scores';

const W = 960;
const H = 640;

export class RankingScene extends Phaser.Scene {
  constructor() {
    super('Ranking');
  }

  create(): void {
    this.buildFrame();
    void this.loadAndRender();
  }

  private buildFrame(): void {
    this.add.rectangle(W / 2, H / 2, W, H, C.CREAM);
    this.add.rectangle(W / 2, H / 2, W - 24, H - 24).setStrokeStyle(5, C.INK);

    this.add.text(W / 2, 62, 'TOP 10 RANKING', {
      fontFamily: FONT_TITLE, fontSize: '26px', color: hex(C.RED),
    }).setOrigin(0.5).setShadow(5, 5, hex(C.INK));
    this.add.text(W / 2, 108, 'Fastest total time to pass all 3 rounds', {
      fontFamily: FONT_BODY, fontSize: '25px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5);
  }

  private async loadAndRender(): Promise<void> {
    let rows: ScoreRow[] = [];
    try {
      const r = await fetch('/api/scores');
      if (r.ok) {
        const j = (await r.json()) as { scores?: ScoreRow[] };
        rows = j.scores ?? [];
      }
    } catch { /* server down — local rows still merged below */ }
    rows = mergeScores(rows);

    // clear loading text and re-render frame + table
    this.children.removeAll();
    this.buildFrame();
    if (rows.length === 0) {
      this.add.text(W / 2, 320, 'NO SCORES YET - BE THE FIRST!', {
        fontFamily: FONT_TITLE, fontSize: '14px', color: hex(C.TEXT_DIM),
      }).setOrigin(0.5);
    } else {
      const medals = [0xf2b134, 0xb9a98e, 0xd98e5a];
      rows.forEach((row, i) => {
        const y = 160 + i * 46;
        const g = this.add.graphics();
        g.fillStyle(C.INK, 0.30);
        g.fillRect(W / 2 - 350 + 4, y - 20 + 4, 700, 40);
        g.fillStyle(i < 3 ? C.YELLOW : C.PANEL, i < 3 ? 0.9 : 1);
        g.fillRect(W / 2 - 350, y - 20, 700, 40);
        g.lineStyle(3, C.INK, 1);
        g.strokeRect(W / 2 - 350, y - 20, 700, 40);

        const medal = i < 3 ? hex(medals[i]) : hex(C.INK);
        if (i < 3) {
          this.add.rectangle(W / 2 - 330, y, 16, 16, medals[i]).setStrokeStyle(3, C.INK).setOrigin(0.5);
        }
        this.add.text(W / 2 - 310, y, `#${i + 1}`, {
          fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.INK),
        }).setOrigin(0, 0.5);
        this.add.text(W / 2 - 250, y, row.name, {
          fontFamily: FONT_BODY, fontSize: '28px', color: hex(C.INK),
        }).setOrigin(0, 0.5);
        this.add.text(W / 2 + 330, y, fmtTime(row.totalSec), {
          fontFamily: FONT_TITLE, fontSize: '14px', color: hex(C.RED),
        }).setOrigin(1, 0.5);
      });
    }

    const rkShadow = this.add.rectangle(W / 2 + 4, 618 + 4, 200, 44, C.INK, 0.45);
    const rk = this.add.rectangle(W / 2, 618, 200, 44, C.BLUE).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2, 618, 'BACK', {
      fontFamily: FONT_TITLE, fontSize: '12px', color: '#fffdf4',
    }).setOrigin(0.5);
    rk.on('pointerdown', () => this.scene.start('Menu'));
    rk.on('pointerover', () => rk.setFillStyle(Phaser.Display.Color.IntegerToColor(C.BLUE).brighten(20).color));
    rk.on('pointerout', () => rk.setFillStyle(C.BLUE));
    void rkShadow;
  }
}
