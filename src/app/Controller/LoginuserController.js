import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import staffSchema from "../models/staff-schema.js";
import loginlog from "../models/Attendance-schema.js";
import { recordLogin, recordLogout } from "./loginlogs.js";
import AuthorWriter from "../models/author-writer-schema.js";

export const loginusercontroller = async (req, res) => {
  try {
    const { email, password } = req.body;

    let user = null;
    let userType = "superadmin"; // default
    let isStaff = false;

    /* ===============================
       1️⃣ Super Admin Login
    =============================== */
    user = await User.findOne({ email });

    /* ===============================
       2️⃣ Staff Login (College Admin / Counsellor)
    =============================== */
    if (!user) {
      user = await staffSchema.findOne({ email }).populate("college");
      if (user) {
        userType = "staff";
        isStaff = true;
      }
    }

    /* ===============================
       3️⃣ Author/Writer Login (Editor/Writer)
    =============================== */
    if (!user) {
      user = await AuthorWriter.findOne({ email });

      if (user) {
        userType = "authorWriter";
      }
    }

    /* ===============================
       ❌ User Not Found
    =============================== */
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    /* ===============================
       ✅ Password Match
    =============================== */
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    /* ===============================
       🔐 Status Checks
    =============================== */
    const isUserActive = user.isDeleted ? false : true;

    // Only staff has college status
    const isCollegeActive = isStaff ? !user.college?.isDeleted : true;

    /* ===============================
       🔑 JWT Token
    =============================== */
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,

        // Staff only
        collegeId: isStaff ? user.college?._id : null,

        // Author/Writer Permissions
        permissions: userType === "authorWriter" ? user.permissions : null,

        userType,
        isActive: isUserActive,
        collegeStatus: isCollegeActive ? "active" : "inactive",
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    /* ===============================
       📊 Login Logs (Only for Staff/Superadmin)
    =============================== */
    let loginTime = null;
    let previousLoginTime = null;
    let previousLogoutTime = null;

    if (isUserActive && isCollegeActive && userType !== "authorWriter") {
      const lastLog = await loginlog
        .findOne({ user: user._id })
        .sort({ loginTime: -1 });

      previousLoginTime = lastLog?.loginTime || null;
      previousLogoutTime = lastLog?.logoutTime || null;

      const newLog = await recordLogin(user._id);
      loginTime = newLog.loginTime;
    }

    /* ===============================
       ✅ Response
    =============================== */
    return res.json({
      message: "Login successful",

      token,
      id: user._id,
      role: user.role,

      userType,

      collegeId: isStaff ? user.college?._id : null,

      // AuthorWriter only
      permissions: userType === "authorWriter" ? user.permissions : null,

      isActive: isUserActive,
      collegeStatus: isCollegeActive ? "active" : "inactive",

      loginTime,
      previousLoginTime,
      previousLogoutTime,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: error.message });
  }
};

export const getuserbyid = async (req, res) => {
  try {
    const { _id } = req.params;

    let singleuser = null;

    // 1️⃣ Normal Users
    singleuser = await User.findById(_id);

    // 2️⃣ Staff Users
    if (!singleuser) {
      singleuser = await staffSchema.findById(_id);

      if (singleuser) {
        await singleuser.populate("college");
      }
    }

    // 3️⃣ Author / Writer / Editor Users
    if (!singleuser) {
      singleuser = await AuthorWriter.findById(_id);

      // ❌ No populate here because permissions are embedded
    }

    // ❌ Still Not Found
    if (!singleuser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Login Logs
    const recordlogin = await loginlog.find({ user: _id });

    // ✅ Success Response
    res.status(200).json({
      user: singleuser,
      loggedinuser: recordlogin,
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

export const logoutUserController = async (req, res) => {
  try {
    const userId = req.user.id; // 🔥 from verifyToken

    const log = await recordLogout(userId);

    if (!log) {
      return res.status(400).json({
        message: "No active login session found for user",
      });
    }

    return res.status(200).json({
      message: "Logout successful",
      logoutTime: log.logoutTime,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
