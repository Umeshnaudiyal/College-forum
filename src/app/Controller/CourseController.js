import Course from "../models/add-course-schema.js";
import Department from "../models/Department-schema.js";
import feeStructure from "../models/fee-structure.js";
import collegehiglights from "../models/highlight.js";
import ratingschema from "../models/ratingschema.js";

export const CreateCourse = async (req, res) => {
  try {
    const {
      fullCourseName,
      shortCourseName,
      courseDuration,
      courseType,
      coursecity,
      slug,
      isPopular,
      titledescription,
      aboutdescription,
      departmentId,
      CoursemetaTitle,
      CoursemetaDescription,
      coursetitle,
      state
    } = req.body;
    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }
    // Validation
    if (
      !fullCourseName ||
      !shortCourseName ||
      !courseDuration ||
      !courseType ||
      !coursecity ||
      !aboutdescription ||
      !titledescription
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Check if course already exists
    const existingCourse = await Course.findOne({
      fullCourseName: { $regex: new RegExp(`^${fullCourseName}$`, "i") },
      courseCity: { $regex: new RegExp(`^${coursecity}$`, "i") },
    });

    if (existingCourse) {
      return res.status(409).json({
        success: false,
        message: "Course already exists for this city",
      });
    }

    if (slug) {
      const slugExists = await Course.findOne({ slug });

      if (slugExists) {
        return res.status(409).json({
          success: false,
          message: "Slug already exists. Please use a unique slug.",
        });
      }
    }

    // Create new course
    const course = new Course({
      fullCourseName,
      shortCourseName,
      courseDuration,
      courseType,
      coursecity,
      titledescription,
      aboutdescription,
      CoursemetaTitle,
      CoursemetaDescription,
      department: departmentId,
      isPopular,
      slug,
      state,
      coursetitle,
    });

    await course.save();

    // Link course to department
    department.courses.push(course._id);
    department.Totalcourse = department.courses.length;
    await department.save();

    res.status(201).json({
      success: true,
      message: "Course created successfully",
      data: course,
    });
  } catch (error) {
    console.error("Error creating course:", error);
    res.status(500).json({
      success: false,
      message: "Error creating course",
      error: error.message,
    });
  }
};

export const updatecourse = async (req, res) => {
  try {
    const { _id } = req.params;

    const {
      fullCourseName,
      shortCourseName,
      courseDuration,
      courseType,
      coursecity,
      titledescription,
      aboutdescription,
      CoursemetaTitle,
      CoursemetaDescription,
      slug,
      isPopular,
      coursetitle,
      state,
      colleges, // ✅ NEW (array of college IDs)
    } = req.body;

    const existingCourse = await Course.findById(_id);
    if (!existingCourse) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }

    // 🔒 slug uniqueness
    if (slug && slug !== existingCourse.slug) {
      const slugExists = await Course.findOne({
        slug,
        _id: { $ne: _id },
      });
      if (slugExists) {
        return res.status(409).json({
          success: false,
          message: "Slug already exists",
        });
      }
    }

    const updatedCourse = await Course.findByIdAndUpdate(
      _id,
      {
        fullCourseName,
        shortCourseName,
        courseDuration,
        courseType,
        coursecity,
        titledescription,
        aboutdescription,
        CoursemetaTitle,
        CoursemetaDescription,
        slug,
        state,
        isPopular,
        coursetitle,
        college: colleges, // ✅ overwrite colleges
      },
      { new: true, runValidators: true },
    );

    res.status(200).json({
      success: true,
      message: "Course updated successfully",
      course: updatedCourse,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Error updating course",
      error: err.message,
    });
  }
};

