import { create } from "zustand";

interface LoadingStore {
  isLoading: boolean;
  message: string | null;
  startLoading: (message?: string) => void;
  stopLoading: () => void;
}

export const useLoadingStore = create<LoadingStore>((set) => ({
  isLoading: false,
  message: null,
  startLoading: (message = "Loading...") => set({ isLoading: true, message }),
  stopLoading: () => set({ isLoading: false, message: null }),
}));
