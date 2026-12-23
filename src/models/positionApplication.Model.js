
import mongoose from "mongoose";

const { Schema } = mongoose;

// ---------------------------------------------
// ENUMS
// ---------------------------------------------

const POSITION_LEVELS = [
  "NATIONAL",
  "STATE",
  "DISTRICT",
  "NAGAR_NIKAY",
  "BLOCK",
  "GRAM_PANCHAYAT",
  "TEHSIL",
];

const APPLICATION_STATUSES = [
  "PENDING",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
];

const DOCUMENT_TYPES = [
  "AADHAAR",
  "IDENTITY_PROOF",
  "ADDRESS_PROOF",
  "EXPERIENCE_CERTIFICATE",
  "OTHER",
];

// ---------------------------------------------
// DOCUMENT SUB-SCHEMA
// ---------------------------------------------

const applicationDocumentSchema = new Schema(
  {
    documentType: {
      type: String,
      enum: DOCUMENT_TYPES,
      required: true,
    },

    documentName: {
      type: String,
      trim: true,
      required: true,
    },

    documentUrl: {
      type: String,
      trim: true,
      required: true,
    },

    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: true,
  }
);

// ---------------------------------------------
// APPLICATION SCHEMA
// ---------------------------------------------

const positionApplicationSchema = new Schema(
  {
    // Unique application number
    applicationNo: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      index: true,
    },

    // Member submitting the application
    member: {
      type: Schema.Types.ObjectId,
      ref: "Member",
      required: true,
      index: true,
    },

    // Requested designation
    designation: {
      type: Schema.Types.ObjectId,
      ref: "Designation",
      required: true,
      index: true,
    },

    // Requested organizational level
    level: {
      type: String,
      enum: POSITION_LEVELS,
      required: true,
    },

    // Requested geographical jurisdiction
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

    // Applicant's reason for applying
    applicationReason: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 2000,
    },

    // Previous organizational or social experience
    experience: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    // Supporting documents
    documents: {
      type: [applicationDocumentSchema],
      default: [],
    },

    // Applicant declaration
    declarationAccepted: {
      type: Boolean,
      required: true,
      validate: {
        validator: (value) => value === true,
        message: "Declaration must be accepted",
      },
    },

    declarationAcceptedAt: {
      type: Date,
      default: null,
    },

    // -----------------------------------------
    // APPLICATION STATUS
    // -----------------------------------------

    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: "PENDING",
      index: true,
    },

    // -----------------------------------------
    // REVIEW INFORMATION
    // -----------------------------------------

    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "userAuth",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    reviewRemarks: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: null,
    },

    // -----------------------------------------
    // APPROVAL / ASSIGNMENT INFORMATION
    // -----------------------------------------

    positionAssignment: {
      type: Schema.Types.ObjectId,
      ref: "MemberPositionAssignment",
      default: null,
    },

    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "userAuth",
      default: null,
    },

    approvedAt: {
      type: Date,
      default: null,
    },

    // -----------------------------------------
    // WITHDRAWAL INFORMATION
    // -----------------------------------------

    withdrawnAt: {
      type: Date,
      default: null,
    },

    withdrawalReason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ---------------------------------------------
// PRE-VALIDATION
// ---------------------------------------------

positionApplicationSchema.pre("validate", function () {
  const location = this.location || {};

  // NATIONAL
  if (this.level === "NATIONAL") {
    location.state = null;
    location.district = null;
    location.localUnitName = null;
    location.localUnitCode = null;
  }

  // STATE
  if (this.level === "STATE") {
    if (!location.state) {
      this.invalidate("location.state", "State is required");
    }

    location.district = null;
    location.localUnitName = null;
    location.localUnitCode = null;
  }

  // DISTRICT
  if (this.level === "DISTRICT") {
    if (!location.state) {
      this.invalidate("location.state", "State is required");
    }

    if (!location.district) {
      this.invalidate("location.district", "District is required");
    }

    location.localUnitName = null;
    location.localUnitCode = null;
  }

  // LOCAL ORGANIZATIONAL LEVELS
  if (
    [
      "NAGAR_NIKAY",
      "BLOCK",
      "GRAM_PANCHAYAT",
      "TEHSIL",
    ].includes(this.level)
  ) {
    if (!location.state) {
      this.invalidate("location.state", "State is required");
    }

    if (!location.district) {
      this.invalidate("location.district", "District is required");
    }

    if (!location.localUnitName?.trim()) {
      this.invalidate(
        "location.localUnitName",
        "Local unit name is required"
      );
    }
  }

  this.location = location;

  // Declaration date
  if (
    this.declarationAccepted === true &&
    !this.declarationAcceptedAt
  ) {
    this.declarationAcceptedAt = new Date();
  }

  // APPROVED validation
  if (this.status === "APPROVED") {
    if (!this.positionAssignment) {
      this.invalidate(
        "positionAssignment",
        "Position assignment is required for approval"
      );
    }

    if (!this.approvedBy) {
      this.invalidate(
        "approvedBy",
        "Approving authority is required"
      );
    }

    if (!this.approvedAt) {
      this.approvedAt = new Date();
    }
  }

  // REJECTED validation
  if (this.status === "REJECTED") {
    if (!this.rejectionReason?.trim()) {
      this.invalidate(
        "rejectionReason",
        "Rejection reason is required"
      );
    }

    if (!this.reviewedBy) {
      this.invalidate(
        "reviewedBy",
        "Reviewer is required"
      );
    }

    if (!this.reviewedAt) {
      this.reviewedAt = new Date();
    }
  }

  // WITHDRAWN validation
  if (this.status === "WITHDRAWN") {
    if (!this.withdrawnAt) {
      this.withdrawnAt = new Date();
    }
  }
});

// ---------------------------------------------
// INDEXES
// ---------------------------------------------

// Member's application history
positionApplicationSchema.index({
  member: 1,
  createdAt: -1,
});

// Admin application filtering
positionApplicationSchema.index({
  status: 1,
  level: 1,
  createdAt: -1,
});

// Designation-based application filtering
positionApplicationSchema.index({
  designation: 1,
  status: 1,
});

// Geographical application filtering
positionApplicationSchema.index({
  "location.state": 1,
  "location.district": 1,
  level: 1,
  status: 1,
});

// Prevent duplicate active applications for the same
// member, designation and geographical scope.
positionApplicationSchema.index(
  {
    member: 1,
    designation: 1,
    level: 1,
    "location.state": 1,
    "location.district": 1,
    "location.localUnitName": 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: {
        $in: ["PENDING", "UNDER_REVIEW"],
      },
    },
    name: "unique_active_position_application",
  }
);

// ---------------------------------------------
// MODEL EXPORT
// ---------------------------------------------

const PositionApplication = mongoose.model(
  "PositionApplication",
  positionApplicationSchema
);

export default PositionApplication;
