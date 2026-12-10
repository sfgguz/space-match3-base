// Progress API: загрузка, сохранение, матч и апгрейд зданий.
// Цены и награды считает сервер — клиент только передаёт id/результат.
import { apiGet, apiPost } from './client';
import type {
  MatchResultInput,
  MatchResultResponse,
  PlayerProgress,
  ProgressResponse,
  Resources,
  UpgradeResponse,
} from '../types';

export function fetchProgress(): Promise<ProgressResponse> {
  return apiGet<ProgressResponse>('/progress');
}

export function saveProgress(resources: Resources): Promise<PlayerProgress> {
  return apiPost<PlayerProgress>('/progress/save', resources);
}

export function submitMatchResult(input: MatchResultInput): Promise<MatchResultResponse> {
  return apiPost<MatchResultResponse>('/progress/match-result', input);
}

export function upgradeBuilding(buildingId: string): Promise<UpgradeResponse> {
  return apiPost<UpgradeResponse>(`/progress/buildings/${buildingId}/upgrade`, {});
}
