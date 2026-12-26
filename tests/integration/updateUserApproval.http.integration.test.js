import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import connectDB from "../../src/database/dbConnection.js";
import { app } from "../../src/app.js";
import { userAuth } from "../../src/models/userAuth.Model.js";
import { Member } from "../../src/models/member.Model.js";
import { signJsonBody } from "../helpers/hmac.js";

const shouldRun = Boolean(
  process.env.MONGODB_URI &&
    process.env.DB_NAME &&
    process.env.ACCESS_TOKEN_SECRET
);

let server;
let baseUrl;

const request = (method, path, { body, headers = {} } = {}) =>
  new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const payload = body ? JSON.stringify(body) : undefined;

    const req = http.request(
      url,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          let json = null;
          try {
            json = data ? JSON.parse(data) : null;
          } catch {
            json = data;
          }
          resolve({ status: res.statusCode, body: json });
        });
      }
    );

    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });

before(async () => {
  if (!shouldRun) return;
  await connectDB();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState === 1) {
    await mongoose.disconnect();
  }
});

const randomPhone = () => `8${crypto.randomInt(100000000, 999999999)}`;

test(
  "HTTP: missing HMAC returns 400",
  { skip: !shouldRun },
  async () => {
    const res = await request(
      "PUT",
      "/api/v1/users/update-user/000000000000000000000000",
      { body: { membershipStatus: "APPROVED" } }
    );
    assert.equal(res.status, 400);
    assert.match(String(res.body?.message || ""), /Missing HMAC/i);
  }
);

test(
  "HTTP: invalid HMAC returns 403",
  { skip: !shouldRun },
  async () => {
    const body = { membershipStatus: "APPROVED" };
    const res = await request(
      "PUT",
      "/api/v1/users/update-user/000000000000000000000000",
      {
        body,
        headers: { "x-signature": "deadbeef".repeat(8) },
      }
    );
    assert.equal(res.status, 403);
  }
);

test(
  "HTTP: valid HMAC without JWT returns 401",
  { skip: !shouldRun },
  async () => {
    const body = { membershipStatus: "APPROVED" };
    const res = await request(
      "PUT",
      "/api/v1/users/update-user/000000000000000000000000",
      {
        body,
        headers: { "x-signature": signJsonBody(body) },
      }
    );
    assert.equal(res.status, 401);
  }
);

test(
  "HTTP: admin first approval issues application number",
  { skip: !shouldRun },
  async () => {
    const adminPhone = `7${crypto.randomInt(100000000, 999999999)}`;
    const [admin] = await userAuth.create([
      {
        fullName: "HTTP Test Admin",
        phoneNumber: adminPhone,
        password: "AdminTest123!",
        role: 0,
        accountStatus: "ACTIVE",
      },
    ]);

    const memberPhone = randomPhone();
    const [user] = await userAuth.create([
      {
        fullName: "HTTP Pending Member",
        phoneNumber: memberPhone,
        password: "MemberTest123!",
        role: 2,
        accountStatus: "ACTIVE",
      },
    ]);

    const upState = await mongoose.model("State").findOne({ code: "IN-UP" });
    const district = await mongoose
      .model("District")
      .findOne({ state: upState._id, code: { $exists: true, $ne: null } });

    const [member] = await Member.create([
      {
        userAuth: user._id,
        fullName: user.fullName,
        phoneNumber: memberPhone,
        pinCode: "226001",
        state: upState._id,
        district: district._id,
        membershipStatus: "PENDING",
      },
    ]);

    const token = jwt.sign(
      { _id: admin._id },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "1h" }
    );

    const body = { membershipStatus: "APPROVED" };
    const res = await request("PUT", `/api/v1/users/update-user/${user._id}`, {
      body,
      headers: {
        "x-signature": signJsonBody(body),
        Authorization: `Bearer ${token}`,
      },
    });

    assert.equal(res.status, 200);
    assert.ok(res.body?.data?.member?.applicationNo);
    assert.match(
      res.body.data.member.applicationNo,
      /^RAM-UP-[A-Z]{3}-226001-\d{6}$/
    );

    const body2 = { membershipStatus: "APPROVED" };
    const res2 = await request("PUT", `/api/v1/users/update-user/${user._id}`, {
      body: body2,
      headers: {
        "x-signature": signJsonBody(body2),
        Authorization: `Bearer ${token}`,
      },
    });
    assert.equal(res2.status, 200);
    assert.equal(
      res2.body.data.member.applicationNo,
      res.body.data.member.applicationNo
    );

    await Member.deleteOne({ _id: member._id });
    await userAuth.deleteOne({ _id: user._id });
    await userAuth.deleteOne({ _id: admin._id });
  }
);