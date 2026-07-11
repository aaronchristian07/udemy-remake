import { create } from "zustand";
import type { User } from "../dto/userDto";
import { persist } from "zustand/middleware";

interface AuthState {
    user: User | null;
    setUser: (user: User) => void;
    accessToken: string | null;
    setAccessToken: (token: string | null) => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            setUser: (user) => set({ user }),
            accessToken: null,
            setAccessToken: (token) => set({ accessToken: token }),
        }),
        {
            name: 'auth-store',
            partialize: (state) => ({ user: state.user }),
        }
    )
)