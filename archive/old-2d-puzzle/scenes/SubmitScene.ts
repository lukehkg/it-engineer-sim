import Phaser from 'phaser';
import { C, FONT_TITLE, FONT_BODY, hex, fmtTime } from '../ui/theme';
import { rememberLocalScore, ScoreRow } from '../ui/scores';

const W = 960;
const H = 640;
const MAX_NAME = 10;

export class SubmitScene extends Phaser.Scene {
  private total = 0;
  private name = '';
  private nameText!: Phaser.GameObjects.Text;
  private keyHandler?: (e: KeyboardEvent) => void;

  constructor() {
    super('Submit');
  }

  init(data: { total?: number }): void {
    this.total = Math.max(0, Math.round(data.total ?? 0));
    this.name = (localStorage.getItem('it-sim-player') ?? '').slice(0, MAX_NAME);
  }

  create(): void {
    this.add.rectangle(W / 2, H / 2, W, H, C.CREAM);
    this.add.rectangle(W / 2, H / 2, W - 24, H - 24).setStrokeStyle(5, C.INK);

    this.add.text(W / 2, 80, 'OFFICE SAVED!', {
      fontFamily: FONT_TITLE, fontSize: '30px', color: hex(C.GREEN),
    }).setOrigin(0.5).setShadow(5, 5, hex(C.INK));
    this.add.text(W / 2, 130, 'You passed all 3 rounds!', {
      fontFamily: FONT_BODY, fontSize: '28px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5);

    const panel = this.add.graphics();
    panel.fillStyle(C.INK, 0.4);
    panel.fillRect(W / 2 - 320 + 8, 170 + 8, 640, 120);
    panel.fillStyle(C.PANEL, 1);
    panel.fillRect(W / 2 - 320, 170, 640, 120);
    panel.lineStyle(5, C.INK, 1);
    panel.strokeRect(W / 2 - 320, 170, 640, 120);

    this.add.text(W / 2, 195, 'TOTAL TIME', {
      fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.INK),
    }).setOrigin(0.5);
    this.add.text(W / 2, 242, fmtTime(this.total), {
      fontFamily: FONT_TITLE, fontSize: '30px', color: hex(C.RED),
    }).setOrigin(0.5);

    this.add.text(W / 2, 340, 'ENTER YOUR NAME FOR THE RANKING', {
      fontFamily: FONT_TITLE, fontSize: '12px', color: hex(C.INK),
    }).setOrigin(0.5);

    this.nameText = this.add.text(W / 2, 400, '', {
      fontFamily: FONT_TITLE, fontSize: '22px', color: hex(C.BLUE),
    }).setOrigin(0.5);
    this.time.addEvent({
      delay: 450, loop: true,
      callback: () => this.nameText.setText(this.renderName(this.blinkOn = !this.blinkOn)),
    });
    this.refreshName();

    // keyboard capture
    this.keyHandler = (e: KeyboardEvent) => {
      if (/^[a-zA-Z0-9]$/.test(e.key) && this.name.length < MAX_NAME) {
        this.name += e.key.toUpperCase();
        this.refreshName();
      } else if (e.key === 'Backspace') {
        this.name = this.name.slice(0, -1);
        this.refreshName();
      } else if (e.key === 'Enter') {
        this.submit();
      }
    };
    window.addEventListener('keydown', this.keyHandler);
    this.events.once('shutdown', () => {
      if (this.keyHandler) window.removeEventListener('keydown', this.keyHandler);
    });

    this.makeButton(W / 2 - 130, 520, 220, 56, 'SUBMIT', C.GREEN, () => this.submit());
    this.makeButton(W / 2 + 130, 520, 220, 56, 'SKIP', C.GREY, () => this.scene.start('Menu'));
  }

  private blinkOn = true;

  private renderName(blink: boolean): string {
    const filled = this.name.padEnd(MAX_NAME, '_');
    const cursor = blink ? '|' : ' ';
    return `${filled.split('').join(' ')}${this.name.length < MAX_NAME ? cursor : ''}`;
  }

  private refreshName(): void {
    this.nameText.setText(this.renderName(this.blinkOn));
  }

  private makeButton(x: number, y: number, w: number, h: number, label: string, fill: number, onClick: () => void): void {
    this.add.rectangle(x + 5, y + 5, w, h, C.INK, 0.45);
    const r = this.add.rectangle(x, y, w, h, fill).setStrokeStyle(5, C.INK).setInteractive({ useHandCursor: true });
    const t = this.add.text(x, y, label, {
      fontFamily: FONT_TITLE, fontSize: '15px',
      color: fill === C.GREY ? hex(C.INK) : '#fffdf4',
    }).setOrigin(0.5);
    r.on('pointerdown', onClick);
    r.on('pointerover', () => r.setFillStyle(Phaser.Display.Color.IntegerToColor(fill).brighten(20).color));
    r.on('pointerout', () => r.setFillStyle(fill));
    void t;
  }

  private async submit(): Promise<void> {
    const name = (this.name || 'TRAINER').slice(0, MAX_NAME);
    localStorage.setItem('it-sim-player', name);
    const row: ScoreRow = { name, totalSec: this.total, at: Date.now() };
    rememberLocalScore(row); // ranking always shows this run, even offline / after rebuilds
    try {
      const r = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(row),
      });
      if (!r.ok) throw new Error(String(r.status));
    } catch {
      /* server unreachable — local copy above still ranks on this browser */
    }
    this.scene.start('Ranking');
  }
}