export const deletecourse = async (req, res) => {
  try {
    const { deptId, _id } = req.params;

    const department = await Department.findByIdAndUpdate(
      deptId,
      { $pull: { courses: _id } }, // removes the reference
      { new: true },
    );

    res.status(200).json(department);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getcourse = async (req, res) => {
  try {
    const course = await Course.find({ isActive: { $ne: false } }).sort({
      shortCourseName: 1,
    }); // ✅ A → Z

    res.status(200).json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getcoursesbyid = async (req, res) => {
  try {
    const { _id } = req.params;
    const course = await Course.findOne({ _id }).populate("college");

    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ message: error });
  }
};

// export const getcollegebycourseid = async (req, res) => {
//   try {
//     const { _id } = req.params;

//     // Step 1: Find the course
//     const course = await Course.findById(_id).populate("college");
//     // course.college = array of college documents

//     if (!course) {
//       return res.status(404).json({ message: "Course not found" });
//     }

//     // Step 2: Get array of college IDs (string)
//     const colgIds = course.college.map((c) => c._id.toString());

//     // Step 3: Fetch fee structure for all colleges in this course
//     const feeData = await feeStructure.find({
//       collegeId: { $in: colgIds },
//       courseId: _id
//     });

//     // Step 4: Convert feeData into a map for easy matching
//     const feeMap = {};
//     feeData.forEach((item) => {
//       feeMap[item.collegeId.toString()] = item;
//     });

//     // Step 5: Attach feeStructure to each college
//     const finalColleges = course.college.map((college) => ({
//       ...college.toObject(),
//       feeStructure: feeMap[college._id.toString()] || null
//     }));

//     // Step 6: Return final response
//     return res.status(200).json({
//       courseId: course._id,
//       coursecity:course.coursecity,
//       courseName: course.fullCourseName,
//       colleges: finalColleges
//     });

//   } catch (error) {
//     console.log("Error:", error);
//     res.status(500).json({ message: error.message });
//   }
// };

export const getcollegebycourseid = async (req, res) => {
  try {
    const { _id } = req.params;

    // 1️⃣ Fetch course and its colleges
    const course = await Course.findById(_id).populate("college");

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    const colleges = course.college;
    const collegeIds = colleges.map((c) => c._id.toString());

    // 2️⃣ Fetch all feeStructure entries for this course
    const feeData = await feeStructure.find({
      collegeId: { $in: collegeIds },
      courseId: _id,
    });

    // Convert feeData to quick lookup map
    const feeMap = {};
    feeData.forEach((item) => {
      feeMap[item.collegeId.toString()] = item;
    });

    // 3️⃣ Fetch ALL ratings for these colleges
    const ratingData = await ratingschema.find({
      collegeId: { $in: collegeIds },
    });

    // Create rating summary map
    const ratingMap = {};

    ratingData.forEach((r) => {
      const cid = r.collegeId.toString();

      if (!ratingMap[cid]) {
        ratingMap[cid] = { total: 0, count: 0 };
      }

      ratingMap[cid].total += r.rating;
      ratingMap[cid].count += 1;
    });

    // 4️⃣ Attach feeStructure + ratingSummary for each college
    const finalList = colleges.map((college) => {
      const id = college._id.toString();
      const fee = feeMap[id] || null;

      const ratings = ratingMap[id]
        ? {
            averageRating: Number(
              (ratingMap[id].total / ratingMap[id].count).toFixed(1),
            ),
            totalRatings: ratingMap[id].count,
          }
        : { averageRating: 0, totalRatings: 0 };

      return {
        ...college.toObject(),
        feeStructure: fee,
        ratingSummary: ratings,
      };
    });

    // 5️⃣ Return final result
    res.status(200).json({
      course: course,
      colleges: finalList,
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ message: error.message });
  }
};

// export const getCourseBySlug = async (req, res) => {
//   try {
//     const { slug } = req.params;

//     // 1️⃣ Parse slug
//     // top-best-b-tech-cse-cloud-computing-colleges-in-dehradun
//     const cleaned = slug.replace(/^top-/, "").replace(/-colleges-in-/, "|");

//     const [courseSlug, citySlug] = cleaned.split("|");

//     if (!courseSlug || !citySlug) {
//       return res.status(400).json({ message: "Invalid slug format" });
//     }

//     const city = citySlug.replace(/-/g, " ").trim();

//     // 2️⃣ Flexible regex for course name
//     const courseRegex = new RegExp(
//       courseSlug
//         .replace(/-/g, ".*")
//         .replace(/btech/i, "b.*tech")
//         .replace(/b-tech/i, "b.*tech")
//         .replace(/ai.*ml/i, "ai.*ml")
//         .replace(/and/i, ".*")
//         .replace(/&/g, ".*"),
//       "i"
//     );

//     // 3️⃣ Fetch course + colleges (same as earlier)
//     const course = await Course.findOne({
//       shortCourseName: { $regex: courseRegex },
//       coursecity: { $regex: new RegExp(`^${city}$`, "i") },
//       isActive: true,
//     }).populate("college");

//     if (!course) {
//       return res.status(404).json({ message: "Course not found" });
//     }

//     const colleges = course.college;
//     const collegeIds = colleges.map((c) => c._id.toString());

//     // 4️⃣ Fetch fee structure (same logic)
//     const feeData = await feeStructure.find({
//       collegeId: { $in: collegeIds },
//       courseId: course._id,
//     });

//     const feeMap = {};
//     feeData.forEach((item) => {
//       feeMap[item.collegeId.toString()] = item;
//     });

//     // 5️⃣ Fetch ratings (same logic)
//     const ratingData = await ratingschema.find({
//       collegeId: { $in: collegeIds },
//     });

//     const ratingMap = {};
//     ratingData.forEach((r) => {
//       const cid = r.collegeId.toString();
//       if (!ratingMap[cid]) {
//         ratingMap[cid] = { total: 0, count: 0 };
//       }
//       ratingMap[cid].total += r.rating;
//       ratingMap[cid].count += 1;
//     });

//     // 6️⃣ Final list (same structure)
//     const finalList = colleges.map((college) => {
//       const id = college._id.toString();
//       const fee = feeMap[id] || null;

//       const ratings = ratingMap[id]
//         ? {
//             averageRating: Number(
//               (ratingMap[id].total / ratingMap[id].count).toFixed(1)
//             ),
//             totalRatings: ratingMap[id].count,
//           }
//         : { averageRating: 0, totalRatings: 0 };

//       return {
//         ...college.toObject(),
//         feeStructure: fee,
//         ratingSummary: ratings,
//       };
//     });

//     // 7️⃣ Response (IDENTICAL to old controller)
//     res.status(200).json({
//       course,
//       colleges: finalList,
//     });
//   } catch (error) {
//     console.error("Slug Course Error:", error);
//     res.status(500).json({ message: error.message });
//   }
// };

export const getcoursebycity = async (req, res) => {
  try {
    let { city } = req.params;

    // normalize city
    const normalizedCity = city.toLowerCase().trim();

    const courses = await Course.find({
      coursecity: normalizedCity,
      isActive: { $ne: false },
    }).sort({ shortCourseName: 1 }); // ✅ A → Z

    res.status(200).json(courses);
  } catch (error) {
    console.error("Get Course By City Error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const getCourseBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    // 1️⃣ Find course by slug
    const course = await Course.findOne({
      slug: slug,
      isActive: { $ne: false },
    }).populate("college");

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    const colleges = course.college;
    const collegeIds = colleges.map((c) => c._id);

    // 2️⃣ Fees
    const feeData = await feeStructure.find({
      collegeId: { $in: collegeIds },
      courseId: course._id,
    });

    const feeMap = {};
    feeData.forEach((item) => {
      feeMap[item.collegeId.toString()] = item;
    });

    // 3️⃣ Ratings
    const ratingData = await ratingschema.find({
      collegeId: { $in: collegeIds },
    });

    const ratingMap = {};
    ratingData.forEach((r) => {
      const cid = r.collegeId.toString();
      if (!ratingMap[cid]) {
        ratingMap[cid] = { total: 0, count: 0 };
      }
      ratingMap[cid].total += r.rating;
      ratingMap[cid].count += 1;
    });

    // 4️⃣ Highlights
    const highlightData = await collegehiglights.find({
      collegeId: { $in: collegeIds },
    });

    const highlightMap = {};
    highlightData.forEach((h) => {
      highlightMap[h.collegeId.toString()] = h;
    });

    // 5️⃣ Merge Everything
    const finalList = colleges.map((college) => {
      const id = college._id.toString();

      const ratings = ratingMap[id]
        ? {
            averageRating: Number(
              (ratingMap[id].total / ratingMap[id].count).toFixed(1),
            ),
            totalRatings: ratingMap[id].count,
          }
        : { averageRating: 0, totalRatings: 0 };

      return {
        ...college.toObject(),
        feeStructure: feeMap[id] || null,
        ratingSummary: ratings,

        // ✅ Attach highlights
        highlights: highlightMap[id] || null,
      };
    });

    res.status(200).json({
      course,
      colleges: finalList,
    });
  } catch (error) {
    console.error("Slug Course Error:", error);
    res.status(500).json({ message: error.message });
  }
};

export const getPopularCourses = async (req, res) => {
  try {
    const courses = await Course.find({
      isPopular: true,
      isActive: true,
    })
      .sort({ shortCourseName: 1 }) // ✅ A → Z
      .populate("college");
    // optional if you need college count

    res.status(200).json({
      success: true,
      data: courses,
    });
  } catch (error) {
    console.error("Error fetching popular courses:", error);
    res.status(500).json({ message: error.message });
  }
};

// controllers/footer.controller.js

export const getFooterCourses = async (req, res) => {
  try {
    const courses = await Course.aggregate([
      { $match: { coursecity: "dehradun" } }, // filter city
      { $sample: { size: 6 } }, // random 6
      {
        $project: {
          shortCourseName: 1,
          fullCourseName: 1,
          slug: 1,
        },
      },
    ]);

    res.json({
      success: true,
      data: courses,
    });
  } catch (err) {
    console.error("Footer Courses Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to load footer courses",
    });
  }
};
