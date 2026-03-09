import mongoose from "mongoose";

const loginLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    loginTime: {
      type: Date,
      required: true,
    },

    logoutTime: {
      type: Date,
      default: null,
    }
  },
  { timestamps: true }
);

const loginlog = mongoose.model('loginlogs', loginLogSchema);
export default loginlog;
