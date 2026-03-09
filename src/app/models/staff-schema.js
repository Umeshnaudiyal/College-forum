import mongoose from "mongoose";

const staffSchema = new mongoose.Schema(
  {
    profilePhoto: {
      type: String, // URL or file path from multer upload
      required: false,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
      // enum: ["Teaching", "Non-Teaching", "Admin", "Other"], // Example types
    },
    college: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College", // Reference to College model
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true, // ✅ ACTIVE by default
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    mobile: {
      type: String,
      required: true,
    },
    dob: {
      type: Date,
    },
    gender: {
      type: String,
      // enum: ["Male", "Female", "Other"],
      required: true,
    },
    maritalStatus: {
      type: String,
      // enum: ["Single", "Married", "Divorced", "Widowed"],
      // required: true,
    },
    dateOfJoining: {
      type: Date,
    },
    password: {
      type: String,
      required: true,
    },
    country: {
      type: String,
      required: true,
    },
    state: {
      type: String,
      required: true,
    },
    city: {
      type: String,
      required: true,
    },
    address: {
      type: String,
      required: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

export default mongoose.model("Staff", staffSchema);
