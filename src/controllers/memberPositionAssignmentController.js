
import mongoose from "mongoose";

import MemberPositionAssignment from "../models/memberPositionAssignment.Model.js";
import {Member} from "../models/member.Model.js";
import Designation from "../models/designations.Model.js";
import {State} from "../models/multiSchema.Model.js";
import {District} from "../models/multiSchema.Model.js";

import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiError} from "../utils/ApiError.js";
import {ApiResponse} from "../utils/ApiResponse.js";


const VALID_LEVELS = [
  "NATIONAL",
  "STATE",
  "DISTRICT",
  "NAGAR_NIKAY",
  "BLOCK",
  "GRAM_PANCHAYAT",
  "TEHSIL",
];

const VALID_END_STATUSES = [
  "COMPLETED",
  "REMOVED",
  "REPLACED",
  "CANCELLED",
];

const isValidId = (id) => mongoose.isValidObjectId(id);

const getAdminId = (req) => {
  return req.user?._id || req.user?.id;
};

// Build location query for an appointment.
// Used for duplicate and capacity checks.
const buildLocationQuery = (level, location = {}) => {
  switch (level) {
    case "NATIONAL":
      return {
        "location.state": null,
        "location.district": null,
        "location.localUnitName": null,
      };

    case "STATE":
      return {
        "location.state": location.state,
        "location.district": null,
        "location.localUnitName": null,
      };

    case "DISTRICT":
      return {
        "location.state": location.state,
        "location.district": location.district,
        "location.localUnitName": null,
      };

    default:
      return {
        "location.state": location.state,
        "location.district": location.district,
        "location.localUnitName": location.localUnitName,
      };
  }
};

// Validate the geographical references and level.
const validateAssignmentLocation = async (
  level,
  location = {},
  session = null
) => {
  if (!VALID_LEVELS.includes(level)) {
    throw new ApiError(400, "Invalid organizational level");
  }

  if (level === "NATIONAL") {
    return {
      state: null,
      district: null,
      localUnitName: null,
      localUnitCode: null,
    };
  }

  if (!location.state || !isValidId(location.state)) {
    throw new ApiError(400, "Valid state is required");
  }

  let stateQuery = State.findById(location.state);

  if (session) stateQuery = stateQuery.session(session);

  const state = await stateQuery;

  if (!state) {
    throw new ApiError(404, "Selected state was not found");
  }

  if (level === "STATE") {
    return {
      state: state._id,
      district: null,
      localUnitName: null,
      localUnitCode: null,
    };
  }

  if (!location.district || !isValidId(location.district)) {
    throw new ApiError(400, "Valid district is required");
  }

  let districtQuery = District.findById(location.district);

  if (session) districtQuery = districtQuery.session(session);

  const district = await districtQuery;

  if (!district) {
    throw new ApiError(404, "Selected district was not found");
  }

  // Confirm that district belongs to selected state.
  if (String(district.state) !== String(state._id)) {
    throw new ApiError(
      400,
      "Selected district does not belong to the selected state"
    );
  }

  if (
    ["NAGAR_NIKAY", "BLOCK", "GRAM_PANCHAYAT", "TEHSIL"].includes(level)
  ) {
    const localUnitName = location.localUnitName?.trim();

    if (!localUnitName) {
      throw new ApiError(400, "Local unit name is required");
    }

    return {
      state: state._id,
      district: district._id,
      localUnitName,
      localUnitCode: location.localUnitCode?.trim()?.toUpperCase() || null,
    };
  }

  return {
    state: state._id,
    district: district._id,
    localUnitName: null,
    localUnitCode: null,
  };
};

