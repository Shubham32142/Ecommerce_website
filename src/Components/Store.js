import { configureStore } from "@reduxjs/toolkit";
import cart from "./cartSlice";
export const store = configureStore({ reducer: { cart } });
store.subscribe(() => {
  try {
    localStorage.setItem("shoppy-v1", JSON.stringify(store.getState().cart));
  } catch {
    /* storage unavailable */
  }
});
