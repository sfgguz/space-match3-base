// Поиск совпадений 3+ в ряд по горизонтали и вертикали.
// Пересекающиеся группы (например, «уголок») возвращаются отдельно —
// очки за них суммируются, это нормально для v1.
import { BOARD_COLS, BOARD_ROWS, type Cell } from './Board';

export interface MatchGroup {
  type: number;
  cells: Cell[];
}

export function findMatches(grid: number[][]): MatchGroup[] {
  const groups: MatchGroup[] = [];

  // Горизонтали.
  for (let row = 0; row < BOARD_ROWS; row++) {
    let col = 0;
    while (col < BOARD_COLS) {
      const type = grid[row][col];
      if (type === -1) {
        col++;
        continue;
      }
      let end = col + 1;
      while (end < BOARD_COLS && grid[row][end] === type) end++;
      if (end - col >= 3) {
        const cells: Cell[] = [];
        for (let c = col; c < end; c++) cells.push({ row, col: c });
        groups.push({ type, cells });
      }
      col = end;
    }
  }

  // Вертикали.
  for (let col = 0; col < BOARD_COLS; col++) {
    let row = 0;
    while (row < BOARD_ROWS) {
      const type = grid[row][col];
      if (type === -1) {
        row++;
        continue;
      }
      let end = row + 1;
      while (end < BOARD_ROWS && grid[end][col] === type) end++;
      if (end - row >= 3) {
        const cells: Cell[] = [];
        for (let r = row; r < end; r++) cells.push({ row: r, col });
        groups.push({ type, cells });
      }
      row = end;
    }
  }

  return groups;
}
