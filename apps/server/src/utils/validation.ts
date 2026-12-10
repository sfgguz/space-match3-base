// Проверка результата матча: сервер — источник правды, очки клиента
// не принимаются на веру. Проверяем диапазоны, очки/ход и время игры.
// Награды всё равно пересчитываются на сервере (progressService).
import { MATCH_LIMITS } from '../config/constants.js';

export interface MatchResultInput {
  levelId: number;
  score: number;
  moves: number;
  durationMs: number;
  // Клиент может прислать свои подсчёты, но они только сверяются с потолком.
  resourcesEarned?: { energy?: number; metal?: number; crystal?: number };
}

export function validateMatchResult(input: unknown): { ok: true; value: MatchResultInput } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') return { ok: false, errors: ['match result must be an object'] };
  const v = input as Record<string, unknown>;
  const num = (key: string): number => (typeof v[key] === 'number' && Number.isFinite(v[key]) ? (v[key] as number) : NaN);
  const levelId = num('levelId');
  const score = num('score');
  const moves = num('moves');
  const durationMs = num('durationMs');

  if (!Number.isInteger(levelId) || levelId < MATCH_LIMITS.minLevelId || levelId > MATCH_LIMITS.maxLevelId) errors.push('levelId out of range');
  if (!Number.isInteger(score) || score < 0 || score > MATCH_LIMITS.maxScore) errors.push('score out of range');
  if (!Number.isInteger(moves) || moves < MATCH_LIMITS.minMoves || moves > MATCH_LIMITS.maxMoves) errors.push('moves out of range');
  if (!Number.isInteger(durationMs) || durationMs < MATCH_LIMITS.minDurationMs || durationMs > MATCH_LIMITS.maxDurationMs) errors.push('durationMs out of range');
  if (Number.isInteger(score) && Number.isInteger(moves) && moves > 0 && score / moves > MATCH_LIMITS.maxScorePerMove) errors.push('score per move too high');

  const res = v.resourcesEarned;
  if (res !== undefined) {
    if (!res || typeof res !== 'object') errors.push('resourcesEarned must be an object');
    else for (const [k, val] of Object.entries(res as Record<string, unknown>)) {
      if (typeof val !== 'number' || val < 0 || val > MATCH_LIMITS.maxResourcePerMatch) errors.push(`resourcesEarned.${k} out of range`);
    }
  }
  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      levelId,
      score,
      moves,
      durationMs,
      resourcesEarned: (res ?? {}) as MatchResultInput['resourcesEarned'],
    },
  };
}

// Простая проверка целочисленных полей прогресса при сохранении.
export function validateSaveProgress(input: unknown): { ok: true; value: { energy: number; metal: number; crystal: number } } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') return { ok: false, errors: ['body must be an object'] };
  const v = input as Record<string, unknown>;
  for (const key of ['energy', 'metal', 'crystal'] as const) {
    const n = v[key];
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 1_000_000) errors.push(`${key} out of range`);
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { energy: v.energy as number, metal: v.metal as number, crystal: v.crystal as number } };
}
