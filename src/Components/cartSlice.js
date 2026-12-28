import { createSlice } from "@reduxjs/toolkit";
function read() {
  try {
    return JSON.parse(localStorage.getItem("shoppy-v1")) || {};
  } catch {
    return {};
  }
}
const { items = [], saved = [] } = read();
const slice = createSlice({
  name: "cart",
  initialState: { items, saved },
  reducers: {
    change(state, { payload: { id, by } }) {
      const line = state.items.find((i) => i.id === id);
      if (!line) {
        if (by === 1) state.items.push({ id, quantity: 1 });
        return;
      }
      line.quantity = Math.min(99, line.quantity + by);
      if (line.quantity <= 0)
        state.items = state.items.filter((i) => i.id !== id);
    },
    clearCart(state) {
      state.items = [];
    },
    toggle(state, { payload: id }) {
      state.saved = state.saved.includes(id)
        ? state.saved.filter((i) => i !== id)
        : [...state.saved, id];
    },
  },
});
export const { change, clearCart, toggle } = slice.actions;
export default slice.reducer;
