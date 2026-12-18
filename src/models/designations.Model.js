
import mongoose from "mongoose";

const designationSchema = new mongoose.Schema(
  {
    // Position name
    name: {
      type: String,
      required: [true, "Designation name is required"],
      trim: true,
      maxlength: 100,
    },

    // Hindi position name
    nameHi: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    // Unique designation code
    code: {
      type: String,
      required: [true, "Designation code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      match: [
        /^[A-Z0-9_]+$/,
        "Code can contain only uppercase letters, numbers and underscores",
      ],
    },

    // Organizational level
    level: {
      type: String,
      required: [true, "Designation level is required"],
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

    // Maximum members holding this designation
    // within one geographical unit
    maxMembers: {
      type: Number,
      required: [true, "Maximum members is required"],
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Maximum members must be an integer",
      },
    },

    // Default tenure in months
    tenureMonths: {
      type: Number,
      required: [true, "Tenure is required"],
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Tenure must be an integer",
      },
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    displayOrder: {
      type: Number,
      default: 0,
      min: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Admin who created this designation
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "userAuth",
      required: true,
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "userAuth",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Useful indexes
designationSchema.index({ level: 1, isActive: 1 });
designationSchema.index({ displayOrder: 1 });

const Designation = mongoose.model(
  "Designation",
  designationSchema
);

export default Designation;
