import Phaser from 'phaser';
import { C, FONT_TITLE, FONT_BODY, hex, fmtTime } from '../ui/theme';

/** Hearts + score + shift timer + speed badge. */
export class HUD {
  private heartsText: Phaser.GameObjects.Text;
  private scoreText: Phaser.GameObjects.Text;
  private timeText: Phaser.GameObjects.Text;
  private speedText: Phaser.GameObjects.Text;
  private botsText: Phaser.GameObjects.Text;
  private flashBg?: Phaser.GameObjects.Rectangle;

  constructor(private scene: Phaser.Scene) {
    scene.add.rectangle(545, 30, 600, 56, C.PANEL).setStrokeStyle(4, C.INK).setDepth(5);
    this.scoreText = scene.add.text(330, 30, 'SCORE 0', {
      fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.INK),
    }).setOrigin(0.5).setDepth(6);
    this.heartsText = scene.add.text(460, 30, '❤️❤️❤️', { fontSize: '22px' }).setOrigin(0, 0.5).setDepth(6);
    this.timeText = scene.add.text(600, 30, '5:00', {
      fontFamily: FONT_TITLE, fontSize: '15px', color: hex(C.RED),
    }).setOrigin(0.5).setDepth(6);
    this.speedText = scene.add.text(700, 30, 'SPD ×1.0', {
      fontFamily: FONT_BODY, fontSize: '22px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5).setDepth(6);
    this.botsText = scene.add.text(790, 30, '🤖 0', {
      fontFamily: FONT_BODY, fontSize: '22px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5).setDepth(6);
  }

  setScore(score: number): void {
    this.scoreText.setText(`SCORE ${score}`);
    this.scene.tweens.add({
      targets: this.scoreText, scaleX: 1.25, scaleY: 1.25, yoyo: true, duration: 110,
    });
  }

  setHearts(hearts: number): void {
    this.heartsText.setText(hearts >= 3 ? '❤️❤️❤️' : hearts === 2 ? '❤️❤️🖤' : hearts === 1 ? '❤️🖤🖤' : '🖤🖤🖤');
  }

  setTime(sec: number): void {
    this.timeText.setText(fmtTime(Math.max(0, Math.ceil(sec))));
  }

  setSpeed(mult: number): void {
    this.speedText.setText(`SPD ×${mult.toFixed(1)}`);
  }

  setBots(count: number): void {
    this.botsText.setText(`🤖 ${count}`);
  }

  /** red screen flash when a heart is lost */
  flash(): void {
    this.flashBg?.destroy();
    this.flashBg = this.scene.add.rectangle(480, 320, 960, 640, C.RED, 0.35).setDepth(55);
    this.scene.tweens.add({
      targets: this.flashBg, alpha: 0, duration: 500, onComplete: () => this.flashBg?.destroy(),
    });
  }
}
