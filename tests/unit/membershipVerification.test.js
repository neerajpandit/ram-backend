import { test } from "node:test";
import assert from "node:assert/strict";

process.env.ACCESS_TOKEN_SECRET =
  process.env.ACCESS_TOKEN_SECRET || "test-membership-verification-secret";

const {
  generateVerificationToken,
  hashVerificationToken,
  isValidVerificationTokenFormat,
  encryptVerificationToken,
  decryptVerificationToken,
  buildMembershipVerificationUrl,
  assertMembershipCardEligible,
} = await import("../../src/utils/membershipVerification.js");

test("verification token format and hash stability", () => {
  const raw = generateVerificationToken();

  assert.ok(isValidVerificationTokenFormat(raw));
  assert.equal(hashVerificationToken(raw), hashVerificationToken(raw));
  assert.ok(!isValidVerificationTokenFormat("short"));
});

test("verification token encrypt/decrypt roundtrip", () => {
  const raw = generateVerificationToken();
  const enc = encryptVerificationToken(raw);
  const decrypted = decryptVerificationToken(enc);

  assert.equal(decrypted, raw);
});

test("verification URL uses FRONTEND_BASE_URL", () => {
  process.env.FRONTEND_BASE_URL = "https://example.org";

  const raw = generateVerificationToken();
  const url = buildMembershipVerificationUrl(raw);

  assert.equal(url, `https://example.org/verify-membership/${raw}`);
  assert.ok(!url.includes(raw.slice(0, 8) + "@"));
});

test("membership card eligibility allows only APPROVED", () => {
  assert.doesNotThrow(() =>
    assertMembershipCardEligible({ membershipStatus: "APPROVED" }),
  );

  for (const status of ["PENDING", "REJECTED", "SUSPENDED"]) {
    assert.throws(
      () => assertMembershipCardEligible({ membershipStatus: status }),
      (error) => error.statusCode === 403,
    );
  }
});