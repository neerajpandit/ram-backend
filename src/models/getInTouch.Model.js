
import mongoose, { Schema } from "mongoose";

const getInTouchSchema = new Schema(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      maxlength: [150, "Name cannot exceed 150 characters"],
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
      validate: {
        validator: (value) => {
          if (!value) return true;
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        },
        message: "Please enter a valid email address",
      },
    },

    phoneNumber: {
      type: String,
      trim: true,
      default: null,
      validate: {
        validator: (value) => {
          if (!value) return true;
          return /^[6-9]\d{9}$/.test(value);
        },
        message: "Please enter a valid Indian mobile number",
      },
    },

    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
      maxlength: [200, "Subject cannot exceed 200 characters"],
    },

    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
      minlength: [10, "Message must be at least 10 characters"],
      maxlength: [3000, "Message cannot exceed 3000 characters"],
    },

    status: {
      type: String,
      enum: ["NEW", "IN_PROGRESS", "RESOLVED", "CLOSED"],
      default: "NEW",
    },

    adminRemarks: {
      type: String,
      trim: true,
      default: null,
      maxlength: 1000,
    },

    handledBy: {
      type: Schema.Types.ObjectId,
      ref: "userAuth",
      default: null,
    },

    handledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Require at least one contact method.
getInTouchSchema.pre("validate", function () {
  if (!this.email && !this.phoneNumber) {
    this.invalidate(
      "email",
      "Please provide either an email address or mobile number"
    );
  }
});

// Indexes
getInTouchSchema.index({ status: 1, createdAt: -1 });
getInTouchSchema.index({ createdAt: -1 });
getInTouchSchema.index({ phoneNumber: 1 });

export const GetInTouch = mongoose.model(
  "GetInTouch",
  getInTouchSchema
);
