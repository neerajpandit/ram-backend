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
    fullName,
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
  const normalizedName = String(fullName || "").trim();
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
  
//  if (!avatar) {
//   throw new ApiError(400, "Avaatr file required");
//  }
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
            password: password,
            plainPassword:password,
            // User role and active account status
            role: 2,
            accountStatus: "ACTIVE",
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

            fullName: normalizedName,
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
            membershipStatus: "PENDING",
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

export const updateMember1 = asyncHandler(async (req, res) => {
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

  return ApiResponse(res,200, "Member updated successfully", updatedMember);
});



// Normalize Indian mobile number to 10 digits.
const normalizeIndianPhone = (phone) => {
  if (typeof phone !== "string" && typeof phone !== "number") {
    throw new ApiError(400, "Phone number is required");
  }

  let normalized = String(phone).replace(/\D/g, "");

  if (normalized.startsWith("91") && normalized.length === 12) {
    normalized = normalized.slice(2);
  } else if (normalized.startsWith("0") && normalized.length === 11) {
    normalized = normalized.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(normalized)) {
    throw new ApiError(400, "Please enter a valid Indian mobile number");
  }

  return normalized;
};

export const updateMember = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // 1. Validate member ID
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid member ID");
  }

  // 2. Validate authenticated user
  // Assumption: your authentication middleware sets req.user._id.
  const authUserId = req.user?._id;

  if (!authUserId || !mongoose.Types.ObjectId.isValid(authUserId)) {
    throw new ApiError(401, "Unauthorized request");
  }

  const { member: memberPayload = {}, user: userPayload = {} } =
    req.body || {};

  if (
    !memberPayload ||
    typeof memberPayload !== "object" ||
    Array.isArray(memberPayload) ||
    !userPayload ||
    typeof userPayload !== "object" ||
    Array.isArray(userPayload)
  ) {
    throw new ApiError(400, "Invalid profile update payload");
  }

  // 3. Allow only approved fields
  const allowedMemberFields = [
    "fullName",
    "fatherOrHusbandName",
    "age",
    "pinCode",
    "location",
    "address",
  ];

  const allowedUserFields = ["phoneNumber", "email"];

  const memberUpdates = {};
  const userUpdates = {};

  for (const field of allowedMemberFields) {
    if (Object.prototype.hasOwnProperty.call(memberPayload, field)) {
      memberUpdates[field] = memberPayload[field];
    }
  }

  for (const field of allowedUserFields) {
    if (Object.prototype.hasOwnProperty.call(userPayload, field)) {
      userUpdates[field] = userPayload[field];
    }
  }

  if (
    Object.keys(memberUpdates).length === 0 &&
    Object.keys(userUpdates).length === 0
  ) {
    throw new ApiError(400, "No valid profile fields provided");
  }

  // 4. Validate member fields
  if ("fullName" in memberUpdates) {
    if (
      typeof memberUpdates.fullName !== "string" ||
      !memberUpdates.fullName.trim()
    ) {
      throw new ApiError(400, "Full name is required");
    }

    memberUpdates.fullName = memberUpdates.fullName.trim();

    if (memberUpdates.fullName.length > 100) {
      throw new ApiError(400, "Full name cannot exceed 100 characters");
    }
  }

  if ("fatherOrHusbandName" in memberUpdates) {
    if (typeof memberUpdates.fatherOrHusbandName !== "string") {
      throw new ApiError(400, "Invalid father/husband name");
    }

    memberUpdates.fatherOrHusbandName =
      memberUpdates.fatherOrHusbandName.trim();
  }

  if ("age" in memberUpdates) {
    const age = Number(memberUpdates.age);

    if (
      memberUpdates.age === "" ||
      memberUpdates.age === null ||
      !Number.isInteger(age) ||
      age < 18 ||
      age > 120
    ) {
      throw new ApiError(400, "Age must be between 18 and 120");
    }

    memberUpdates.age = age;
  }

  if ("pinCode" in memberUpdates) {
    const pinCode = String(memberUpdates.pinCode).trim();

    if (pinCode && !/^[1-9]\d{5}$/.test(pinCode)) {
      throw new ApiError(400, "Invalid PIN code");
    }

    memberUpdates.pinCode = pinCode;
  }

  if ("location" in memberUpdates) {
    if (typeof memberUpdates.location !== "string") {
      throw new ApiError(400, "Invalid location");
    }

    memberUpdates.location = memberUpdates.location.trim();
  }

  if ("address" in memberUpdates) {
    if (typeof memberUpdates.address !== "string") {
      throw new ApiError(400, "Invalid address");
    }

    memberUpdates.address = memberUpdates.address.trim();
  }

  // 5. Validate login-related fields
  if ("phoneNumber" in userUpdates) {
    userUpdates.phoneNumber = normalizeIndianPhone(
      userUpdates.phoneNumber
    );

    // Member and UserAuth must always have the same phone number.
    memberUpdates.phoneNumber = userUpdates.phoneNumber;
  }

  if ("email" in userUpdates) {
    if (typeof userUpdates.email !== "string") {
      throw new ApiError(400, "Invalid email address");
    }

    const email = userUpdates.email.trim().toLowerCase();

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new ApiError(400, "Invalid email address");
    }

    userUpdates.email = email;
  }

  // 6. Use transaction to update both collections safely.
  const session = await mongoose.startSession();

  let updatedMember;
  let phoneChanged = false;

  try {
    await session.withTransaction(async () => {
      // Only allow the logged-in member to update their own profile.
      const existingMember = await Member.findOne({
        _id: id,
        userAuth: authUserId,
      }).session(session);

      if (!existingMember) {
        throw new ApiError(404, "Member not found");
      }

      const existingUser = await userAuth.findById(authUserId).session(session);

      if (!existingUser) {
        throw new ApiError(404, "User account not found");
      }

      // Check whether phone number is changing.
      phoneChanged =
        "phoneNumber" in userUpdates &&
        userUpdates.phoneNumber !== existingUser.phoneNumber;

      // Check duplicate phone in UserAuth.
      if ("phoneNumber" in userUpdates) {
        const duplicateUser = await userAuth.findOne({
          phoneNumber: userUpdates.phoneNumber,
          _id: { $ne: authUserId },
        }).session(session);

        if (duplicateUser) {
          throw new ApiError(
            409,
            "This phone number is already registered"
          );
        }

        // Also prevent another member record from using this number.
        const duplicateMember = await Member.findOne({
          phoneNumber: userUpdates.phoneNumber,
          _id: { $ne: existingMember._id },
        }).session(session);

        if (duplicateMember) {
          throw new ApiError(
            409,
            "This phone number is already associated with another member"
          );
        }
      }

      // Update Member document.
      Object.assign(existingMember, memberUpdates);

      // Update UserAuth document.
      Object.assign(existingUser, userUpdates);

      // Phone changes invalidate stored refresh-token sessions.
      if (phoneChanged) {
        existingUser.tokenVersion =
          (existingUser.tokenVersion || 0) + 1;

        existingUser.refreshToken = undefined;
        existingUser.refreshTokenExpiresAt = undefined;
      }

      await existingMember.save({ session });
      await existingUser.save({ session });

      updatedMember = await Member.findById(existingMember._id)
        .populate("state", "nameEn nameHi")
        .populate("district", "nameEn nameHi")
        .populate("prakoshth", "nameEn nameHi")
        .session(session);
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "Phone number already exists");
    }

    throw error;
  } finally {
    await session.endSession();
  }

  // 7. Send updated profile without sensitive account fields.
  return ApiResponse(
    res,
    200,
    "Profile updated successfully",
    {
      member: updatedMember,
      phoneChanged,
      message: phoneChanged
        ? "Phone number updated. Please log in again."
        : "Your profile has been updated successfully.",
    }
  );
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
