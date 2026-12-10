// UI-стор (Zustand): текущий экран, модалки, тосты.
// Данные игры здесь не хранятся — только состояние интерфейса.
import { create } from 'zustand';
import type { Screen } from './useGameStore';

interface Toast {
  id: number;
  message: string;
}

interface UiState {
  screen: Screen;
  shopOpen: boolean;
  toasts: Toast[];
  setScreen: (screen: Screen) => void;
  openShop: () => void;
  closeShop: () => void;
  showToast: (message: string) => void;
  dismissToast: (id: number) => void;
}

let toastId = 0;

export const useUiStore = create<UiState>()((set) => ({
  screen: 'base',
  shopOpen: false,
  toasts: [],

  setScreen: (screen) => set({ screen }),
  openShop: () => set({ shopOpen: true }),
  closeShop: () => set({ shopOpen: false }),

  showToast: (message) => {
    const id = ++toastId;
    set((state) => ({ toasts: [...state.toasts, { id, message }] }));
    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },
  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
