
import mongoose from "mongoose";

const { Schema } = mongoose;

const memberPositionAssignmentSchema = new Schema(
  {
    // Existing registered member
    member: {
      type: Schema.Types.ObjectId,
      ref: "Member",
      required: [true, "Member is required"],
    },

    // Position created by Super Admin
    designation: {
      type: Schema.Types.ObjectId,
      ref: "Designation",
      required: [true, "Designation is required"],
    },

    // Snapshot of designation level at appointment time
    level: {
      type: String,
      required: [true, "Organizational level is required"],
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

    // Geographical location of the appointment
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

      // Temporary fields until local geographical schemas exist
      localUnitName: {
        type: String,
        trim: true,
        default: null,
        maxlength: 150,
      },

      localUnitCode: {
        type: String,
        trim: true,
        uppercase: true,
        default: null,
        maxlength: 100,
      },
    },

    // Appointment tenure
    startDate: {
      type: Date,
      required: [true, "Appointment start date is required"],
    },

    endDate: {
      type: Date,
      required: [true, "Appointment end date is required"],
    },

    // Appointment status
    status: {
      type: String,
      enum: [
        "ACTIVE",
        "COMPLETED",
        "REMOVED",
        "REPLACED",
        "CANCELLED",
      ],
      default: "ACTIVE",
    },

    // Who appointed this member
    appointedBy: {
      type: Schema.Types.ObjectId,
      ref: "userAuth",
      required: [true, "Appointed by is required"],
    },

    // Optional approval details
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "userAuth",
      default: null,
    },

    approvedAt: {
      type: Date,
      default: null,
    },

    // Appointment order/document
    appointmentOrderNumber: {
      type: String,
      trim: true,
      default: null,
      maxlength: 100,
    },

    appointmentOrderUrl: {
      type: String,
      trim: true,
      default: null,
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },

    // Removal/completion information
    endedAt: {
      type: Date,
      default: null,
    },

    endReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Validate date range
memberPositionAssignmentSchema.pre("validate", function () {
  if (
    this.startDate &&
    this.endDate &&
    this.endDate <= this.startDate
  ) {
    this.invalidate(
      "endDate",
      "End date must be after start date"
    );
  }

  if (this.level === "NATIONAL") {
    this.location.state = null;
    this.location.district = null;
    this.location.localUnitName = null;
    this.location.localUnitCode = null;
    return;
  }

  if (this.level === "STATE") {
    if (!this.location.state) {
      this.invalidate(
        "location.state",
        "State is required for a State-level appointment"
      );
    }

    this.location.district = null;
    this.location.localUnitName = null;
    this.location.localUnitCode = null;
    return;
  }

  if (this.level === "DISTRICT") {
    if (!this.location.state) {
      this.invalidate(
        "location.state",
        "State is required"
      );
    }

    if (!this.location.district) {
      this.invalidate(
        "location.district",
        "District is required"
      );
    }

    this.location.localUnitName = null;
    this.location.localUnitCode = null;
    return;
  }

  // Nagar Nikay, Block, Gram Panchayat and Tehsil
  if (
    [
      "NAGAR_NIKAY",
      "BLOCK",
      "GRAM_PANCHAYAT",
      "TEHSIL",
    ].includes(this.level)
  ) {
    if (!this.location.state) {
      this.invalidate(
        "location.state",
        "State is required"
      );
    }

    if (!this.location.district) {
      this.invalidate(
        "location.district",
        "District is required"
      );
    }

    if (!this.location.localUnitName) {
      this.invalidate(
        "location.localUnitName",
        "Local unit name is required"
      );
    }
  }
});

// Indexes for appointment queries
memberPositionAssignmentSchema.index({
  member: 1,
  status: 1,
});

memberPositionAssignmentSchema.index({
  designation: 1,
  level: 1,
  status: 1,
});

memberPositionAssignmentSchema.index({
  "location.state": 1,
  "location.district": 1,
  level: 1,
  status: 1,
});

memberPositionAssignmentSchema.index({
  startDate: 1,
  endDate: 1,
  status: 1,
});

const MemberPositionAssignment = mongoose.model(
  "MemberPositionAssignment",
  memberPositionAssignmentSchema
);

export default MemberPositionAssignment;
