import fs from "fs";
import path from "path";
import { UPLOAD_DIR } from "../config/constants.js";
import { ApiError } from "./ApiError.js";
import { assertMembershipCardEligible } from "./membershipVerification.js";

const resolveSafeAvatarPath = (filename) => {
  const safeName = path.basename(String(filename));
  const basePath = path.resolve(UPLOAD_DIR);
  const resolvedPath = path.resolve(basePath, safeName);

  if (!resolvedPath.startsWith(basePath + path.sep)) {
    return null;
  }

  return resolvedPath;
};

export const isMemberAvatarFileAvailable = (avatarFilename) => {
  if (!avatarFilename || typeof avatarFilename !== "string") {
    return false;
  }

  try {
    const filePath = resolveSafeAvatarPath(avatarFilename);
    return Boolean(filePath && fs.existsSync(filePath));
  } catch {
    return false;
  }
};

export const getMembershipCardMissingFields = (member) => {
  const missing = [];

  if (!member?.fullName?.trim()) {
    missing.push("fullName");
  }

  if (!member?.phoneNumber?.trim()) {
    missing.push("phoneNumber");
  }

  if (!member?.applicationNo?.trim()) {
    missing.push("applicationNo");
  }

  if (!member?.pinCode?.trim()) {
    missing.push("pinCode");
  }

  if (!member?.state) {
    missing.push("state");
  }

  if (!member?.district) {
    missing.push("district");
  }

  if (!member?.avatar?.trim() || !isMemberAvatarFileAvailable(member.avatar)) {
    missing.push("profilePhoto");
  }

  return missing;
};

export const assertMembershipCardDownloadEligible = (member) => {
  assertMembershipCardEligible(member);

  const missingFields = getMembershipCardMissingFields(member);

  if (missingFields.length === 0) {
    return;
  }

  const message = missingFields.includes("profilePhoto")
    ? "Please upload your profile photo to download your membership card."
    : "Complete your profile before downloading your membership card.";

  throw new ApiError(403, message, missingFields);
};