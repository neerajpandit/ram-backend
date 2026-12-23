
import mongoose from "mongoose";
import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiError} from "../utils/ApiError.js";
import {ApiResponse} from "../utils/ApiResponse.js";

import {Member} from "../models/member.Model.js";
import Designation from "../models/designations.Model.js";
import {State} from "../models/multiSchema.Model.js";
import {District} from "../models/multiSchema.Model.js";
import PositionApplication from "../models/positionApplication.Model.js";

const POSITION_LEVELS = [
  "NATIONAL",
  "STATE",
  "DISTRICT",
  "NAGAR_NIKAY",
  "BLOCK",
  "GRAM_PANCHAYAT",
  "TEHSIL",
];

export const applyForPosition = asyncHandler(async (req, res) => {
  const userId = req.user?._id;

  if (!userId) {
    throw new ApiError(401, "Authentication required");
  }

  const {
    designation,
    level,
    location = {},
    applicationReason,
    experience = "",
    declarationAccepted,
  } = req.body;

  // -----------------------------------------
  // 1. BASIC VALIDATION
  // -----------------------------------------

  if (!mongoose.isValidObjectId(designation)) {
    throw new ApiError(400, "Invalid designation ID");
  }

  if (!POSITION_LEVELS.includes(level)) {
    throw new ApiError(400, "Invalid organizational level");
  }

  if (
    typeof applicationReason !== "string" ||
    applicationReason.trim().length < 20
  ) {
    throw new ApiError(
      400,
      "Application reason must contain at least 20 characters"
    );
  }

  if (applicationReason.trim().length > 2000) {
    throw new ApiError(
      400,
      "Application reason cannot exceed 2000 characters"
    );
  }

  if (typeof experience !== "string" || experience.length > 2000) {
    throw new ApiError(400, "Invalid experience details");
  }

  if (declarationAccepted !== true) {
    throw new ApiError(
      400,
      "Please accept the applicant declaration"
    );
  }

  // -----------------------------------------
  // 2. FIND LOGGED-IN MEMBER
  // -----------------------------------------

  const member = await Member.findOne({
    userAuth: userId,
  }).select("_id membershipStatus");

  if (!member) {
    throw new ApiError(
      404,
      "Member profile not found. Please complete your member profile."
    );
  }

  // -----------------------------------------
  // 3. CHECK DESIGNATION
  // -----------------------------------------

  const designationExists = await Designation.findById(designation);

  if (!designationExists) {
    throw new ApiError(404, "Designation not found");
  }

  // -----------------------------------------
  // 4. VALIDATE LOCATION
  // -----------------------------------------

  const normalizedLocation = {
    state: null,
    district: null,
    localUnitName: null,
    localUnitCode: null,
  };

  if (level !== "NATIONAL") {
    if (!mongoose.isValidObjectId(location.state)) {
      throw new ApiError(400, "Valid state is required");
    }

    const stateExists = await State.exists({
      _id: location.state,
    });

    if (!stateExists) {
      throw new ApiError(404, "State not found");
    }

    normalizedLocation.state = location.state;
  }

  if (
    [
      "DISTRICT",
      "NAGAR_NIKAY",
      "BLOCK",
      "GRAM_PANCHAYAT",
      "TEHSIL",
    ].includes(level)
  ) {
    if (!mongoose.isValidObjectId(location.district)) {
      throw new ApiError(400, "Valid district is required");
    }

    const districtExists = await District.findOne({
      _id: location.district,
      state: location.state,
    }).select("_id");

    if (!districtExists) {
      throw new ApiError(
        400,
        "District does not belong to the selected state"
      );
    }

    normalizedLocation.district = location.district;
  }

  if (
    [
      "NAGAR_NIKAY",
      "BLOCK",
      "GRAM_PANCHAYAT",
      "TEHSIL",
    ].includes(level)
  ) {
    if (
      typeof location.localUnitName !== "string" ||
      !location.localUnitName.trim()
    ) {
      throw new ApiError(400, "Local unit name is required");
    }

    normalizedLocation.localUnitName =
      location.localUnitName.trim();

    normalizedLocation.localUnitCode =
      typeof location.localUnitCode === "string"
        ? location.localUnitCode.trim() || null
        : null;
  }

  // -----------------------------------------
  // 5. PREVENT DUPLICATE ACTIVE APPLICATION
  // -----------------------------------------

  const duplicateApplication = await PositionApplication.findOne({
    member: member._id,
    designation,
    level,
    "location.state": normalizedLocation.state,
    "location.district": normalizedLocation.district,
    "location.localUnitName": normalizedLocation.localUnitName,
    status: {
      $in: ["PENDING", "UNDER_REVIEW"],
    },
  });

  if (duplicateApplication) {
    throw new ApiError(
      409,
      "You already have an active application for this designation and location"
    );
  }

  // -----------------------------------------
  // 6. CREATE APPLICATION
  // -----------------------------------------

  const application = await PositionApplication.create({
    member: member._id,
    designation,
    level,
    location: normalizedLocation,
    applicationReason: applicationReason.trim(),
    experience: experience.trim(),

    // Documents can be added through a separate
    // authenticated upload endpoint.
    documents: [],

    declarationAccepted: true,
    declarationAcceptedAt: new Date(),

    // Always controlled by backend
    status: "PENDING",
  });

  // -----------------------------------------
  // 7. RESPONSE
  // -----------------------------------------

  const result = await PositionApplication.findById(application._id)
    .populate("designation")
    .populate("member", "fullName applicationNo")
    .lean();

  return ApiResponse(
    res,
    201,
    "Your position application has been submitted successfully",
    result
  );
});


