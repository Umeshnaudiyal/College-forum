import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },

    page: {
      type: String,
      required: true,
    },

    position: {
      type: String,
      enum: ["top", "middle", "bottom", "sidebar"],
      default: "top",
    },

    bannerImage: [
      {
        image: {
          type: String,
          required: true,
        },
        link: {
          type: String,
          default: "",
        },
      },
    ],

    priority: {
      type: Number,
      default: 1,
    },

    status: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model("Banner", bannerSchema);
