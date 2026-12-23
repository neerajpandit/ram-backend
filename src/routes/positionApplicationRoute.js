import { Router } from "express";

import {
  applyForPosition,
  getMyPositionApplications
} from "../controllers/positionApplicationController.js";

import {verifyJWT} from "../middlewares/authMiddleware.js";

const router = Router();

router.post(
  "/apply",
  verifyJWT,
  applyForPosition
);

router.get(
  "/my-applications",
  verifyJWT,
  getMyPositionApplications
);

// router.get(
//   "/:applicationId",
//   verifyJWT,
//   getPositionApplicationById
// );

export default router;