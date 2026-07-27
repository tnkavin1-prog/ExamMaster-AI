import { create } from "zustand";

interface UIState {
  /** Mobile sidebar drawer visibility. */
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebar: (open: boolean) => void;

  /** Desktop sidebar collapsed (rail) state. */
  sidebarCollapsed: boolean;
  toggleCollapsed: () => void;

  /** ⌘K command palette visibility. */
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  toggleCommand: () => void;
}

/** Global UI state: sidebar (mobile drawer + desktop rail) and command palette. */
export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebar: (open) => set({ sidebarOpen: open }),

  sidebarCollapsed: false,
  toggleCollapsed: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  commandOpen: false,
  setCommandOpen: (open) => set({ commandOpen: open }),
  toggleCommand: () => set((s) => ({ commandOpen: !s.commandOpen })),
}));
