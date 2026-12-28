import "dotenv/config";
import process from "node:process";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import { catalog } from "./catalog.js";
import Product from "./Model/products.model.js";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Set MONGODB_URI in nodeJS/.env before importing.");
const data = JSON.parse(
  await readFile(new URL("./data/products.json", import.meta.url), "utf8"),
);
if (!data.length || new Set(data.map((p) => p.dummyId)).size !== data.length)
  throw new Error("Missing or duplicate catalog IDs");
for (const item of data) await new Product(item).validate();

try {
  await mongoose.connect(uri);
  if (process.env.SEED_CATALOG === "true" && !(await Product.exists({})))
    await Product.insertMany(catalog);
  await Product.collection.createIndex(
    { dummyId: 1 },
    { unique: true, sparse: true },
  );
  // Recognize records inserted by the original title-only seeder without overwriting local edits.
  const legacy = await Product.find({
    dummyId: { $exists: false },
    tile: { $exists: false },
    title: { $in: data.map((p) => p.title) },
  }).lean();
  const claimed = new Set(await Product.distinct("dummyId"));
  const updates = [];
  for (const old of legacy) {
    const match = data.find(
      (p) =>
        p.title === old.title &&
        !claimed.has(p.dummyId) &&
        (old.images.includes(p.images[0]) ||
          data.filter((i) => i.title === p.title).length === 1),
    );
    if (!match) continue;
    claimed.add(match.dummyId);
    updates.push({
      updateOne: {
        filter: { _id: old._id, dummyId: { $exists: false } },
        update: {
          $set: {
            dummyId: match.dummyId,
            category: old.category || match.category,
            thumbnail: old.thumbnail || old.images[0] || match.thumbnail,
          },
        },
      },
    });
  }
  if (updates.length) await Product.bulkWrite(updates);
  const result = await Product.bulkWrite(
    data.map((item) => ({
      updateOne: {
        filter: { dummyId: item.dummyId },
        update: { $setOnInsert: item },
        upsert: true,
      },
    })),
  );
  console.log({
    inserted: result.upsertedCount,
    matchedLegacy: updates.length,
    sourceProducts: await Product.countDocuments({
      dummyId: { $in: data.map((p) => p.dummyId) },
    }),
    total: await Product.countDocuments(),
  });
} finally {
  await mongoose.disconnect();
}
