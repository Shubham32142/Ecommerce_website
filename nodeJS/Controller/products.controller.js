import process from "node:process";
import productModel, { Cart, User } from "../Model/products.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
export async function createProduct(req, res) {
  const { title, images, description, price, rating } = req.body;
  const newProduct = new productModel({
    title: title,
    description: description,
    price: price,
    images: images,
    rating: rating,
  });
  try {
    const addProducts = await newProduct.save();
    res.status(201).send(addProducts);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}

export async function fetchProducts(req, res) {
  try {
    const products = await productModel
      .find()
      .select("title category description price rating thumbnail images tile")
      .sort({ _id: 1 })
      .lean();
    res.json({ products });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}
//update product
export async function updateProduct(req, res) {
  const { id } = req.params;
  const { title, description, rating, images, price } = req.body;
  if (!id) {
    return res.status(404).json({ message: "item not found" });
  }
  try {
    let updateProduct = await productModel.findByIdAndUpdate(
      id,
      {
        title,
        description,
        rating,
        images,
        price,
      },
      { new: true },
    );
    if (!updateProduct) {
      return res.status(404).json({ message: "Product not found" });
    }
    res
      .status(200)
      .json({ message: "Product updated successfully", updateProduct });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Something went wrong updating products", err });
  }
}
//find product by ID
export async function productById(req, res) {
  try {
    const id = await productModel.findById(req.params.id);
    if (!id) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.send(id);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}
//delete product
export async function deleteProduct(req, res) {
  const id = req.params.id;
  if (!id) {
    return res.status(404).json({ message: "Product Id not found" });
  }
  try {
    const product = await productModel.findById(id);
    if (!product) {
      return res.status(404).json({ message: "Item not found" });
    }
    let deleteCart = await productModel.findByIdAndDelete(id);
    if (!deleteCart) {
      return res.status(404).json({ message: "Item not found" });
    }
    res
      .status(200)
      .json({ message: "item deleted Successfully", title: product.title });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

//add new cart item
export async function cartItem(req, res) {
  const { productId, quantity } = req.body;
  if (
    typeof productId !== "string" ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 99
  )
    return res.sendStatus(400);
  try {
    const product = await productModel.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    let cartItem = await Cart.findOne({ owner: req.user.id, productId });
    if (cartItem) {
      if (cartItem.quantity + quantity > 99) return res.sendStatus(400);
      cartItem.quantity += quantity;
    } else {
      cartItem = new Cart({
        owner: req.user.id,
        productId,
        title: product.title,
        quantity,
      });
    }
    await cartItem.save();
    res.status(201).json({ message: "Product added to cart:", cartItem });
  } catch (err) {
    res.status(500).json({ message: "Error adding product to cart", err });
  }
}

//Get all the cart Items
export async function getCartItems(req, res) {
  try {
    const cartItems = await Cart.find({ owner: req.user.id });
    res.status(200).json(cartItems);
  } catch (err) {
    res.status(500).json({ message: "Error fetching cart items", err });
  }
}

//to update the cart
export async function updateCart(req, res) {
  const { id } = req.params;
  const { quantity } = req.body;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)
    return res.sendStatus(400);
  if (!id) {
    return res.status(404).json({ message: "Product Id not found" });
  }
  try {
    let updatedItem = await Cart.findOneAndUpdate(
      { _id: id, owner: req.user.id },
      {
        quantity,
      },
      { new: true },
    );
    if (!updatedItem) {
      return res.status(404).json({ message: "cart item not found" });
    }
    res.status(200).json({ message: "Cart updated successfully", updatedItem });
  } catch (err) {
    res.status(500).json({ message: "Error updating the cart", err });
  }
}
//to delete cart
export async function deleteCart(req, res) {
  const id = req.params.id;
  if (!id) {
    return res.status(404).json({ message: "Product Id not found" });
  }
  try {
    let deleteCart = await Cart.findOneAndDelete({
      _id: id,
      owner: req.user.id,
    });
    if (!deleteCart) {
      return res.status(404).json({ message: "Item not found" });
    }
    res.status(200).json({ message: "item deleted Successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

//JWT Authentication register

export async function Register(req, res) {
  const { username, email, password } = req.body;
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    password.length < 8
  )
    return res.sendStatus(400);
  try {
    const hashedPass = await bcrypt.hash(password, 10);
    const newUser = new User({
      username,
      email,
      password: hashedPass,
    });
    await newUser.save();
    res.status(201).json({ message: "User registerred successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error registering user", err });
  }
}

//Login

export async function Login(req, res) {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string")
    return res.sendStatus(400);
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Wrong credentials" });
    }
    const token = jwt.sign(
      { id: user._id, admin: user.admin === true },
      process.env.JWT_SECRET,
      {
        expiresIn: "30m",
      },
    );
    res.status(200).json(token);
  } catch (err) {
    res.status(500).json({ message: "Error logging in:", err });
  }
}

//authentication

export const authenticationToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.sendStatus(401);
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};
