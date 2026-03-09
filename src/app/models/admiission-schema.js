import mongoose from "mongoose";

const admissionSchema = new mongoose.Schema(
  {
    college: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
      unique: true,
    },

    admissionName: {
      type: String,
      default: "",
    },

    // ✅ NEW FIELD (Live Safe)
    slug: {
      type: String,
      default: "",
      unique: true,
      sparse: true, // ⭐ prevents crash for old documents
      trim: true,
    },

    admissionFeaturedImage: {
      type: String,
      default: "",
    },

    about: {
      type: String,
      default: "",
    },

    description: {
      type: String,
      default: "",
    },

    seo: {
      metaTitle: { type: String, default: "" },
      metaDescription: { type: String, default: "" },
      metaKeywords: { type: [String], default: [] },
    },

    // ✅ Soft Delete Fields
    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

export const Admission = mongoose.model("Admission", admissionSchema);
