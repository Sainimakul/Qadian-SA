import { createSlice } from "@reduxjs/toolkit";
import { tokenStorage } from "@/storage/tokenStorage";

const savedUser  = typeof window !== "undefined" ? tokenStorage.getUser() : null;
const savedToken = typeof window !== "undefined" ? tokenStorage.getToken() : null;

const initialState = {
  token: savedToken || null,
  isAuthenticated: Boolean(savedToken),
  user: savedUser || null,
  loading: false,
  error: null,
};

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.token = action.payload.token;
      state.user = action.payload.user;
      tokenStorage.setUser(action.payload.user);
    },
    loginFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    logout: (state) => {
      state.token = null;
      state.isAuthenticated = false;
      state.user = null;
      tokenStorage.setUser(null);
    },
    updateUser: (state, action) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
        tokenStorage.setUser(state.user);
      }
    },
  },
});

export const { loginStart, loginSuccess, loginFailure, logout, updateUser } =
  authSlice.actions;

export default authSlice.reducer;
