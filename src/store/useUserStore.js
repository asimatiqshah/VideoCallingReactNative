import { create } from "zustand";

export const useUserStore = create((set)=>({
    activeUsers: [],
    user: null,
    setUser: (user) => set({ user }),
    setOnlineUsers: (users) => set({ activeUsers: users })
}));