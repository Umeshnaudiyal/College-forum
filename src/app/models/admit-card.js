import mongoose from "mongoose";

const CollegeAdmitCardSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, unique: true },

    collegeName: { type: String, required: true },
    examName: { type: String, required: true },
    courseName: { type: String },

    releaseDate: { type: Date },
    examinationDate: { type: Date },
    examinationTime: { type: String },

    examinationMode: {
      type: String,
      enum: ["Online", "Offline", "CBT", "OMR"],
    },

    admitCardstatus: { type: String },

    admitCardUrl: { type: String, required: true },
    officialWebsiteUrl: { type: String },

    syllabusUrl: { type: String },
    previousYearPaperUrl: { type: String },

    description: { type: String },
    downloadInstructions: { type: String },
    importantInstructions: { type: String },

    department: { type: String },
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

    // ✅ SOFT DELETE
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("CollegeAdmitCard", CollegeAdmitCardSchema);
