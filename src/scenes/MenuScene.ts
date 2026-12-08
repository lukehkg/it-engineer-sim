import Phaser from 'phaser';
import { C, FONT_TITLE, FONT_BODY, hex } from '../ui/theme';

const W = 960;
const H = 640;

/** Title screen — PLAY the office shift, set your name, view TOP 10. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    if (this.registry.get('timeScale') === undefined) this.registry.set('timeScale', 1);

    this.add.rectangle(W / 2, H / 2, W, H, C.CREAM);
    this.add.rectangle(W / 2, H / 2, W - 24, H - 24).setStrokeStyle(5, C.INK);
    // confetti
    const dots = [C.RED, C.GREEN, C.BLUE, C.YELLOW, C.PURPLE, C.TEAL];
    for (let i = 0; i < 30; i++) {
      this.add.rectangle(
        Phaser.Math.Between(30, W - 30),
        Phaser.Math.Between(30, H - 30),
        7, 7, dots[i % dots.length], 0.30,
      );
    }

    this.add.text(W / 2, 90, 'IT ENGINEER SIM', {
      fontFamily: FONT_TITLE, fontSize: '34px', color: hex(C.RED),
    }).setOrigin(0.5).setShadow(5, 5, hex(C.INK));
    this.add.text(W / 2, 140, 'Office Help Desk — everyone needs IT. Fix one by one!', {
      fontFamily: FONT_BODY, fontSize: '25px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5);

    // play button
    const shadow = this.add.rectangle(W / 2 + 7, 247 + 7, 620, 110, C.INK, 0.45);
    const play = this.add.rectangle(W / 2, 247, 620, 110, C.GREEN).setStrokeStyle(5, C.INK)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2, 247, 'START YOUR SHIFT', {
      fontFamily: FONT_TITLE, fontSize: '17px', color: '#fffdf4',
    }).setOrigin(0.5);
    this.add.text(W / 2, 278, 'serve tickets · do not let hearts run out · 5:00 shift', {
      fontFamily: FONT_BODY, fontSize: '22px', color: '#fffdf4',
    }).setOrigin(0.5);
    play.on('pointerdown', () => this.scene.start('OfficeHub'));
    play.on('pointerover', () => play.setFillStyle(0x63b98a));
    play.on('pointerout', () => play.setFillStyle(C.GREEN));
    void shadow;

    // golden buttons preview hint
    this.add.text(W / 2, 330, '❄️ FREEZE TIME  ·  🐢 SLOW MOMENT  —  two golden buttons save your shift', {
      fontFamily: FONT_BODY, fontSize: '22px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5);

    // AI quiz practice button
    const quizShadow = this.add.rectangle(W / 2 + 5, 400 + 5, 620, 56, C.INK, 0.4);
    const quiz = this.add.rectangle(W / 2, 400, 620, 56, C.PURPLE).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2, 400, '🧠 AI QUIZ — pick a topic, answer AI-written questions', {
      fontFamily: FONT_BODY, fontSize: '24px', color: '#fffdf4',
    }).setOrigin(0.5);
    quiz.on('pointerdown', () => this.scene.start('Quiz'));
    quiz.on('pointerover', () => quiz.setFillStyle(0xa685d6));
    quiz.on('pointerout', () => quiz.setFillStyle(C.PURPLE));
    void quizShadow;

    // name plate + editor
    this.buildNamePlate();

    // top 10 button
    const rkShadow = this.add.rectangle(W / 2 + 5, 590 + 5, 320, 52, C.INK, 0.45);
    const rk = this.add.rectangle(W / 2, 590, 320, 52, C.YELLOW).setStrokeStyle(5, C.INK)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2, 590, 'TOP 10 RANKING', {
      fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.INK),
    }).setOrigin(0.5);
    rk.on('pointerdown', () => this.scene.start('GameOver', { viewOnly: true }));
    rk.on('pointerover', () => rk.setFillStyle(0xffd066));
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

  private buildNamePlate(): void {
    const plateY = 470;
    this.add.rectangle(W / 2 + 4, plateY + 4, 440, 48, C.INK, 0.35);
    const plate = this.add.rectangle(W / 2, plateY, 440, 48, C.PANEL2).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true });
    this.namePlateText = this.add.text(W / 2, plateY, '', {
      fontFamily: FONT_TITLE, fontSize: '12px', color: hex(C.INK),
    }).setOrigin(0.5);
    this.updateNamePlate();
    plate.on('pointerdown', () => this.openNameEditor());
    plate.on('pointerover', () => plate.setFillStyle(C.YELLOW));
    plate.on('pointerout', () => plate.setFillStyle(C.PANEL2));
  }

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
