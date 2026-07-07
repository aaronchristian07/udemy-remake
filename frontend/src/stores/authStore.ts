import { create } from "zustand";
import type { User } from "../dto/authDto";

interface AuthState {
    user: User | null;
    setUser: (user: User) => void;
    accessToken: string | null;
    setAccessToken: (token: string | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    setUser: (user) => set({ user: user }),
    accessToken: null,
    setAccessToken: (token) => set({ accessToken: token }),
}))