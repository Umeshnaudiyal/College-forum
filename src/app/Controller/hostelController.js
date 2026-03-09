import Hostel from "../models/hostelschema.js";

/* =====================================================
   CREATE HOSTEL
===================================================== */
export const createHostel = async (req, res) => {
  try {
    const {
      hostelName,
      hostelAddress,
      nearbyLandmark,
      hostelCategory,
      aboutHostel,
      slug,
      pricing,
      facilities,
      services,
      contactDetails,
      nearbyColleges,
      Package,
      metaTitle,
      metaDescription,
      metaKeywords,
    } = req.body;

    /* ---------- BASIC VALIDATION ---------- */
    if (
      !hostelName ||
      !hostelAddress ||
      !hostelCategory ||
      !aboutHostel ||
      !slug ||
      !pricing
    ) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing",
      });
    }

    /* ---------- SLUG CHECK ---------- */
    const existingSlug = await Hostel.findOne({ slug });
    if (existingSlug) {
      return res.status(409).json({
        success: false,
        message: "Slug already exists",
      });
    }

    /* ---------- IMAGE VALIDATION ---------- */
    if (!req.files?.mainImage?.length) {
      return res.status(400).json({
        success: false,
        message: "Main image is required",
      });
    }

    /* ---------- PARSE JSON FIELDS ---------- */
    const parsedPricing = JSON.parse(pricing);
    const parsedFacilities = facilities ? JSON.parse(facilities) : [];
    const parsedServices = services ? JSON.parse(services) : [];
    const parsedContact = contactDetails ? JSON.parse(contactDetails) : {};
    const parsedColleges = nearbyColleges ? JSON.parse(nearbyColleges) : [];

    if (!parsedPricing.length) {
      return res.status(400).json({
        success: false,
        message: "At least one pricing block is required",
      });
    }

    /* ---------- CALCULATE STARTING PRICE ---------- */
    const startingPrice = Math.min(
      ...parsedPricing.map((p) => Number(p.price))
    );

    /* ---------- CREATE HOSTEL ---------- */
    const hostel = await Hostel.create({
      hostelName,
      hostelAddress,
      nearbyLandmark,
      hostelCategory,
      aboutHostel,
      slug,
      pricing: parsedPricing,
      facilities: parsedFacilities,
      services: parsedServices,
      startingPrice,
      metaTitle,
      metaDescription,
      metaKeywords,
      Package,
      mainImage: req.files.mainImage[0].path,
      galleryImages: req.files.galleryImages
        ? req.files.galleryImages.map((f) => f.path)
        : [],

      contactDetails: parsedContact,
      nearbyColleges: parsedColleges,
    });

    return res.status(201).json({
      success: true,
      message: "Hostel created successfully",
      data: hostel,
    });
  } catch (error) {
    console.error("Create Hostel Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

/* =====================================================
   GET ALL HOSTELS (ADMIN / LISTING)
===================================================== */
export const getAllHostels = async (req, res) => {
  try {
    const hostels = await Hostel.find({ isDeleted: false })
      .populate("nearbyColleges", "collegeName city slug")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: hostels.length,
      data: hostels,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =====================================================
   GET HOSTEL BY SLUG (FRONTEND DETAIL PAGE)
===================================================== */
export const getHostelBySlug = async (req, res) => {
  try {
    const hostel = await Hostel.findOne({
      slug: req.params.slug,
      isDeleted: false,
    }).populate("nearbyColleges", "collegeName city slug");

    if (!hostel) {
      return res.status(404).json({
        success: false,
        message: "Hostel not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: hostel,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =====================================================
   GET HOSTEL BY ID (EDIT PAGE)
===================================================== */
export const getHostelById = async (req, res) => {
  try {
    const hostel = await Hostel.findOne({
      _id: req.params.id,
      isDeleted: false,
    }).populate("nearbyColleges", "collegeName");

    if (!hostel) {
      return res.status(404).json({
        success: false,
        message: "Hostel not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: hostel,
    });
  } catch (error) {
    console.error("Get Hostel By ID Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

/* =====================================================
   UPDATE HOSTEL
===================================================== */
export const updateHostel = async (req, res) => {
  try {
    const hostel = await Hostel.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!hostel) {
      return res.status(404).json({
        success: false,
        message: "Hostel not found",
      });
    }

    /* ---------- BASIC FIELDS ---------- */
    const fields = [
      "hostelName",
      "hostelAddress",
      "nearbyLandmark",
      "hostelCategory",
      "aboutHostel",
      "slug",
      "Package",
      "metaTitle",
      "metaKeywords",
      "metaDescription",
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        hostel[field] = req.body[field];
      }
    });

    /* ---------- FACILITIES ---------- */
    if (req.body.facilities) {
      hostel.facilities = JSON.parse(req.body.facilities);
    }

    /* ---------- SERVICES ---------- */
    if (req.body.services) {
      hostel.services = JSON.parse(req.body.services);
    }

    /* ---------- PRICING ---------- */
    if (req.body.pricing) {
      const parsedPricing = JSON.parse(req.body.pricing);
      hostel.pricing = parsedPricing;
      hostel.startingPrice = Math.min(
        ...parsedPricing.map((p) => Number(p.price))
      );
    }

    /* ---------- CONTACT DETAILS ---------- */
    if (req.body.contactDetails) {
      hostel.contactDetails = JSON.parse(req.body.contactDetails);
    }

    /* ---------- NEARBY COLLEGES ---------- */
    if (req.body.nearbyColleges) {
      hostel.nearbyColleges = JSON.parse(req.body.nearbyColleges);
    }

    /* ---------- MAIN IMAGE ---------- */
    if (req.files?.mainImage?.length) {
      hostel.mainImage = req.files.mainImage[0].path;
    }

    /* ---------- GALLERY IMAGES ---------- */
    if (req.files?.galleryImages?.length) {
      hostel.galleryImages = req.files.galleryImages.map((f) => f.path);
    }

    await hostel.save();

    return res.status(200).json({
      success: true,
      message: "Hostel updated successfully",
      data: hostel,
    });
  } catch (error) {
    console.error("Update Hostel Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =====================================================
   SOFT DELETE HOSTEL
===================================================== */
export const deleteHostel = async (req, res) => {
  try {
    await Hostel.findByIdAndUpdate(req.params.id, {
      isDeleted: true,
    });

    return res.status(200).json({
      success: true,
      message: "Hostel deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
