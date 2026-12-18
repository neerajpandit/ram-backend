
import mongoose from "mongoose";

import { Member } from "../models/member.Model.js";
import MemberPositionAssignment from "../models/memberPositionAssignment.Model.js";

import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiError} from "../utils/ApiError.js";
import {ApiResponse} from "../utils/ApiResponse.js";

const getDesignationText = (designation) => {
  if (!designation) return "";

  // Supports common designation schema field names.
  const value =
    designation.name ||
    designation.title ||
    designation.designationName ||
    designation.code ||
    designation.slug ||
    "";

  return String(value).trim().toLowerCase();
};

const normalizeDesignation = (value) => {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
};

const getLeadershipType = (designation) => {
  const name = normalizeDesignation(getDesignationText(designation));

  // Jila Adhyaksh
  const districtPresidentNames = [
    "jilaadhyaksh",
    "jiladhyaksh",
    "districtpresident",
    "districtadhyaksh",
  ];

  // Yuva Morcha
  const yuvaMorchaNames = [
    "yuvamorcha",
    "yuvamorchaadhyaksh",
    "yuvamorcha jilaadhyaksh",
    "yuvamorchadistrictpresident",
    "districtyuvamorchaadhyaksh",
  ].map(normalizeDesignation);

  // Mahila Morcha
  const mahilaMorchaNames = [
    "mahilamorcha",
    "mahilamorchaadhyaksh",
    "mahilamorchajilaadhyaksh",
    "mahilamorchadistrictpresident",
    "districtmahilamorchaadhyaksh",
  ].map(normalizeDesignation);

  if (
    districtPresidentNames
      .map(normalizeDesignation)
      .includes(name)
  ) {
    return "districtPresident";
  }

  if (yuvaMorchaNames.includes(name)) {
    return "yuvaMorcha";
  }

  if (mahilaMorchaNames.includes(name)) {
    return "mahilaMorcha";
  }

  return null;
};

const formatLeader = (assignment) => {
  if (!assignment?.member) return null;

  const member = assignment.member;
  const account = member.userAuth || {};

  return {
    _id: member._id,
    name: member.name,
    avatar: member.avatar || null,
    phoneNumber: member.phoneNumber || account.phoneNumber || null,
    email: account.email || null,

    designation: assignment.designation
      ? {
          _id: assignment.designation._id,
          name: getDesignationText(assignment.designation),
        }
      : null,

    level: assignment.level,
    status: assignment.status,

    appointment: {
      startDate: assignment.startDate,
      endDate: assignment.endDate,
      appointmentOrderNumber:
        assignment.appointmentOrderNumber || null,
      appointmentOrderUrl:
        assignment.appointmentOrderUrl || null,
    },
  };
};

export const getMemberDashboard = asyncHandler(async (req, res) => {
  // 1. Verify authenticated user
  const userId = req.user?._id;
  const userRole = Number(req.user?.role);

  if (!userId || !mongoose.isValidObjectId(userId)) {
    throw new ApiError(401, "Unauthorized user");
  }

  // 2. Only member role can access this dashboard
  if (userRole !== 2) {
    throw new ApiError(
      403,
      "Access denied. Member dashboard is only available to members."
    );
  }

  // 3. Find logged-in member's profile
  const member = await Member.findOne({
    userAuth: userId,
  })
    .select(
      [
        "name",
        "applicationNo",
        "phoneNumber",
        "pinCode",
        "avatar",
        "fatherOrHusbandName",
        "age",
        "address",
        "state",
        "district",
        "prakoshth",
        "location",
        "formDate",
        "status",
        "createdAt",
        "userAuth",
      ].join(" ")
    )
    .populate('state', 'nameEn nameHi')
    .populate('district', 'nameEn nameHi')
    .populate({
      path: "prakoshth",
      select: "nameEn nameHi",
    })
    .populate({
      path: "userAuth",
      select: "fullName email phoneNumber role status",
    })
    .lean();
console.log("member", member);
  if (!member) {
    throw new ApiError(
      404,
      "Member profile not found for this account"
    );
  }

  // 4. Validate member's district and state
  const districtId = member.district?._id;
  const stateId = member.state?._id;

  const leadership = {
    districtPresident: null,
    yuvaMorcha: null,
    mahilaMorcha: null,
  };

  // If the member has no district/state, return their profile
  // with empty leadership positions.
  if (districtId && stateId) {
    const now = new Date();

    // 5. Fetch active appointments only from the member's district
    const assignments = await MemberPositionAssignment.find({
      level: "DISTRICT",
      status: "ACTIVE", 

      "location.state": stateId,
      "location.district": districtId,

      startDate: { $lte: now },
      endDate: { $gte: now },
    })
      .populate({
        path: "member",
        select: "name avatar phoneNumber userAuth",
        populate: {
          path: "userAuth",
          select: "email phoneNumber",
        },
      })
      .populate({
        path: "designation",
        select: "name title designationName code slug",
      })
      .sort({
        startDate: -1,
        createdAt: -1,
      })
      .lean();

    // 6. Identify the three required leadership positions
    for (const assignment of assignments) {
      if (!assignment.member || !assignment.designation) {
        continue;
      }

      const leadershipType = getLeadershipType(
        assignment.designation
      );

      if (!leadershipType) {
        continue;
      }

      // Keep the most recent valid appointment for each position.
      if (!leadership[leadershipType]) {
        leadership[leadershipType] = formatLeader(assignment);
      }
    }
  }

  // 7. Prepare safe member response
  const memberData = {
    _id: member._id,
    name: member.name,
    applicationNo: member.applicationNo,
    phoneNumber: member.phoneNumber,
    email: member.userAuth?.email || null,
    avatar: member.avatar || null,

    fatherOrHusbandName: member.fatherOrHusbandName || null,
    age: member.age || null,
    address: member.address || null,
    pinCode: member.pinCode || null,

    state: member.state
      ? {
          _id: member.state._id,
          nameEn: member.state.nameEn,
          nameHi: member.state.nameHi,
        }
      : null,

    district: member.district
      ? {
          _id: member.district._id,
          nameEn: member.district.nameEn,
          nameHi: member.district.nameHi,
        }
      : null,

    prakoshth: member.prakoshth
      ? {
          _id: member.prakoshth._id,
          nameEn: member.prakoshth.nameEn,
          nameHi: member.prakoshth.nameHi,
        }
      : null,

    location: member.location || null,
    formDate: member.formDate || null,
    status: member.status,
    joinedDate: member.createdAt,
  };

  // 8. Send dashboard response
  return ApiResponse(
    res,
    200,
    "Member dashboard fetched successfully",
    {
      member: memberData,
      leadership,
    }
  );
});