// CREATE ASSIGNMENT
export const createPositionAssignment = asyncHandler(
  async (req, res) => {
    const {
      member,
      designation,
      level,
      location = {},
      startDate,
      endDate,
      appointmentOrderNumber,
      appointmentOrderUrl,
      remarks,
    } = req.body;

    const appointedBy = getAdminId(req);

    if (!appointedBy || !isValidId(appointedBy)) {
      throw new ApiError(401, "Authenticated admin not found");
    }

    if (!member || !isValidId(member)) {
      throw new ApiError(400, "Valid member is required");
    }

    if (!designation || !isValidId(designation)) {
      throw new ApiError(400, "Valid designation is required");
    }

    if (!startDate || !endDate) {
      throw new ApiError(400, "Start date and end date are required");
    }

    const parsedStartDate = new Date(startDate);
    const parsedEndDate = new Date(endDate);

    if (
      Number.isNaN(parsedStartDate.getTime()) ||
      Number.isNaN(parsedEndDate.getTime())
    ) {
      throw new ApiError(400, "Invalid appointment dates");
    }

    if (parsedEndDate <= parsedStartDate) {
      throw new ApiError(400, "End date must be after start date");
    }

    if (!VALID_LEVELS.includes(level)) {
      throw new ApiError(400, "Invalid organizational level");
    }

    const session = await mongoose.startSession();

    let createdAssignment;

    try {
      await session.withTransaction(async () => {
        const [memberExists, designationExists] = await Promise.all([
          Member.findById(member).session(session),
          Designation.findById(designation).session(session),
        ]);

        if (!memberExists) {
          throw new ApiError(404, "Member not found");
        }

        if (!designationExists) {
          throw new ApiError(404, "Designation not found");
        }

        if (!designationExists.isActive) {
          throw new ApiError(400, "This designation is inactive");
        }

        if (designationExists.level !== level) {
          throw new ApiError(
            400,
            "Selected designation does not belong to this organizational level"
          );
        }

        const normalizedLocation = await validateAssignmentLocation(
          level,
          location,
          session
        );

        const locationQuery = buildLocationQuery(
          level,
          normalizedLocation
        );

        // Check overlapping active appointment for same member,
        // designation and geographical unit.
        const duplicateAssignment = await MemberPositionAssignment.findOne({
          member,
          designation,
          level,
          status: "ACTIVE",
          ...locationQuery,
          startDate: { $lte: parsedEndDate },
          endDate: { $gte: parsedStartDate },
        }).session(session);

        if (duplicateAssignment) {
          throw new ApiError(
            409,
            "This member already has an overlapping active appointment for this designation and location"
          );
        }

        // Check designation capacity within the same unit.
        const activeCount = await MemberPositionAssignment.countDocuments({
          designation,
          level,
          status: "ACTIVE",
          ...locationQuery,
          startDate: { $lte: parsedEndDate },
          endDate: { $gte: parsedStartDate },
        }).session(session);

        if (activeCount >= designationExists.maxMembers) {
          throw new ApiError(
            409,
            `Maximum capacity reached. This designation allows ${designationExists.maxMembers} member(s) in this unit.`
          );
        }

        const [assignment] = await MemberPositionAssignment.create(
          [
            {
              member,
              designation,
              level,
              location: normalizedLocation,
              startDate: parsedStartDate,
              endDate: parsedEndDate,
              appointedBy,
              appointmentOrderNumber:
                appointmentOrderNumber?.trim() || null,
              appointmentOrderUrl:
                appointmentOrderUrl?.trim() || null,
              remarks: remarks?.trim() || null,
              status: "ACTIVE",
            },
          ],
          { session }
        );

        createdAssignment = assignment;
      });
    } finally {
      await session.endSession();
    }

    const populatedAssignment = await MemberPositionAssignment.findById(
      createdAssignment._id
    )
      .populate("member", "name applicationNo phoneNumber avatar")
      .populate("designation", "name nameHi code level maxMembers")
      .populate("location.state", "name")
      .populate("location.district", "name")
      .populate("appointedBy", "name email");

    return ApiResponse(res,
        201,
        "Designation assigned successfully",
        populatedAssignment
      
    );
  }
);

