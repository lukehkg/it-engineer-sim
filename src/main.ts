import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { OfficeHubScene } from './scenes/OfficeHubScene';
import { FixMiniGameScene } from './scenes/FixMiniGameScene';
import { GameOverScene } from './scenes/GameOverScene';
import { QuizScene } from './scenes/QuizScene';

// expose for automated testing / debugging
declare global {
  interface Window { __GAME?: Phaser.Game }
}

// wait for pixel fonts to load before first canvas text render
Promise.all([
  document.fonts.load('16px "Press Start 2P"'),
  document.fonts.load('16px "VT323"'),
])
  .catch(() => { /* fonts optional — fallback fonts still work */ })
  .finally(() => {
    window.__GAME = new Phaser.Game({
      type: Phaser.AUTO,
      width: 960,
      height: 640,
      parent: 'game',
      backgroundColor: '#f2e3c6',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [MenuScene, OfficeHubScene, FixMiniGameScene, GameOverScene, QuizScene],
    });
  });


