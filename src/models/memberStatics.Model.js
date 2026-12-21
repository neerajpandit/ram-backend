
import mongoose from 'mongoose';

const memberStatisticsSchema = new mongoose.Schema(
  {
    // Only one global statistics document
    key: {
      type: String,
      default: 'GLOBAL_MEMBER_STATS',
      unique: true,
      immutable: true,
    },

    // Total registered members
    totalMembers: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Members joined today
    joinedToday: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Members joined this week
    joinedThisWeek: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Members joined this month
    joinedThisMonth: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Date tracking for automatic resets
    lastDailyReset: {
      type: String,
      default: null,
    },

    lastWeeklyReset: {
      type: String,
      default: null,
    },

    lastMonthlyReset: {
      type: String,
      default: null,
    },

    // Last admin who manually updated statistics
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'userAuth',
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const MemberStatistics = mongoose.model(
  'MemberStatistics',
  memberStatisticsSchema
);
