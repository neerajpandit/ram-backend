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
      unique: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    phoneNumber: {
      type: String,
      required: true,
      index: true,
    },
    pinCode: {
      type: String,
    },

    avatar: {
      type: String,
    },

    fatherOrHusbandName: {
      type: String,
    },

    age: {
      type: Number,
    },

    address: {
      type: String,
    },

    state: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "State",
    },

    district: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "District",

    },

    prakoshth: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Prakoshth",
    },

    location: {
      type: String,
    },

    formDate: {
      type: Date,
    },
    declarence:{
      type: String,
    },
    ref_code: {
      type: String
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true },
);

export const Member = mongoose.model("Member", memberSchema);
