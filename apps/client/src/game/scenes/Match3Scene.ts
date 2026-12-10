// Игровая сцена Match-3: поле 8x8, свайп или тап по соседней клетке,
// совпадение 3+ убирается, сверху падают новые, каскад засчитывается.
// Лимит v1: 25 ходов, цель — максимум очков. По окончании сцена шлёт
// в React (через game.events) { score, moves, durationMs } — реальное
// время матча, а награду считает сервер.
import Phaser from 'phaser';
import { tileDef } from '../assets';
import { Board, BOARD_COLS, BOARD_ROWS, areAdjacent, sameCell, type Cell } from '../systems/Board';
import { findMatches } from '../systems/Matcher';
import { MAX_SCORE_PER_MOVE, scoreForGroups } from '../systems/Rewards';
import { hapticImpact, hapticNotification } from '../../telegram/sdk';

export interface Match3Update {
  score: number;
  movesLeft: number;
  movesUsed: number;
}

export interface Match3GameOver {
  score: number;
  /** Использованных ходов (в v1 всегда 25 — матч идёт до исчерпания ходов). */
  moves: number;
  /** Реальная длительность матча в мс (от старта сцены до конца). */
  durationMs: number;
}

const TILE = 56;
const BOARD_PX = TILE * BOARD_COLS; // 448
const OFFSET_X = 16;
const OFFSET_Y = 100;
const MAX_MOVES = 25;

interface TileView {
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Rectangle;
  type: number;
  row: number;
  col: number;
}

interface DragStart {
  view: TileView;
  x: number;
  y: number;
}

export default class Match3Scene extends Phaser.Scene {
  private board!: Board;
  private tiles: (TileView | null)[][] = [];
  private selected: Cell | null = null;
  private selectRing!: Phaser.GameObjects.Rectangle;
  private dragStart: DragStart | null = null;
  private busy = false;
  private score = 0;
  private movesLeft = MAX_MOVES;
  private movesUsed = 0;
  private startTime = 0;
  private finished = false;

  constructor() {
    super('Match3Scene');
  }

  create(): void {
    this.score = 0;
    this.movesLeft = MAX_MOVES;
    this.movesUsed = 0;
    this.busy = false;
    this.finished = false;
    this.selected = null;
    this.startTime = Date.now();

    this.drawStarfield();
    // Панель поля.
    this.add
      .rectangle(240, OFFSET_Y + BOARD_PX / 2, BOARD_PX + 12, BOARD_PX + 12, 0x141a38, 0.85)
      .setStrokeStyle(2, 0x7c5cff, 0.5);
    this.add
      .text(240, OFFSET_Y + BOARD_PX + 22, 'Свайп или тап по соседней клетке — обменять тайлы', {
        fontSize: '13px',
        color: '#8b93b8',
      })
      .setOrigin(0.5, 0);

    this.board = new Board();
    this.tiles = [];
    for (let row = 0; row < BOARD_ROWS; row++) {
      this.tiles[row] = [];
      for (let col = 0; col < BOARD_COLS; col++) {
        this.tiles[row][col] = this.createTileView(this.board.grid[row][col], row, col, row);
      }
    }

    this.selectRing = this.add
      .rectangle(0, 0, TILE + 2, TILE + 2)
      .setStrokeStyle(3, 0xffffff, 0.95)
      .setFillStyle(0xffffff, 0)
      .setVisible(false)
      .setDepth(5);

    // Глобальный pointerup — для свайпов (отпускание может быть над другой клеткой).
    this.input.on('pointerup', this.onPointerUp, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointerup', this.onPointerUp, this);
    });

