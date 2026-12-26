
import mongoose from "mongoose";

import { Member } from "../models/member.Model.js";
import MemberPositionAssignment from "../models/memberPositionAssignment.Model.js";
import Designation from "../models/designations.Model.js";
import { userAuth } from "../models/userAuth.Model.js";
import { State, District } from "../models/multiSchema.Model.js";
import { Prakoshth } from "../models/prakoshth.Model.js";
import Event from "../models/event.Model.js";
import { GetInTouch } from "../models/getInTouch.Model.js";
import PositionApplication from "../models/positionApplication.Model.js";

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
    name: member.fullName,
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
        "fullName",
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
        "membershipStatus",
        "approvedAt",
        "createdAt",
        "updatedAt",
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
        select: "fullName avatar phoneNumber userAuth",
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
    name: member.fullName,
    fullName: member.fullName,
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
    membershipStatus: member.membershipStatus,
    status: member.membershipStatus,
    approvedAt: member.approvedAt || null,
    joinedDate: member.createdAt,
    updatedAt: member.updatedAt,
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

const assertSuperAdmin = (req) => {
  if (Number(req.user?.role) !== 0) {
    throw new ApiError(403, "Super Admin access required");
  }
};

const mapCountRows = (rows = []) =>
  Object.fromEntries(
    rows
      .filter((row) => row?._id !== null && row?._id !== undefined)
      .map((row) => [String(row._id), row.count])
  );

const getStartOfMonthUtc = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
};

export const getSuperAdminDashboardOverview = asyncHandler(async (req, res) => {
  assertSuperAdmin(req);

  const monthStart = getStartOfMonthUtc();
  const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalMembers,
    membershipByStatus,
    totalDesignations,
    activeDesignations,
    assignmentByStatus,
    totalAssignments,
    positionApplicationsPending,
    usersByRole,
    activeAccounts,
    inactiveAccounts,
    totalStates,
    totalDistricts,
    totalPrakoshth,
    totalEvents,
    newMembersThisMonth,
    newMembersThisWeek,
    recentMembers,
    membersByState,
    recentAssignments,
    contactInquiriesNew,
  ] = await Promise.all([
    Member.countDocuments(),
    Member.aggregate([
      { $group: { _id: "$membershipStatus", count: { $sum: 1 } } },
    ]),
    Designation.countDocuments(),
    Designation.countDocuments({ isActive: true }),
    MemberPositionAssignment.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    MemberPositionAssignment.countDocuments(),
    PositionApplication.countDocuments({
      status: { $in: ["PENDING", "UNDER_REVIEW"] },
    }),
    userAuth.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    userAuth.countDocuments({ accountStatus: "ACTIVE" }),
    userAuth.countDocuments({
      accountStatus: { $in: ["INACTIVE", "SUSPENDED", "DELETED", "ARCHIVED"] },
    }),
    State.countDocuments({ isActive: true }),
    District.countDocuments({ isActive: true }),
    Prakoshth.countDocuments(),
    Event.countDocuments(),
    Member.countDocuments({ createdAt: { $gte: monthStart } }),
    Member.countDocuments({ createdAt: { $gte: weekStart } }),
    Member.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .select(
        "fullName applicationNo membershipStatus createdAt state district"
      )
      .populate("state", "nameEn")
      .populate("district", "nameEn")
      .lean(),
    Member.aggregate([
      { $match: { state: { $ne: null } } },
      { $group: { _id: "$state", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
      {
        $lookup: {
          from: "states",
          localField: "_id",
          foreignField: "_id",
          as: "state",
        },
      },
      { $unwind: { path: "$state", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          stateId: "$_id",
          stateName: "$state.nameEn",
          count: 1,
        },
      },
    ]),
    MemberPositionAssignment.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .select("level status createdAt member designation")
      .populate("member", "fullName applicationNo")
      .populate("designation", "name nameHi code")
      .lean(),
    GetInTouch.countDocuments({ status: "NEW" }),
  ]);

  const membershipCounts = mapCountRows(membershipByStatus);
  const assignmentCounts = mapCountRows(assignmentByStatus);
  const roleCounts = mapCountRows(usersByRole);

  const overview = {
    totalMembers,
    approvedMembers: membershipCounts.APPROVED || 0,
    pendingMembers: membershipCounts.PENDING || 0,
    rejectedMembers: membershipCounts.REJECTED || 0,
    suspendedMembers: membershipCounts.SUSPENDED || 0,
    totalDesignations,
    activeDesignations,
    inactiveDesignations: Math.max(
      0,
      totalDesignations - activeDesignations
    ),
    totalAssignments,
    activeAssignments: assignmentCounts.ACTIVE || 0,
    completedAssignments: assignmentCounts.COMPLETED || 0,
    positionApplicationsPending,
    totalUsers: Object.values(roleCounts).reduce((sum, n) => sum + n, 0),
    superAdmins: roleCounts["0"] || 0,
    admins: roleCounts["1"] || 0,
    membersRoleUsers: roleCounts["2"] || 0,
    activeAccounts,
    inactiveAccounts,
    totalStates,
    totalDistricts,
    totalPrakoshth,
    totalEvents,
    newMembersThisMonth,
    newMembersThisWeek,
    contactInquiriesNew,
  };

  return ApiResponse(res, 200, "Super Admin dashboard overview fetched", {
    overview,
    membershipStatusDistribution: [
      { status: "APPROVED", count: overview.approvedMembers },
      { status: "PENDING", count: overview.pendingMembers },
      { status: "REJECTED", count: overview.rejectedMembers },
      { status: "SUSPENDED", count: overview.suspendedMembers },
    ],
    membersByState,
    recentMembers: recentMembers.map((row) => ({
      _id: row._id,
      fullName: row.fullName,
      applicationNo: row.applicationNo,
      membershipStatus: row.membershipStatus,
      createdAt: row.createdAt,
      stateName: row.state?.nameEn || null,
      districtName: row.district?.nameEn || null,
    })),
    recentAssignments: recentAssignments.map((row) => ({
      _id: row._id,
      level: row.level,
      status: row.status,
      createdAt: row.createdAt,
      memberName: row.member?.fullName || null,
      memberId: row.member?._id || null,
      designationName: row.designation?.name || null,
    })),
  });
});
