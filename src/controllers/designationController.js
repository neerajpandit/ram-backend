
import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiError} from "../utils/ApiError.js";
import {ApiResponse} from "../utils/ApiResponse.js";

import Designation from "../models/designations.Model.js";

// CREATE DESIGNATION
export const createDesignation = asyncHandler(async (req, res) => {
  const {
    name,
    nameHi,
    code,
    level,
    maxMembers,
    tenureMonths,
    description,
    displayOrder,
  } = req.body;

  // 1. Check Super Admin permission
  if (req.user.role !== 0) {
    throw new ApiError(
      403,
      "Only Super Admin can create designations"
    );
  }

  // 2. Normalize designation code
  const designationCode = code.trim().toUpperCase();

  // 3. Check duplicate designation code
  const existingDesignation = await Designation.findOne({
    code: designationCode,
  });

  if (existingDesignation) {
    throw new ApiError(
      409,
      "Designation already exists with this code"
    );
  }

  // 4. Create designation
  const designation = await Designation.create({
    name: name.trim(),
    nameHi: nameHi?.trim() || null,
    code: designationCode,
    level,
    maxMembers,
    tenureMonths,
    description: description?.trim() || null,
    displayOrder: displayOrder ?? 0,
    isActive: true,
    createdBy: req.user._id,
  });

  // 5. Send response
  return ApiResponse(
    res,
    201,
    "Designation created successfully",
    designation
  );
});

// --------------------------------------------------
// GET ALL DESIGNATIONS
// --------------------------------------------------

export const getAllDesignations = asyncHandler(async (req, res) => {
  const {
    search,
    level,
    isActive,
    page = 1,
    limit = 10,
    sortBy = "displayOrder",
    sortOrder = "asc",
  } = req.query;

  // 1. Pagination validation
  const currentPage = Math.max(1, Number(page));
  const pageLimit = Math.min(100, Math.max(1, Number(limit)));

  if (
    !Number.isInteger(currentPage) ||
    !Number.isInteger(pageLimit)
  ) {
    throw new ApiError(400, "Invalid pagination values");
  }

  // 2. Build filter
  const filter = {};

  if (level) {
    const allowedLevels = [
      "NATIONAL",
      "STATE",
      "DISTRICT",
      "NAGAR_NIKAY",
      "BLOCK",
      "GRAM_PANCHAYAT",
      "TEHSIL",
    ];

    if (!allowedLevels.includes(level.toUpperCase())) {
      throw new ApiError(400, "Invalid designation level");
    }

    filter.level = level.toUpperCase();
  }

  if (isActive !== undefined) {
    if (!["true", "false"].includes(isActive)) {
      throw new ApiError(400, "isActive must be true or false");
    }

    filter.isActive = isActive === "true";
  }

  // 3. Search by English name, Hindi name or code
  if (search?.trim()) {
    const escapedSearch = search.trim().replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    filter.$or = [
      { name: { $regex: escapedSearch, $options: "i" } },
      { nameHi: { $regex: escapedSearch, $options: "i" } },
      { code: { $regex: escapedSearch, $options: "i" } },
    ];
  }

  // 4. Sorting
  const allowedSortFields = [
    "name",
    "code",
    "level",
    "displayOrder",
    "createdAt",
  ];

  if (!allowedSortFields.includes(sortBy)) {
    throw new ApiError(400, "Invalid sort field");
  }

  if (!["asc", "desc"].includes(sortOrder)) {
    throw new ApiError(400, "Invalid sort order");
  }

  const sort = {
    [sortBy]: sortOrder === "asc" ? 1 : -1,
    _id: 1,
  };

  // 5. Fetch data
  const skip = (currentPage - 1) * pageLimit;

  const [designations, totalDesignations] = await Promise.all([
    Designation.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(pageLimit)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .lean(),

    Designation.countDocuments(filter),
  ]);

  // 6. Pagination details
  const totalPages = Math.ceil(totalDesignations / pageLimit);

  return ApiResponse(
    res,
    200,
    "Designations fetched successfully",
    {
      designations,
      pagination: {
        totalRecords: totalDesignations,
        currentPage,
        pageLimit,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPrevPage: currentPage > 1,
      },
    }
  );
});

// --------------------------------------------------
// GET DESIGNATIONS BY LEVEL
// --------------------------------------------------

export const getDesignationsByLevel = asyncHandler(
  async (req, res) => {
    const { level } = req.params;

    const allowedLevels = [
      "NATIONAL",
      "STATE",
      "DISTRICT",
      "NAGAR_NIKAY",
      "BLOCK",
      "GRAM_PANCHAYAT",
      "TEHSIL",
    ];

    const normalizedLevel = level.toUpperCase();

    if (!allowedLevels.includes(normalizedLevel)) {
      throw new ApiError(400, "Invalid designation level");
    }

    // Fetch active designations for selected level
    const designations = await Designation.find({
      level: normalizedLevel,
      isActive: true,
    })
      .sort({ displayOrder: 1, name: 1 })
      .select(
        "name nameHi code level maxMembers tenureMonths description displayOrder"
      )
      .lean();

    if (!designations.length) {
      throw new ApiError(
        404,
        `No active designations found for ${normalizedLevel} level`
      );
    }

    return ApiResponse(
      res,
      200,
      `${normalizedLevel} designations fetched successfully`,
      designations
    );
  }
);


export const updateDesignation = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const {
    name,
    nameHi,
    code,
    level,
    maxMembers,
    tenureMonths,
    description,
    displayOrder,
    isActive,
  } = req.body;

  // Only Super Admin can update designations
  if (req.user.role !== 0) {
    throw new ApiError(403, "You are not authorized to update designation");
  }

  // Find designation
  const designation = await Designation.findById(id);

  if (!designation) {
    throw new ApiError(404, "Designation not found");
  }

  // Prepare update data
  const updateData = {};

  if (name !== undefined) updateData.name = name.trim();

  if (nameHi !== undefined) {
    updateData.nameHi = nameHi?.trim() || null;
  }

  if (code !== undefined) {
    const designationCode = code.trim().toUpperCase();

    const existingDesignation = await Designation.findOne({
      code: designationCode,
      _id: { $ne: id },
    });

    if (existingDesignation) {
      throw new ApiError(409, "Designation code already exists");
    }

    updateData.code = designationCode;
  }

  if (level !== undefined) {
    updateData.level = level;
  }

  if (maxMembers !== undefined) {
    updateData.maxMembers = maxMembers;
  }

  if (tenureMonths !== undefined) {
    updateData.tenureMonths = tenureMonths;
  }

  if (description !== undefined) {
    updateData.description = description;
  }

  if (displayOrder !== undefined) {
    updateData.displayOrder = displayOrder;
  }

  if (isActive !== undefined) {
    updateData.isActive = isActive;
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(400, "Please provide at least one field to update");
  }

  updateData.updatedBy = req.user._id;

  const updatedDesignation = await Designation.findByIdAndUpdate(
    id,
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!updatedDesignation) {
    throw new ApiError(404, "Designation not found");
  }

  return ApiResponse(
    res,
    200,
    "Designation updated successfully",
    updatedDesignation
  );
});