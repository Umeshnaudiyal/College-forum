import AdBanner from "../models/Ad-banner.js";
import fs from "fs";
import path from "path";

export const createAdBanner = async (req, res) => {
  try {
    const { title, page, position, priority } = req.body;

    let bannerImages = [];

    const links = req.body.links ? JSON.parse(req.body.links) : [];

    if (req.files?.adBanner?.length > 0) {
      bannerImages = req.files.adBanner.map((file, index) => ({
        image: file.path, // store path instead of filename
        link: links[index] || "",
      }));
    }

    const banner = new AdBanner({
      title,
      page,
      position,
      priority,
      bannerImage: bannerImages,
    });

    await banner.save();

    res.status(201).json({
      success: true,
      message: "Ad banner created successfully",
      data: banner,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateAdBanner = async (req, res) => {
  try {
    const { bannerId } = req.params;

    const banner = await AdBanner.findById(bannerId);
    if (!banner) {
      return res.status(404).json({
        success: false,
        message: "Banner not found",
      });
    }

    const { title, page, position, priority, status } = req.body;

    const links = req.body.links ? JSON.parse(req.body.links) : [];

    // ✅ Get images that should remain
    const existingImages = req.body.existingImages
      ? JSON.parse(req.body.existingImages)
      : [];

    // 🔥 REMOVE deleted images
    banner.bannerImage.forEach((img) => {
      const fileName = img.image.split("/").pop();

      if (!existingImages.includes(fileName)) {
        const filePath = path.join("uploads", fileName);

        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath); // delete file
        }
      }
    });

    // ✅ Keep only remaining images
    let bannerImages = banner.bannerImage.filter((img) => {
      const fileName = img.image.split("/").pop();
      return existingImages.includes(fileName);
    });

    // ✅ Update links of remaining images
    bannerImages = bannerImages.map((img, index) => ({
      image: img.image,
      link: links[index] || img.link || "",
    }));

    // ✅ Add new uploaded images
    if (req.files?.adBanner?.length > 0) {
      req.files.adBanner.forEach((file, i) => {
        bannerImages.push({
          image: file.path,
          link: links[bannerImages.length + i] || "",
        });
      });
    }

    // ✅ Update other fields
    banner.title = title ?? banner.title;
    banner.page = page ?? banner.page;
    banner.position = position ?? banner.position;
    banner.priority = priority ?? banner.priority;
    banner.status = status ?? banner.status;

    banner.bannerImage = bannerImages;

    await banner.save();

    res.json({
      success: true,
      message: "Banner updated successfully",
      data: banner,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// DELETE BANNER

export const deleteAdBanner = async (req, res) => {
  try {
    const { bannerId } = req.params;

    await AdBanner.findByIdAndDelete(bannerId);

    res.json({
      success: true,
      message: "Banner deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET ALL BANNERS

export const getAdBanners = async (req, res) => {
  try {
    const banners = await AdBanner.find().sort({ priority: -1 });

    res.json({
      success: true,
      data: banners,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET BANNERS BY PAGE

export const getBannersByPage = async (req, res) => {
  try {
    const { page } = req.params;

    const banners = await Banner.find({
      page,
      status: true,
    }).sort({ priority: -1 });

    res.json({
      success: true,
      data: banners,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
