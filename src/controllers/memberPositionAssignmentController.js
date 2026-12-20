
import mongoose from "mongoose";

import MemberPositionAssignment from "../models/memberPositionAssignment.Model.js";
import {Member} from "../models/member.Model.js";
import Designation from "../models/designations.Model.js";
import {State} from "../models/multiSchema.Model.js";
import {District} from "../models/multiSchema.Model.js";
import {Prakoshth} from "../models/prakoshth.Model.js";
import {userAuth} from "../models/userAuth.Model.js";
import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiError} from "../utils/ApiError.js";
import {ApiResponse} from "../utils/ApiResponse.js";
import {Counter} from "../models/counter.Model.js";

const VALID_END_STATUSES = [
  "COMPLETED",
  "REMOVED",
  "REPLACED",
  "CANCELLED",
];



const VALID_LEVELS = [
  "NATIONAL",
  "STATE",
  "DISTRICT",
  "NAGAR_NIKAY",
  "BLOCK",
  "GRAM_PANCHAYAT",
  "TEHSIL",
];

const LOCAL_LEVELS = [
  "NAGAR_NIKAY",
  "BLOCK",
  "GRAM_PANCHAYAT",
  "TEHSIL",
];

const isValidId = (id) => mongoose.isValidObjectId(id);

const normalizePhone = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");

  const normalized =
    digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits;

  if (!/^[6-9]\d{9}$/.test(normalized)) {
    throw new ApiError(400, "Please provide a valid Indian mobile number");
  }

  return normalized;
};

// --------------------------------------------------
// ADMIN ID
// --------------------------------------------------
const getAdminId = (req) => {
  return req.user?._id;
};

// --------------------------------------------------
// LOCATION VALIDATION
// Uses only admin-selected location.
// Never reads member.state or member.district.
// --------------------------------------------------
const validateAssignmentLocation = async (
  level,
  location = {},
  session
) => {
  const normalizedLocation = {
    state: null,
    district: null,
    localUnitName: null,
    localUnitCode: null,
  };

  if (level === "NATIONAL") {
    return normalizedLocation;
  }

  // State is required for every level except NATIONAL.
  if (!location.state || !isValidId(location.state)) {
    throw new ApiError(400, "Please select a valid state");
  }

  const stateDoc = await State.findById(location.state)
    .session(session);

  if (!stateDoc) {
    throw new ApiError(404, "Selected state not found");
  }

  normalizedLocation.state = stateDoc._id;

  if (level === "STATE") {
    return normalizedLocation;
  }

  // District required for all remaining levels.
  if (!location.district || !isValidId(location.district)) {
    throw new ApiError(400, "Please select a valid district");
  }

  const districtDoc = await District.findOne({
    _id: location.district,
    state: stateDoc._id,
  }).session(session);

  if (!districtDoc) {
    throw new ApiError(
      400,
      "Selected district does not belong to selected state"
    );
  }

  normalizedLocation.district = districtDoc._id;

  // Local unit required for local organizational levels.
  if (LOCAL_LEVELS.includes(level)) {
    const localUnitName = String(
      location.localUnitName || ""
    ).trim();

    if (!localUnitName) {
      throw new ApiError(400, "Local unit name is required");
    }

    if (localUnitName.length > 150) {
      throw new ApiError(400, "Local unit name is too long");
    }

    normalizedLocation.localUnitName = localUnitName;

    normalizedLocation.localUnitCode =
      String(location.localUnitCode || "")
        .trim()
        .toUpperCase() || null;
  }

  return normalizedLocation;
};

// --------------------------------------------------
// LOCATION QUERY
// Used for duplicate and capacity checks.
// --------------------------------------------------
const buildLocationQuery = (level, location) => {
  if (level === "NATIONAL") {
    return {
      "location.state": null,
      "location.district": null,
      "location.localUnitName": null,
    };
  }

  if (level === "STATE") {
    return {
      "location.state": location.state,
      "location.district": null,
      "location.localUnitName": null,
    };
  }

  if (level === "DISTRICT") {
    return {
      "location.state": location.state,
      "location.district": location.district,
      "location.localUnitName": null,
    };
  }

  return {
    "location.state": location.state,
    "location.district": location.district,
    "location.localUnitName": location.localUnitName,
  };
};

// --------------------------------------------------
// GENERATE APPLICATION NUMBER
// --------------------------------------------------
const generateApplicationNumber = async (session) => {
  const counter = await Counter.findOneAndUpdate(
    { name: "memberFormNumber" },
    { $inc: { seq: 1 } },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      session,
    }
  );

  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const year = now.getFullYear();

  return `RAM-MEM-${year}${month}-${String(counter.seq).padStart(6, "0")}`;
};

