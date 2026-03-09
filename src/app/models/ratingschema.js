import mongoose from "mongoose";

const RatingSchema = new mongoose.Schema(
  {
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true, // 🔥 IMPORTANT
    },

    message: {
      type: String,
      default: "",
    },

    categories: {
      agriculture: { type: Number, default: 0 },
      paramedical: { type: Number, default: 0 },
      engineering: { type: Number, default: 0 },
      management: { type: Number, default: 0 },
      it: { type: Number, default: 0 },
    },

    status: {
      type: String,
      default: "pending",
    },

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

/**
 * 🔐 ONE EMAIL → ONE COLLEGE → ONE ACTIVE RATING
 * Partial index avoids breaking old / deleted data
 */
RatingSchema.index(
  { email: 1, collegeId: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  },
);

export default mongoose.model("Rating", RatingSchema);
