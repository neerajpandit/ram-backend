
import express from "express";

import {
  getMemberStatistics,
  updateMemberStatistics,
} from "../controllers/memberStatisticsController.js";

import { verifyJWT } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Public membership statistics
router.get("/", getMemberStatistics);

// // Admin-only total member update
// router.patch(
//   "/total",
//   verifyJWT,
//   verifyAdmin,
//   updateTotalMembers
// );

export default router;
