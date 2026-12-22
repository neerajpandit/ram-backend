import express from "express";
import {registerUser, loginUser, logoutUser, changeCurrentPassword, forgotPassword, resetPassword, refreshAccessToken, currentUser, updateUserByAdmin } from "../controllers/userAuthController.js";
import { superLogger } from "../utils/superLogger.js";
import {isAdmin, verifyJWT} from "../middlewares/authMiddleware.js"
import generateCaptcha from "../controllers/generateCaptcha.js";
import validateCaptchaMiddleware from "../utils/captcha.js";
import {sensitiveApiRateLimiter} from "../middlewares/limiter.js"

const router = express.Router();

router.use(superLogger);

router.post("/admin/signup", registerUser);
router.post(
  "/admin/signin",
  sensitiveApiRateLimiter(),
  validateCaptchaMiddleware,
  loginUser,
);
router.post("/logout",verifyJWT,logoutUser);
router.post("/generate-captcha", generateCaptcha);
router.post("/change-password", verifyJWT, changeCurrentPassword);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/refresh-token", refreshAccessToken);
router.post("/current-user",verifyJWT,currentUser);
//update user by admin
router.put("/update-user/:userId",verifyJWT,isAdmin,updateUserByAdmin);

export default router;
