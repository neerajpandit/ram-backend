import mongoose from "mongoose";
import dotenv from "dotenv";
import { District } from "../models/multiSchema.Model.js";

dotenv.config();

const run = async () => {
  if (!process.env.MONGODB_URI || !process.env.DB_NAME) {
    throw new Error("MONGODB_URI and DB_NAME are required in .env");
  }

  await mongoose.connect(`${process.env.MONGODB_URI}/${process.env.DB_NAME}`);

  const duplicates = await District.aggregate([
    { $match: { code: { $exists: true, $nin: [null, ""] } } },
    {
      $group: {
        _id: { state: "$state", code: "$code" },
        count: { $sum: 1 },
        ids: { $push: "$_id" },
      },
    },
    { $match: { count: { $gt: 1 } } },
  ]);

  if (duplicates.length > 0) {
    console.error("Duplicate state+code pairs found. Resolve before indexing:");
    console.error(JSON.stringify(duplicates, null, 2));
    process.exitCode = 1;
    await mongoose.disconnect();
    return;
  }

  const missingCodes = await District.countDocuments({
    isActive: { $ne: false },
    $or: [{ code: null }, { code: "" }, { code: { $exists: false } }],
  });

  if (missingCodes > 0) {
    console.warn(
      `Warning: ${missingCodes} active districts still lack codes. Run seed scripts before enforcing strict validation in production.`
    );
  }

  await District.syncIndexes();
  console.log("District indexes synchronized (includes { state: 1, code: 1 } unique).");
  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});