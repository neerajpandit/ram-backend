
import { GetInTouch } from "../models/getInTouch.Model.js";
import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiResponse} from "../utils/ApiResponse.js";

// ==========================================
// CREATE ENQUIRY - PUBLIC
// ==========================================

export const createGetInTouch = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    phoneNumber,
    subject,
    message,
  } = req.body;

  if (!fullName?.trim() || !subject?.trim() || !message?.trim()) {
    return res.status(400).json({
      success: false,
      message: "Please fill all required fields",
    });
  }

  if (!email?.trim() && !phoneNumber?.trim()) {
    return res.status(400).json({
      success: false,
      message: "Email or mobile number is required",
    });
  }

  const enquiry = await GetInTouch.create({
    fullName: fullName.trim(),
    email: email?.trim() || null,
    phoneNumber: phoneNumber?.trim() || null,
    subject: subject.trim(),
    message: message.trim(),
  });

  return ApiResponse(
    res,
    201,
    "Your enquiry has been submitted successfully",
    enquiry
  );
});


// ==========================================
// GET ALL ENQUIRIES - ADMIN
// ==========================================

export const getAllGetInTouch = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const { status, search } = req.query;

  const filter = {};

  if (status) {
    const allowedStatuses = [
      "NEW",
      "IN_PROGRESS",
      "RESOLVED",
      "CLOSED",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid enquiry status",
      });
    }

    filter.status = status;
  }

  if (search?.trim()) {
    const searchRegex = new RegExp(
      search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );

    filter.$or = [
      { fullName: searchRegex },
      { email: searchRegex },
      { phoneNumber: searchRegex },
      { subject: searchRegex },
    ];
  }

  const [enquiries, total] = await Promise.all([
    GetInTouch.find(filter)
      .populate("handledBy", "fullName username")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    GetInTouch.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    message: "Enquiries fetched successfully",
    data: enquiries,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
});


// ==========================================
// GET SINGLE ENQUIRY - ADMIN
// ==========================================

export const getGetInTouchById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid enquiry ID",
    });
  }

  const enquiry = await GetInTouch.findById(id)
    .populate("handledBy", "fullName username");

  if (!enquiry) {
    return res.status(404).json({
      success: false,
      message: "Enquiry not found",
    });
  }

  return ApiResponse(
    res,
    200,
    "Enquiry fetched successfully",
    enquiry
  );
});


// ==========================================
// UPDATE ENQUIRY - ADMIN
// ==========================================

export const updateGetInTouch = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, adminRemarks } = req.body;

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid enquiry ID",
    });
  }

  const allowedStatuses = [
    "NEW",
    "IN_PROGRESS",
    "RESOLVED",
    "CLOSED",
  ];

  if (
    status !== undefined &&
    !allowedStatuses.includes(status)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid enquiry status",
    });
  }

  const updateData = {};

  if (status !== undefined) {
    updateData.status = status;
    updateData.handledBy = req.user._id;
    updateData.handledAt = new Date();
  }

  if (adminRemarks !== undefined) {
    updateData.adminRemarks = adminRemarks.trim();
  }

  if (Object.keys(updateData).length === 0) {
    return res.status(400).json({
      success: false,
      message: "No valid fields provided for update",
    });
  }

  const enquiry = await GetInTouch.findByIdAndUpdate(
    id,
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    }
  ).populate("handledBy", "fullName username");

  if (!enquiry) {
    return res.status(404).json({
      success: false,
      message: "Enquiry not found",
    });
  }

  return ApiResponse(
    res,
    200,
    "Enquiry updated successfully",
    enquiry
  );
});


// ==========================================
// DELETE ENQUIRY - ADMIN
// ==========================================

export const deleteGetInTouch = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid enquiry ID",
    });
  }

  const enquiry = await GetInTouch.findByIdAndDelete(id);

  if (!enquiry) {
    return res.status(404).json({
      success: false,
      message: "Enquiry not found",
    });
  }

  return ApiResponse(
    res,
    200,
    "Enquiry deleted successfully",
    {}
  );
});
