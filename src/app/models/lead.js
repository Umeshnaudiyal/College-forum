import mongoose from "mongoose";

const followUpSchema = new mongoose.Schema({
  status: {
    type: String,
    required: true,
  },
  nextFollowUpDate: {
    type: String,
    default: null,
  },
  nextFollowUpTime: {
    type: String,
  },

  // ✅ ADD THIS (VERY IMPORTANT)
  doneBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Staff",
  },
  remarks: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const leadSchema = new mongoose.Schema({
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
  state: {
    type: String,
    default: "null",
  },
  city: {
    type: String,
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course",
  },
  leadType: {
    type: String,
    // enum: ["Cold", "Warm", "Hot", "Fresh"],
    required: true,
    default: "Fresh",
  },
  sourceType: {
    type: String,
    // enum: ["Website", "Facebook", "Instagram", "Walk-In", "Referral", "self"],
    default: "self",
  },

  verified: {
    email: {
      type: Boolean,
      default: false,
    },
    otp: {
      type: Boolean,
      default: false,
    },
    call: {
      type: Boolean,
      default: false,
    },
  },

  leadStage: {
    type: String,
    default: "Pending",
  },

  message: {
    type: String,
  },
  status: {
    type: String,
    enum: [
      "All Leads",
      "Today Follow Up",
      "Todays Visit",
      "Today Delay",
      "Total Admission",
      "Reject Student",
      "Fresh",
    ],
    default: "All Leads",
  },

  followUpDate: {
    type: String,
  },
  admissionDate: {
    type: Date,
  },
  remarks: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },

  isRejected: {
    type: Boolean,
    default: false,
  },

  isAdmitted: {
    type: Boolean,
    default: false,
  },

  isAssignedToMainLead: {
    type: Boolean,
    default: false,
  },

  college: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
    },
  ],

  template: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Template",
    },
  ],

  brochureSent: [
    {
      sentBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Staff", // or Admin
      },
      college: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "College",
        default: null, // null = superadmin
      },
      sentAt: {
        type: Date,
        default: Date.now,
      },
      mode: {
        type: String, // whatsapp / email
      },
    },
  ],

  rejectedBy: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
    },
  ],

  admittedBy: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
    },
  ],

  leadStageBy: [
    {
      college: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "College",
      },
      stage: {
        type: String,
        default: "Pending",
      },
    },
  ],

  otp: String,
  otpExpiry: Date,

  followup: [followUpSchema],
});

export default mongoose.model("Lead", leadSchema);
