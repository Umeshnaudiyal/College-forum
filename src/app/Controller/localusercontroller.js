import jwt from "jsonwebtoken";
import { generateOTP, otpExpiryTime } from "../utils/otp.js";
import localuser from "../models/localuser.js";
import { sendOtpEmail } from "../utils/sendsms.js";
import { sendOtpWhatsApp } from "../utils/sendwhatsappotp.js";

/* =====================
   SEND OTP (EMAIL)
===================== */

export const sendOtp = async (req, res) => {
  try {
    const { email, fullName, mobile, mode } = req.body;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Valid email is required",
      });
    }

    const existingUser = await localuser.findOne({ email });

    // REGISTER FLOW
    if (mode === "register" && existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered. Please login.",
      });
    }

    // LOGIN FLOW
    if (mode === "login" && !existingUser) {
      return res.status(404).json({
        success: false,
        message: "Email not registered. Please register first.",
      });
    }

    let user = existingUser;
    if (!user) {
      user = new localuser({ email, fullName, mobile });
    }

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpiry = otpExpiryTime();
    await user.save();

    // ✅ Send OTP Email
    await sendOtpEmail(email, otp);

    // ✅ Send OTP WhatsApp
    console.log(user.mobile, user.fullName, user.otp);
    if (user.mobile) {
      await sendOtpWhatsApp(user.mobile, user.fullName, user.otp);
    }

    res.json({
      success: true,
      message: "OTP sent to email and WhatsApp",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

/* =====================
   VERIFY OTP
===================== */

export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await localuser.findOne({ email });

    if (!user || user.otp !== otp || user.otpExpiry < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    // ✅ Mark verified
    user.isVerified = true;
    user.otp = undefined;
    user.otpExpiry = undefined;
    await user.save();

    // ✅ Create token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    // ✅ Send clean user object (no sensitive fields)
    const safeUser = {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
    };

    res.json({
      success: true,
      token,
      user: safeUser, // 👈 frontend will receive ALL details here
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
