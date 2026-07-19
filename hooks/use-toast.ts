import { create } from "zustand";

export type ToastType = "info" | "success" | "warning" | "error";

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastStore {
  toasts: Toast[];
  toast: (message: string, type?: ToastType, duration?: number) => void;
  removeToast: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  toast: (message, type = "info", duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9);
    set((state) => ({
      toasts: [...state.toasts, { id, message, type, duration }],
    }));
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

export const toast = {
  info: (msg: string, duration?: number) => useToastStore.getState().toast(msg, "info", duration),
  success: (msg: string, duration?: number) => useToastStore.getState().toast(msg, "success", duration),
  warning: (msg: string, duration?: number) => useToastStore.getState().toast(msg, "warning", duration),
  error: (msg: string, duration?: number) => useToastStore.getState().toast(msg, "error", duration),
};
