import CourseBanner from "../models/coursebanner.js";

/* ================= CREATE ================= */
export const createBanner = async (req, res) => {
  try {
    const { courseRef } = req.body;

    if (!courseRef || !req.files.banner[0].path) {
      return res.status(400).json({ message: "Course & banner required" });
    }

    const exists = await CourseBanner.findOne({ courseRef });
    if (exists) {
      return res
        .status(409)
        .json({ message: "Banner already exists for this course" });
    }

    const banner = await CourseBanner.create({
      courseRef,
      bannerImage: req.files.banner[0].path,
    });

    res.status(201).json({ success: true, data: banner });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ================= READ ================= */
export const getAllBanners = async (req, res) => {
  try {
    const banners = await CourseBanner.find({ isActive: true }).populate(
      "courseRef",
      "fullCourseName shortCourseName",
    );

    res.status(200).json(banners);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ================= UPDATE ================= */
export const updateBanner = async (req, res) => {
  try {
    const update = {};

    if (req.file) update.bannerImage = req.file.filename;

    const banner = await CourseBanner.findByIdAndUpdate(req.params.id, update, {
      new: true,
    });

    res.json(banner);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ================= DELETE ================= */
export const deleteBanner = async (req, res) => {
  try {
    await CourseBanner.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// controllers/courseBanner.controller.js

export const softDeleteBanner = async (req, res) => {
  try {
    const banner = await CourseBanner.findById(req.params.id);

    if (!banner) {
      return res.status(404).json({
        success: false,
        message: "Banner not found",
      });
    }

    banner.isActive = false;
    await banner.save();

    res.status(200).json({
      success: true,
      message: "Banner soft deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const restoreBanner = async (req, res) => {
  try {
    const banner = await CourseBanner.findById(req.params.id);

    if (!banner) {
      return res.status(404).json({
        success: false,
        message: "Banner not found",
      });
    }

    banner.isActive = true;
    await banner.save();

    res.status(200).json({
      success: true,
      message: "Banner restored successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
