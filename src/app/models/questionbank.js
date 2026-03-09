import mongoose from "mongoose";

const questionPaperSchema = new mongoose.Schema(
  {
    /* ==========================
       BASIC DETAILS
    ========================== */
    title: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
    },

    description: {
      type: String,
      trim: true,
    },

    about: {
      type: String,
      trim: true,
    },

    /* ==========================
       UNIVERSAL CATEGORY SYSTEM
    ========================== */

    category: {
      type: String,
      required: true,
      default: "School",
    },

    course: {
      type: String,
      required: true,
      trim: true,
    },
    // Examples:
    // Class 12, BTech, BSc, MBA, CAT

    branch: {
      type: String,
      default: "",
    },
    // Examples:
    // CSE, Mechanical, Physics

    semester: {
      type: Number,
      default: null,
    },
    // Only for BTech/BCA/MBA semester-wise papers

    /* ==========================
       SCHOOL-SPECIFIC FILTERS
       (Optional for UG/PG)
    ========================== */

    classLevel: {
      type: String,
      enum: ["10", "12"],
      default: null,
    },

    board: {
      type: String,
      default: "",
    },
    // CBSE, ICSE, UP Board etc.

    stream: {
      type: String,
      default: "All",
    },

    /* ==========================
       COMMON PAPER DETAILS
    ========================== */

    subject: {
      type: String,
      required: true,
      trim: true,
    },

    year: {
      type: Number,
      required: true,
    },

    /* ==========================
     PDF FILES (Multiple)
    ========================== */

    pdfUrl: {
      type: [String], // Multiple PDF Paths
      required: true,
    },

    /* ==========================
       IMAGES SUPPORT (KEEP SAME)
    ========================== */

    boardLogo: {
      type: String,
      default: "",
    },

    questionBankFeaturedImage: {
      type: String,
      default: "",
    },

    /* ==========================
       FEATURED + SEO SUPPORT
    ========================== */

    isFeatured: {
      type: Boolean,
      default: false,
    },

    pdfOptions: [
      {
        label: String,
        link: String,
      },
    ],

    metaTitle: {
      type: String,
      default: "",
    },

    metaDescription: {
      type: String,
      default: "",
    },

    keywords: [
      {
        type: String,
      },
    ],

    /* ==========================
       ADMIN CONTROL
    ========================== */

    isPublished: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
    },
  },
  { timestamps: true },
);

/* ==========================
   INDEXING (Improved)
========================== */

questionPaperSchema.index({
  category: 1,
  course: 1,
  board: 1,
  branch: 1,
  semester: 1,
  subject: 1,
  year: -1,
});

export default mongoose.model("QuestionPaper", questionPaperSchema);
