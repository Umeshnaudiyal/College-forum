// controllers/hostelDirectory.controller.js

import fs from "fs";
import path from "path";
import HostelDirectory from "../models/hosteldirectory-schema.js";
import { slugify } from "../utils/slugify.js";
import mongoose from "mongoose";

/* ================= CREATE ================= */
export const createHostelDirectory = async (req, res) => {
  try {
    const {
      name,
      city,
      college,
      hostels,
      metaTitle,
      metaDescription,
      metaKeywords,
      ogImageAlt,
      hosteltype,
      slug,
    } = req.body;

    if (!name || !city || !college || !hostels) {
      return res.status(400).json({ message: "Required fields missing" });
    }

    if (await HostelDirectory.findOne({ slug })) {
      return res.status(409).json({ message: "Directory already exists" });
    }

    const directory = await HostelDirectory.create({
      name,
      slug,
      city,
      college,
      hostels: Array.isArray(hostels) ? hostels : [hostels],
      hosteltype,
      metaTitle,
      metaDescription,
      metaKeywords:
        typeof metaKeywords === "string"
          ? metaKeywords.split(",")
          : metaKeywords,

      // ✅ SAME STYLE AS HOSTEL
      ogImage: req.files?.ogImage?.length
        ? {
            url: req.files.ogImage[0].path, // 👈 THIS IS THE FIX
            alt: ogImageAlt || name,
          }
        : null,
    });

    res.status(201).json({ success: true, data: directory });
  } catch (err) {
    console.error("Create Directory Error:", err);
    res.status(500).json({ message: err.message });
  }
};

/* ================= GET ALL ================= */
export const getAllDirectories = async (req, res) => {
  const data = await HostelDirectory.find({ isActive: true })
    .populate("college", "name")
    .populate("hostels", "hostelName")
    .sort({ createdAt: -1 });

  res.json({ success: true, data });
};

/* ================= GET BY ID ================= */
export const getDirectoryById = async (req, res) => {
  const data = await HostelDirectory.findOne({
    _id: req.params.id,
    isActive: true,
  });

  if (!data) return res.status(404).json({ message: "Not found" });

  res.json({ success: true, data });
};

/* ================= UPDATE (EDIT SAME PAGE) ================= */

export const updateHostelDirectory = async (req, res) => {
  try {
    // 🔐 Safety: validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid directory id" });
    }

    const directory = await HostelDirectory.findById(req.params.id);
    if (!directory)
      return res.status(404).json({ message: "Directory not found" });

    /* ---------- SLUG DUPLICATE CHECK ---------- */
    if (req.body.slug && req.body.slug !== directory.slug) {
      const slugExists = await HostelDirectory.findOne({
        slug: req.body.slug,
        _id: { $ne: directory._id },
      });

      if (slugExists) {
        return res.status(400).json({
          message: "Slug already exists. Please use another slug.",
        });
      }

      directory.slug = req.body.slug;
    }

    /* ---------- BASIC FIELDS ---------- */
    if (req.body.name) {
      directory.name = req.body.name;
    }

    directory.city = req.body.city || directory.city;
    directory.college = req.body.college || directory.college;

    // Hostels array fix
    if (req.body.hostels) {
      directory.hostels = Array.isArray(req.body.hostels)
        ? req.body.hostels
        : [req.body.hostels];
    }

    directory.hosteltype = req.body.hosteltype;
    directory.metaTitle = req.body.metaTitle;
    directory.metaDescription = req.body.metaDescription;

    // Meta keywords fix
    if (req.body.metaKeywords) {
      directory.metaKeywords =
        typeof req.body.metaKeywords === "string"
          ? req.body.metaKeywords.split(",").map((k) => k.trim())
          : req.body.metaKeywords;
    }

    /* ---------- OG IMAGE REPLACE ---------- */
    if (req.files?.ogImage?.length) {
      // Delete old file
      if (directory.ogImage?.url) {
        const oldPath = path.join(process.cwd(), directory.ogImage.url);

        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      // Save new
      directory.ogImage = {
        url: req.files.ogImage[0].path,
        alt: req.body.ogImageAlt || directory.name,
      };
    } else if (req.body.ogImageAlt) {
      // Only update alt text if image not changed
      directory.ogImage = {
        ...directory.ogImage,
        alt: req.body.ogImageAlt,
      };
    }

    await directory.save();

    res.json({ success: true, data: directory });
  } catch (err) {
    console.error("Update Directory Error:", err);
    res.status(500).json({ message: err.message });
  }
};

/* ================= SOFT DELETE ================= */
export const deleteHostelDirectory = async (req, res) => {
  const directory = await HostelDirectory.findById(req.params.id);
  if (!directory)
    return res.status(404).json({ message: "Directory not found" });

  directory.isActive = false;
  await directory.save();

  res.json({ success: true, message: "Directory deleted (soft)" });
};

export const getDirectoryBySlug = async (req, res) => {
  const directory = await HostelDirectory.findOne({
    slug: req.params.slug,
    isActive: true,
  }).populate("hostels"); // 👈 IMPORTANT

  if (!directory) {
    return res.status(404).json({ message: "Directory not found" });
  }

  res.json({ success: true, data: directory });
};

export const getHostelsByFilter = async (req, res) => {
  const { directory, college } = req.query;

  const filter = { isDeleted: false };

  if (directory) filter.directory = directory;
  if (college) filter.college = college;

  const hostels = await HostelDirectory.find(filter).populate(
    "college",
    "name slug"
  );

  res.json({ data: hostels });
};

export const getDirectoryColleges = async (req, res) => {
  const directory = await HostelDirectory.findOne({
    slug: req.params.slug,
    isDeleted: false,
  }).populate("college", "name slug");

  if (!directory) {
    return res.status(404).json({ message: "Directory not found" });
  }

  res.json({
    success: true,
    data: directory.college, // ✅ ONLY LINKED COLLEGES
  });
};

export const getDirectoryByCollege = async (req, res) => {
  try {
    const { collegeId, type } = req.query;
    console.log(type);

    if (!collegeId || !type) {
      return res.status(400).json({
        success: false,
        message: "College and hostel type are required",
      });
    }

    const directory = await HostelDirectory.findOne({
      college: collegeId,
      hosteltype: type, // 👈 IMPORTANT
    }).select("slug");

    if (!directory) {
      return res.status(404).json({
        success: false,
        message: "No hostel directory found for this filter",
      });
    }

    res.json({
      success: true,
      data: directory,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
