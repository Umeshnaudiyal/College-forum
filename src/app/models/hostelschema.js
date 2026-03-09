import mongoose from "mongoose";
const hostelSchema = new mongoose.Schema(
  {
    hostelName: { type: String, required: true },

    hostelAddress: { type: String, required: true },

    nearbyLandmark: String,

    hostelCategory: {
      type: String,
      enum: ["boys hostel", "girls hostel", "boys pg", "girls pg"],
      required: true,
    },

    aboutHostel: { type: String, required: true },

    Package: {
      type: String,
      default: "Free",
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },

    /* ✅ FACILITIES (PHYSICAL) */

    facilities: {
      type: [String],
      default: [],
    },

    /* ✅ SERVICES (OPERATIONAL) */

    services: {
      type: [String],
      default: [],
    },

    pricing: {
      type: [
        {
          roomType: String,
          occupancy: String,
          price: Number,
          priceUnit: {
            type: String,
            enum: ["monthly", "daily"],
            default: "monthly",
          },
        },
      ],
      required: true,
    },

    startingPrice: {
      type: Number,
      required: true,
    },

    mainImage: { type: String, required: true },

    galleryImages: [String],

    contactDetails: {
      phone: String,
      email: String,
      whatsapp: String,
    },

    /* ================= SEO FIELDS ================= */

    metaTitle: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    metaDescription: {
      type: String,
      trim: true,
      maxlength: 250,
    },

    metaKeywords: {
      type: String, // comma-separated keywords
      trim: true,
    },

    nearbyColleges: [{ type: mongoose.Schema.Types.ObjectId, ref: "College" }],

    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Hostel", hostelSchema);
