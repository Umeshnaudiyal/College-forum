import mongoose from "mongoose";

const HostelleadSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },

  mobileNo: {
    type: String,
    required: true,
  },

  email: {
    type: String,
    trim: true,
  },

  country: {
    type: String,
    required: true,
    default: "India",
  },

  // state: {
  //   type: String,
  //   default: "null",
  // },

  // message: {
  //   type: String,
  // },

  /* ====== SOFT DELETE FLAG ====== */
  isDeleted: {
    type: Boolean,
    default: false,
  },

  deletedAt: {
    type: Date,
    default: null,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model("HostelLead", HostelleadSchema);
