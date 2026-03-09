import mongoose from "mongoose";

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },

    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      default: null,
    },

    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    order: { type: Number, default: 0 },

    isActive: { type: Boolean, default: true }, // ✅ soft delete flag
  },
  { timestamps: true }
);

export const FAQ = mongoose.models.FAQ || mongoose.model("FAQ", faqSchema);
