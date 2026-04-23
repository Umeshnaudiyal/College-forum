import mongoose from "mongoose";

const awardSchema = new mongoose.Schema(
  {
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
      index: true, // improves query performance when fetching awards by college
    },

    awardName: {
      type: String,
      required: true,
      trim: true,
    },

    awardedBy: {
      type: String,
      required: true,
      trim: true,
    },

    awardYear: {
      type: Number,
      required: true,
      min: 1900,
      max: new Date().getFullYear() + 1,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },

    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("Award", awardSchema);
