import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isoStateCodeToShort,
  normalizeIsoStateCode,
  validateDistrictCodeFormat,
} from "../../src/utils/geoCodes.js";
import { ApiError } from "../../src/utils/ApiError.js";

test("isoStateCodeToShort converts IN-UP to UP", () => {
  assert.equal(isoStateCodeToShort("IN-UP"), "UP");
  assert.equal(isoStateCodeToShort("in-dl"), "DL");
});

test("invalid state codes throw ApiError", () => {
  assert.throws(() => isoStateCodeToShort("UP"), ApiError);
  assert.throws(() => normalizeIsoStateCode("XX-UP"), ApiError);
});

test("district codes must be three uppercase letters", () => {
  assert.equal(validateDistrictCodeFormat("lko"), "LKO");
  assert.throws(() => validateDistrictCodeFormat("LK"), ApiError);
  assert.throws(() => validateDistrictCodeFormat("LK12"), ApiError);
});