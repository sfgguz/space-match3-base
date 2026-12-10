// Главный стор игры (Zustand): пользователь, прогресс, здания.
// React — владелец данных; Phaser (Шаг 4) будет только отдавать сюда
// результат матча, а начисление делает сервер через submitMatchResult.
import { create } from 'zustand';
import { loginWithTelegram } from '../api/auth';
import { fetchProgress, submitMatchResult, upgradeBuilding } from '../api/progress';
import { ApiClientError } from '../types';
import type {
  Building,
  MatchResultInput,
  MatchResultResponse,
  PlayerProgress,
  TelegramUserPublic,
} from '../types';
import { useUiStore } from './useUiStore';

export type Screen = 'base' | 'play' | 'leaderboard';

interface GameState {
  user: TelegramUserPublic | null;
  progress: PlayerProgress | null;
  buildings: Building[];
  loading: boolean;
  error: string | null;
  /** Первичная загрузка: вход + прогресс. */
  bootstrap: () => Promise<void>;
  /** Перезагрузка прогресса с сервера (источник правды). */
  reloadProgress: () => Promise<void>;
  /** Тестовый матч (плейсхолдер до Phaser, Шаг 4). */
  submitTestMatch: (input: MatchResultInput) => Promise<MatchResultResponse | null>;
  /** Отправка результата реального матча Phaser (Шаг 4). */
  submitMatch: (input: MatchResultInput) => Promise<MatchResultResponse | null>;
  /** Апгрейд здания; после успеха — перезагрузка прогресса. */
  upgrade: (buildingId: string) => Promise<boolean>;
  clearError: () => void;
}

function toMessage(err: unknown): string {
  if (err instanceof ApiClientError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Неизвестная ошибка';
}

export const useGameStore = create<GameState>()((set, get) => ({
  user: null,
  progress: null,
  buildings: [],
  loading: false,
  error: null,

  bootstrap: async () => {
    set({ loading: true, error: null });
    try {
      const auth = await loginWithTelegram();
      set({ user: auth.user, progress: auth.progress, buildings: auth.buildings });
    } catch (err) {
      // Если /auth недоступен (бэкенд не запущен), пробуем хотя бы /progress:
      // при dev-фолбэке он тоже создаёт пользователя на сервере.
      try {
        const data = await fetchProgress();
        set({ progress: data.progress, buildings: data.buildings });
      } catch (err2) {
        set({ error: toMessage(err2 instanceof Error ? err2 : err) });
      }
    } finally {
      set({ loading: false });
    }
  },

  reloadProgress: async () => {
    try {
      const data = await fetchProgress();
      set({ progress: data.progress, buildings: data.buildings, error: null });
    } catch (err) {
      set({ error: toMessage(err) });
    }
  },

  submitMatch: async (input) => {
    try {
      const result = await submitMatchResult(input);
      set({ progress: result.progress });
      useUiStore
        .getState()
        .showToast(
          `Награда: +${result.reward.metal} металла, +${result.reward.energy} энергии, +${result.reward.crystal} кристаллов`,
        );
      return result;
    } catch (err) {
      const message = toMessage(err);
      set({ error: message });
      useUiStore.getState().showToast(message);
      return null;
    }
  },

  submitTestMatch: async (input) => get().submitMatch(input),

  upgrade: async (buildingId) => {
    const { progress } = get();
    if (!progress) return false;
    try {
      const result = await upgradeBuilding(buildingId);
      set((state) => ({
        buildings: state.buildings.map((b) => (b.id === buildingId ? result.building : b)),
        progress: {
          ...progress,
          energy: progress.energy - result.cost.energy,
          metal: progress.metal - result.cost.metal,
          crystal: progress.crystal - result.cost.crystal,
        },
      }));
      useUiStore.getState().showToast(`Здание улучшено до ${result.building.level} уровня!`);
      // Сверяемся с сервером: он — источник правды о ресурсах.
      await get().reloadProgress();
      return true;
    } catch (err) {
      const message = toMessage(err);
      set({ error: message });
      useUiStore.getState().showToast(message);
      return false;
    }
  },

  clearError: () => set({ error: null }),
}));
