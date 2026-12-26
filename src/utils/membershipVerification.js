import crypto from "crypto";
import { ApiError } from "./ApiError.js";

const TOKEN_BYTE_LENGTH = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const getEncryptionKey = () => {
  const secret =
    process.env.MEMBERSHIP_VERIFICATION_SECRET ||
    process.env.ACCESS_TOKEN_SECRET;

  if (!secret) {
    throw new Error("Membership verification secret is not configured");
  }

  return crypto.createHash("sha256").update(secret).digest();
};

export const hashVerificationToken = (rawToken) =>
  crypto.createHash("sha256").update(rawToken).digest("hex");

export const generateVerificationToken = () =>
  crypto.randomBytes(TOKEN_BYTE_LENGTH).toString("base64url");

export const isValidVerificationTokenFormat = (token) =>
  typeof token === "string" && TOKEN_PATTERN.test(token);

export const encryptVerificationToken = (rawToken) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(rawToken, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([iv, authTag, encrypted]).toString("base64url");
};

export const decryptVerificationToken = (encryptedToken) => {
  const buffer = Buffer.from(encryptedToken, "base64url");
  const iv = buffer.subarray(0, 12);
  const authTag = buffer.subarray(12, 28);
  const encrypted = buffer.subarray(28);

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    iv,
  );
  decipher.setAuthTag(authTag);

  return Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]).toString("utf8");
};

export const buildMembershipVerificationUrl = (rawToken) => {
  const base = (process.env.FRONTEND_BASE_URL || "").replace(/\/+$/, "");

  if (!base) {
    throw new Error("FRONTEND_BASE_URL is not configured");
  }

  return `${base}/verify-membership/${rawToken}`;
};

export const assertMembershipCardEligible = (member) => {
  const status = member?.membershipStatus;

  if (status === "APPROVED") {
    return;
  }

  const messages = {
    PENDING: "Membership card is not available until your application is approved.",
    REJECTED: "Membership card is not available for rejected applications.",
    SUSPENDED: "Membership card is not available while your membership is suspended.",
  };

  const message =
    messages[status] ||
    "Membership card is not available for your current membership status.";

  throw new ApiError(403, message);
};