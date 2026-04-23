import mongoose from "mongoose";

const feeStructureSchema = new mongoose.Schema(
  {
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
    },

    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      // required: true,
    },

    feesPerYear: {
      type: Number,
      required: true,
    },

    eligibilityCriteria: {
      type: String,
      required: true,
    },

    feeStructurePdf: {
      type: String, // File path or URL
    },
  },
  { timestamps: true },
);

export default mongoose.model("FeeStructure", feeStructureSchema);
