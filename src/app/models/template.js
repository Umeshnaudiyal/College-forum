import mongoose from "mongoose";

const templateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    whatsapp: {
      message: {
        type: String,
        default: "",
      },
      attachment: {
        type: String, // file path
        default: null,
      },
    },

    email: {
      subject: {
        type: String,
        default: "",
      },
      body: {
        type: String,
        default: "",
      },
      attachment: {
        type: String, // file path
        default: null,
      },
    },

    college: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College", // Reference to College model
      required: true,
    },

    isDeleted: {
      type: Boolean,
      default: false, // 🔥 soft delete flag
    },
  },

  { timestamps: true }
);

const Template = mongoose.model("Template", templateSchema);
export default Template;