// --------------------------------------------------
// CREATE NEW MEMBER ACCOUNT + PROFILE
// --------------------------------------------------
const createNewMember = async (newMember, session) => {
  if (!newMember || typeof newMember !== "object") {
    throw new ApiError(400, "New member details are required");
  }

  const name = String(newMember.name || "").trim();
  const phoneNumber = normalizePhone(newMember.phoneNumber);
  const password = String(newMember.password || "");

  if (!name) {
    throw new ApiError(400, "Member name is required");
  }

  // Admin supplies a temporary password.
  if (password.length < 8) {
    throw new ApiError(
      400,
      "Temporary password must be at least 8 characters"
    );
  }

  const email = String(newMember.email || "")
    .trim()
    .toLowerCase() || undefined;

  if (
    email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new ApiError(400, "Invalid email address");
  }

  // Check duplicate phone number.
  const existingAccount = await userAuth.findOne({
    phoneNumber,
  }).session(session);

  if (existingAccount) {
    throw new ApiError(
      409,
      "An account already exists with this phone number"
    );
  }

  const existingMember = await Member.findOne({
    phoneNumber,
  }).session(session);

  if (existingMember) {
    throw new ApiError(
      409,
      "A member already exists with this phone number"
    );
  }

  // Validate optional residential state/district.
  // These are profile details, NOT assignment location.
  let residentialState = null;
  let residentialDistrict = null;

  if (newMember.state) {
    if (!isValidId(newMember.state)) {
      throw new ApiError(400, "Invalid residential state ID");
    }

    residentialState = await State.findById(newMember.state)
      .session(session);

    if (!residentialState) {
      throw new ApiError(404, "Residential state not found");
    }
  }

  if (newMember.district) {
    if (!isValidId(newMember.district)) {
      throw new ApiError(400, "Invalid residential district ID");
    }

    if (!residentialState) {
      throw new ApiError(
        400,
        "Select residential state before district"
      );
    }

    residentialDistrict = await District.findOne({
      _id: newMember.district,
      state: residentialState._id,
    }).session(session);

    if (!residentialDistrict) {
      throw new ApiError(
        400,
        "Residential district does not belong to selected state"
      );
    }
  }

  // Validate optional Prakoshth.
  let prakoshthId = null;

  if (newMember.prakoshth) {
    if (!isValidId(newMember.prakoshth)) {
      throw new ApiError(400, "Invalid Prakoshth ID");
    }

    const prakoshth = await Prakoshth.findOne({
      _id: newMember.prakoshth,
      status: true,
    }).session(session);

    if (!prakoshth) {
      throw new ApiError(
        404,
        "Selected Prakoshth not found or inactive"
      );
    }

    prakoshthId = prakoshth._id;
  }

  let age;

  if (
    newMember.age !== undefined &&
    newMember.age !== null &&
    newMember.age !== ""
  ) {
    age = Number(newMember.age);

    if (!Number.isInteger(age) || age < 18 || age > 120) {
      throw new ApiError(400, "Please provide a valid age");
    }
  }

  const pinCode = String(newMember.pinCode || "").trim();

  if (pinCode && !/^[1-9]\d{5}$/.test(pinCode)) {
    throw new ApiError(400, "Invalid PIN code");
  }

  // Create authentication account.
  // The userAuth pre-save hook hashes the password.
  const [account] = await userAuth.create(
    [
      {
        fullName: name,
        phoneNumber,
        email,
        password,
        role: 2,
        status: "0",
      },
    ],
    { session }
  );

  const applicationNo = await generateApplicationNumber(session);

  // Create member profile.
  // Its residential location is independent from assignment location.
  const [member] = await Member.create(
    [
      {
        userAuth: account._id,
        applicationNo,
        name,
        phoneNumber,
        fatherOrHusbandName:
          String(newMember.fatherOrHusbandName || "").trim() || undefined,
        age,
        email,
        address:
          String(newMember.address || "").trim() || undefined,
        pinCode: pinCode || undefined,
        state: residentialState?._id || undefined,
        district: residentialDistrict?._id || undefined,
        prakoshth: prakoshthId || undefined,
        location:
          String(newMember.location || "").trim() || undefined,
        avatar: newMember.avatar || undefined,
        status: "approved",
      },
    ],
    { session }
  );

  return {
    member,
    account,
  };
};

