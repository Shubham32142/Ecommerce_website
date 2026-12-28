import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { once } from "node:events";
import process from "node:process";
import express from "express";
import mongoose from "mongoose";
import { getIds, priceCart, payments, signatureValid } from "./checkout.js";
import { catalog } from "./catalog.js";
import Product from "./Model/products.model.js";

const line = { id: catalog[0]._id, quantity: 2, price: 0.01 };
test("rejects malformed IDs, duplicate lines and invalid quantities", () => {
  for (const input of [
    null,
    [],
    [null],
    [line, line],
    [{ ...line, id: {} }],
    ...[0, -1, 1.5, 100, "2"].map((quantity) => [{ ...line, quantity }]),
  ])
    assert.equal(getIds(input), null);
  assert.deepEqual(getIds([line]), [line.id]);
});
test("uses database prices in cents", () => {
  assert.equal(priceCart([line], catalog)[0].cents, 18900);
  assert.throws(() => priceCart([line], []));
});
function sign(body, time = Math.floor(Date.now() / 1000)) {
  return (
    "t=" +
    time +
    ",v1=" +
    createHmac("sha256", "test")
      .update(time + "." + body)
      .digest("hex")
  );
}
test("webhook rejects stale, modified or missing signatures", () => {
  assert.ok(signatureValid("ok", sign("ok"), "test"));
  for (const header of ["", sign("bad"), sign("ok", 1)])
    assert.ok(!signatureValid("ok", header, "test"));
});
test(
  "hosted checkout and duplicate delivery with local MongoDB and mocked Stripe",
  { skip: !process.env.TEST_MONGODB_URI },
  async (t) => {
    const dbName = "shoppy_test_" + randomUUID().replaceAll("-", "");
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName });
    t.after(async () => {
      if (mongoose.connection.name === dbName)
        await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    });
    await Product.create(catalog[0]);
    const app = express();
    payments(app, {
      STORE_URL: "http://localhost",
      STRIPE_SECRET_KEY: "test",
      STRIPE_WEBHOOK_SECRET: "test",
      MONGODB_URI: process.env.TEST_MONGODB_URI,
    });
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => server.close());
    const base = "http://127.0.0.1:" + server.address().port + "/api/";
    const request = globalThis.fetch;
    let order;
    t.mock.method(globalThis, "fetch", async (url, { body }) => {
      assert.equal(url, "https://api.stripe.com/v1/checkout/sessions");
      assert.equal(body.get("line_items[0][price_data][unit_amount]"), "18900");
      order = body.get("metadata[storeOrder]");
      return {
        ok: true,
        json: async () => ({
          id: "cs_fake",
          url: "https://checkout.stripe.com/",
        }),
      };
    });
    const post = (path, body, signature = "") =>
      request(base + path, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "stripe-signature": signature,
        },
        body,
      });
    assert.equal(
      (await post("checkout", JSON.stringify({ items: [line] }))).status,
      200,
    );
    const status = async () =>
      (await (await request(base + "orders/cs_fake")).json()).status;
    assert.equal(await status(), "pending");
    const body = JSON.stringify({
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_fake",
          currency: "usd",
          payment_status: "paid",
          amount_total: 37800,
          metadata: { storeOrder: order },
        },
      },
    });
    assert.equal((await post("webhook", body)).status, 400);
    const wrong = body.replace("37800", "1");
    assert.equal((await post("webhook", wrong, sign(wrong))).status, 409);
    assert.equal(await status(), "pending");
    for (let i = 0; i < 2; i++)
      assert.equal((await post("webhook", body, sign(body))).status, 200);
    assert.equal(await status(), "paid");
  },
);