    this.registry.set('match3-score', 0);
    this.registry.set('match3-movesLeft', MAX_MOVES);
    this.registry.set('match3-movesUsed', 0);
    this.scene.launch('UIScene');
    this.emitUpdate();
  }

  // ---------- Отрисовка ----------

  private drawStarfield(): void {
    for (let i = 0; i < 70; i++) {
      this.add
        .circle(Phaser.Math.Between(0, 480), Phaser.Math.Between(0, 640), Phaser.Math.Between(1, 2), 0xffffff, Math.random() * 0.6 + 0.3)
        .setDepth(-1);
    }
  }

  private cellCenter(row: number, col: number): { x: number; y: number } {
    return { x: OFFSET_X + col * TILE + TILE / 2, y: OFFSET_Y + row * TILE + TILE / 2 };
  }

  private createTileView(type: number, row: number, col: number, spawnRow: number): TileView {
    const def = tileDef(type);
    const pos = this.cellCenter(spawnRow, col);
    const bg = this.add.rectangle(0, 0, TILE - 4, TILE - 4, def.dark).setStrokeStyle(2, def.color, 0.55);
    const emoji = this.add.text(0, 0, def.emoji, { fontSize: '26px' }).setOrigin(0.5);
    const container = this.add.container(pos.x, pos.y, [bg, emoji]);
    container.setSize(TILE, TILE);
    container.setInteractive(
      new Phaser.Geom.Rectangle(-TILE / 2, -TILE / 2, TILE, TILE),
      Phaser.Geom.Rectangle.Contains,
    );
    const view: TileView = { container, bg, type, row, col };
    container.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.onTileDown(view, pointer));
    return view;
  }

  private destroyTileView(view: TileView): void {
    view.container.destroy();
  }

  // ---------- Ввод: тап / клик-клик / свайп ----------

  private onTileDown(view: TileView, pointer: Phaser.Input.Pointer): void {
    if (this.busy || this.finished) return;
    this.dragStart = { view, x: pointer.x, y: pointer.y };
    if (this.selected && !sameCell(this.selected, { row: view.row, col: view.col })) {
      if (areAdjacent(this.selected, { row: view.row, col: view.col })) {
        const from = this.selected;
        this.clearSelection();
        void this.trySwap(from, { row: view.row, col: view.col });
        return;
      }
    }
    this.selectCell({ row: view.row, col: view.col });
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    const drag = this.dragStart;
    this.dragStart = null;
    if (!drag || this.busy || this.finished) return;
    const dx = pointer.x - drag.x;
    const dy = pointer.y - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; // это был тап, не свайп
    const from = { row: drag.view.row, col: drag.view.col };
    const to =
      Math.abs(dx) > Math.abs(dy)
        ? { row: from.row, col: from.col + (dx > 0 ? 1 : -1) }
        : { row: from.row + (dy > 0 ? 1 : -1), col: from.col };
    if (to.row < 0 || to.row >= BOARD_ROWS || to.col < 0 || to.col >= BOARD_COLS) return;
    this.clearSelection();
    void this.trySwap(from, to);
  }

  private selectCell(cell: Cell): void {
    this.selected = cell;
    const pos = this.cellCenter(cell.row, cell.col);
    this.selectRing.setPosition(pos.x, pos.y).setVisible(true);
  }

  private clearSelection(): void {
    this.selected = null;
    this.selectRing.setVisible(false);
  }

  // ---------- Ход и каскады ----------

  private async trySwap(aCell: Cell, bCell: Cell): Promise<void> {
    if (this.busy || this.finished || this.movesLeft <= 0) return;
    if (!areAdjacent(aCell, bCell)) return;
    const a = this.tiles[aCell.row][aCell.col];
    const b = this.tiles[bCell.row][bCell.col];
    if (!a || !b) return;
    this.busy = true;
    this.clearSelection();

    this.board.swap(aCell, bCell);
    this.swapViews(aCell, bCell);
    await this.animateSwap(a, b);

    if (findMatches(this.board.grid).length === 0) {
      // Совпадения нет — обмен откатывается, ход не тратится.
      this.board.swap(aCell, bCell);
      this.swapViews(aCell, bCell);
      await this.animateSwap(a, b);
      this.busy = false;
      return;
    }

    this.movesUsed++;
    this.movesLeft--;
    hapticImpact('medium');
    this.emitUpdate();
    await this.resolveCascades();
    this.busy = false;
    if (this.movesLeft <= 0) this.finish();
  }

  /** Убирает совпадения, роняет тайлы и повторяет, пока есть каскады. */
  private async resolveCascades(): Promise<void> {
    let cascadeIndex = 0;
    let moveScoreAdded = 0;
    while (cascadeIndex <= 12) {
      const groups = findMatches(this.board.grid);
      if (groups.length === 0) break;

      // Очки каскада — с капом за ход (античит сервера).
      const raw = scoreForGroups(groups, cascadeIndex);
      const add = Math.min(raw, MAX_SCORE_PER_MOVE - moveScoreAdded);
      if (add > 0) {
        this.score += add;
        this.showFloatingScore(groups, add);
      }
      moveScoreAdded += add;
      this.emitUpdate();
      hapticImpact('light');

      // Убираем совпадающие тайлы (дубли одной клетки — один раз).
      const seen = new Set<string>();
      const removed: TileView[] = [];
      for (const group of groups) {
        for (const cell of group.cells) {
          const key = `${cell.row}:${cell.col}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const view = this.tiles[cell.row][cell.col];
          if (view) {
            removed.push(view);
            this.tiles[cell.row][cell.col] = null;
            this.board.grid[cell.row][cell.col] = -1;
          }
        }
      }
      await Promise.all(
        removed.map(
          (view) =>
            new Promise<void>((resolve) => {
              this.tweens.add({
                targets: view.container,
                scaleX: 0,
                scaleY: 0,
                alpha: 0,
                duration: 180,
                ease: 'Quad.easeIn',
                onComplete: () => {
                  this.destroyTileView(view);
                  resolve();
                },
              });
            }),
        ),
      );

      // Падение: старые тайлы вниз, новые — сверху поля.
      const oldTiles = this.tiles.map((row) => [...row]);
      const moves = this.board.collapse();
      const newTiles: (TileView | null)[][] = oldTiles.map((row) => [...row]);
      const falling: TileView[] = [];
      for (const move of moves) {
        if (move.isNew) {
          const view = this.createTileView(move.type, move.toRow, move.col, move.fromRow);
          newTiles[move.toRow][move.col] = view;
          falling.push(view);
        } else {
          const view = oldTiles[move.fromRow][move.col];
          if (!view) continue;
          view.row = move.toRow;
          view.col = move.col;
          newTiles[move.toRow][move.col] = view;
          newTiles[move.fromRow][move.col] = null;
          falling.push(view);
        }
      }
      this.tiles = newTiles;
      await Promise.all(
        falling.map((view) => {
          const pos = this.cellCenter(view.row, view.col);
          return this.tweenTo(view, pos.x, pos.y, 220);
        }),
      );
      cascadeIndex++;
    }
    if (!this.board.hasPossibleMove()) {
      this.reshuffleBoard();
    }
  }

  /** Нет возможных ходов — перетасовываем поле (среди новых тоже есть ход). */
  private reshuffleBoard(): void {
    for (const row of this.tiles) {
      for (const view of row) {
        if (view) this.destroyTileView(view);
      }
    }
    this.board.regenerate();
    this.tiles = [];
    for (let row = 0; row < BOARD_ROWS; row++) {
      this.tiles[row] = [];
      for (let col = 0; col < BOARD_COLS; col++) {
        this.tiles[row][col] = this.createTileView(this.board.grid[row][col], row, col, row);
      }
    }
    const note = this.add
      .text(240, OFFSET_Y + BOARD_PX / 2, 'Нет ходов — поле перетасовано 🔀', {
        fontSize: '16px',
        color: '#f5c542',
        backgroundColor: '#0b1026',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(10);
    this.tweens.add({ targets: note, alpha: 0, duration: 1200, delay: 600, onComplete: () => note.destroy() });
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.busy = true;
    hapticNotification('success');
    const durationMs = Date.now() - this.startTime;
    this.game.events.emit('match3:gameover', {
      score: this.score,
      moves: this.movesUsed,
      durationMs,
    } satisfies Match3GameOver);
  }

  // ---------- Вспомогательное ----------

  private swapViews(aCell: Cell, bCell: Cell): void {
    const a = this.tiles[aCell.row][aCell.col];
    const b = this.tiles[bCell.row][bCell.col];
    this.tiles[aCell.row][aCell.col] = b;
    this.tiles[bCell.row][bCell.col] = a;
    if (a) {
      a.row = bCell.row;
      a.col = bCell.col;
    }
    if (b) {
      b.row = aCell.row;
      b.col = aCell.col;
    }
  }

  private animateSwap(a: TileView, b: TileView): Promise<void> {
    const ax = a.container.x;
    const ay = a.container.y;
    const bx = b.container.x;
    const by = b.container.y;
    return Promise.all([this.tweenTo(a, bx, by, 160), this.tweenTo(b, ax, ay, 160)]).then(() => undefined);
  }

  private tweenTo(view: TileView, x: number, y: number, duration: number): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({
        targets: view.container,
        x,
        y,
        duration,
        ease: 'Quad.easeOut',
        onComplete: () => resolve(),
      });
    });
  }

  private showFloatingScore(
    groups: ReturnType<typeof findMatches>,
    points: number,
  ): void {
    if (groups.length === 0) return;
    const first = groups[0].cells[0];
    const pos = this.cellCenter(first.row, first.col);
    const text = this.add
      .text(pos.x, pos.y, `+${points}`, {
        fontSize: '20px',
        color: '#f5c542',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(10);
    this.tweens.add({
      targets: text,
      y: pos.y - 30,
      alpha: 0,
      duration: 700,
      onComplete: () => text.destroy(),
    });
  }

  private emitUpdate(): void {
    this.registry.set('match3-score', this.score);
    this.registry.set('match3-movesLeft', this.movesLeft);
    this.registry.set('match3-movesUsed', this.movesUsed);
    this.game.events.emit('match3:update', {
      score: this.score,
      movesLeft: this.movesLeft,
      movesUsed: this.movesUsed,
    } satisfies Match3Update);
  }
}
