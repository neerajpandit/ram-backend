import mongoose from "mongoose";

const stateSchema = new mongoose.Schema(
  {
    nameEn: { type: String, required: true },
    nameHi: { type: String, required: true },
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      unique: true,
      validate: {
        validator: (value) =>
          /^IN-[A-Z]{2}$/.test(String(value).trim().toUpperCase()),
        message: "State code must match format IN-XX (for example IN-UP)",
      },
    },
    type: {
      type: String,
      enum: ["STATE", "UT"],
      required: true,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const State = mongoose.model("State", stateSchema);

const districtSchema = new mongoose.Schema(
  {
    nameEn: { type: String, required: true, index: true, unique: true },
    nameHi: { type: String, required: true, index: true, unique: true },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      validate: {
        validator: (value) =>
          /^[A-Z]{3}$/.test(String(value).trim().toUpperCase()),
        message:
          "District code must be exactly three uppercase English letters",
      },
    },
    state: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "State",
      required: true,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false }
);

districtSchema.index({ state: 1, code: 1 }, { unique: true });

export const District = mongoose.model("District", districtSchema);

const constituencySchema = new mongoose.Schema({
  name: { type: String, required: true },
  district: { type: mongoose.Schema.Types.ObjectId, ref: "District" },
});

export const Constituency = mongoose.model("Constituency", constituencySchema);

const pollingStationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  constituency: { type: mongoose.Schema.Types.ObjectId, ref: "Constituency" },
});

export const PollingStation = mongoose.model(
  "PollingStation",
  pollingStationSchema
);