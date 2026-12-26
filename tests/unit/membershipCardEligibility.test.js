import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getMembershipCardMissingFields,
  isMemberAvatarFileAvailable,
} from "../../src/utils/membershipCardEligibility.js";
import { assertMembershipCardDownloadEligible } from "../../src/utils/membershipCardEligibility.js";
import { ApiError } from "../../src/utils/ApiError.js";

const completeMember = {
  membershipStatus: "APPROVED",
  fullName: "Test Member",
  phoneNumber: "7068985399",
  applicationNo: "RAM-UP-AMK-432567-948103",
  pinCode: "432567",
  state: "state-id",
  district: "district-id",
  avatar: "user-20261226.webp",
};

test("missing fields include profilePhoto when avatar absent", () => {
  const missing = getMembershipCardMissingFields({
    ...completeMember,
    avatar: null,
  });

  assert.ok(missing.includes("profilePhoto"));
});

test("download eligibility rejects missing profile photo", () => {
  assert.throws(
    () =>
      assertMembershipCardDownloadEligible({
        ...completeMember,
        avatar: "",
      }),
    (error) => {
      return (
        error instanceof ApiError &&
        error.statusCode === 403 &&
        error.errors.includes("profilePhoto")
      );
    },
  );
});

test("avatar availability helper rejects unsafe values", () => {
  assert.equal(isMemberAvatarFileAvailable("../secrets.txt"), false);
  assert.equal(isMemberAvatarFileAvailable(""), false);
});