// Стартовый экран-заглушка: короткая заставка, затем игровая сцена.
import Phaser from 'phaser';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    this.add
      .text(240, 300, '🚀\nЗагрузка станции…', {
        fontSize: '22px',
        color: '#e8ecff',
        align: 'center',
        lineSpacing: 12,
      })
      .setOrigin(0.5);
    this.time.delayedCall(350, () => this.scene.start('Match3Scene'));
  }
}
