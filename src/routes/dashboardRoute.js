import express from "express";

import { verifyJWT } from "../middlewares/authMiddleware.js";
import {
  getMemberDashboard,
  getSuperAdminDashboardOverview,
} from "../controllers/dashboardController.js";

const router = express.Router();

router.get("/member", verifyJWT, getMemberDashboard);
router.get("/super-admin/overview", verifyJWT, getSuperAdminDashboardOverview);

export default router;