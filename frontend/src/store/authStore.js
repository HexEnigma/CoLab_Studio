import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuthStore = create(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      user: null,

      login: (data) => {
        const access = data.access;
        let parsedUser = null;
        try {
          const payload = access.split('.')[1];
          // base64url -> base64
          const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
          const json = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
          }).join(''));
          parsedUser = JSON.parse(json);
        } catch (e) {
          parsedUser = data.user ?? null;
        }

        set({
          accessToken: access,
          refreshToken: data.refresh,
          isAuthenticated: true,
          user: data.user ?? parsedUser,
        });
      },

      logout: () =>
        set({
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          user: null,
        }),
    }),
    {
      name: "colab-auth-storage",
    }
  )
);
