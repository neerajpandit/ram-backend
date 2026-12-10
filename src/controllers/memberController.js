import mongoose from "mongoose";
import { Member } from "../models/member.Model.js";
import { State,District } from "../models/multiSchema.Model.js";
import { Prakoshth } from "../models/prakoshth.Model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Counter } from "../models/counter.Model.js";
import { userAuth } from "../models/userAuth.Model.js";
import path from "path";
import fs from "fs/promises";
import { UPLOAD_DIR } from "../config/constants.js";
import crypto from "crypto";
/**
 * CREATE MEMBER
 */
const saveAvatar = async (file,phoneNumber) => {
  if (!file) return undefined;

  const extension = path.extname(file.originalname).toLowerCase();

  const allowedExtensions = [".jpg", ".jpeg", ".png"];

  if (!allowedExtensions.includes(extension)) {
    throw new ApiError(400, "Avatar must be JPG, JPEG, or PNG");
  }

  // const filename = `${crypto.randomUUID()}${extension}`;

const randomNumber = `${crypto.randomInt(10000000000, 99999999999)}`;

const phoneNo = String(phoneNumber).replace(/\D/g, "");

const filename = `${phoneNo}-${randomNumber}${extension}`;

  await fs.mkdir(UPLOAD_DIR, { recursive: true });

  const filePath = path.join(UPLOAD_DIR, filename);

  await fs.writeFile(filePath, file.buffer);

  return filename;
};

export const createMember1 = asyncHandler(async (req, res) => {
  const {
    name,
    phoneNumber,
    voterId,
    fatherOrHusbandName,
    age,
    address,
    pinCode,
    state,
    district,
    constituency,
    pollingStation,
    prakoshth,
    location,
    formDate,
  } = req.body;

  // Check phone number
  const existingMobile = await Member.findOne({ phoneNumber });
  if (existingMobile) {
    throw new ApiError(409, "Member already registered with this Phone Number");
  }

  // Check voter id
  if (voterId) {
    const existingVoter = await Member.findOne({ voterId });
    if (existingVoter) {
      throw new ApiError(409, "Member already registered with this voterId");
    }
  }

const counter = await Counter.findOneAndUpdate(
  { name: "memberFormNumber" },
  { $inc: { seq: 1 } },
  { new: true, upsert: true },
);

const seqNumber = counter.seq.toString().padStart(6, "0");

// Get current month & year
const now = new Date();
const month = String(now.getMonth() + 1).padStart(2, "0");
const year = now.getFullYear();

// Generate Form Number
const formNumber = `RAM-MEM-${year}${month}-${seqNumber}`;

  const member = await Member.create({
    name,
    phoneNumber,
    voterId,
    fatherOrHusbandName,
    age,
    address,
    pinCode,
    state,
    district,
    constituency,
    pollingStation,
    prakoshth,
    location,
    formDate,
    formNumber,
  });

  return ApiResponse(res, 201, "Member registered successfully", member);
});


