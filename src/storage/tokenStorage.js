import { getCookie, setCookie, deleteCookie } from "cookies-next";

const TOKEN_KEY = "csa_auth_token";
const REFRESH_TOKEN_KEY = "csa_refresh_token";
const USER_KEY = "csa_auth_user";
const ACTIVE_CONSTITUENCY_KEY = "csa_active_constituency";

export const tokenStorage = {
  getUser: () => {
    if (typeof window === "undefined") return null;
    try {
      const u = localStorage.getItem(USER_KEY);
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },

  setUser: (user) => {
    if (typeof window === "undefined") return;
    if (!user) {
      localStorage.removeItem(USER_KEY);
    } else {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  },

  getToken: () => {
    if (typeof window === "undefined") return null;
    return getCookie(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
  },

  setToken: (token, maxAgeDays = 7) => {
    if (typeof window === "undefined") return;
    setCookie(TOKEN_KEY, token, {
      maxAge: 60 * 60 * 24 * maxAgeDays,
      path: "/",
      sameSite: "lax",
    });
    localStorage.setItem(TOKEN_KEY, token);
  },

  getRefreshToken: () => {
    if (typeof window === "undefined") return null;
    return getCookie(REFRESH_TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY);
  },

  setRefreshToken: (token) => {
    if (typeof window === "undefined") return;
    setCookie(REFRESH_TOKEN_KEY, token, {
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
      sameSite: "lax",
    });
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  },

  clearTokens: () => {
    if (typeof window === "undefined") return;
    deleteCookie(TOKEN_KEY, { path: "/" });
    deleteCookie(REFRESH_TOKEN_KEY, { path: "/" });
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },

  getActiveConstituency: () => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(ACTIVE_CONSTITUENCY_KEY) || "const_central_01";
  },

  setActiveConstituency: (id) => {
    if (typeof window === "undefined") return;
    localStorage.setItem(ACTIVE_CONSTITUENCY_KEY, id);
  },
};

export default tokenStorage;
