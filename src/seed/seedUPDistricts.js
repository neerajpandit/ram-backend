import { District, State } from "../models/multiSchema.Model.js";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { UP_DISTRICT_SEED_ROWS } from "../data/upDistrictCodes.js";

dotenv.config();

const seedUPDistricts = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI missing in .env");
    }

    await mongoose.connect(`${process.env.MONGODB_URI}/${process.env.DB_NAME}`);
    console.log("MongoDB connected");

    const upState = await State.findOne({ code: "IN-UP" });
    if (!upState) {
      throw new Error("Uttar Pradesh not found. Run the state seeder first.");
    }

    const operations = UP_DISTRICT_SEED_ROWS.map(([nameEn, nameHi, code]) => ({
      updateOne: {
        filter: { nameEn },
        update: {
          $set: { nameEn, nameHi, code, state: upState._id, isActive: true },
        },
        upsert: true,
      },
    }));

    const result = await District.bulkWrite(operations);

    console.log("UP district seeding completed!");
    console.log("Total districts:", UP_DISTRICT_SEED_ROWS.length);
    console.log("Inserted:", result.upsertedCount);
    console.log("Updated:", result.modifiedCount);

    const missingCodes = await District.countDocuments({
      state: upState._id,
      $or: [{ code: null }, { code: "" }, { code: { $exists: false } }],
    });

    console.log("UP districts still missing code:", missingCodes);
  } catch (error) {
    console.error("District seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedUPDistricts();