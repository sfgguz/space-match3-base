// Leaderboard API: глобальный топ и моё место (без сброса, Шаг 2).
import { apiGet } from './client';
import type { LeaderboardEntry, LeaderboardResponse } from '../types';

export function fetchLeaderboard(limit = 100): Promise<LeaderboardResponse> {
  return apiGet<LeaderboardResponse>(`/leaderboard?limit=${limit}`);
}

export function fetchMyRank(): Promise<LeaderboardEntry> {
  return apiGet<LeaderboardEntry>('/leaderboard/me');
}
