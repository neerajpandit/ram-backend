import mongoose from "mongoose";
import { State, District, Constituency, PollingStation } from "../models/multiSchema.Model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  normalizeIsoStateCode,
  validateDistrictCodeFormat,
} from "../utils/geoCodes.js";

export const createState = asyncHandler(async (req, res) => {
  const { nameEn, nameHi, name, code, type = "STATE", isActive = true } =
    req.body;

  const resolvedNameEn = String(nameEn || name || "").trim();
  const resolvedNameHi = String(nameHi || resolvedNameEn).trim();
  const normalizedCode = normalizeIsoStateCode(code);

  if (!resolvedNameEn) throw new ApiError(400, "State name (nameEn) is required");
  if (!["STATE", "UT"].includes(type)) {
    throw new ApiError(400, "State type must be STATE or UT");
  }

  const exists = await State.findOne({
    $or: [{ code: normalizedCode }, { nameEn: resolvedNameEn }],
  });
  if (exists) {
    throw new ApiError(409, "State with this code or English name already exists");
  }

  const state = await State.create({
    nameEn: resolvedNameEn,
    nameHi: resolvedNameHi,
    code: normalizedCode,
    type,
    isActive: Boolean(isActive),
  });

  return res.status(201).json(new ApiResponse(201, state, "State created successfully"));
});

export const getStates = asyncHandler(async (req, res) => {
  const states = await State.find().sort({ nameEn: 1 });
  return ApiResponse(res, 200, "States fetched", states);
});

export const updateState = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { nameEn, nameHi, code, type, isActive } = req.body;

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid state ID");

  const state = await State.findById(id);
  if (!state) throw new ApiError(404, "State not found");

  if (nameEn !== undefined) state.nameEn = String(nameEn).trim();
  if (nameHi !== undefined) state.nameHi = String(nameHi).trim();
  if (code !== undefined) state.code = normalizeIsoStateCode(code);
  if (type !== undefined) {
    if (!["STATE", "UT"].includes(type)) {
      throw new ApiError(400, "State type must be STATE or UT");
    }
    state.type = type;
  }
  if (isActive !== undefined) state.isActive = Boolean(isActive);

  try {
    await state.save();
  } catch (error) {
    if (error.code === 11000) throw new ApiError(409, "State code or name already exists");
    throw error;
  }

  return ApiResponse(res, 200, "State updated successfully", state);
});

export const createDistrict = asyncHandler(async (req, res) => {
  const { nameEn, nameHi, name, code, state, isActive = true } = req.body;

  const resolvedNameEn = String(nameEn || name || "").trim();
  const resolvedNameHi = String(nameHi || resolvedNameEn).trim();

  if (!resolvedNameEn) throw new ApiError(400, "District name (nameEn) is required");
  if (!mongoose.isValidObjectId(state)) {
    throw new ApiError(400, "Valid state reference is required");
  }

  const stateDoc = await State.findById(state);
  if (!stateDoc) throw new ApiError(404, "Selected state not found");

  const normalizedCode = validateDistrictCodeFormat(code);

  const district = await District.create({
    nameEn: resolvedNameEn,
    nameHi: resolvedNameHi,
    code: normalizedCode,
    state: stateDoc._id,
    isActive: Boolean(isActive),
  });

  return res.status(201).json(new ApiResponse(201, district, "District created"));
});

export const getDistricts = asyncHandler(async (req, res) => {
  const { state } = req.query;
  const filter = {};
  if (state) {
    if (!mongoose.isValidObjectId(state)) throw new ApiError(400, "Invalid state filter");
    filter.state = state;
  }

  const districts = await District.find(filter).populate("state").sort({ nameEn: 1 });
  return ApiResponse(res, 200, "Districts fetched", districts);
});

export const updateDistrict = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { nameEn, nameHi, code, state, isActive } = req.body;

  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid district ID");

  const district = await District.findById(id);
  if (!district) throw new ApiError(404, "District not found");

  if (nameEn !== undefined) district.nameEn = String(nameEn).trim();
  if (nameHi !== undefined) district.nameHi = String(nameHi).trim();
  if (state !== undefined) {
    if (!mongoose.isValidObjectId(state)) throw new ApiError(400, "Invalid state reference");
    const stateDoc = await State.findById(state);
    if (!stateDoc) throw new ApiError(404, "Selected state not found");
    district.state = stateDoc._id;
  }
  if (code !== undefined) district.code = validateDistrictCodeFormat(code);
  if (isActive !== undefined) district.isActive = Boolean(isActive);

  try {
    await district.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "District code must be unique within the selected state");
    }
    throw error;
  }

  return ApiResponse(res, 200, "District updated successfully", district);
});

export const createConstituency = asyncHandler(async (req, res) => {
  const { name, district } = req.body;
  const constituency = await Constituency.create({ name, district });
  return res.status(201).json(new ApiResponse(201, constituency, "Constituency created"));
});

export const getConstituencies = asyncHandler(async (req, res) => {
  const { district } = req.query;
  const filter = {};
  if (district) filter.district = district;
  const data = await Constituency.find(filter).populate("district");
  return res.status(200).json(new ApiResponse(200, data, "Constituencies fetched"));
});

export const createPollingStation = asyncHandler(async (req, res) => {
  const { name, constituency } = req.body;
  const pollingStation = await PollingStation.create({ name, constituency });
  return res.status(201).json(new ApiResponse(201, pollingStation, "Polling station created"));
});

export const getPollingStations = asyncHandler(async (req, res) => {
  const { constituency } = req.query;
  const filter = {};
  if (constituency) filter.constituency = constituency;
  const data = await PollingStation.find(filter).populate("constituency");
  return res.status(200).json(new ApiResponse(200, data, "Polling stations fetched"));
});