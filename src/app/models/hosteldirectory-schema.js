// models/HostelDirectory.js

import mongoose from "mongoose";

const hostelDirectorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },

    city: {
      type: String,
      required: true,
    },

    college: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true, // 👈 soft delete flag
    },

    hostels: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Hostel",
      },
    ],

    metaTitle: String,

    metaDescription: String,

    hosteltype: {
      type: String,
      default: "boys",
    },

    metaKeywords: [
      {
        type: String,
      },
    ],

    ogImage: {
      url: {
        type: String,
      },
      alt: {
        type: String,
        trim: true,
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("HostelDirectory", hostelDirectorySchema);
