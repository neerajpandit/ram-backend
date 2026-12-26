import mongoose from "mongoose";

const memberSchema = new mongoose.Schema(
  {
    userAuth: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "userAuth",
      required: true,
      unique: true,
    },
    applicationNo: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    phoneNumber: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      validate: {
        validator: function (value) {
          return /^\+?[1-9]\d{6,14}$/.test(value);
        },
        message: "Please enter a valid phone number (7-15 digits)",
      },
      index: true,
    },
    pinCode: {
      type: String,
      trim: true,
      match: /^\d{6}$/,
    },

    avatar: {
      type: String,
      default: null,
    },

    fatherOrHusbandName: {
      type: String,
      trim: true,
      default: null,
    },

    age: {
      type: Number,
      min: [18, "Age must be at least 18"],
      max: [120, "Age must be at most 120"],
    },

    address: {
      type: String,
      default: null,
    },

    state: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "State",
      default: null,
    },

    district: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "District",
      default: null,

    },

    prakoshth: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Prakoshth",
      default: null,
    },

    location: {
      type: String,
      trim: true,
      default: null,
    },

    formDate: {
      type: Date,
      default: Date.now,
    },
    declarence:{
      type: String,
      trim: true,
      default: null,
    },
    ref_code: {
      type: String,
      trim: true,
      default: null,
    },
    ref_code: {
      type: String,
      trim: true,
      default: null,
    },
    membershipStatus: {
      type: String,
      enum: [
        "PENDING",
        "APPROVED",
        "REJECTED",
        "SUSPENDED",
      ],
      default: "PENDING",
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "userAuth",
      default: null,
    },

    approvedAt: {
      type: Date,
      default: null,
    },

    rejectionReason: {
      type: String,
      default: null,
    },

    membershipVerificationTokenHash: {
      type: String,
      trim: true,
      default: null,
      index: true,
      sparse: true,
      unique: true,
    },
    membershipVerificationTokenEnc: {
      type: String,
      default: null,
      select: false,
    },
    membershipVerificationTokenIssuedAt: {
      type: Date,
      default: null,
    },
    membershipVerificationTokenRevokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);


memberSchema.index({ state: 1, district: 1 });
memberSchema.index({ membershipStatus: 1 });

export const Member = mongoose.model("Member", memberSchema);