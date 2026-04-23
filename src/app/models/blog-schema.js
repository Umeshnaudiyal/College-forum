import mongoose from "mongoose";

const BlogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },

    authorName: {
      type: String,
      required: true,
    },

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "authorWriterUser",
      default: null,
      index: true,
    },

    showPopup: {
      type: Boolean,
      default: false,
    },

    category: {
      type: String,
      required: true,
    },

    content: {
      type: String,
      required: true,
    },

    allowIndex: {
      type: Boolean,
      default: true,
    },

    metaTitle: {
      type: String,
      default: "",
    },

    metaKeywords: {
      type: String,
      default: "",
    },

    metaDescription: {
      type: String,
      default: "",
    },

    featuredImage: {
      type: String,
      default: "",
    },

    featuredAlt: {
      type: String,
      default: "",
    },
    collegeId: {
      type: String,
    },
    featuredTitle: {
      type: String,
      default: "",
    },

    slug: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    faq: [
      {
        question: {
          type: String,
          // required: true,
          trim: true,
        },
        answer: {
          type: String,
          // required: true,
          trim: true,
        },
      },
    ],
    isApproved: {
      type: Boolean,
      default: null,
    },

    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true },
);

export default mongoose.models.Blog || mongoose.model("Blog", BlogSchema);
