// Чистая логика поля Match-3 8x8: без Phaser, можно тестировать отдельно.
// Сетка — number[row][col], значение — тип тайла 0..5, -1 — пустая клетка.
import { findMatches } from './Matcher';

export const BOARD_COLS = 8;
export const BOARD_ROWS = 8;
export const TILE_TYPES = 6;
export const EMPTY = -1;

export interface Cell {
  row: number;
  col: number;
}

export interface CollapseMove {
  col: number;
  /** Строка, откуда тайл падает (отрицательная — новый тайл сверху поля). */
  fromRow: number;
  toRow: number;
  type: number;
  isNew: boolean;
}

export type Rng = () => number;

export function randomTile(rng: Rng = Math.random): number {
  return Math.floor(rng() * TILE_TYPES);
}

export function sameCell(a: Cell, b: Cell): boolean {
  return a.row === b.row && a.col === b.col;
}

export function areAdjacent(a: Cell, b: Cell): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export class Board {
  grid: number[][] = [];

  constructor(private rng: Rng = Math.random) {
    this.grid = this.createInitial();
  }

  /** Начальное поле: без готовых совпадений и хотя бы с одним возможным ходом. */
  private createInitial(): number[][] {
    for (let attempt = 0; attempt < 50; attempt++) {
      const grid: number[][] = [];
      for (let row = 0; row < BOARD_ROWS; row++) {
        grid[row] = [];
        for (let col = 0; col < BOARD_COLS; col++) {
          let type = randomTile(this.rng);
          // Не допускаем 3 в ряд уже при генерации.
          while (
            (col >= 2 && grid[row][col - 1] === type && grid[row][col - 2] === type) ||
            (row >= 2 && grid[row - 1][col] === type && grid[row - 2][col] === type)
          ) {
            type = randomTile(this.rng);
          }
          grid[row][col] = type;
        }
      }
      if (Board.hasPossibleMoveIn(grid)) return grid;
    }
    // Практически недостижимо, но поле всё равно должно быть валидным.
    return this.createInitialFallback();
  }

  private createInitialFallback(): number[][] {
    const grid: number[][] = [];
    for (let row = 0; row < BOARD_ROWS; row++) {
      grid[row] = [];
      for (let col = 0; col < BOARD_COLS; col++) {
        grid[row][col] = (row + col) % TILE_TYPES;
      }
    }
    return grid;
  }

  /** Полная перегенерация поля (когда не осталось возможных ходов). */
  regenerate(): void {
    this.grid = this.createInitial();
  }

  /** Обмен двух клеток местами (без проверки совпадений). */
  swap(a: Cell, b: Cell): void {
    const tmp = this.grid[a.row][a.col];
    this.grid[a.row][a.col] = this.grid[b.row][b.col];
    this.grid[b.row][b.col] = tmp;
  }

  /** Есть ли на текущем поле хотя бы один ход, дающий совпадение. */
  hasPossibleMove(): boolean {
    return Board.hasPossibleMoveIn(this.grid);
  }

  static hasPossibleMoveIn(grid: number[][]): boolean {
    for (let row = 0; row < BOARD_ROWS; row++) {
      for (let col = 0; col < BOARD_COLS; col++) {
        // Достаточно проверить обмен вправо и вниз — остальные симметричны.
        for (const [dr, dc] of [
          [0, 1],
          [1, 0],
        ] as const) {
          const nr = row + dr;
          const nc = col + dc;
          if (nr >= BOARD_ROWS || nc >= BOARD_COLS) continue;
          const tmp = grid[row][col];
          grid[row][col] = grid[nr][nc];
          grid[nr][nc] = tmp;
          const ok = findMatches(grid).length > 0;
          grid[nr][nc] = grid[row][col];
          grid[row][col] = tmp;
          if (ok) return true;
        }
      }
    }
    return false;
  }

  /**
   * Падение тайлов после удаления совпадений: пустые клетки (-1) закрываются
   * тайлами сверху, сверху досыпаются новые. Возвращает список движений,
   * чтобы сцена могла их анимировать.
   */
  collapse(): CollapseMove[] {
    const moves: CollapseMove[] = [];
    for (let col = 0; col < BOARD_COLS; col++) {
      let write = BOARD_ROWS - 1;
      for (let row = BOARD_ROWS - 1; row >= 0; row--) {
        if (this.grid[row][col] !== EMPTY) {
          if (write !== row) {
            this.grid[write][col] = this.grid[row][col];
            this.grid[row][col] = EMPTY;
            moves.push({ col, fromRow: row, toRow: write, type: this.grid[write][col], isNew: false });
          }
          write--;
        }
      }
      // Пустые клетки сверху заполняем новыми тайлами (падают извне поля).
      for (let row = write; row >= 0; row--) {
        const type = randomTile(this.rng);
        this.grid[row][col] = type;
        moves.push({ col, fromRow: row - (write + 1), toRow: row, type, isNew: true });
      }
    }
    return moves;
  }
}
