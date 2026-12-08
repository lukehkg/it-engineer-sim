import Phaser from 'phaser';
import { LEVELS } from '../levels/levelData';
import { C, FONT_TITLE, FONT_BODY, hex } from '../ui/theme';

const W = 960;
const H = 640;

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  preload(): void {
    this.load.on('loaderror', () => { /* banner optional */ });
    this.load.image('banner', 'assets/banner.png');
  }

  create(): void {
    const unlocked = Number(localStorage.getItem('it-sim-unlocked') ?? 1);

    // ---- cozy cream pixel background ----
    this.add.rectangle(W / 2, H / 2, W, H, C.CREAM);
    this.add.rectangle(W / 2, H / 2, W - 24, H - 24).setStrokeStyle(5, C.INK);
    // pixel confetti squares
    const dots = [C.RED, C.GREEN, C.BLUE, C.YELLOW, C.PURPLE, C.TEAL];
    for (let i = 0; i < 30; i++) {
      this.add.rectangle(
        Phaser.Math.Between(30, W - 30),
        Phaser.Math.Between(30, H - 30),
        7, 7, dots[i % dots.length], 0.30,
      );
    }

    // ---- AI-generated banner strip (behind the title) ----
    if (this.textures.exists('banner')) {
      this.add.rectangle(W / 2 + 5, 76 + 5, W - 70, 104, C.INK, 0.35);
      this.add.image(W / 2, 76, 'banner').setDisplaySize(W - 70, 104);
      this.add.rectangle(W / 2, 76, W - 70, 104).setStrokeStyle(4, C.INK);
    }

    this.add.text(W / 2, 76, 'IT ENGINEER SIM', {
      fontFamily: FONT_TITLE, fontSize: '36px', color: hex(C.RED),
    }).setOrigin(0.5).setShadow(5, 5, hex(C.INK));
    this.add.text(W / 2, 140, 'Office build puzzle - powered by GLM Flash (z.ai)', {
      fontFamily: FONT_BODY, fontSize: '25px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5);

    const accents = [C.GREEN, C.YELLOW, C.PURPLE];
    LEVELS.forEach((lv, i) => {
      const locked = lv.id > unlocked;
      const fill = locked ? C.GREY : accents[i];
      const y = 225 + i * 108;
      const shadow = this.add.rectangle(W / 2 + 7, y + 7, 680, 100, C.INK, 0.45);
      const bg = this.add.rectangle(W / 2, y, 680, 100, fill).setStrokeStyle(5, C.INK);

      this.add.text(W / 2, y - 20, `${locked ? 'LOCKED' : 'PLAY'}  ROUND ${lv.id}: ${lv.title}`, {
        fontFamily: FONT_TITLE, fontSize: '14px', fontStyle: 'bold',
        color: locked ? hex(C.INK) : '#fffdf4',
      }).setOrigin(0.5);

      this.add.text(W / 2, y + 22,
        `${lv.puzzle.length} parts (incl. fakes) - ${lv.mcqs.length} quiz - ${lv.timeLimitSec / 60}:00 limit`, {
          fontFamily: FONT_BODY, fontSize: '23px',
          color: locked ? hex(C.TEXT_DIM) : '#fffdf4',
        }).setOrigin(0.5);

      if (!locked) {
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerdown', () => this.scene.start('Level', { level: i }));
        bg.on('pointerover', () => bg.setFillStyle(Phaser.Display.Color.IntegerToColor(fill).brighten(20).color));
        bg.on('pointerout', () => bg.setFillStyle(fill));
      } else {
        shadow.setAlpha(0.25);
      }
    });

    // ---- player name plate (login/naming) ----
    const plateY = 530;
    this.add.rectangle(W / 2 + 4, plateY + 4, 460, 48, C.INK, 0.35);
    const plate = this.add.rectangle(W / 2, plateY, 460, 48, C.PANEL2).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true });
    this.namePlateText = this.add.text(W / 2, plateY, '', {
      fontFamily: FONT_TITLE, fontSize: '12px', color: hex(C.INK),
    }).setOrigin(0.5);
    this.updateNamePlate();
    plate.on('pointerdown', () => this.openNameEditor());
    plate.on('pointerover', () => plate.setFillStyle(C.YELLOW));
    plate.on('pointerout', () => plate.setFillStyle(C.PANEL2));

    // ---- ranking button ----
    const rkShadow = this.add.rectangle(W / 2 + 5, 586 + 5, 320, 52, C.INK, 0.45);
    const rk = this.add.rectangle(W / 2, 586, 320, 52, C.YELLOW).setStrokeStyle(5, C.INK)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2, 586, 'TOP 10 RANKING', {
      fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.INK),
    }).setOrigin(0.5);
    rk.on('pointerdown', () => this.scene.start('Ranking'));
    rk.on('pointerover', () => rk.setFillStyle(Phaser.Display.Color.IntegerToColor(C.YELLOW).brighten(20).color));
    rk.on('pointerout', () => rk.setFillStyle(C.YELLOW));
    void rkShadow;
  }

  // ---- player naming (menu "login") ----
  private namePlateText!: Phaser.GameObjects.Text;
  private editing = false;
  private tempName = '';
  private blinkOn = true;
  private keyHandler?: (e: KeyboardEvent) => void;
  private editorParts: Phaser.GameObjects.GameObject[] = [];

  private updateNamePlate(): void {
    const n = localStorage.getItem('it-sim-player');
    this.namePlateText.setText(n ? `PLAYER: ${n}   (tap to change)` : 'TAP HERE TO SET YOUR NAME');
  }

  private openNameEditor(): void {
    if (this.editing) return;
    this.editing = true;
    this.blinkOn = true;
    this.tempName = localStorage.getItem('it-sim-player') ?? '';
    const cx = W / 2, cy = H / 2;
    this.editorParts.push(this.add.rectangle(cx, cy, W, H, C.INK, 0.6).setDepth(60).setInteractive());
    const g = this.add.graphics().setDepth(61);
    g.fillStyle(C.INK, 0.4); g.fillRect(cx - 340 + 8, cy - 150 + 8, 680, 300);
    g.fillStyle(C.CREAM, 1); g.fillRect(cx - 340, cy - 150, 680, 300);
    g.lineStyle(5, C.INK, 1); g.strokeRect(cx - 340, cy - 150, 680, 300);
    this.editorParts.push(g);
    this.editorParts.push(this.add.text(cx, cy - 100, 'ENTER YOUR NAME', {
      fontFamily: FONT_TITLE, fontSize: '15px', color: hex(C.INK),
    }).setOrigin(0.5).setDepth(62));
    const nameText = this.add.text(cx, cy - 30, '', {
      fontFamily: FONT_TITLE, fontSize: '20px', color: hex(C.BLUE),
    }).setOrigin(0.5).setDepth(62);
    this.editorParts.push(nameText);
    this.time.addEvent({
      delay: 450, loop: true, callback: () => {
        if (!this.editing) return;
        this.blinkOn = !this.blinkOn;
        nameText.setText(this.tempName.padEnd(10, '_').split('').join(' ') + (this.blinkOn && this.tempName.length < 10 ? ' |' : ''));
      },
    });
    nameText.setText(this.tempName.padEnd(10, '_').split('').join(' '));
    this.editorParts.push(this.add.text(cx, cy + 40, 'TYPE A-Z 0-9  ·  BACKSPACE  ·  ENTER = OK', {
      fontFamily: FONT_BODY, fontSize: '22px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5).setDepth(62));

    const okBtn = this.add.rectangle(cx - 110, cy + 100, 180, 50, C.GREEN).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true }).setDepth(62);
    this.editorParts.push(okBtn, this.add.text(cx - 110, cy + 100, 'OK', {
      fontFamily: FONT_TITLE, fontSize: '14px', color: '#fffdf4',
    }).setOrigin(0.5).setDepth(63));
    okBtn.on('pointerdown', () => this.closeNameEditor());

    const cancelBtn = this.add.rectangle(cx + 110, cy + 100, 180, 50, C.GREY).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true }).setDepth(62);
    this.editorParts.push(cancelBtn, this.add.text(cx + 110, cy + 100, 'CANCEL', {
      fontFamily: FONT_TITLE, fontSize: '14px', color: hex(C.INK),
    }).setOrigin(0.5).setDepth(63));
    cancelBtn.on('pointerdown', () => this.closeNameEditor(true));

    this.keyHandler = (e: KeyboardEvent) => {
      if (/^[a-zA-Z0-9]$/.test(e.key) && this.tempName.length < 10) {
        this.tempName += e.key.toUpperCase();
        nameText.setText(this.tempName.padEnd(10, '_').split('').join(' '));
      } else if (e.key === 'Backspace') {
        this.tempName = this.tempName.slice(0, -1);
        nameText.setText(this.tempName.padEnd(10, '_').split('').join(' '));
      } else if (e.key === 'Enter') {
        this.closeNameEditor();
      } else if (e.key === 'Escape') {
        this.closeNameEditor(true);
      }
    };
    window.addEventListener('keydown', this.keyHandler);
    this.events.once('shutdown', () => {
      if (this.keyHandler) window.removeEventListener('keydown', this.keyHandler);
    });
  }

  private closeNameEditor(cancel = false): void {
    if (this.keyHandler) window.removeEventListener('keydown', this.keyHandler);
    this.keyHandler = undefined;
    this.editorParts.forEach((p) => p.destroy());
    this.editorParts = [];
    this.editing = false;
    if (!cancel) localStorage.setItem('it-sim-player', this.tempName || 'TRAINER');
    this.updateNamePlate();
  }
}

