
import mongoose from "mongoose";

import { MemberStatistics } from "../models/memberStatics.Model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import cron from "node-cron";
const GLOBAL_STATS_KEY = "GLOBAL_MEMBER_STATS";
const TIME_ZONE = "Asia/Kolkata";

// GET Member Statistics
export const getMemberStatistics = asyncHandler(async (req, res) => {
  const statistics = await MemberStatistics.findOne({
    key: GLOBAL_STATS_KEY,
  }).lean();

  if (!statistics) {
    throw new ApiError(404, "Member statistics not found");
  }

  return ApiResponse(
    res,
    200,
    "Member statistics fetched successfully",
    {
      totalMembers: statistics.totalMembers,
      joinedToday: statistics.joinedToday,
      joinedThisWeek: statistics.joinedThisWeek,
      joinedThisMonth: statistics.joinedThisMonth,
    }
  );
});

// UPDATE Member Statistics
export const updateMemberStatistics = asyncHandler(
  async (req, res) => {
    const userId = req.userId;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      throw new ApiError(401, "Authenticated user not found");
    }

    const {
      totalMembers,
      joinedToday,
      joinedThisWeek,
      joinedThisMonth,
    } = req.body || {};

    const updateFields = {};

    const fields = {
      totalMembers,
      joinedToday,
      joinedThisWeek,
      joinedThisMonth,
    };

    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        if (
          value === null ||
          value === "" ||
          !Number.isSafeInteger(Number(value)) ||
          Number(value) < 0
        ) {
          throw new ApiError(
            400,
            `${key} must be a valid non-negative integer`
          );
        }

        updateFields[key] = Number(value);
      }
    }

    if (Object.keys(updateFields).length === 0) {
      throw new ApiError(400, "At least one statistics field is required");
    }

    updateFields.updatedBy = userId;

    const statistics = await MemberStatistics.findOneAndUpdate(
      { key: GLOBAL_STATS_KEY },
      {
        $set: updateFields,
        $setOnInsert: {
          key: GLOBAL_STATS_KEY,
        },
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    if (!statistics) {
      throw new ApiError(500, "Unable to update member statistics");
    }

    return ApiResponse(
      res,
      200,
      "Member statistics updated successfully",
      {
        totalMembers: statistics.totalMembers,
        joinedToday: statistics.joinedToday,
        joinedThisWeek: statistics.joinedThisWeek,
        joinedThisMonth: statistics.joinedThisMonth,
      }
    );
  }
);


export const startMemberStatisticsCron = () => {
  cron.schedule(
    "0 * * * *",
    async () => {
      try {
        const statistics = await MemberStatistics.findOneAndUpdate(
          { key: GLOBAL_STATS_KEY },
          {
            $inc: {
              totalMembers: 1,
              joinedToday: 1,
              joinedThisWeek: 1,
              joinedThisMonth: 1,
            },
          },
          {
            returnDocument: "after",
            runValidators: true,
          }
        );

        if (!statistics) {
          console.error(
            "[Member Statistics Cron] Statistics document not found"
          );
          return;
        }

        console.log(
          "[Member Statistics Cron] Counters incremented successfully",
          {
            totalMembers: statistics.totalMembers,
            joinedToday: statistics.joinedToday,
            joinedThisWeek: statistics.joinedThisWeek,
            joinedThisMonth: statistics.joinedThisMonth,
          }
        );
      } catch (error) {
        console.error(
          "[Member Statistics Cron] Error:",
          error.message
        );
      }
    },
    {
      timezone: TIME_ZONE,
    }
  );

  console.log("[Member Statistics Cron] Scheduled successfully");
};
