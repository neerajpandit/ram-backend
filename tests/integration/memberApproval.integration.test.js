import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import crypto from "crypto";
import { Member } from "../../src/models/member.Model.js";
import { userAuth } from "../../src/models/userAuth.Model.js";
import { State, District } from "../../src/models/multiSchema.Model.js";
import { issueMemberApplicationNumber } from "../../src/utils/memberApplicationNumber.js";

const shouldRun = Boolean(process.env.MONGODB_URI && process.env.DB_NAME);

const randomPhone = () =>
  `9${crypto.randomInt(100000000, 999999999)}`;

before(async () => {
  if (!shouldRun) return;
  await mongoose.connect(`${process.env.MONGODB_URI}/${process.env.DB_NAME}`);
});

after(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.disconnect();
  }
});

test(
  "integration: issue number on approval geography",
  { skip: !shouldRun },
  async () => {
    const upState = await State.findOne({ code: "IN-UP" });
    assert.ok(upState, "IN-UP state required in database");

    const district = await District.findOne({
      state: upState._id,
      code: { $exists: true, $nin: [null, ""] },
    });
    assert.ok(district?.code, "At least one UP district with code required");

    const phone = randomPhone();
    const [user] = await userAuth.create([
      {
        fullName: "Integration Test Member",
        phoneNumber: phone,
        password: "TestPass123!",
        role: 2,
        accountStatus: "ACTIVE",
      },
    ]);

    const [member] = await Member.create([
      {
        userAuth: user._id,
        fullName: "Integration Test Member",
        phoneNumber: phone,
        pinCode: "226001",
        state: upState._id,
        district: district._id,
        membershipStatus: "PENDING",
      },
    ]);

    assert.equal(member.applicationNo, undefined);

    const adminId = new mongoose.Types.ObjectId();
    member.membershipStatus = "APPROVED";
    const issued = await issueMemberApplicationNumber(member, {
      approvedBy: adminId,
    });

    assert.match(issued, /^RAM-UP-[A-Z]{3}-226001-\d{6}$/);

    const second = await issueMemberApplicationNumber(member, {
      approvedBy: adminId,
    });
    assert.equal(second, issued);

    await Member.deleteOne({ _id: member._id });
    await userAuth.deleteOne({ _id: user._id });
  }
);