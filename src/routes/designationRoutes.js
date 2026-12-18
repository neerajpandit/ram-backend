
import express from "express";

import {verifyJWT} from "../middlewares/authMiddleware.js";

import {
  createDesignation,
  getAllDesignations,
  getDesignationsByLevel,
  updateDesignation,
} from "../controllers/designationController.js";

const router = express.Router();

router.post(
  "/",
  verifyJWT,
  createDesignation
);

// Get all designations with filters and pagination
router.get("/", verifyJWT, getAllDesignations);

// Get designations by organizational level
router.get("/level/:level", verifyJWT, getDesignationsByLevel);

router.patch(
  "/:id",
  verifyJWT,
  updateDesignation
);


export default router;
