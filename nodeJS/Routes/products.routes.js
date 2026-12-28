import {
  authenticationToken,
  cartItem,
  createProduct,
  deleteCart,
  deleteProduct,
  fetchProducts,
  getCartItems,
  Login,
  productById,
  Register,
  updateCart,
  updateProduct,
} from "../Controller/products.controller.js";

const admin = (req, res, next) =>
  req.user.admin === true ? next() : res.sendStatus(403);
export function routes(server) {
  server.post("/api/products", authenticationToken, admin, createProduct);
  server.get("/api/allProducts", fetchProducts);
  server.get("/api/:id", authenticationToken, productById);
  server.get("/cart/allItems", authenticationToken, getCartItems);
  server.put("/api/:id", authenticationToken, admin, updateProduct);
  server.delete("/api/:id", authenticationToken, admin, deleteProduct);
  server.post("/cart", authenticationToken, cartItem);
  server.put("/cart/:id", authenticationToken, updateCart);
  server.delete("/cart/:id", authenticationToken, deleteCart);
  server.post("/register", Register);
  server.post("/login", Login);
}
