import express from "express";

import {
  createMember,
  getMembers,
  getMemberById,
  updateMember,
  deleteMember,
} from "../controllers/memberController.js";
import { downloadMemberForm } from "../services/downloadForm.js";
import { upload } from "../utils/multer.js";
import { verifyJWT } from "../middlewares/authMiddleware.js";

// import { createMemberSchema } from "../validators/member.validator.js";

const router = express.Router();

router.post("/",upload.single("avatar"),createMember);

router.get("/",verifyJWT, getMembers);

router.get("/:id",verifyJWT, getMemberById);

router.patch("/:id",verifyJWT, updateMember);

router.delete("/:id",verifyJWT, deleteMember);

router.get("/member-form/:memberId", downloadMemberForm);
export default router;
