import { create } from 'zustand';

interface AuthState {
  user: { name: string; role: string } | null;
  setUser: (user: { name: string; role: string } | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: { name: 'Kasir Pak Darto', role: 'admin' },
  setUser: (user) => set({ user }),
}));
