import { create } from 'zustand';

export type Page = 'dashboard' | 'chat' | 'agents' | 'workflows' | 'audit' | 'skillStore' | 'settings';

interface AppState {
  currentPage: Page;
  sidebarOpen: boolean;
  reasoningPanelOpen: boolean;
  commandPaletteOpen: boolean;
  setPage: (page: Page) => void;
  toggleSidebar: () => void;
  toggleReasoningPanel: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentPage: 'chat',
  sidebarOpen: true,
  reasoningPanelOpen: false,
  commandPaletteOpen: false,
  setPage: (page) => set({ currentPage: page }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  toggleReasoningPanel: () => set((state) => ({ reasoningPanelOpen: !state.reasoningPanelOpen })),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
}));
