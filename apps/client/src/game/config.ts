// Конфиг Phaser 3 для Mini App: поле 480x640, масштаб FIT —
// игра вписывается в контейнер Telegram любой ширины без обрезки.
import Phaser from 'phaser';
import BootScene from './scenes/BootScene';
import Match3Scene from './scenes/Match3Scene';
import UIScene from './scenes/UIScene';

export function createPhaserConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: 480,
    height: 640,
    backgroundColor: '#0b1026',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, Match3Scene, UIScene],
    disableContextMenu: true,
  };
}
