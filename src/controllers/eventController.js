
import mongoose from "mongoose";

import Event from "../models/event.Model.js";
import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiError} from "../utils/ApiError.js";
import {ApiResponse} from "../utils/ApiResponse.js";

const EVENT_CATEGORIES = [
  "MEETING",
  "SOCIAL_WORK",
  "CONFERENCE",
  "RALLY",
  "CAMPAIGN",
  "TRAINING",
  "OTHER",
];

const EVENT_STATUSES = [
  "UPCOMING",
  "COMPLETED",
  "CANCELLED",
];

const getUserId = (req) => req.user?._id || req.user?.id;

const slugify = (value = "") => {
  return value
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const escapeRegex = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validateEventDates = (eventDate, startTime, endTime) => {
  if (!eventDate || Number.isNaN(new Date(eventDate).getTime())) {
    throw new ApiError(400, "Valid event date is required");
  }

  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

  if (!timeRegex.test(startTime || "")) {
    throw new ApiError(400, "Valid start time is required (HH:mm)");
  }

  if (endTime && !timeRegex.test(endTime)) {
    throw new ApiError(400, "Invalid end time (HH:mm)");
  }

  if (endTime && endTime <= startTime) {
    throw new ApiError(400, "End time must be after start time");
  }
};

const generateUniqueSlug = async (title, excludeId = null) => {
  const baseSlug = slugify(title);

  if (!baseSlug) {
    throw new ApiError(400, "Event title cannot generate a valid slug");
  }

  let slug = baseSlug;
  let count = 1;

  while (true) {
    const filter = { slug };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    const existing = await Event.findOne(filter).select("_id");

    if (!existing) return slug;

    count++;
    slug = `${baseSlug}-${count}`;
  }
};

// CREATE EVENT - Admin
export const createEvent = asyncHandler(async (req, res) => {
  const userId = getUserId(req);

  if (!userId || !mongoose.isValidObjectId(userId)) {
    throw new ApiError(401, "Authenticated user not found");
  }

  const {
    title,
    description = {},
    category,
    eventDate,
    startTime,
    endTime,
    location,
    status = "UPCOMING",
    isPublished = false,
  } = req.body;

  if (!title?.en?.trim()) {
    throw new ApiError(400, "English event title is required");
  }

  if (!EVENT_CATEGORIES.includes(category)) {
    throw new ApiError(400, "Invalid event category");
  }

  if (!EVENT_STATUSES.includes(status)) {
    throw new ApiError(400, "Invalid event status");
  }

  if (!location?.city?.trim() || !location?.state?.trim()) {
    throw new ApiError(400, "Event city and state are required");
  }

  validateEventDates(eventDate, startTime, endTime);

  const slug = await generateUniqueSlug(title.en);

  // Supports multer upload or an externally hosted image URL.
  const coverImage = req.file?.path || req.body.coverImage || null;

  const event = await Event.create({
    title: {
      en: title.en.trim(),
      hi: title.hi?.trim() || "",
    },
    slug,
    description: {
      en: description.en?.trim() || "",
      hi: description.hi?.trim() || "",
    },
    category,
    eventDate: new Date(eventDate),
    startTime,
    endTime: endTime || null,
    location,
    coverImage,
    status,
    isPublished: isPublished === true || isPublished === "true",
    createdBy: userId,
  });

  return ApiResponse(res,201,"Event created successfully", event)
  
});

// ADMIN - GET ALL EVENTS
export const getAdminEventList = asyncHandler(async (req, res) => {
  const {
    search = "",
    category,
    status,
    isPublished,
    page = 1,
    limit = 10,
    sortOrder = "-1",
  } = req.query;

  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));

  const filter = { isActive: true };

  if (category) {
    if (!EVENT_CATEGORIES.includes(category)) {
      throw new ApiError(400, "Invalid event category");
    }
    filter.category = category;
  }

  if (status) {
    if (!EVENT_STATUSES.includes(status)) {
      throw new ApiError(400, "Invalid event status");
    }
    filter.status = status;
  }

  if (isPublished !== undefined) {
    filter.isPublished = isPublished === "true";
  }

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");

    filter.$or = [
      { "title.en": regex },
      { "title.hi": regex },
      { "description.en": regex },
      { "description.hi": regex },
      { "location.city": regex },
      { "location.state": regex },
    ];
  }

  const skip = (currentPage - 1) * pageLimit;

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .sort({ eventDate: sortOrder === "1" ? 1 : -1 })
      .skip(skip)
      .limit(pageLimit)
      .lean(),

    Event.countDocuments(filter),
  ]);

  return ApiResponse(res,
      200,
      "Events fetched successfully",
      {
        events,
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit),
      }
  );
});

