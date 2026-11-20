import { createSlice } from "@reduxjs/toolkit";

const userSlice = createSlice({
  name: "user",
  initialState: {
    userData: null,
    // true until the first /api/user/me request settles
    authLoading: true,
    loginOpen: false,
  },
  reducers: {
    setUserData: (state, action) => {
      state.userData = action.payload;
      state.authLoading = false;
    },
    setUsage: (state, action) => {
      if (state.userData) {
        state.userData.usage = { ...state.userData.usage, ...action.payload };
      }
    },
    openLogin: (state) => {
      state.loginOpen = true;
    },
    closeLogin: (state) => {
      state.loginOpen = false;
    },
  },
});

export const { setUserData, setUsage, openLogin, closeLogin } = userSlice.actions;
export default userSlice.reducer;
