import mongoose from "mongoose";

//products Schema

const productsSchema = new mongoose.Schema({
  category: String,
  dummyId: { type: Number, unique: true, sparse: true },
  thumbnail: String,
  tile: Number,
  title: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  images: { type: [String], required: true },
  rating: { type: Number, required: true },
});

const productModel = mongoose.model("products", productsSchema);

export default productModel;

//Cart Schema
const cartSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, required: true },
  title: {
    type: String,
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  quantity: { type: Number, required: true },
});

export const Cart = mongoose.model("Cart", cartSchema);

const userSchema = new mongoose.Schema({
  admin: { type: Boolean, default: false },
  username: String,
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: { type: String, required: true },
});

export const User = mongoose.model("User", userSchema);