// PUBLIC - GET PUBLISHED EVENTS
export const getPublicEventList = asyncHandler(async (req, res) => {
  const {
    category,
    status = "UPCOMING",
    page = 1,
    limit = 6,
  } = req.query;

  const currentPage = Math.max(1, Number(page) || 1);
  const pageLimit = Math.min(50, Math.max(1, Number(limit) || 6));

  const filter = {
    isActive: true,
    isPublished: true,
  };

  if (category) {
    if (!EVENT_CATEGORIES.includes(category)) {
      throw new ApiError(400, "Invalid event category");
    }
    filter.category = category;
  }

  if (status !== "ALL") {
    if (!EVENT_STATUSES.includes(status)) {
      throw new ApiError(400, "Invalid event status");
    }
    filter.status = status;
  }

  const skip = (currentPage - 1) * pageLimit;

  const [events, total] = await Promise.all([
    Event.find(filter)
      .select("-createdBy -updatedBy -isActive")
      .sort({ eventDate: status === "COMPLETED" ? -1 : 1 })
      .skip(skip)
      .limit(pageLimit)
      .lean(),

    Event.countDocuments(filter),
  ]);

  return ApiResponse(res,
      200,
      "Public events fetched successfully",
      {
        events,
        total,
        page: currentPage,
        limit: pageLimit,
        totalPages: Math.ceil(total / pageLimit),
      }
  );
});

// PUBLIC - GET EVENT DETAILS BY SLUG
export const getPublicEventDetails = asyncHandler(async (req, res) => {
  const event = await Event.findOne({
    slug: req.params.slug,
    isActive: true,
    isPublished: true,
  }).select("-createdBy -updatedBy -isActive");

  if (!event) {
    throw new ApiError(404, "Event not found");
  }

  return ApiResponse(res, 200, "Event details fetched successfully", event);
});

// ADMIN - GET EVENT DETAILS BY ID
export const getAdminEventDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid event ID");
  }

  const event = await Event.findOne({
    _id: id,
    isActive: true,
  })
    .populate("createdBy", "name email")
    .populate("updatedBy", "name email");

  if (!event) {
    throw new ApiError(404, "Event not found");
  }

  return ApiResponse(res, 200, "Event details fetched successfully", event);
});

// ADMIN - UPDATE EVENT
export const updateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = getUserId(req);

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid event ID");
  }

  const event = await Event.findOne({ _id: id, isActive: true });

  if (!event) {
    throw new ApiError(404, "Event not found");
  }

  const {
    title,
    description,
    category,
    eventDate,
    startTime,
    endTime,
    location,
    status,
    isPublished,
  } = req.body;

  if (title !== undefined) {
    if (!title?.en?.trim()) {
      throw new ApiError(400, "English event title is required");
    }

    event.title = {
      en: title.en.trim(),
      hi: title.hi?.trim() || "",
    };

    event.slug = await generateUniqueSlug(title.en, id);
  }

  if (description !== undefined) {
    event.description = {
      en: description.en?.trim() || "",
      hi: description.hi?.trim() || "",
    };
  }

  if (category !== undefined) {
    if (!EVENT_CATEGORIES.includes(category)) {
      throw new ApiError(400, "Invalid event category");
    }
    event.category = category;
  }

  if (status !== undefined) {
    if (!EVENT_STATUSES.includes(status)) {
      throw new ApiError(400, "Invalid event status");
    }
    event.status = status;
  }

  if (eventDate !== undefined) {
    event.eventDate = new Date(eventDate);
  }

  if (startTime !== undefined) event.startTime = startTime;
  if (endTime !== undefined) event.endTime = endTime || null;

  validateEventDates(
    event.eventDate,
    event.startTime,
    event.endTime
  );

  if (location !== undefined) {
    if (!location.city?.trim() || !location.state?.trim()) {
      throw new ApiError(400, "Event city and state are required");
    }
    event.location = location;
  }

  if (req.file?.path) {
    event.coverImage = req.file.path;
  } else if (req.body.coverImage !== undefined) {
    event.coverImage = req.body.coverImage || null;
  }

  if (isPublished !== undefined) {
    event.isPublished =
      isPublished === true || isPublished === "true";
  }

  event.updatedBy = userId;

  await event.save();

  return ApiResponse(res, 200, "Event updated successfully", event);
});

// ADMIN - SOFT DELETE EVENT
export const deleteEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid event ID");
  }

  const event = await Event.findOneAndUpdate(
    { _id: id, isActive: true },
    {
      $set: {
        isActive: false,
        isPublished: false,
        updatedBy: getUserId(req),
      },
    },
    { new: true }
  );

  if (!event) {
    throw new ApiError(404, "Event not found");
  }

  return res.status(200).json(
    new ApiResponse(res, 200, null, "Event deleted successfully")
  );
});
