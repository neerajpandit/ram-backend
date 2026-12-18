
import { Router } from "express";

import {
  createEvent,
  getAdminEventList,
  getPublicEventList,
  getPublicEventDetails,
  getAdminEventDetails,
  updateEvent,
  deleteEvent,
} from "../controllers/eventController.js";

import { verifyJWT } from "../middlewares/authMiddleware.js";

const router = Router();

// Public website APIs
router.get("/public", getPublicEventList);
router.get("/public/:slug", getPublicEventDetails);

// Admin APIs
router.use(verifyJWT);

router.post("/", createEvent);
router.get("/", getAdminEventList);
router.get("/:id", getAdminEventDetails);
router.patch("/:id", updateEvent);
router.delete("/:id", deleteEvent);

export default router;
