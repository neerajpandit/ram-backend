import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken";
import { userAuth } from "../models/userAuth.Model.js";


import { timingSafeEqual } from 'crypto';
// Cookie configuration
const getCookieOptions = (maxAge) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge,
  path: '/',
});

const ACCESS_TOKEN_MAX_AGE = 2 * 24 * 60 * 60 * 1000;
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

// Compare stored refresh token safely
const safeTokenCompare = (token1, token2) => {
  if (!token1 || !token2) return false;

  const buffer1 = Buffer.from(token1);
  const buffer2 = Buffer.from(token2);

  return (
    buffer1.length === buffer2.length &&
    timingSafeEqual(buffer1, buffer2)
  );
};

export const verifyJWT = asyncHandler(async (req, res, next) => {
  const accessToken =
    req.cookies?.accessToken ||
    req.headers.authorization?.replace(/^Bearer\s+/i, '');
  // 1. Try access token first
  if (accessToken) {
    try {
      const decoded = jwt.verify(
        accessToken,
        process.env.ACCESS_TOKEN_SECRET
      );

      const user = await userAuth.findOne({
        _id: decoded._id || decoded.userId,
        status: '0',
      }).select('-password -plainPassword -refreshToken');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Session invalid. Please login again.',
        });
      }

      req.user = user;
      return next();

    } catch (error) {
      // Refresh only when access token is expired.
      // Invalid signatures should not trigger refresh.
      if (error.name !== 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Access token invalid. Please login again.',
        });
      }
    }
  }

  // 2. Access token missing or expired: check refresh token
  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({
      success: false,
      message: 'Session expired. Please login again.',
    });
  }

  let decodedRefresh;

  try {
    decodedRefresh = jwt.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );
  } catch (error) {
    // res.clearCookie('accessToken', getCookieOptions(0));
    // res.clearCookie('refreshToken', getCookieOptions(0));

    return res.status(401).json({
      success: false,
      message: 'Refresh token expired or invalid. Please login again.',
    });
  }

  // 3. Verify user and stored refresh token
  const user = await userAuth.findOne({
    _id: decodedRefresh._id || decodedRefresh.userId,
    status: '0',
  }).select('+refreshToken');
  console.log("user", user);
  console.log("same", safeTokenCompare(user.refreshToken, refreshToken));

  if (!user || !safeTokenCompare(user.refreshToken, refreshToken)) {
    console.log("Refresh token mismatch or user not found");
    // res.clearCookie('accessToken', getCookieOptions(0));
    // res.clearCookie('refreshToken', getCookieOptions(0));
  
    return res.status(401).json({
      success: false,
      message: 'Invalid session. Please login again.',
    });
  }

  // 4. Generate new tokens
  const tokenPayload = {
    _id: user._id,
    tokenVersion: user.tokenVersion,
  };

  const newAccessToken = jwt.sign(
    {
      _id: user._id,
      role: user.role,
      phoneNumber: user.phoneNumber,
      tokenVersion: user.tokenVersion,
    },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: '2d' }
  );

  const newRefreshToken = jwt.sign(
    tokenPayload,
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: '7d' }
  );

  // 5. Save rotated refresh token in database
  user.refreshToken = newRefreshToken;
  await user.save({ validateBeforeSave: false });

  // 6. Set new cookies
  res.cookie(
    'accessToken',
    newAccessToken,
    getCookieOptions(ACCESS_TOKEN_MAX_AGE)
  );

  res.cookie(
    'refreshToken',
    newRefreshToken,
    getCookieOptions(REFRESH_TOKEN_MAX_AGE)
  );

  // 7. Attach user and continue original request
  req.user =user;

  return next();
});


export const isAdmin = asyncHandler(async (req, res, next) => {
    try {
        const user = req.user; // Get user information attached to the request        
        // Check if the user is an admin
        if (user.role !== 0 && user.role !==1) {
            return res.status(401).json({
              success: false,
              statusCode: 401,
              message: "You are Not Authrized this action",
            });
        }

        next(); // User is admin, proceed to the next middleware or route handler
    } catch (error) {
        return res.status(401).json({
          success: false,
          statusCode: 401,
          message: error?.message || "Invalid access token",
        });
        
    }
});

export const isSuperAdmin = asyncHandler(async (req, res, next) => {
    try {
        const user = req.user; // Get user information attached to the request

        // Check if the user is an admin
        if (user.role !== "0") {
            throw new ApiError(
                403,
                "You are not authorized to perform this action its only for superadmin"
            );
        }

        next(); // User is admin, proceed to the next middleware or route handler
    } catch (error) {
        next(error); // Pass any errors to the error handler middleware
    }
});

export const verifyCallbackToken = asyncHandler(async(req, res, next) => {
  const token = req.query.token;
console.log("token",token);


if (!token) {
  return res.status(401).json({
    success: false,
    statusCode: 401,
    message: "Unauthorized request",
  });
}


  try {
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);
    const user = await userAuth
            .findById(decodedToken?._id || decodedToken?.userId)
            .select("-password -refreshToken");

        if (!user) {
            return res
                .status(401)
                .json({
                    success: false,
                    statusCode: 401,
                    message: "Invalid access token",
                });
        }

        req.user = user;
  } catch (err) {
    req.user = null;
  }
  next();

});
