
import express from "express";

import {
  createGetInTouch,
  getAllGetInTouch,
  getGetInTouchById,
  updateGetInTouch,
  deleteGetInTouch,
} from "../controllers/getInTouchController.js";

import {verifyJWT} from "../middlewares/authMiddleware.js";

const router = express.Router();

// Public
router.post("/", createGetInTouch);

// Admin protected routes
router.get("/", verifyJWT, getAllGetInTouch);
router.get("/:id", verifyJWT, getGetInTouchById);
router.patch("/:id", verifyJWT, updateGetInTouch);
router.delete("/:id", verifyJWT, deleteGetInTouch);

export default router;
