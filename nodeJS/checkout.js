import { createHmac, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
import mongoose from "mongoose";
import express from "express";
import Product from "./Model/products.model.js";

const Order = mongoose.model(
  "Order",
  new mongoose.Schema(
    {
      items: [
        { productId: String, title: String, quantity: Number, cents: Number },
      ],
      amount: Number,
      session: String,
      status: { type: String, default: "pending" },
    },
    { timestamps: true },
  ),
);

export function getIds(items) {
  if (!Array.isArray(items) || !items.length || items.length > 50) return null;
  const ids = [];
  for (const item of items) {
    if (
      typeof item?.id !== "string" ||
      !/^[a-f0-9]{24}$/.test(item.id) ||
      ids.includes(item.id) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99
    )
      return null;
    ids.push(item.id);
  }
  return ids;
}
export function priceCart(items, products) {
  return items.map(({ id, quantity }) => {
    const product = products.find((p) => String(p._id) === id);
    const cents = Math.round(product?.price * 100);
    if (!Number.isSafeInteger(cents) || cents < 1)
      throw new Error("Unavailable");
    return { productId: id, quantity, title: product.title, cents };
  });
}
export function signatureValid(body, header, secret) {
  const parts = header.split(",");
  const timestamp = parts.find((s) => s.startsWith("t="))?.slice(2);
  if (
    !timestamp ||
    !/^\d+$/.test(timestamp) ||
    Math.abs(Date.now() / 1000 - Number(timestamp)) > 300
  )
    return false;
  const digest = createHmac("sha256", secret)
    .update(timestamp + ".")
    .update(body)
    .digest();
  return parts.some(
    (part) =>
      /^v1=[0-9a-f]{64}$/.test(part) &&
      timingSafeEqual(digest, Buffer.from(part.slice(3), "hex")),
  );
}
export function payments(app, env) {
  const {
    STRIPE_SECRET_KEY: key,
    STRIPE_WEBHOOK_SECRET: secret,
    STORE_URL: origin,
  } = env;
  const enabled = Boolean(key && secret && origin && env.MONGODB_URI);
  app.post(
    "/api/webhook",
    express.raw({ type: "application/json" }),
    async (req, res) => {
      if (!enabled) return res.sendStatus(503);
      if (
        !Buffer.isBuffer(req.body) ||
        !signatureValid(req.body, req.get("stripe-signature") || "", secret)
      )
        return res.sendStatus(400);
      try {
        const event = JSON.parse(req.body.toString());
        const s = event.data.object;
        if (
          [
            "checkout.session.completed",
            "checkout.session.async_payment_succeeded",
          ].includes(event.type) &&
          s.payment_status === "paid" &&
          s.currency === "usd" &&
          s.metadata?.storeOrder
        ) {
          const result = await Order.updateOne(
            {
              _id: s.metadata.storeOrder,
              session: s.id,
              amount: s.amount_total,
            },
            { $set: { status: "paid" } },
          );
          if (!result.matchedCount) return res.sendStatus(409);
        }
        res.sendStatus(200);
      } catch {
        return res.sendStatus(500);
      }
    },
  );
  app.post(
    "/api/checkout",
    express.json({ limit: "16kb" }),
    async (req, res) => {
      if (!enabled)
        return res
          .status(503)
          .json({ message: "Payments are unavailable. Your bag is saved." });
      const ids = getIds(req.body.items);
      if (!ids)
        return res
          .status(400)
          .json({ message: "Check the quantities in your bag." });
      try {
        const products = await Product.find({ _id: { $in: ids } }).lean();
        if (products.length !== ids.length)
          return res
            .status(409)
            .json({
              message: "A product is no longer available. Refresh your bag.",
            });
        const items = priceCart(req.body.items, products);
        const amount = items.reduce((sum, i) => sum + i.cents * i.quantity, 0);
        if (amount > 99999999)
          return res
            .status(400)
            .json({ message: "Order total exceeds the payment limit." });
        const order = await Order.create({ items, amount });
        const body = new URLSearchParams({
          mode: "payment",
          success_url: origin + "/checkout?session={CHECKOUT_SESSION_ID}",
          cancel_url: origin + "/cart?cancelled=1",
          "metadata[storeOrder]": String(order._id),
          "shipping_address_collection[allowed_countries][0]": "US",
          "shipping_address_collection[allowed_countries][1]": "IN",
        });
        items.forEach((item, index) => {
          const line = "line_items[" + index + "]";
          body.set(line + "[quantity]", item.quantity);
          body.set(line + "[price_data][currency]", "usd");
          body.set(line + "[price_data][unit_amount]", item.cents);
          body.set(line + "[price_data][product_data][name]", item.title);
        });
        const response = await fetch(
          "https://api.stripe.com/v1/checkout/sessions",
          {
            method: "POST",
            headers: {
              Authorization: "Bearer " + key,
              "Idempotency-Key": String(order._id),
            },
            body,
            signal: AbortSignal.timeout(15000),
          },
        );
        if (!response.ok) throw new Error("Stripe unavailable");
        const { url, id } = await response.json();
        order.session = id;
        await order.save();
        res.json({ url, id });
      } catch {
        res
          .status(502)
          .json({ message: "Could not start checkout. Please try again." });
      }
    },
  );
  app.get("/api/orders/:session", async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (!enabled || !/^cs_[a-zA-Z0-9_]+$/.test(req.params.session))
      return res.sendStatus(404);
    try {
      const order = await Order.findOne({ session: req.params.session }).select(
        "status",
      );
      if (!order) return res.sendStatus(404);
      res.json({ status: order.status });
    } catch {
      res.sendStatus(503);
    }
  });
}
