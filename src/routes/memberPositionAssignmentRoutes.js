
import { Router } from "express";

import {
  createPositionAssignment,
  getPositionAssignmentList,
  getPositionAssignmentDetails,
  endPositionAssignment,
} from "../controllers/memberPositionAssignmentController.js";

import { verifyJWT } from "../middlewares/authMiddleware.js";

const router = Router();

// All assignment routes require authentication.
router.use(verifyJWT);

// Create a new appointment
router.post("/", createPositionAssignment);

// Get all appointments with search and filters
router.get("/", getPositionAssignmentList);

// Get one appointment
router.get("/:id", getPositionAssignmentDetails);

// Complete, remove, replace or cancel an appointment
router.patch("/:id/end", endPositionAssignment);

export default router;
