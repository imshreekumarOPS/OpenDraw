import { create } from 'zustand';

interface ViewportState {
  x: number;
  y: number;
  scale: number;
  setViewport: (v: { x: number; y: number; scale: number }) => void;
  resetViewport: () => void;
}

export const useViewportStore = create<ViewportState>((set) => ({
  x: 0,
  y: 0,
  scale: 1,
  setViewport: (v) => set(v),
  resetViewport: () => set({ x: 0, y: 0, scale: 1 }),
}));
