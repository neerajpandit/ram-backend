import mongoose from "mongoose";
import dotenv from "dotenv";
import { Member } from "../models/member.Model.js";

dotenv.config();

const run = async () => {
  await mongoose.connect(`${process.env.MONGODB_URI}/${process.env.DB_NAME}`);

  const byStatus = await Member.aggregate([
    {
      $group: {
        _id: "$membershipStatus",
        count: { $sum: 1 },
      },
    },
  ]);

  console.log("Membership status counts:", byStatus);

  const ramesh = await Member.findOne({ phoneNumber: "8765456789" }).select(
    "fullName phoneNumber membershipStatus applicationNo approvedBy approvedAt state district pinCode"
  );

  if (ramesh) {
    console.log("\nRamesh record (8765456789):");
    console.log(ramesh.toObject());
  } else {
    console.log("\nNo member found with phone 8765456789.");
  }

  const pendingWithNo = await Member.find({
    membershipStatus: "PENDING",
    applicationNo: { $exists: true, $nin: [null, ""] },
  }).select("fullName phoneNumber applicationNo");

  console.log("\nPENDING with applicationNo:", pendingWithNo.length);
  pendingWithNo.forEach((m) =>
    console.log(`  ${m.fullName} ${m.phoneNumber} ${m.applicationNo}`)
  );

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});