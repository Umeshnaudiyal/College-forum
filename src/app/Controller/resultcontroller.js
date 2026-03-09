import CollegeResult from "../models/job-result.js";
import { slugify } from "../utils/slugify.js";

/* ================= CREATE ================= */
export const createCollegeResult = async (req, res) => {
  try {
    let featuredImage = "";

    // ✅ IMAGE
    if (req.files?.resultfeaturedImage?.[0]) {
      featuredImage = req.files.resultfeaturedImage[0].path.replace(/\\/g, "/");
    }

    // ✅ PARSE SEO
    let seoData = {
      allowIndexing: true,
      metaTitle: "",
      metaKeywords: "",
      metaDescription: "",
    };

    if (req.body.seo) {
      try {
        seoData = JSON.parse(req.body.seo);
      } catch (e) {
        console.error("SEO parse error", e);
      }
    }

    // ✅ GENERATE SLUG
    let baseSlug = slugify(req.body.title || "");
    let slug = baseSlug;

    let count = 1;
    while (await CollegeResult.findOne({ slug })) {
      slug = `${baseSlug}-${count++}`;
    }

    const newResult = new CollegeResult({
      ...req.body,
      slug, // ✅ auto generated slug
      seo: seoData,
      featuredImage,
    });

    await newResult.save();

    res.status(201).json({
      success: true,
      message: "College result created successfully",
      data: newResult,
    });
  } catch (err) {
    console.error("CREATE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};
/* ================= UPDATE ================= */
export const updateCollegeResult = async (req, res) => {
  try {
    const updateData = { ...req.body };

    // ✅ IMAGE
    if (req.files?.resultfeaturedImage?.[0]) {
      updateData.featuredImage = req.files.resultfeaturedImage[0].path.replace(
        /\\/g,
        "/",
      );
    }

    // ✅ FETCH OLD DOC
    const oldDoc = await CollegeResult.findById(req.params.id);
    if (!oldDoc) {
      return res.status(404).json({ success: false, message: "Not found" });
    }

    // ✅ IF TITLE CHANGED → REGENERATE SLUG
    if (updateData.title && updateData.title !== oldDoc.title) {
      let baseSlug = slugify(updateData.title);
      let slug = baseSlug;
      let count = 1;

      while (await CollegeResult.findOne({ slug, _id: { $ne: oldDoc._id } })) {
        slug = `${baseSlug}-${count++}`;
      }

      updateData.slug = slug;
    }

    const data = await CollegeResult.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true },
    );

    res.json({
      success: true,
      message: "College Result updated successfully",
      data,
    });
  } catch (error) {
    console.error("Update College Result Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ================= GET ALL (NON-DELETED) ================= */
export const getAllCollegeResults = async (req, res) => {
  const { page = 1, limit = 20, search = "", status } = req.query;

  const query = {
    isDeleted: false,
  };

  if (status) query.status = status;

  if (search) {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { collegeName: { $regex: search, $options: "i" } },
      { examName: { $regex: search, $options: "i" } },
    ];
  }

  const data = await CollegeResult.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit));

  const total = await CollegeResult.countDocuments(query);

  res.json({
    success: true,
    total,
    page: Number(page),
    limit: Number(limit),
    data,
  });
};

/* ================= GET BY SLUG ================= */
export const getCollegeResultBySlug = async (req, res) => {
  const data = await CollegeResult.findOne({
    slug: req.params.slug,
    isDeleted: false,
    status: "published",
  });

  if (!data) {
    return res.status(404).json({ success: false, message: "Not found" });
  }

  res.json({ success: true, data });
};

/* ================= GET SINGLE BY ID ================= */
export const getCollegeResultById = async (req, res) => {
  const data = await CollegeResult.findById(req.params.id);
  res.json({ success: true, data });
};

/* ================= SOFT DELETE ================= */
export const softDeleteCollegeResult = async (req, res) => {
  await CollegeResult.findByIdAndUpdate(req.params.id, {
    isDeleted: true,
    deletedAt: new Date(),
  });

  res.json({ success: true, message: "Moved to trash" });
};

/* ================= RESTORE ================= */
export const restoreCollegeResult = async (req, res) => {
  await CollegeResult.findByIdAndUpdate(req.params.id, {
    isDeleted: false,
    deletedAt: null,
  });

  res.json({ success: true, message: "Restored successfully" });
};

/* ================= PERMANENT DELETE ================= */
export const permanentDeleteCollegeResult = async (req, res) => {
  await CollegeResult.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: "Deleted permanently" });
};