export const createMember = asyncHandler(async (req, res) => {
  const {
    name,
    phoneNumber,
    password,
    email,
    pinCode,
    fatherOrHusbandName,
    age,
    address,
    state,
    district,
    prakoshth,
    location,
    formDate,
    declarence,
    ref_code,
  } = req.body;

  // 1. Normalize string inputs
  const normalizedName = String(name || "").trim();
  const normalizedEmail = email?.trim()?.toLowerCase() || undefined;
  const normalizedPhoneInput = String(phoneNumber || "").trim();
  const normalizedPinCode = String(pinCode || "").trim();
  const normalizedFatherName = fatherOrHusbandName?.trim();
  const normalizedAddress = address?.trim();
  const normalizedLocation = location?.trim();
  const normalizedDeclaration = declarence?.trim();
  const normalizedRefCode = ref_code?.trim();

  // 2. Basic validation
  if (!normalizedName) {
    throw new ApiError(400, "Member name is required");
  }

  if (!normalizedPhoneInput) {
    throw new ApiError(400, "Phone number is required");
  }

  if (typeof password !== "string" || password.trim().length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters");
  }

  // 3. Email validation
  if (
    normalizedEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    throw new ApiError(400, "Please provide a valid email address");
  }

  // 4. Normalize Indian phone number
  const digits = normalizedPhoneInput.replace(/\D/g, "");

  const normalizedPhone =
    digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits;

  if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
    throw new ApiError(400, "Please provide a valid Indian mobile number");
  }

  // 5. PIN code validation
  if (
    normalizedPinCode &&
    !/^[1-9]\d{5}$/.test(normalizedPinCode)
  ) {
    throw new ApiError(400, "Invalid PIN code");
  }

  // 6. Age validation


  // 7. Normalize and validate MongoDB ObjectIds
  const normalizeObjectId = (id, field) => {
    if (id === undefined || id === null || String(id).trim() === "") {
      return undefined;
    }

    const normalizedId = String(id).trim();

    if (!mongoose.isValidObjectId(normalizedId)) {
      throw new ApiError(400, `Invalid ${field} ID`);
    }

    return normalizedId;
  };

  const normalizedState = normalizeObjectId(state, "state");
  const normalizedDistrict = normalizeObjectId(district, "district");
  const normalizedPrakoshth = normalizeObjectId(prakoshth, "prakoshth");

  // 8. Validate form date
  let parsedFormDate;

  if (formDate?.trim()) {
    parsedFormDate = new Date(formDate.trim());

    if (Number.isNaN(parsedFormDate.getTime())) {
      throw new ApiError(400, "Invalid form date");
    }
  }

  // 9. Get avatar filename from Multer
  // const avatar = req.file?.originalname || undefined;
  const avatar = await saveAvatar(req.file,phoneNumber);
  
 if (!avatar) {
  throw new ApiError(400, "Avaatr file required");
 }
  // 10. Start MongoDB transaction
  const session = await mongoose.startSession();

  let createdMember;
  let createdUser;

  try {
    await session.withTransaction(async () => {

      // 11. Check existing authentication account
      const existingUser = await userAuth.findOne({
        phoneNumber: normalizedPhone,
      }).session(session);

      if (existingUser) {
        throw new ApiError(
          409,
          "An account already exists with this phone number"
        );
      }

      // 12. Check existing member
      const existingMember = await Member.findOne({
        phoneNumber: normalizedPhone,
      }).session(session);

      if (existingMember) {
        throw new ApiError(
          409,
          "Member already registered with this phone number"
        );
      }

      // 13. Validate state
      let stateDoc;

      if (normalizedState) {
        stateDoc = await State.findById(normalizedState).session(session);

        if (!stateDoc) {
          throw new ApiError(404, "Selected state not found");
        }
      }

      // 14. Validate district and state relationship
      if (normalizedDistrict) {
        if (!stateDoc) {
          throw new ApiError(400, "Please select a state first");
        }

        const districtDoc = await District.findOne({
          _id: normalizedDistrict,
          state: stateDoc._id,
        }).session(session);

        if (!districtDoc) {
          throw new ApiError(
            400,
            "Selected district does not belong to selected state"
          );
        }
      }

      // 15. Validate Prakoshth
      if (normalizedPrakoshth) {
        const prakoshthDoc = await Prakoshth.findOne({
          _id: normalizedPrakoshth,
          status: true,
        }).session(session);

        if (!prakoshthDoc) {
          throw new ApiError(
            404,
            "Selected Prakoshth not found or inactive"
          );
        }
      }

      // 16. Create authentication account
      const [user] = await userAuth.create(
        [
          {
            fullName: normalizedName,
            phoneNumber: normalizedPhone,
            email: normalizedEmail,
            password,

            // User role and active account status
            role: 2,
            status: "0",
          },
        ],
        { session }
      );

      createdUser = user;

      // 17. Generate application number
      const counter = await Counter.findOneAndUpdate(
        { name: "memberFormNumber" },
        { $inc: { seq: 1 } },
        {
          new: true,
          upsert: true,
          setDefaultsOnInsert: true,
          session,
        }
      );

      const seqNumber = String(counter.seq).padStart(6, "0");

      const now = new Date();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const year = now.getFullYear();

      const applicationNo = `RAM-MEM-${year}${month}-${seqNumber}`;

      // 18. Create member profile
      const [member] = await Member.create(
        [
          {
            userAuth: user._id,
            applicationNo,

            name: normalizedName,
            phoneNumber: normalizedPhone,
            pinCode: normalizedPinCode || undefined,

            avatar,

            fatherOrHusbandName: normalizedFatherName,
            // age: memberAge,
            address: normalizedAddress,

            state: normalizedState,
            district: normalizedDistrict,
            prakoshth: normalizedPrakoshth,

            location: normalizedLocation,
            formDate: parsedFormDate,
            declarence: normalizedDeclaration,
            ref_code: normalizedRefCode,

            status: "pending",
          },
        ],
        { session }
      );

      createdMember = member;
    });

    // 19. Success response
    return ApiResponse(
      res,
      201,
      "Member registered successfully",
      {
        member: createdMember,
        account: {
          _id: createdUser._id,
          fullName: createdUser.fullName,
          phoneNumber: createdUser.phoneNumber,
          role: createdUser.role,
          status: createdUser.status,
        },
      }
    );

  } catch (error) {
    console.log("error",error)
    if (error.code === 11000) {
      throw new ApiError(
        409,
        "An account or member already exists with this information"
      );
    }

    throw error;

  } finally {
    await session.endSession();
  }
});

/**
 * GET MEMBERS WITH FILTER
 */

export const getMembers = asyncHandler(async (req, res) => {
  const { state, district, prakoshth, page = 1, limit = 10 } = req.query;

  const filter = {};

  if (state) filter.state = state;
  if (district) filter.district = district;
  if (prakoshth) filter.prakoshth = prakoshth;

  const skip = (page - 1) * limit;

  const members = await Member.find(filter)
    .populate("state district prakoshth")
    .skip(skip)
    .limit(Number(limit))
    .sort({ createdAt: -1 });

  const total = await Member.countDocuments(filter);

  return ApiResponse(res, 200, "Members fetched successfully", {
      total,
      page: Number(page),
      limit: Number(limit),
      members,
    })
  
});

/**
 * GET MEMBER BY ID
 */

export const getMemberById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid member id");
  }

  const member = await Member.findById(id).populate(
    "state district prakoshth",
  );

  if (!member) {
    throw new ApiError(404, "Member not found");
  }

  return ApiResponse(res, 200, "Member fetched successfully", member);
});

/**
 * UPDATE MEMBER
 */

export const updateMember = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid member id");
  }

  const member = await Member.findById(id);

  if (!member) {
    throw new ApiError(404, "Member not found");
  }

  const updatedMember = await Member.findByIdAndUpdate(id, req.body, {
    new: true,
    runValidators: true,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, updatedMember, "Member updated successfully"));
});

/**
 * DELETE MEMBER
 */

export const deleteMember = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid member id");
  }

  const member = await Member.findById(id);

  if (!member) {
    throw new ApiError(404, "Member not found");
  }

  await Member.findByIdAndDelete(id);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Member deleted successfully"));
});
