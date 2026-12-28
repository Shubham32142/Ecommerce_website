import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { routes } from "./Routes/products.routes.js";
import Product from "./Model/products.model.js";
import { catalog } from "./catalog.js";
import { payments } from "./checkout.js";
const app = express();
const env = process.env;
payments(app, env);
app.use(express.json({ limit: "32kb" }));
if (env.MONGODB_URI) {
  if (!env.JWT_SECRET)
    throw new Error("Set JWT_SECRET before connecting MongoDB");
  await mongoose.connect(env.MONGODB_URI);
  if (env.SEED_CATALOG === "true" && !(await Product.exists({})))
    await Product.insertMany(catalog);
  routes(app);
} else {
  if (env.NODE_ENV === "production") throw new Error("MONGODB_URI required");
  app.get("/api/allProducts", (_, res) => res.json({ products: catalog }));
  console.log("Preview catalog. Database and checkout disabled.");
}
app.use("/api", (_, res) => res.sendStatus(404));
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
app.use(express.static(dist));
app.get("*", (_, res) => res.sendFile(dist + "index.html"));
app.listen(env.PORT || 4000, () =>
  console.log("Store running on port " + (env.PORT || 4000)),
);