// ==================================================
// CREATE POSITION ASSIGNMENT
// EXISTING + NEW MEMBER
// ==================================================
export const createPositionAssignment = asyncHandler(
  async (req, res) => {
    const {
      memberType,
      member,
      newMember,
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

    // 1. Verify admin.
    if (!appointedBy || !isValidId(appointedBy)) {
      throw new ApiError(401, "Authenticated admin not found");
    }

    if (![0, 1].includes(Number(req.user?.role))) {
      throw new ApiError(403, "Only admins can create assignments");
    }

    // 2. Validate member type.
    if (!["EXISTING", "NEW"].includes(memberType)) {
      throw new ApiError(
        400,
        "memberType must be EXISTING or NEW"
      );
    }

    if (!designation || !isValidId(designation)) {
      throw new ApiError(400, "Valid designation is required");
    }

    if (!VALID_LEVELS.includes(level)) {
      throw new ApiError(400, "Invalid organizational level");
    }

    // 3. Validate dates.
    if (!startDate || !endDate) {
      throw new ApiError(
        400,
        "Appointment start date and end date are required"
      );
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
      throw new ApiError(
        400,
        "End date must be after start date"
      );
    }

    const session = await mongoose.startSession();

    let createdAssignment;
    let createdMember;
    let createdAccount;
    let isNewMember = false;

    try {
      await session.withTransaction(async () => {
        // 4. Validate designation.
        const designationDoc = await Designation.findById(
          designation
        ).session(session);

        if (!designationDoc) {
          throw new ApiError(404, "Designation not found");
        }

        if (!designationDoc.isActive) {
          throw new ApiError(400, "This designation is inactive");
        }

        if (designationDoc.level !== level) {
          throw new ApiError(
            400,
            "Selected designation does not belong to this organizational level"
          );
        }

        // 5. Validate admin-selected organizational location.
        // This does not use the member's residential state/district.
        const normalizedLocation = await validateAssignmentLocation(
          level,
          location,
          session
        );

        const locationQuery = buildLocationQuery(
          level,
          normalizedLocation
        );

        // 6. Find existing member OR create a new member.
        if (memberType === "EXISTING") {
          if (!member || !isValidId(member)) {
            throw new ApiError(400, "Valid existing member is required");
          }

          const existingMember = await Member.findById(member)
            .session(session);

          if (!existingMember) {
            throw new ApiError(404, "Member not found");
          }

          const account = await userAuth.findById(
            existingMember.userAuth
          ).session(session);

          if (!account || account.role !== 2) {
            throw new ApiError(
              400,
              "Selected member does not have a valid member account"
            );
          }

          if (account.status !== "0") {
            throw new ApiError(
              400,
              "Selected member account is not active"
            );
          }

          createdMember = existingMember;
          createdAccount = account;
        } else {
          const result = await createNewMember(
            newMember,
            session
          );

          createdMember = result.member;
          createdAccount = result.account;
          isNewMember = true;
        }

        // 7. Check overlapping active assignment for same member,
        // designation and admin-selected organizational location.
        const duplicateAssignment =
          await MemberPositionAssignment.findOne({
            member: createdMember._id,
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

        // 8. Check designation capacity.
        const activeCount =
          await MemberPositionAssignment.countDocuments({
            designation,
            level,
            status: "ACTIVE",
            ...locationQuery,
            startDate: { $lte: parsedEndDate },
            endDate: { $gte: parsedStartDate },
          }).session(session);

        const maxMembers = Number(designationDoc.maxMembers);

        if (
          Number.isFinite(maxMembers) &&
          maxMembers > 0 &&
          activeCount >= maxMembers
        ) {
          throw new ApiError(
            409,
            `Maximum capacity reached. This designation allows ${maxMembers} member(s) in this unit.`
          );
        }

        // 9. Create assignment.
        const [assignment] =
          await MemberPositionAssignment.create(
            [
              {
                member: createdMember._id,
                designation,
                level,

                // Always admin-selected location.
                location: normalizedLocation,

                startDate: parsedStartDate,
                endDate: parsedEndDate,
                appointedBy,

                appointmentOrderNumber:
                  String(appointmentOrderNumber || "").trim() || null,

                appointmentOrderUrl:
                  String(appointmentOrderUrl || "").trim() || null,

                remarks:
                  String(remarks || "").trim() || null,

                status: "ACTIVE",
              },
            ],
            { session }
          );

        createdAssignment = assignment;
      });
    } catch (error) {
      if (error.code === 11000) {
        throw new ApiError(
          409,
          "An account, member or assignment already exists with this information"
        );
      }

      throw error;
    } finally {
      await session.endSession();
    }

    // 10. Populate final response.
    const populatedAssignment =
      await MemberPositionAssignment.findById(
        createdAssignment._id
      )
        .populate({
          path: "member",
          select: "name applicationNo phoneNumber avatar userAuth",
          populate: {
            path: "userAuth",
            select: "fullName email phoneNumber role status",
          },
        })
        .populate({
          path: "designation",
          select: "name nameHi code level maxMembers",
        })
        .populate({
          path: "location.state",
          select: "nameEn nameHi code type",
        })
        .populate({
          path: "location.district",
          select: "nameEn nameHi state",
        })
        .populate({
          path: "appointedBy",
          select: "fullName email phoneNumber",
        })
        .lean();

    return ApiResponse(
      res,
      201,
      isNewMember
        ? "New member created and designation assigned successfully"
        : "Designation assigned successfully",
      {
        assignment: populatedAssignment,
        memberType,
        member: {
          _id: createdMember._id,
          name: createdMember.name,
          applicationNo: createdMember.applicationNo,
          phoneNumber: createdMember.phoneNumber,
          accountId: createdAccount._id,
        },
      }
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
