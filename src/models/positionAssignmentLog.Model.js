
import mongoose from "mongoose";

const { Schema } = mongoose;

const positionAssignmentLogSchema = new Schema(
  {
    // Related appointment
    assignment: {
      type: Schema.Types.ObjectId,
      ref: "MemberPositionAssignment",
      required: [true, "Assignment reference is required"],
      index: true,
    },

    // Member associated with this action
    member: {
      type: Schema.Types.ObjectId,
      ref: "Member",
      required: [true, "Member reference is required"],
    },

    // Designation associated with this action
    designation: {
      type: Schema.Types.ObjectId,
      ref: "Designation",
      required: [true, "Designation reference is required"],
    },

    // Organizational level snapshot
    level: {
      type: String,
      required: true,
      enum: [
        "NATIONAL",
        "STATE",
        "DISTRICT",
        "NAGAR_NIKAY",
        "BLOCK",
        "GRAM_PANCHAYAT",
        "TEHSIL",
      ],
    },

    // Geographical location snapshot
    location: {
      state: {
        type: Schema.Types.ObjectId,
        ref: "State",
        default: null,
      },

      district: {
        type: Schema.Types.ObjectId,
        ref: "District",
        default: null,
      },

      localUnitName: {
        type: String,
        trim: true,
        default: null,
      },

      localUnitCode: {
        type: String,
        trim: true,
        default: null,
      },
    },

    // Action performed
    action: {
      type: String,
      required: [true, "Action is required"],
      enum: [
        "APPOINTED",
        "RENEWED",
        "REMOVED",
        "REPLACED",
        "COMPLETED",
        "CANCELLED",
      ],
    },

    // User who performed the action
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Performed by is required"],
    },

    actionDate: {
      type: Date,
      default: Date.now,
    },

    // Previous and new appointment dates
    previousStartDate: {
      type: Date,
      default: null,
    },

    previousEndDate: {
      type: Date,
      default: null,
    },

    newStartDate: {
      type: Date,
      default: null,
    },

    newEndDate: {
      type: Date,
      default: null,
    },

    // Replacement information
    replacedByMember: {
      type: Schema.Types.ObjectId,
      ref: "Member",
      default: null,
    },

    replacedAssignment: {
      type: Schema.Types.ObjectId,
      ref: "MemberPositionAssignment",
      default: null,
    },

    // Reason for the action
    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Query appointment history
positionAssignmentLogSchema.index({
  assignment: 1,
  actionDate: -1,
});

// Query member history
positionAssignmentLogSchema.index({
  member: 1,
  actionDate: -1,
});

// Query geographical history
positionAssignmentLogSchema.index({
  "location.state": 1,
  "location.district": 1,
  actionDate: -1,
});

const PositionAssignmentLog = mongoose.model(
  "PositionAssignmentLog",
  positionAssignmentLogSchema
);

export default PositionAssignmentLog;
