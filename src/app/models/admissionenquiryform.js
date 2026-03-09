import mongoose from "mongoose";

const admissionEnquirySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },
    phone: {
      type: String,
      required: true,
      match: [/^\d{10}$/, "Phone must be 10 digits"],
    },
    state: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    recaptcha: {
      type: Boolean,
      required: true,
    },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College",
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("AdmissionEnquiry", admissionEnquirySchema);
