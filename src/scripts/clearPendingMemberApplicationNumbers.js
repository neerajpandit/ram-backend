import mongoose from "mongoose";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Member } from "../models/member.Model.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const execute = process.argv.includes("--execute");

const run = async () => {
  if (!process.env.MONGODB_URI || !process.env.DB_NAME) {
    throw new Error("MONGODB_URI and DB_NAME are required in .env");
  }

  await mongoose.connect(`${process.env.MONGODB_URI}/${process.env.DB_NAME}`);

  const pendingWithNumbers = await Member.find({
    membershipStatus: "PENDING",
    applicationNo: { $exists: true, $nin: [null, ""] },
  }).select("_id fullName phoneNumber applicationNo membershipStatus");

  const nullStatus = await Member.find({
    membershipStatus: null,
  }).countDocuments();

  console.log("PENDING members with applicationNo:", pendingWithNumbers.length);
  console.log("Members with null membershipStatus (unchanged):", nullStatus);

  for (const row of pendingWithNumbers) {
    console.log(
      `- ${row._id} | ${row.fullName} | ${row.phoneNumber} | ${row.applicationNo}`
    );
  }

  if (!execute) {
    console.log("\nDry run only. Pass --execute to clear applicationNo on these records.");
    await mongoose.disconnect();
    return;
  }

  if (pendingWithNumbers.length === 0) {
    console.log("Nothing to update.");
    await mongoose.disconnect();
    return;
  }

  const backupDir = path.resolve(__dirname, "../../backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const backupPath = path.join(
    backupDir,
    `pending-applicationNo-backup-${Date.now()}.json`
  );
  fs.writeFileSync(
    backupPath,
    JSON.stringify(
      {
        clearedAt: new Date().toISOString(),
        records: pendingWithNumbers.map((m) => ({
          _id: m._id,
          fullName: m.fullName,
          phoneNumber: m.phoneNumber,
          applicationNo: m.applicationNo,
        })),
      },
      null,
      2
    )
  );
  console.log("Backup written:", backupPath);

  const ids = pendingWithNumbers.map((m) => m._id);
  const result = await Member.updateMany(
    { _id: { $in: ids }, membershipStatus: "PENDING" },
    { $unset: { applicationNo: "" } }
  );

  console.log("Modified:", result.modifiedCount);
  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});