// GET ASSIGNMENT LIST
export const getPositionAssignmentList = asyncHandler(
  async (req, res) => {
    const {
      search = "",
      level,
      status,
      state,
      district,
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      sortOrder = "-1",
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));

    const allowedSortFields = [
      "createdAt",
      "startDate",
      "endDate",
      "status",
    ];

    const safeSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";

    const sort = {
      [safeSortBy]: sortOrder === "1" ? 1 : -1,
    };

    const filter = {};

    if (level) {
      if (!VALID_LEVELS.includes(level)) {
        throw new ApiError(400, "Invalid organizational level");
      }

      filter.level = level;
    }

    if (status) {
      const allowedStatuses = [
        "ACTIVE",
        "COMPLETED",
        "REMOVED",
        "REPLACED",
        "CANCELLED",
      ];

      if (!allowedStatuses.includes(status)) {
        throw new ApiError(400, "Invalid assignment status");
      }

      filter.status = status;
    }

    if (state) {
      if (!isValidId(state)) {
        throw new ApiError(400, "Invalid state ID");
      }

      filter["location.state"] = state;
    }

    if (district) {
      if (!isValidId(district)) {
        throw new ApiError(400, "Invalid district ID");
      }

      filter["location.district"] = district;
    }

    // Search member name, phone, application number,
    // and designation name/code.
    if (search.trim()) {
      const regex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

      const [matchingMembers, matchingDesignations] = await Promise.all([
        Member.find({
          $or: [
            { name: regex },
            { phoneNumber: regex },
            { applicationNo: regex },
          ],
        }).select("_id"),

        Designation.find({
          $or: [
            { name: regex },
            { nameHi: regex },
            { code: regex },
          ],
        }).select("_id"),
      ]);

      filter.$or = [
        { member: { $in: matchingMembers.map((item) => item._id) } },
        {
          designation: {
            $in: matchingDesignations.map((item) => item._id),
          },
        },
        { "location.localUnitName": regex },
        { "location.localUnitCode": regex },
      ];
    }

    const skip = (currentPage - 1) * pageLimit;

    const [assignments, total] = await Promise.all([
      MemberPositionAssignment.find(filter)
        .populate("member", "name applicationNo phoneNumber avatar")
        .populate("designation", "name nameHi code level")
        .populate("location.state", "name")
        .populate("location.district", "name")
        .populate("appointedBy", "name email")
        .sort(sort)
        .skip(skip)
        .limit(pageLimit)
        .lean(),

      MemberPositionAssignment.countDocuments(filter),
    ]);

    return ApiResponse(res,
        200,
        "Designation assignments fetched successfully",
        {
          assignments,
          total,
          page: currentPage,
          limit: pageLimit,
          totalPages: Math.ceil(total / pageLimit),
        }
      
    );
  }
);

// GET ASSIGNMENT DETAILS
export const getPositionAssignmentDetails = asyncHandler(
  async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
      throw new ApiError(400, "Invalid assignment ID");
    }

    const assignment = await MemberPositionAssignment.findById(id)
      .populate("member", "name applicationNo phoneNumber avatar email address")
      .populate("designation", "name nameHi code level maxMembers tenureMonths")
      .populate("location.state", "name")
      .populate("location.district", "name")
      .populate("appointedBy", "name email")
      .populate("approvedBy", "name email");

    if (!assignment) {
      throw new ApiError(404, "Designation assignment not found");
    }

    return ApiResponse(
        res,
        200,
        "Designation assignment details fetched successfully",
        assignment
    );
  }
);

// END / COMPLETE / REMOVE / REPLACE ASSIGNMENT
export const endPositionAssignment = asyncHandler(
  async (req, res) => {
    const { id } = req.params;
    const { status, endReason } = req.body;

    if (!isValidId(id)) {
      throw new ApiError(400, "Invalid assignment ID");
    }

    if (!VALID_END_STATUSES.includes(status)) {
      throw new ApiError(
        400,
        "Invalid ending status. Use COMPLETED, REMOVED, REPLACED or CANCELLED"
      );
    }

    const assignment = await MemberPositionAssignment.findById(id);

    if (!assignment) {
      throw new ApiError(404, "Designation assignment not found");
    }

    if (assignment.status !== "ACTIVE") {
      throw new ApiError(
        400,
        "This appointment is already closed"
      );
    }

    assignment.status = status;
    assignment.endedAt = new Date();
    assignment.endReason = endReason?.trim() || null;

    await assignment.save();

    const updatedAssignment = await MemberPositionAssignment.findById(id)
      .populate("member", "name applicationNo phoneNumber")
      .populate("designation", "name code level")
      .populate("appointedBy", "name email");

    return res.status(200).json(
      new ApiResponse(
        200,
        updatedAssignment,
        "Designation appointment updated successfully"
      )
    );
  }
);
