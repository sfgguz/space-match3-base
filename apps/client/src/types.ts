// Типы клиента. Зеркалят ответы бэкенда (Шаг 2, Prisma-схема).
// Сервер — источник правды: клиент эти типы только отображает.

export type BuildingType = 'Reactor' | 'Mine' | 'Lab' | 'Hangar';

export interface Resources {
  energy: number;
  metal: number;
  crystal: number;
}

export interface TelegramUserPublic {
  id: string;
  telegramId: number;
  username: string | null;
  firstName: string;
  lastName: string | null;
  photoUrl: string | null;
}

export interface PlayerProgress extends Resources {
  id: string;
  userId: string;
  level: number;
  xp: number;
  totalScore: number;
  lastPlayedAt: string | null;
}

export interface Building {
  id: string;
  userId: string;
  buildingType: BuildingType;
  level: number;
}

export interface ProgressResponse {
  userId: string;
  progress: PlayerProgress;
  buildings: Building[];
}

export interface AuthResponse {
  user: TelegramUserPublic;
  progress: PlayerProgress;
  buildings: Building[];
}

export interface MatchReward extends Resources {
  xp: number;
}

export interface MatchResultResponse {
  reward: MatchReward;
  progress: PlayerProgress;
  matchId: string;
}

export interface MatchResultInput {
  levelId: number;
  score: number;
  moves: number;
  durationMs: number;
}

export interface UpgradeResponse {
  building: Building;
  cost: Resources;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  telegramId: number;
  username: string | null;
  firstName: string;
  totalScore: number;
  level: number;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
}

/** Ошибка API в формате бэкенда: { error: { code, message } }. */
export class ApiClientError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
