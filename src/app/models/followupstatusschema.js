import mongoose from "mongoose";

const followUpStatusSchema = new mongoose.Schema(
  {
    statusName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Template",
      required: true,
    },

    // ✅ Soft delete flag
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("FollowUpStatus", followUpStatusSchema);
