import mongoose from "mongoose";

const addcourseSchema = new mongoose.Schema(
  {
    fullCourseName: {
      type: String,
      required: [true, "Full course name is required"],
      trim: true,
      minlength: [3, "Course name must be at least 3 characters"],
      maxlength: [100, "Course name cannot exceed 200 characters"],
    },

    shortCourseName: {
      type: String,
      required: [true, "Short course name is required"],
      trim: true,
      maxlength: [50, "Short name cannot exceed 50 characters"],
    },

    CoursemetaTitle: {
      type: String,
      trim: true,
    },

    CoursemetaDescription: {
      type: String,
      trim: true,
    },

    college: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "College",
        required: true,
      },
    ],

    coursetitle: {
      type: String,
      trim: true,
      maxlength: [150, "Course title cannot exceed 150 characters"],
    },

    courseDuration: {
      type: String,
      required: [true, "Course duration is required"],
    },

    titledescription: {
      type: String,
      required: [true, "Title Description is required"],
    },
    state: { type: String },
    coursecity: {
      type: String,
      required: [true, "Course City is required"],
    },

    aboutdescription: {
      type: String,
      required: [true, "About Description is required"],
    },

    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },

    courseType: {
      type: String,
      required: [true, "Course type is required"],
    },

    /* ✅ NEW FIELD (SAFE) */
    isPopular: {
      type: Boolean,
      default: false, // won't affect existing data
      index: true, // helpful for filtering popular courses
    },

    /* ✅ NEW FIELD (SAFE) */
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      index: true, // no unique yet → safe for live
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },

  
  {
    timestamps: true,
    collection: "courses",
  },


);

const Course = mongoose.model("Course", addcourseSchema);

export default Course;
