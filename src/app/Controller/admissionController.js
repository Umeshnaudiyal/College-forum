import { Admission } from "../models/admiission-schema.js";
import College from "../models/College.js";

const slugify = (text = "") => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

export const createAdmissionPage = async (req, res) => {
  try {
    const { collegeId } = req.body;

    if (!collegeId) {
      return res.status(400).json({
        message: "College ID is required",
      });
    }

    // ✅ Find College
    const college = await College.findById(collegeId);

    if (!college) {
      return res.status(404).json({
        message: "College not found",
      });
    }

    // ✅ Prevent Duplicate Admission Page
    const existing = await Admission.findOne({
      college: collegeId,
      isDeleted: false,
    });

    if (existing) {
      return res.status(400).json({
        message: "Admission page already exists",
        existingAdmissionId: existing._id,
      });
    }

    /* ======================================
       ✅ Generate Unique Slug
    ====================================== */
    let slug = slugify(`admission-open-for-${college.collegeName}`);

    const slugExists = await Admission.findOne({ slug });

    if (slugExists) {
      slug = `${slug}-${Date.now()}`;
    }

    /* ======================================
       ✅ SEO PREFIX (Admission Grammar)
    ====================================== */
    const seoTitle = `Admission Open for ${college.collegeName} | Apply Now`;

    const seoDescription = `Admission is now open for ${college.collegeName}. Check eligibility, fees, important dates, and apply online for admission.`;

    const seoKeywords = [
      `${college.collegeName} admission`,
      `${college.collegeName} admission 2026`,
      `${college.collegeName} application form`,
      `admission open for ${college.collegeName}`,
      `CollegeForum admission`,
    ];

    // ✅ Create Admission Page
    const admission = await Admission.create({
      college: collegeId,

      admissionName: `Admission Open for ${college.collegeName}`,

      slug,

      admissionFeaturedImage: college.collegeCoverPhoto || "",

      about: college.collegeDesc || "",

      description: college.collegeDesc || "",

      seo: {
        metaTitle: seoTitle,
        metaDescription: seoDescription,
        metaKeywords: seoKeywords,
      },
    });

    return res.status(201).json({
      message: "Admission page created successfully",
      admission,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

export const updateAdmissionPage = async (req, res) => {
  try {
    const { collegeId } = req.params;

    const admission = await Admission.findOne({
      college: collegeId,
      isDeleted: false,
    });

    if (!admission) {
      return res.status(404).json({
        message: "Admission page not found or deleted",
      });
    }

    /* ======================================
       TEXT FIELDS
    ====================================== */
    if (req.body.admissionName) {
      admission.admissionName = req.body.admissionName;

      // ✅ Auto Update Slug if Name Changes
      let newSlug = slugify(req.body.admissionName);

      const slugExists = await Admission.findOne({
        slug: newSlug,
        _id: { $ne: admission._id }, // ignore current admission
      });

      if (slugExists) {
        newSlug = `${newSlug}-${Date.now()}`;
      }

      admission.slug = newSlug;
    }

    admission.about = req.body.about || admission.about;
    admission.description = req.body.description || admission.description;

    /* ======================================
       SEO FIELDS
    ====================================== */
    admission.seo.metaTitle = req.body.metaTitle || admission.seo.metaTitle;

    admission.seo.metaDescription =
      req.body.metaDescription || admission.seo.metaDescription;

    if (req.body.metaKeywords) {
      admission.seo.metaKeywords = req.body.metaKeywords.split(",");
    }

    /* ======================================
       FILE UPLOAD
    ====================================== */
    if (req.files?.admissionFeaturedImage?.[0]) {
      admission.admissionFeaturedImage =
        req.files.admissionFeaturedImage[0].path;
    }

    await admission.save();

    return res.status(200).json({
      message: "Admission page updated successfully",
      admission,
    });
  } catch (error) {
    console.log("response error :", error);
    return res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};

export const getAdmissionPage = async (req, res) => {
  try {
    const { collegeId } = req.params;

    const college = await College.findById(collegeId);

    if (!college) {
      return res.status(404).json({
        message: "College not found",
      });
    }

    // ✅ Only fetch if not deleted
    const admission = await Admission.findOne({
      college: collegeId,
      isDeleted: false,
    });

    if (admission) {
      return res.status(200).json({
        source: "admission",
        data: admission,
      });
    }

    // fallback to college defaults
    return res.status(200).json({
      source: "college",
      data: {
        admissionName: `Admission Open for ${college.name}`,
        admissionFeaturedImage: college.coverPhoto,
        about: college.about,
        description: college.description,
        seo: college.seo,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};

export const getAllAdmissions = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const skip = (page - 1) * limit;

    // ✅ Only non-deleted admissions
    const admissions = await Admission.find({ isDeleted: false })
      .populate("college", "collegeName coverPhoto")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Admission.countDocuments({ isDeleted: false });

    return res.status(200).json({
      success: true,
      total,
      page,
      limit,
      data: admissions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch admissions",
      error: error.message,
    });
  }
};

export const deleteAdmissionPage = async (req, res) => {
  try {
    const { collegeId } = req.params;

    const admission = await Admission.findOne({
      college: collegeId,
      isDeleted: false,
    });

    if (!admission) {
      return res.status(404).json({
        message: "Admission page not found or already deleted",
      });
    }

    // ✅ Soft Delete
    admission.isDeleted = true;
    admission.deletedAt = new Date();

    await admission.save();

    return res.status(200).json({
      message: "Admission page soft deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};

export const restoreAdmissionPage = async (req, res) => {
  try {
    const { collegeId } = req.params;

    const admission = await Admission.findOne({
      college: collegeId,
      isDeleted: true,
    });

    if (!admission) {
      return res.status(404).json({
        message: "No deleted admission page found",
      });
    }

    admission.isDeleted = false;
    admission.deletedAt = null;

    await admission.save();

    return res.status(200).json({
      message: "Admission page restored successfully",
      admission,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server Error",
      error: error.message,
    });
  }
};

/* ============================================
   GET ADMISSION PAGE BY SLUG
   GET /admissions/slug/:slug
============================================ */
export const getAdmissionBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    // ✅ Validate slug
    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "Slug is required",
      });
    }

    // ✅ Find Admission Page by Slug + Populate Full College Info
    const admission = await Admission.findOne({
      slug,
      isDeleted: false,
    }).populate({
      path: "college",
      select: `
        collegeName
        slug
        collegeCoverPhoto
        collegeLogo

        city
        state
        address

        collegeType
        affiliation
        approvedBy

        naacGrade
        nirfRank

        establishedYear

        officialWebsite
        email
        phone

        totalCourses
        totalStudents

        avgFees
      `,
    });

    // ❌ Not Found
    if (!admission) {
      return res.status(404).json({
        success: false,
        message: "Admission page not found",
      });
    }

    // ✅ Success Response
    return res.status(200).json({
      success: true,
      message: "Admission page fetched successfully",
      data: admission,
    });
  } catch (error) {
    console.error("Get Admission By Slug Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};
