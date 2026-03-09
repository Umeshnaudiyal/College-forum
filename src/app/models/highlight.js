import mongoose from "mongoose";

const collegeHighlightSchema = new mongoose.Schema(
  {
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
      unique: true, // one record per college
    },

    courses: { type: String },
    students: { type: String },
    campus: { type: String },
    faculty: { type: String },
    placements: { type: String },
    partners: { type: String },
  },
  { timestamps: true }
);

const collegehiglights = mongoose.model(
  "CollegeHighlight",
  collegeHighlightSchema
);
export default collegehiglights;
