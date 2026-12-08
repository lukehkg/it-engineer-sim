import Phaser from 'phaser';
import { QuizQuestion } from '../types';
import { QUIZ_TOPICS, getQuiz } from '../api';
import { C, FONT_TITLE, FONT_BODY, hex } from '../ui/theme';

const W = 960;
const H = 640;
const BEST_KEY = 'it-sim-quiz-best';

/** AI Quiz — pick a topic, GLM writes fresh questions, answer them. */
export class QuizScene extends Phaser.Scene {
  private uiParts: Phaser.GameObjects.GameObject[] = [];
  private qParts: Phaser.GameObjects.GameObject[] = [];
  private questions: QuizQuestion[] = [];
  private qi = 0;
  private topicLabel = '';
  private score = 0;
  private correct = 0;
  private streak = 0;
  private locked = false;
  private loading?: Phaser.GameObjects.Text;

  constructor() {
    super('Quiz');
  }

  create(): void {
    this.add.rectangle(W / 2, H / 2, W, H, C.CREAM);
    this.add.rectangle(W / 2, H / 2, W - 24, H - 24).setStrokeStyle(5, C.INK);
    const dots = [C.RED, C.GREEN, C.BLUE, C.YELLOW, C.PURPLE, C.TEAL];
    for (let i = 0; i < 24; i++) {
      this.add.rectangle(
        Phaser.Math.Between(30, W - 30), Phaser.Math.Between(30, H - 30),
        7, 7, dots[i % dots.length], 0.30,
      );
    }

    this.add.text(W / 2, 78, '🧠 AI QUIZ', {
      fontFamily: FONT_TITLE, fontSize: '24px', color: hex(C.PURPLE),
    }).setOrigin(0.5).setShadow(4, 4, hex(C.INK));
    this.add.text(W / 2, 118, 'Fresh questions written by AI — pick a topic and prove it!', {
      fontFamily: FONT_BODY, fontSize: '24px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5);

    const best = Number(localStorage.getItem(BEST_KEY) ?? 0);
    if (best > 0) {
      this.add.text(W / 2, 156, `BEST SCORE: ${best}`, {
        fontFamily: FONT_TITLE, fontSize: '11px', color: hex(C.BLUE),
      }).setOrigin(0.5);
    }

    // topic buttons 2x2
    const spots = [
      { x: 320, y: 260 }, { x: 640, y: 260 },
      { x: 320, y: 360 }, { x: 640, y: 360 },
    ];
    const colors = [C.BLUE, C.GREEN, C.PURPLE, C.YELLOW];
    QUIZ_TOPICS.forEach((t, i) => {
      const { x, y } = spots[i];
      const shadow = this.add.rectangle(x + 6, y + 6, 280, 78, C.INK, 0.4);
      const bg = this.add.rectangle(x, y, 280, 78, colors[i]).setStrokeStyle(4, C.INK)
        .setInteractive({ useHandCursor: true });
      this.add.text(x, y - 14, t.emoji, { fontSize: '26px' }).setOrigin(0.5);
      this.add.text(x, y + 20, t.label, {
        fontFamily: FONT_TITLE, fontSize: '13px', color: '#fffdf4',
      }).setOrigin(0.5);
      bg.on('pointerdown', () => this.startQuiz(t));
      bg.on('pointerover', () => bg.setFillStyle(Phaser.Display.Color.IntegerToColor(colors[i]).brighten(20).color));
      bg.on('pointerout', () => bg.setFillStyle(colors[i]));
      void shadow;
    });

    this.add.text(W / 2, 470, '5 questions per round · every correct answer in a row = bonus points', {
      fontFamily: FONT_BODY, fontSize: '21px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5);

    this.makeBackButton();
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

  private clearUi(): void {
    this.uiParts.forEach((p) => p.destroy());
    this.uiParts = [];
    this.qParts.forEach((p) => p.destroy());
    this.qParts = [];
    this.children.removeAll();
    this.add.rectangle(W / 2, H / 2, W, H, C.CREAM);
  }

  private startQuiz(topic: { id: string; label: string; emoji: string }): void {
    this.topicLabel = topic.label;
    this.clearUi();
    const topicLabelObj = this.add.text(W / 2, 160, `${topic.emoji} ${topic.label}`, {
      fontFamily: FONT_TITLE, fontSize: '20px', color: hex(C.PURPLE),
    }).setOrigin(0.5);
    this.loading = this.add.text(W / 2, 280, '🧠 AI is writing your questions', {
      fontFamily: FONT_BODY, fontSize: '30px', color: hex(C.TEXT_DIM),
    }).setOrigin(0.5);
    const spinner = this.add.text(W / 2, 330, '●', { fontSize: '30px', color: '#8e6fc0' }).setOrigin(0.5);
    const spinTween = this.tweens.add({
      targets: spinner, angle: 360, duration: 700, repeat: -1,
    });

    void getQuiz(topic.id, 5).then(({ questions, source }) => {
      spinTween.destroy();
      spinner.destroy();
      this.loading?.destroy();
      this.loading = undefined;
      topicLabelObj.destroy();
      if (!questions.length) {
        this.add.text(W / 2, 300, 'Could not load questions — try again.', {
          fontFamily: FONT_BODY, fontSize: '26px', color: hex(C.RED),
        }).setOrigin(0.5);
        return;
      }
      this.questions = questions;
      this.qi = 0;
      this.score = 0;
      this.correct = 0;
      this.streak = 0;
      if (source === 'fallback') {
        const note = this.add.text(W / 2, 380, '(offline pool — AI writer unreachable)', {
          fontFamily: FONT_BODY, fontSize: '20px', color: hex(C.TEXT_DIM),
        }).setOrigin(0.5);
        this.time.delayedCall(1800, () => note.destroy());
      }
      this.showQuestion();
    });
  }

  private showQuestion(): void {
    this.qParts.forEach((p) => p.destroy());
    this.qParts = [];
    this.locked = false;
    const q = this.questions[this.qi];

    // header
    this.qParts.push(this.add.rectangle(W / 2, 64, 700, 8, C.PURPLE).setDepth(1));
    this.qParts.push(this.add.text(60, 40, `Q ${this.qi + 1}/${this.questions.length}`, {
      fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.INK),
    }).setOrigin(0, 0.5).setDepth(2));
    this.qParts.push(this.add.text(900, 90, `SCORE ${this.score}`, {
      fontFamily: FONT_TITLE, fontSize: '11px', color: hex(C.BLUE),
    }).setOrigin(1, 0.5).setDepth(2));
    if (this.streak >= 2) {
      this.qParts.push(this.add.text(900, 120, `🔥 STREAK ×${this.streak}`, {
        fontFamily: FONT_TITLE, fontSize: '10px', color: hex(C.RED),
      }).setOrigin(1, 0.5).setDepth(2));
    }

    // question
    this.qParts.push(this.add.text(W / 2, 160, q.question, {
      fontFamily: FONT_TITLE, fontSize: '14px', color: hex(C.INK),
      align: 'center', wordWrap: { width: 760 }, lineSpacing: 6,
    }).setOrigin(0.5).setDepth(2));

    // choices
    const letters = ['A', 'B', 'C', 'D'];
    const step = q.choices.length > 4 ? 66 : 78;
    q.choices.forEach((choice, i) => {
      const y = 250 + i * step;
      const bg = this.add.rectangle(W / 2, y, 640, Math.min(62, step - 10), 0xfffbef)
        .setStrokeStyle(4, C.INK).setInteractive({ useHandCursor: true }).setDepth(2);
      const tx = this.add.text(W / 2 - 290, y, `${letters[i]}.  ${choice}`, {
        fontFamily: FONT_BODY, fontSize: '26px', color: hex(C.INK),
        align: 'left', wordWrap: { width: 560 },
      }).setOrigin(0, 0.5).setDepth(3);
      bg.on('pointerdown', () => this.pick(i, bg, tx));
      bg.on('pointerover', () => { if (!this.locked) bg.setFillStyle(0xfff3c4); });
      bg.on('pointerout', () => { if (!this.locked && bg.fillColor === 0xfff3c4) bg.setFillStyle(0xfffbef); });
      this.qParts.push(bg, tx);
    });

    // explain area placeholder
    this.qParts.push(this.add.text(W / 2, 560, '', {
      fontFamily: FONT_BODY, fontSize: '24px', align: 'center', wordWrap: { width: 760 },
    }).setOrigin(0.5).setDepth(2).setName('explain'));
  }

  private pick(i: number, bg: Phaser.GameObjects.Rectangle, tx: Phaser.GameObjects.Text): void {
    if (this.locked) return;
    this.locked = true;
    const q = this.questions[this.qi];
    const explain = this.qParts.find((p) => p.name === 'explain') as Phaser.GameObjects.Text | undefined;
    const ok = i === q.answer;

    if (ok) {
      this.streak++;
      this.correct++;
      const gained = 100 + (this.streak - 1) * 25;
      this.score += gained;
      bg.setFillStyle(C.GREEN);
      tx?.setColor('#fffdf4');
      explain?.setText(`✓ CORRECT! +${gained}${this.streak >= 2 ? `  (🔥 ×${this.streak})` : ''}  —  ${q.explain}`);
      explain?.setColor(hex(C.GREEN));
    } else {
      this.streak = 0;
      bg.setFillStyle(C.RED);
      tx?.setColor('#fffdf4');
      explain?.setText(`✗ WRONG — the answer is: ${q.choices[q.answer]}.  ${q.explain}`);
      explain?.setColor(hex(C.RED));
    }
    this.cameras.main.flash(200, ok ? 60 : 200, ok ? 200 : 60, ok ? 60 : 60);

    this.time.delayedCall(1900, () => {
      this.qi++;
      if (this.qi >= this.questions.length) this.showResults();
      else this.showQuestion();
    });
  }

  private showResults(): void {
    this.qParts.forEach((p) => p.destroy());
    this.qParts = [];
    const best = Number(localStorage.getItem(BEST_KEY) ?? 0);
    const isBest = this.score > best;
    if (isBest) localStorage.setItem(BEST_KEY, String(this.score));

    this.add.text(W / 2, 140, 'ROUND DONE!', {
      fontFamily: FONT_TITLE, fontSize: '24px', color: hex(C.GREEN),
    }).setOrigin(0.5).setShadow(4, 4, hex(C.INK));
    this.add.text(W / 2 - 120, 220, 'CORRECT', {
      fontFamily: FONT_TITLE, fontSize: '11px', color: hex(C.INK),
    }).setOrigin(0.5);
    this.add.text(W / 2 - 120, 264, `${this.correct}/${this.questions.length}`, {
      fontFamily: FONT_TITLE, fontSize: '28px', color: hex(C.BLUE),
    }).setOrigin(0.5);
    this.add.text(W / 2 + 120, 220, 'SCORE', {
      fontFamily: FONT_TITLE, fontSize: '11px', color: hex(C.INK),
    }).setOrigin(0.5);
    this.add.text(W / 2 + 120, 264, String(this.score), {
      fontFamily: FONT_TITLE, fontSize: '28px', color: hex(C.RED),
    }).setOrigin(0.5);
    if (isBest) {
      this.add.text(W / 2, 330, '🏆 NEW PERSONAL BEST!', {
        fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.PURPLE),
      }).setOrigin(0.5);
    }

    const retry = this.add.rectangle(W / 2 - 130, 430, 240, 56, C.GREEN).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2 - 130, 430, 'PLAY AGAIN', {
      fontFamily: FONT_TITLE, fontSize: '12px', color: '#fffdf4',
    }).setOrigin(0.5);
    retry.on('pointerdown', () => this.scene.restart());

    const menu = this.add.rectangle(W / 2 + 130, 430, 240, 56, C.YELLOW).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true });
    this.add.text(W / 2 + 130, 430, 'MAIN MENU', {
      fontFamily: FONT_TITLE, fontSize: '12px', color: hex(C.INK),
    }).setOrigin(0.5);
    menu.on('pointerdown', () => this.scene.start('Menu'));
  }
}