// ======================================================
// GET MY POSITION APPLICATIONS
// GET /api/v1/position-applications/my-applications
// ======================================================

export const getMyPositionApplications1 = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId ) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login again.",
      });
    }

    const member = await Member.findOne({
      userAuth: userId,
    }).select("_id");

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Member profile not found.",
      });
    }

    const postApplication = await PositionApplication.findOne({member:member._id}).populate("member designation");

    return res.status(200).json({
      success: true,
      message: "Your position applications fetched successfully.",
      data: {
        postApplication,
        
      },
    });
  } catch (error) {
    console.error("Get my position applications error:", error.message, error.stack);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your position applications.",
    });
  }
};

export const getMyPositionApplications = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login again.",
      });
    }

    // Find logged-in member
    const member = await Member.findOne({
      userAuth: userId,
    }).select("_id");

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Member profile not found.",
      });
    }

    // Pagination
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const skip = (page - 1) * limit;

    const filter = {
      member: member._id,
    };

    // Fetch applications and total count
    const [applications, total] = await Promise.all([
      PositionApplication.find(filter)
        .populate({
          path: "member",
          select: "fullName phoneNumber applicationNo",
        })
        .populate({
          path: "designation",
          select: "name nameHi code level maxMembers tenureMonths",
        })
        .populate({
          path: "location.state",
          select: "nameEn nameHi",
        })
        .populate({
          path: "location.district",
          select: "nameEn nameHi",
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      PositionApplication.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Your position applications fetched successfully.",
      data: {
        applications,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error(
      "Get my position applications error:",
      error.message,
      error.stack
    );

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your position applications.",
    });
  }
};


// ======================================================
// GET SINGLE POSITION APPLICATION
// GET /api/v1/position-applications/:applicationId
// ======================================================

export const getPositionApplicationById = async (req, res) => {
  try {
    const userId = req.user?._id;
    const { applicationId } = req.params;

    if (!userId || !isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login again.",
      });
    }

    if (!isValidObjectId(applicationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
    }

    const member = await Member.findOne({
      userAuth: userId,
    }).select("_id");

    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Member profile not found.",
      });
    }

    // Member can access only their own application.
    const application = await populateApplication(
      PositionApplication.findOne({
        _id: applicationId,
        member: member._id,
      })
    ).lean();

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Position application not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Position application fetched successfully.",
      data: {
        application,
      },
    });
  } catch (error) {
    console.error("Get position application error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch position application.",
    });
  }
};