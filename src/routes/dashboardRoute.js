import express from "express";


import { verifyJWT } from "../middlewares/authMiddleware.js";
import {getMemberDashboard} from "../controllers/dashboardController.js";

const router = express.Router();

router.get("/member",verifyJWT, getMemberDashboard);

export default router;
