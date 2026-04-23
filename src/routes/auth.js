import express from "express";
import User from "../app/models/User.js";
import { updatecourse } from "../app/Controller/CourseController.js";
import Createsuperadmin, {
  updateUserProfile,
} from "../app/Controller/Createuser.js";
import loginuser from "../app/Controller/loginController.js";
import {
  getuserbyid,
  loginusercontroller,
  logoutUserController,
} from "../app/Controller/LoginuserController.js";
import { verifyToken } from "../app/middleware/Auth.js";
import { getloginlogs } from "../app/Controller/loginlogs.js";
import { protectLocalUser } from "../app/middleware/localusermiddleware.js";
import upload from "../app/middleware/uploadmulter.js";
import {
  createAuthorWriter,
  getAllAuthorWriters,
  getSingleAuthorWriter,
  restoreAuthorWriter,
  softDeleteAuthorWriter,
  toggleActiveStatus,
  updateAuthorWriter,
} from "../app/Controller/authorController.js";
import {
  getLogoutLogs,
  getLogoutStats,
  saveLogoutLog,
} from "../app/Controller/logoutlogs.js";

// import authenticateJWT from '../app/middleware/Auth.js'

const router = express.Router();

router.post("/create-user", Createsuperadmin);

router.post("/", loginuser);

router.post("/login", loginusercontroller);

router.get("/getuser/:_id", getuserbyid);

router.get("/getuserlogs/:_id", getloginlogs);

router.post("/logout", verifyToken, logoutUserController);

router.put(
  "/user/update-profile/:id",
  upload.fields([
    { name: "userAvatar", maxCount: 1 }, // ✅ NEW FIELD
  ]),
  updateUserProfile,
);

router.post(
  "/author-writer/create",
  upload.fields([{ name: "authorAvatar", maxCount: 1 }]),
  createAuthorWriter,
);

router.put(
  "/author-writer/:id",
  upload.fields([{ name: "authorAvatar", maxCount: 1 }]),
  updateAuthorWriter,
);

router.get("/author-writer", getAllAuthorWriters);

router.get("/author-writer/:id", getSingleAuthorWriter);

router.delete("/author-writer/:id", softDeleteAuthorWriter);

router.put("/author-writer/restore/:id", restoreAuthorWriter);

router.put("/author-writer/toggle-active/:id", toggleActiveStatus);

// GET today's work stats before logout modal
router.get("/logout-stats/:staffId", getLogoutStats);

// POST save logout log entry
router.post("/save-logout-log", saveLogoutLog);

// GET all logout logs (admin reporting)
router.get("/logout-logs", getLogoutLogs);

export default router;
