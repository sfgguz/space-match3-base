// HUD поверх игрового поля: очки, оставшиеся ходы и цель.
// Отдельная сцена, чтобы HUD не пересоздавался вместе с полем.
// Значения берёт из registry (начальные) и из событий игры.
import Phaser from 'phaser';
import type { Match3Update } from './Match3Scene';

export default class UIScene extends Phaser.Scene {
  private scoreText!: Phaser.GameObjects.Text;
  private movesText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super('UIScene');
  }

  create(): void {
    // Верхняя панель.
    this.add.rectangle(0, 0, 480, 88, 0x0b1026, 0.85).setOrigin(0, 0);
    this.add.rectangle(0, 88, 480, 2, 0x7c5cff, 0.5).setOrigin(0, 0);

    this.add.text(16, 12, 'ОЧКИ', { fontSize: '12px', color: '#8b93b8' });
    this.scoreText = this.add.text(16, 30, '0', {
      fontSize: '26px',
      color: '#f5c542',
      fontStyle: 'bold',
    });

    this.add.text(464, 12, 'ХОДЫ', { fontSize: '12px', color: '#8b93b8' }).setOrigin(1, 0);
    this.movesText = this.add.text(464, 30, '25', {
      fontSize: '26px',
      color: '#22d3ee',
      fontStyle: 'bold',
    }).setOrigin(1, 0);

    this.statusText = this.add
      .text(240, 64, 'Набери как можно больше очков за 25 ходов', {
        fontSize: '13px',
        color: '#8b93b8',
      })
      .setOrigin(0.5, 0);

    // Начальные значения — из registry (Match3Scene пишет их до запуска HUD).
    this.onUpdate({
      score: (this.registry.get('match3-score') as number | undefined) ?? 0,
      movesLeft: (this.registry.get('match3-movesLeft') as number | undefined) ?? 25,
      movesUsed: (this.registry.get('match3-movesUsed') as number | undefined) ?? 0,
    });

    this.game.events.on('match3:update', this.onUpdate, this);
    this.game.events.on('match3:gameover', this.onGameOver, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('match3:update', this.onUpdate, this);
      this.game.events.off('match3:gameover', this.onGameOver, this);
    });
  }

  private onUpdate(update: Match3Update): void {
    this.scoreText.setText(String(update.score));
    this.movesText.setText(String(update.movesLeft));
    if (update.movesLeft <= 5 && update.movesLeft > 0) {
      this.statusText.setText(`Осталось ходов: ${update.movesLeft} — собери максимум!`);
      this.statusText.setColor('#f5c542');
    }
  }

  private onGameOver(): void {
    this.statusText.setText('Матч завершён! Награда уже летит на базу 🚀');
    this.statusText.setColor('#22d3ee');
  }
}
