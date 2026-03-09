import mongoose, { model } from "mongoose";

const Universityschema = new mongoose.Schema(
  {
    universityName: {
      type: String,
      required: [true, "Universityname is required"],
      trim: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    college: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "College", // Reference to College model
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("University", Universityschema);
