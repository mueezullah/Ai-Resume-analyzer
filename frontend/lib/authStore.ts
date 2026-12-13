import { create } from "zustand";
import * as api from "./api";
import { ApiError } from "./api";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  checkAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  checkAuth: async () => {
    set({ isLoading: true, error: null });
    try {
      const { user } = await api.me();
      set({ user, isAuthenticated: true, isLoading: false, error: null });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
        });
        return;
      }
      const message =
        err instanceof Error ? err.message : "Failed to verify session";
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: message,
      });
    }
  },

  login: async (email, password) => {
    set({ error: null });
    const { user } = await api.login(email, password);
    set({ user, isAuthenticated: true, isLoading: false, error: null });
  },

  register: async (email, password) => {
    set({ error: null });
    const { user } = await api.register(email, password);
    set({ user, isAuthenticated: true, isLoading: false, error: null });
  },

  logout: async () => {
    try {
      await api.logout();
    } finally {
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  },

  clearError: () => set({ error: null }),
}));
