// Подсчёт очков за матч (только клиентское отображение; награду за матч
// всё равно пересчитывает сервер из итоговых очков).
// Правила v1: 3 в ряд = 100, 4 = 250, 5+ = 500, каждый следующий каскад x1.5.
// Кап нужен, чтобы заведомо пройти античит сервера: максимум 5 000 очков
// за ход и 100 000 за матч при лимите 25 ходов (25 x 3 500 = 87 500).
import type { MatchGroup } from './Matcher';

export const SCORE_3 = 100;
export const SCORE_4 = 250;
export const SCORE_5 = 500;
/** Потолок очков за один ход игрока (античит: лимит сервера 5 000/ход). */
export const MAX_SCORE_PER_MOVE = 3500;

export function scoreForMatch(length: number, cascadeIndex: number): number {
  const base = length >= 5 ? SCORE_5 : length === 4 ? SCORE_4 : SCORE_3;
  return Math.round(base * Math.pow(1.5, cascadeIndex));
}

export function scoreForGroups(groups: MatchGroup[], cascadeIndex: number): number {
  return groups.reduce((sum, g) => sum + scoreForMatch(g.cells.length, cascadeIndex), 0);
}

/** Очки за ход с учётом капа (сырые очки хода -> засчитанные). */
export function capMoveScore(rawMoveScore: number): number {
  return Math.min(rawMoveScore, MAX_SCORE_PER_MOVE);
}
