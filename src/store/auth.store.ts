import { create } from 'zustand';

export type UserRole = "ADMIN" | "LEADER" | "MEMBER";

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

type AuthState = {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set: (arg0: { token: any; user: any; }) => void) => ({
  token: null,
  user: null,

  setAuth: (token: any, user: any) => {
    set({
      token,
      user,
    });
  },

  logout: () => {
    set({
      token: null,
      user: null,
    });
  },
}));