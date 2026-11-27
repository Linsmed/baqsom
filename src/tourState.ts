import { create } from 'zustand';

// Not persisted: the guided tour restarts on reload.
export const useTour = create<{ step: number | null; start: () => void; set: (n: number | null) => void }>((set) => ({
  step: null, start: () => set({ step: 0 }), set: (n) => set({ step: n }),
}));
