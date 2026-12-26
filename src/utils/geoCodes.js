import { ApiError } from "./ApiError.js";

const ISO_STATE_CODE_PATTERN = /^IN-[A-Z]{2}$/;
const DISTRICT_CODE_PATTERN = /^[A-Z]{3}$/;

export const isoStateCodeToShort = (isoCode) => {
  const normalized = String(isoCode || "").trim().toUpperCase();
  if (!ISO_STATE_CODE_PATTERN.test(normalized)) {
    throw new ApiError(
      400,
      `Invalid state code "${isoCode}". Expected format IN-XX (for example IN-UP).`
    );
  }
  return normalized.slice(3);
};

export const normalizeIsoStateCode = (code) => {
  const normalized = String(code || "").trim().toUpperCase();
  if (!ISO_STATE_CODE_PATTERN.test(normalized)) {
    throw new ApiError(
      400,
      `Invalid state code "${code}". Expected format IN-XX (for example IN-UP).`
    );
  }
  return normalized;
};

export const validateDistrictCodeFormat = (code) => {
  const normalized = String(code || "").trim().toUpperCase();
  if (!DISTRICT_CODE_PATTERN.test(normalized)) {
    throw new ApiError(
      400,
      "District code must be exactly three uppercase English letters (for example LKO)."
    );
  }
  return normalized;
};