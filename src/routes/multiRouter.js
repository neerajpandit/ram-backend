import express from "express";
import { verifyJWT, isAdmin } from "../middlewares/authMiddleware.js";
import {
  createDistrict,
  createState,
  getDistricts,
  getStates,
  updateDistrict,
  updateState,
} from "../controllers/multiController.js";

const router = express.Router();

router.get("/get-state", getStates);
router.get("/get-dist", getDistricts);

router.post("/state", verifyJWT, isAdmin, createState);
router.patch("/state/:id", verifyJWT, isAdmin, updateState);
router.post("/district", verifyJWT, isAdmin, createDistrict);
router.patch("/district/:id", verifyJWT, isAdmin, updateDistrict);

export default router;