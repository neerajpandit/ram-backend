import express from "express";
import rateLimit from "express-rate-limit";
import { verifyMembershipByToken } from "../controllers/memberController.js";

const router = express.Router();

const verificationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({
      success: false,
      message: "Too many verification attempts. Please try again later.",
    }),
});

router.get(
  "/verify-membership/:token",
  verificationLimiter,
  verifyMembershipByToken,
);

export default router;