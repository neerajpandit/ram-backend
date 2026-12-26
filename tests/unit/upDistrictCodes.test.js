import { test } from "node:test";
import assert from "node:assert/strict";
import { UP_DISTRICT_SEED_ROWS } from "../../src/data/upDistrictCodes.js";

const CODE_PATTERN = /^[A-Z]{3}$/;

test("UP district seed has 75 rows", () => {
  assert.equal(UP_DISTRICT_SEED_ROWS.length, 75);
});

test("UP district codes are unique and valid", () => {
  const codes = UP_DISTRICT_SEED_ROWS.map((row) => row[2]);
  const names = UP_DISTRICT_SEED_ROWS.map((row) => row[0]);

  assert.equal(new Set(codes).size, codes.length);
  assert.equal(new Set(names).size, names.length);

  for (const code of codes) {
    assert.match(code, CODE_PATTERN);
  }
});