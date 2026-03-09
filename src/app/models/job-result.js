import mongoose from "mongoose";

const CollegeResultSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },

    slug: { type: String, unique: true, index: true },

    collegeName: { type: String, required: true },
    examName: { type: String, required: true },

    courseName: { type: String },

    resultStatus: {
      type: String,
      enum: ["Declared", "Not Declared", "Coming Soon"],
      default: "Coming Soon",
    },

    resultExamDate: { type: Date },
    resultReleaseDate: { type: Date },

    resultDownloadUrl: { type: String, required: true },
    officialWebsiteUrl: { type: String },

    description: { type: String },

    downloadInstructions: { type: String },
    detailedMentioned: { type: String },

    faq: { type: String },

    state: { type: String, default: "All India" },

    featuredImage: { type: String },

    seo: {
      allowIndexing: { type: Boolean, default: true },
      metaTitle: String,
      metaKeywords: String,
      metaDescription: String,
    },

    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },

    /* ===== SOFT DELETE SYSTEM ===== */
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  { timestamps: true },
);

export default mongoose.model("CollegeResult", CollegeResultSchema);
