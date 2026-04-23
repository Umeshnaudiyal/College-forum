import mongoose from "mongoose";
import { FACILITIES } from "../../config/facilitites.js";

// // ============= COLLEGE SCHEMA =============
const collegeSchema = new mongoose.Schema(
  {
    collegeLogo: {
      type: String,
      // required: [true, "College logo is required"],
    },
    collegeCoverPhoto: {
      type: String,
      // required: [true, "College cover photo is required"],
    },
    collegeownername: {
      type: String,
    },
    collegeheadname: {
      type: String,
    },
    collegebrochure: {
      type: String,
    },
    facilities: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    collegetype: {
      type: String,
    },

    isActive: {
      type: Boolean,
      default: true, // ✅ ACTIVE by default
    },

    package: {
      type: String,
      default: "Free",
    },
    collegephotogallery: {
      type: Array,
      // required: [true, "College photos is required"],
    },
    collegeownerphoto: {
      type: String,
      // required: [true, "College Owner photo is required"],
    },
    collegeName: {
      type: String,
      required: true,
      minLength: [2, "College name must be at least 2 characters"],
    },
    establishYear: {
      type: Number,
      // required: true,
      min: [1900, "Year must be >= 1900"],
      max: [2040, "Year must be <= 2040"],
    },
    websiteLink: {
      type: String,
    },
    HighlightedText: {
      type: String,
    },
    HighlightedColor: {
      type: String,
    },
    affiliatedUniversity: {
      type: String,
      required: true,
    },
    collegeEmail: {
      type: String,
      required: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email format"],
    },
    phoneNumber: {
      type: String,
      required: true,
      // match: /^\+?[1-9]\d{1,14}$/,
    },
    landlineNumber: {
      type: String,
      // match: [/^\+?[1-9]\d{1,14}$/, "Invalid phone number"],
    },
    naacGrade: {
      type: String,
      // enum: ["A++", "A+", "A", "B++", "B+", "B", "C", "Not Accredited"],
    },
    principalDirectorName: {
      type: String,
      // minLength: [3, 'Principal name should be atleast 3 characters long']
    },
    pinZipCode: {
      type: String,
      // match: [/^[0-9]{5,6}$/, "Invalid ZIP/Pin code"],
    },
    country: {
      type: String,
      // required: true,
    },
    state: {
      type: String,
      // required: true,
    },
    city: {
      type: String,
      // required: true,
    },

    address: {
      type: String,
      required: true,
      minLength: [10, "Address must be at least 10 characters long"],
    },

    collegeDesc: {
      type: String,
      minLength: 10,
      required: true,
    },
    collegeLocationUrl: {
      type: String,
      match: [
        /^http\:\/\/|https\:\/\/|www\.google$/,
        "Invalid Google Maps URL",
      ],
    },
    collegeForumLink: {
      type: String,
    },

    allowIndexing: {
      type: Boolean,
      default: true,
    },
    metaTitle: {
      type: String,
      maxLength: 100,
      required: true,
    },
    metaKeywords: {
      type: String,
      // match: /^[a-zA-Z0-9, ]+$/,
    },
    metaDescription: {
      type: String,
      minLength: 50,
      maxLength: 300,
    },

    slug: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },

    updatedAt: {
      type: Date,
      default: Date.now,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
    isApproved: {
      type: Boolean,
      default: null,
    },
    staff: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Staff",
      },
    ],
    lead: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Lead",
      },
    ],

    blog: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Blog",
      },
    ],
  },
  {
    timestamps: true,
  },
);

collegeSchema.pre("save", function (next) {
  if (!this.isNew) return next(); // only create
  if (!this.facilities) return next(); // skip if staff has no facilities

  if (Array.isArray(this.facilities)) {
    this.facilities = this.facilities.map((key) => {
      const facility = FACILITIES[key];
      if (!facility) {
        throw new Error(`Invalid facility: ${key}`);
      }
      return {
        name: key,
        icon: facility.icon,
        description: facility.description,
      };
    });
  }

  next();
});

// Update timestamp on save
collegeSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

const College = mongoose.model("College", collegeSchema);

export default College;
