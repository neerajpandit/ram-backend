import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildMemberApplicationNumber,
  validateMemberPinForApplication,
  assertValidMembershipStatus,
} from "../../src/utils/memberApplicationNumber.js";
import { ApiError } from "../../src/utils/ApiError.js";

test("application number format RAM-STATE-DIST-PIN-SUFFIX", () => {
  const value = buildMemberApplicationNumber({
    stateIsoCode: "IN-UP",
    districtCode: "LKO",
    pinCode: "226001",
  });

  assert.match(
    value,
    /^RAM-UP-LKO-226001-[1-9]\d{5}$/
  );
});

test("PIN validation rejects invalid values", () => {
  assert.throws(() => validateMemberPinForApplication("012345"), ApiError);
  assert.throws(() => validateMemberPinForApplication("22600"), ApiError);
  assert.equal(validateMemberPinForApplication("226001"), "226001");
});

test("membership status validation", () => {
  assert.equal(assertValidMembershipStatus("approved"), "APPROVED");
  assert.throws(() => assertValidMembershipStatus("UNKNOWN"), ApiError);
});