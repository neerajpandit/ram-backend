
import mongoose from "mongoose";

const { Schema } = mongoose;

const eventSchema = new Schema(
  {
    title: {
      en: {
        type: String,
        required: [true, "English event title is required"],
        trim: true,
        maxlength: 200,
      },
      hi: {
        type: String,
        trim: true,
        maxlength: 200,
        default: "",
      },
    },

    slug: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
      required: true,
    },

    description: {
      en: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: "",
      },
      hi: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: "",
      },
    },

    category: {
      type: String,
      enum: [
        "MEETING",
        "SOCIAL_WORK",
        "CONFERENCE",
        "RALLY",
        "CAMPAIGN",
        "TRAINING",
        "OTHER",
      ],
      required: [true, "Event category is required"],
    },

    eventDate: {
      type: Date,
      required: [true, "Event date is required"],
    },

    startTime: {
      type: String,
      required: [true, "Event start time is required"],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid start time"],
    },

    endTime: {
      type: String,
      default: null,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid end time"],
    },

    location: {
      venue: {
        type: String,
        trim: true,
        default: "",
      },
      city: {
        type: String,
        trim: true,
        required: [true, "Event city is required"],
      },
      district: {
        type: String,
        trim: true,
        default: "",
      },
      state: {
        type: String,
        trim: true,
        required: [true, "Event state is required"],
      },
      address: {
        type: String,
        trim: true,
        default: "",
      },
      mapUrl: {
        type: String,
        trim: true,
        default: "",
      },
    },

    coverImage: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["UPCOMING", "COMPLETED", "CANCELLED"],
      default: "UPCOMING",
    },

    isPublished: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "userAuth",
      required: true,
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "userAuth",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Automatically update status when an event date has passed.
// This is a display/query concern; it does not overwrite stored status.
eventSchema.index({
  eventDate: 1,
  status: 1,
  isPublished: 1,
});

eventSchema.index({
  category: 1,
  isActive: 1,
});

const Event = mongoose.model("Event", eventSchema);

export default Event;
