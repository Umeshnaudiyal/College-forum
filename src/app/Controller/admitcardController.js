import CollegeAdmitCard from "../models/admit-card.js";
import { slugify } from "../utils/slugify.js";

export const createCollegeAdmitCard = async (req, res) => {
  try {
    const seo = req.body.seo
      ? JSON.parse(req.body.seo)
      : {
          allowIndexing: true,
          metaTitle: "",
          metaKeywords: "",
          metaDescription: "",
        };

    const featuredImage = req.files?.admitcardfeaturedImage?.[0]?.path || null;

    const doc = await CollegeAdmitCard.create({
      title: req.body.title,
      slug: slugify(req.body.title),
      collegeName: req.body.collegeName,
      examName: req.body.examName,
      courseName: req.body.courseName,

      releaseDate: req.body.releaseDate,
      examinationDate: req.body.examinationDate,
      examinationTime: req.body.examinationTime,
      examinationMode: req.body.examinationMode,

      admitCardstatus: req.body.admitCardstatus,

      admitCardUrl: req.body.admitCardUrl,
      officialWebsiteUrl: req.body.officialWebsiteUrl,
      syllabusUrl: req.body.syllabusUrl,
      previousYearPaperUrl: req.body.previousYearPaperUrl,

      description: req.body.description,
      downloadInstructions: req.body.downloadInstructions,
      importantInstructions: req.body.importantInstructions,

      department: req.body.department,
      state: req.body.state,

      status: req.body.status,

      featuredImage: featuredImage,

      seo: seo,
    });

    res.json({ success: true, data: doc });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateCollegeAdmitCard = async (req, res) => {
  try {
    const seo = req.body.seo ? JSON.parse(req.body.seo) : undefined;

    const updateData = {
      ...req.body,
    };

    if (seo) updateData.seo = seo;

    const featuredImage = req.files?.admitcardfeaturedImage?.[0]?.path || null;

    if (featuredImage) {
      updateData.featuredImage = featuredImage;
    }

    if (req.body.title) {
      updateData.slug = slugify(req.body.title);
    }

    const doc = await CollegeAdmitCard.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true },
    );

    res.json({ success: true, data: doc });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteCollegeAdmitCard = async (req, res) => {
  try {
    const doc = await CollegeAdmitCard.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true },
      { new: true },
    );

    res.json({ success: true, message: "Admit card deleted", data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getAllCollegeAdmitCards = async (req, res) => {
  try {
    const data = await CollegeAdmitCard.find({ isDeleted: false }).sort({
      createdAt: -1,
    });

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getCollegeAdmitCardById = async (req, res) => {
  try {
    const doc = await CollegeAdmitCard.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getCollegeAdmitCardBySlug = async (req, res) => {
  try {
    const doc = await CollegeAdmitCard.findOne({
      slug: req.params.slug,
      isDeleted: false,
      status: "published",
    });

    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getPublishedCollegeAdmitCards = async (req, res) => {
  try {
    const data = await CollegeAdmitCard.find({
      isDeleted: false,
      status: "published", // 👈 only published
    }).sort({
      createdAt: -1,
    });

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
