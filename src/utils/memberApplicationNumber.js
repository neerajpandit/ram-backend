import crypto from "crypto";
import mongoose from "mongoose";
import { State, District } from "../models/multiSchema.Model.js";
import { ApiError } from "./ApiError.js";
import {
  isoStateCodeToShort,
  validateDistrictCodeFormat,
} from "./geoCodes.js";

export const MEMBERSHIP_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
];

export const APPLICATION_NUMBER_MAX_RETRIES = 10;

export const validateMemberPinForApplication = (pinCode) => {
  const normalized = String(pinCode || "").trim();
  if (!/^[1-9]\d{5}$/.test(normalized)) {
    throw new ApiError(
      400,
      "A valid six-digit PIN code is required to issue an application number."
    );
  }
  return normalized;
};

const isDuplicateApplicationNoError = (error) =>
  error?.code === 11000 &&
  (error?.keyPattern?.applicationNo === 1 ||
    String(error?.message || "").includes("applicationNo"));

export const buildMemberApplicationNumber = ({
  stateIsoCode,
  districtCode,
  pinCode,
}) => {
  const statePart = isoStateCodeToShort(stateIsoCode);
  const districtPart = validateDistrictCodeFormat(districtCode);
  const pin = validateMemberPinForApplication(pinCode);
  const suffix = crypto.randomInt(100000, 1000000);
  return `RAM-${statePart}-${districtPart}-${pin}-${suffix}`;
};

export const assertValidMembershipStatus = (status) => {
  const normalized = String(status || "").trim().toUpperCase();
  if (!MEMBERSHIP_STATUSES.includes(normalized)) {
    throw new ApiError(400, "Invalid membership status.");
  }
  return normalized;
};

export const resolveMemberGeoForApplication = async (member, session = null) => {
  if (!member.state || !mongoose.isValidObjectId(member.state)) {
    throw new ApiError(400, "Member state is required to issue an application number.");
  }
  if (!member.district || !mongoose.isValidObjectId(member.district)) {
    throw new ApiError(400, "Member district is required to issue an application number.");
  }

  const stateQuery = State.findById(member.state);
  const districtQuery = District.findById(member.district);
  if (session) {
    stateQuery.session(session);
    districtQuery.session(session);
  }

  const [stateDoc, districtDoc] = await Promise.all([stateQuery, districtQuery]);

  if (!stateDoc) throw new ApiError(404, "Member state record not found.");
  if (!districtDoc) throw new ApiError(404, "Member district record not found.");

  if (String(districtDoc.state) !== String(stateDoc._id)) {
    throw new ApiError(400, "Member district does not belong to the selected state.");
  }
  if (!districtDoc.code) {
    throw new ApiError(400, "District code is missing. Complete district code setup before approval.");
  }
  validateDistrictCodeFormat(districtDoc.code);

  return { stateDoc, districtDoc };
};

export const issueMemberApplicationNumber = async (
  member,
  { session = null, approvedBy = null } = {}
) => {
  const existing = String(member.applicationNo || "").trim();
  if (existing) return existing;

  if (!member.pinCode) {
    throw new ApiError(400, "Member PIN code is required to issue an application number.");
  }

  const { stateDoc, districtDoc } = await resolveMemberGeoForApplication(
    member,
    session
  );
  const pin = validateMemberPinForApplication(member.pinCode);

  for (let attempt = 0; attempt < APPLICATION_NUMBER_MAX_RETRIES; attempt++) {
    member.applicationNo = buildMemberApplicationNumber({
      stateIsoCode: stateDoc.code,
      districtCode: districtDoc.code,
      pinCode: pin,
    });

    if (approvedBy && mongoose.isValidObjectId(approvedBy)) {
      if (!member.approvedBy) member.approvedBy = approvedBy;
      if (!member.approvedAt) member.approvedAt = new Date();
    }

    try {
      await member.save({ session });
      return member.applicationNo;
    } catch (error) {
      member.applicationNo = undefined;
      if (isDuplicateApplicationNoError(error)) continue;
      throw error;
    }
  }

  throw new ApiError(
    503,
    "Unable to generate a unique member application number. Please try again."
  );
};