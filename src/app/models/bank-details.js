import mongoose from "mongoose";

const BankDetailsSchema = new mongoose.Schema(
  {
    bankName: {
      type: String,
      required: true,
      minlength: 3,
    },
    accountHolderName: {
      type: String,
      required: true,
      match: [/^[a-zA-Z\s]+$/, "Only letters allowed"],
      minlength: 3,
    },
    accountNumber: {
      type: String,
      required: true,
      match: [/^\d{9,18}$/, "Account number must be 9–18 digits"],
    },
    ifscCode: {
      type: String,
      required: true,
      match: [/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC format"],
    },
    branchName: {
      type: String,
      required: true,
      minlength: 3,
    },
    qrCode: {
      type: String, // will store uploaded file path from multer
      default: null,
    },
    courseName: {
      type: String,
      default: "",
    },
    college: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "College", // Reference to College model
    },
  },
  { timestamps: true }
);

export default mongoose.model("BankDetails", BankDetailsSchema);
