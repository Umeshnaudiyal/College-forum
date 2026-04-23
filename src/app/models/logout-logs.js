import mongoose from "mongoose";

const logoutLogSchema = new mongoose.Schema({
  staff: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Staff",
    required: true,
  },

  college: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "College",
    default: null, // null = superadmin
  },

  loginAt: { type: Date, default: null },

  logoutAt: {
    type: Date,
    default: Date.now,
  },

  forceLogout: {
    type: Boolean,
    default: false, // true = ignored pending tasks and logged out
  },

  logoutReason: {
    type: String,
    default: null, // only filled when forceLogout = true
  },

  // Snapshot of today's pending tasks AT logout time
  pendingStats: {

    reFollowup: {
      type: Number,
      default: 0, // leads scheduled for today that were NOT acted on
    },
    reFollowupDone: {
      type: Number,
      default: 0, // leads scheduled for today that WERE acted on
    },
    freshLeads: {
      type: Number,
      default: 0, // fresh leads with no followup > 24h
    },
    totalFollowupsToday: {
      type: Number,
      default: 0, // total followups done today by this staff
    },
    
  },
});

export default mongoose.model("LogoutLog", logoutLogSchema);
