import mongoose from "mongoose";
import Course from "../models/add-course-schema.js";
import admissionenquiryform from "../models/admissionenquiryform.js";
import College from "../models/College.js";
import lead from "../models/lead.js";
import staffSchema from "../models/staff-schema.js";
import University from "../models/university-schema.js";
import fs from "fs";
import path from "path";
import collegehiglights from "../models/highlight.js";
import blogSchema from "../models/blog-schema.js";
import Hostel from "../models/hostelschema.js";
import Template from "../models/template.js";
import XLSX from "xlsx";
import { FACILITIES } from "../../config/facilitites.js";

const sanitize = (val) =>
  val === null || val === undefined ? undefined : String(val).trim();

const makeSlug = (text) =>
  String(text || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");

const fixPhone = (val) => {
  if (!val) return undefined;
  return String(val).replace(/\.0$/, "").trim();
};

const isValidSlug = (slug) => {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
};

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const isValidPhone = (phone) => /^[6-9]\d{9}$/.test(phone); // Indian mobile format

export const createCollege = async (req, res) => {
  try {
    // ================= FILE VALIDATION =================
    if (!req.files.collegeLogo || !req.files.collegeCoverPhoto) {
      return res.status(400).json({
        message: "Both logo and cover photo are required",
      });
    }

    // ================= SLUG VALIDATION =================
    const { slug } = req.body;

    if (!slug) {
      return res.status(400).json({
        message: "Slug is required",
      });
    }

    if (!isValidSlug(slug)) {
      return res.status(400).json({
        message:
          "Invalid slug format. Use lowercase letters, numbers and hyphens only.",
      });
    }

    const existingSlug = await College.findOne({ slug });
    if (existingSlug) {
      return res.status(409).json({
        message: "Slug already exists. Please use a unique slug.",
      });
    }

    // ================= FACILITIES FIX =================
    if (typeof req.body.facilities === "string") {
      req.body.facilities = req.body.facilities
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean);
    }

    if (!Array.isArray(req.body.facilities)) {
      req.body.facilities = [];
    }

    // ================= GALLERY HANDLING =================
    let galleryImages = [];
    if (req.files.collegephotogallery) {
      galleryImages = req.files.collegephotogallery.map((file) => file.path);
    }

    // ================= CREATE COLLEGE =================
    const newCollege = new College({
      ...req.body, // includes slug manually entered
      slug, // 🔥 explicitly set
      isApproved: false,
      collegeLogo: req.files.collegeLogo[0].path,
      collegeCoverPhoto: req.files.collegeCoverPhoto[0].path,
      collegephotogallery: galleryImages,
      collegeownerphoto: req.files.collegeownerphoto?.[0]?.path,
      collegebrochure:
        req.files.collegebrochure?.[0]?.path || "No Brochure Found",
    });

    const savedCollege = await newCollege.save();

    // ================= UNIVERSITY LINK =================
    const universityname = req.body.affiliatedUniversity;
    const university = await University.findOne({ universityname });
    if (university) {
      university.college.push(savedCollege._id);
      await university.save();
    }

    // ================= COURSE LINK =================
    await Course.updateMany(
      { _id: { $in: req.body.courses } },
      { $addToSet: { college: savedCollege._id } },
    );

    return res.status(201).json({
      message: "College created successfully",
      college: savedCollege,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error creating college",
      error: error.message,
    });
  }
};

export const importCollegesFromExcel = async (req, res) => {
  try {
    // 1. File check
    if (!req.file) {
      return res.status(400).json({ message: "Excel file is required." });
    }

    // 2. Read file
    let rows;
    try {
      const workbook = XLSX.readFile(req.file.path);
      const sheetName = workbook.SheetNames[0];
      rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
    } catch (err) {
      return res.status(400).json({
        message: "Invalid Excel file format.",
      });
    }

    if (!rows.length) {
      return res.status(400).json({
        message: "Excel is empty.",
      });
    }

    // 3. REMOVE EMPTY ROWS
    rows = rows.filter((row) =>
      Object.values(row).some((v) => v !== null && v !== ""),
    );

    const errors = [];
    const savedData = [];
    let skipped = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;

      try {
        // 4. CLEAN DATA
        const collegeName = sanitize(row.collegeName);
        const affiliatedUniversity = sanitize(row.affiliatedUniversity);
        const collegeEmail = sanitize(row.collegeEmail)?.toLowerCase();
        const phoneNumber = fixPhone(row.phoneNumber);
        const address =
          sanitize(row.address)?.length >= 10
            ? sanitize(row.address)
            : `${sanitize(row.address) || ""}, India`;

        const collegeDesc =
          sanitize(row.collegeDesc)?.length >= 10
            ? sanitize(row.collegeDesc)
            : `${sanitize(row.collegeDesc) || ""} - A reputed institution.`;

        const metaTitle = sanitize(row.metaTitle) || collegeName;

        const metaDescription =
          sanitize(row.metaDescription)?.length >= 50
            ? sanitize(row.metaDescription)
            : `${collegeName} is a reputed college offering quality education and excellent facilities for students.`;

        const slug = sanitize(row.slug) || makeSlug(collegeName);

        // 5. VALIDATIONS
        if (!collegeName || collegeName.length < 2)
          throw new Error("Invalid collegeName");

        if (!affiliatedUniversity)
          throw new Error("affiliatedUniversity required");

        if (!collegeEmail || !isValidEmail(collegeEmail))
          throw new Error("Invalid email");

        if (!phoneNumber || !isValidPhone(phoneNumber))
          throw new Error("Invalid phone number");

        // 6. CHECK DUPLICATE SLUG
        const existing = await College.findOne({ slug });
        if (existing) {
          skipped++;
          errors.push(`Row ${rowNum}: Duplicate slug "${slug}" skipped`);
          continue;
        }

        // 7. SAFE FACILITIES
        let facilities = [];
        if (row.facilities) {
          facilities = String(row.facilities)
            .split(",")
            .map((f) => f.trim())
            .map((key) => {
              const facility = FACILITIES[key];
              if (!facility) return null;
              return {
                name: key,
                icon: facility.icon,
                description: facility.description,
              };
            })
            .filter(Boolean);
        }

        // 8. SAFE GALLERY
        const galleryImages = row.collegephotogallery
          ? String(row.collegephotogallery)
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

        // 9. SAFE MAP URL
        const mapUrl =
          row.collegeLocationUrl && row.collegeLocationUrl.includes("google")
            ? row.collegeLocationUrl
            : undefined;

        // 10. CREATE OBJECT
        const newCollege = new College({
          collegeName,
          affiliatedUniversity,
          collegeEmail,
          phoneNumber,
          address,
          collegeDesc,
          metaTitle,
          metaDescription,
          slug,

          // Optional
          collegeLogo: sanitize(row.collegeLogo),
          collegeCoverPhoto: sanitize(row.collegeCoverPhoto),
          collegeownername: sanitize(row.collegeownername),
          collegeheadname: sanitize(row.collegeheadname),
          collegebrochure: sanitize(row.collegebrochure),
          collegetype: sanitize(row.collegetype),
          establishYear: row.establishYear
            ? Number(row.establishYear)
            : undefined,
          websiteLink: sanitize(row.websiteLink),
          landlineNumber: sanitize(row.landlineNumber),
          naacGrade: sanitize(row.naacGrade),
          principalDirectorName: sanitize(row.principalDirectorName),
          pinZipCode: sanitize(row.pinZipCode),
          country: sanitize(row.country),
          state: sanitize(row.state),
          city: sanitize(row.city),
          collegeLocationUrl: mapUrl,
          collegeForumLink: sanitize(row.collegeForumLink),
          metaKeywords: sanitize(row.metaKeywords),
          HighlightedText: sanitize(row.HighlightedText),
          HighlightedColor: sanitize(row.HighlightedColor),
          collegeownerphoto: sanitize(row.collegeownerphoto),

          facilities,
          collegephotogallery: galleryImages,
        });

        const saved = await newCollege.save();

        // 11. LINK UNIVERSITY
        const university = await University.findOne({
          universityname: affiliatedUniversity,
        });

        if (university) {
          university.college.push(saved._id);
          await university.save();
        }

        // 12. LINK COURSES
        if (row.courses) {
          const courseIds = String(row.courses)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

          if (courseIds.length) {
            await Course.updateMany(
              { _id: { $in: courseIds } },
              { $addToSet: { college: saved._id } },
            );
          }
        }

        savedData.push(saved);
      } catch (err) {
        errors.push(`Row ${rowNum}: ${err.message}`);
      }
    }

    return res.status(200).json({
      message: `Import completed`,
      imported: savedData.length,
      skipped,
      errors,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

export const getcollege = async (req, res) => {
  try {
    const college = await College.find({
      $or: [
        { isApproved: true },
        { isApproved: null }, // legacy colleges without the field
        { isApproved: { $exists: false } }, // extra safety
      ],
    })
      .populate("staff")
      .sort({ createdAt: -1 });

    res.status(200).json(college);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// delete college

export const deletecollege = async (req, res) => {
  try {
    const { _id } = req.params;
    const staff = await College.findByIdAndUpdate(_id, { isDeleted: true });
    res.status(200).json(staff);
  } catch (error) {
    res.status(500).json({ message: error });
    console.log(error);
  }
};

//Single college

export const getscollegeid = async (req, res) => {
  try {
    const { _id } = req.params;
    const college = await College.findOne({ _id }).populate("staff");
    res.status(200).json({ user: college });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//admission enquiry form

export const submitAdmissionEnquiry = async (req, res) => {
  try {
    const { name, email, phone, state, message, recaptcha, collegeId } =
      req.body;

    // Basic backend validation too
    if (!name || !email || !phone || !state || !message || !collegeId) {
      return res.status(400).json({ message: "All fields are required." });
    }

    if (!recaptcha) {
      return res
        .status(400)
        .json({ message: "Captcha verification required." });
    }

    const newEnquiry = new admissionenquiryform({
      name,
      email,
      phone,
      state,
      message,
      recaptcha,
      collegeId,
    });

    await newEnquiry.save();

    res.status(201).json({
      message: "Enquiry submitted successfully.",
      data: newEnquiry,
    });
  } catch (error) {
    console.error("Error saving enquiry:", error);
    res.status(500).json({ message: "Internal server error", error });
  }
};

//get dashboard whole data

export const getdashboarddata = async (req, res) => {
  try {
    const college = await College.find();
    const staff = await staffSchema.find();
    const leads = await lead.find();
    res.status(201).json({ college, staff, leads });
  } catch (error) {
    res.status(500).json({ message: error });
  }
};

//get dashboard by collegeid

export const getdashboarddatabycolgid = async (req, res) => {
  try {
    const { _id } = req.params;

    const college = await College.findById(_id);

    // ❌ Real error
    if (!college) {
      return res.status(404).json({
        success: false,
        message: "College not found",
      });
    }

    // 🚫 Restrict ONLY if explicitly inactive
    if (college.isActive === false) {
      return res.status(200).json({
        success: true,
        accessRestricted: true,
        reason: "COLLEGE_INACTIVE",
        message:
          "Your college account is currently inactive. Dashboard access is restricted.",
        data: {
          staff: [],
          leads: [],
          templates: [],
        },
      });
    }

    // ✅ Allowed for:
    // isActive === true
    // isActive === undefined (old colleges)

    const staff = await staffSchema.find({
      college: _id,
      isDeleted: { $ne: true },
      isActive: { $ne: false }, // optional safety
    });

    const leads = await lead.find({
      college: _id,
      isDeleted: { $ne: true },
    });

    const templates = await Template.find({
      college: _id,
      isDeleted: { $ne: true },
    });

    return res.status(200).json({
      success: true,
      accessRestricted: false,

      // 🔥 backward compatible
      staff,
      leads,
      templates,
    });
  } catch (error) {
    console.error("Dashboard Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// const toArray = (value) => {
//   if (!value) return [];
//   if (Array.isArray(value)) return value;
//   if (typeof value === "string") return value.split(",");
//   return [];
// };

const toArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return String(value)
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
};

/* ===================== CONTROLLER ===================== */

export const updateCollege = async (req, res) => {
  try {
    const collegeId = req.params.id;

    /* ===================== ID VALIDATION ===================== */
    if (!mongoose.Types.ObjectId.isValid(collegeId)) {
      return res.status(400).json({ message: "Invalid College ID" });
    }

    /* ===================== FETCH COLLEGE SAFELY ===================== */
    const existingCollege = await College.findById(collegeId).lean();

    if (!existingCollege) {
      return res.status(404).json({ message: "College not found" });
    }

    const body = req.body || {};
    const updates = {};

    /* ===================== SIMPLE FIELDS ===================== */
    const allowedFields = [
      "collegeName",
      "collegeownername",
      "collegeheadname",
      "establishYear",
      "websiteLink",
      "affiliatedUniversity",
      "collegeEmail",
      "phoneNumber",
      "landlineNumber",
      "naacGrade",
      "principalDirectorName",
      "pinZipCode",
      "country",
      "state",
      "city",
      "address",
      "collegeDesc",
      "collegeLocationUrl",
      "collegeForumLink",
      "allowIndexing",
      "metaTitle",
      "metaKeywords",
      "metaDescription",
      "collegetype",
      "HighlightedText",
      "HighlightedColor",
      "package",
      "slug",
    ];

    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    });

    /* ===================== FACILITIES ===================== */
    
    if (body["facilities[]"] !== undefined || body.facilities !== undefined) {
      const rawKeys = toArray(body["facilities[]"] ?? body.facilities);

      updates.facilities = rawKeys.map((key) => {
        const facility = FACILITIES[key];
        if (!facility) {
          throw new Error(`Invalid facility key: ${key}`);
        }
        return {
          name: key,
          icon: facility.icon,
          description: facility.description,
        };
      });
    }

    /* ===================== SLUG CHECK ===================== */
    if (body.slug) {
      const slugExists = await College.findOne({
        slug: body.slug,
        _id: { $ne: collegeId },
      });

      if (slugExists) {
        return res.status(409).json({
          message: "Slug already exists. Please use another slug.",
        });
      }
    }

    /* ===================== COURSES (NO MAP ERROR) ===================== */
    if (body.courses !== undefined) {
      const newCourses = toArray(body.courses).map(
        (id) => new mongoose.Types.ObjectId(id),
      );

      const oldCourses = Array.isArray(existingCollege.courses)
        ? existingCollege.courses.map((id) => id.toString())
        : [];

      const newCourseIds = newCourses.map((id) => id.toString());

      const addedCourses = newCourseIds.filter(
        (id) => !oldCourses.includes(id),
      );

      const removedCourses = oldCourses.filter(
        (id) => !newCourseIds.includes(id),
      );

      if (addedCourses.length) {
        await Course.updateMany(
          { _id: { $in: addedCourses } },
          { $addToSet: { college: collegeId } },
        );
      }

      if (removedCourses.length) {
        await Course.updateMany(
          { _id: { $in: removedCourses } },
          { $pull: { college: collegeId } },
        );
      }

      updates.courses = newCourses;
    }

    /* ===================== GALLERY ===================== */
    const existingGallery = toArray(body.existingGallery);
    let newGallery = [];

    if (req.files?.collegephotogallery) {
      newGallery = req.files.collegephotogallery.map((f) => f.path);
    }

    if (existingGallery.length || newGallery.length) {
      updates.collegephotogallery = [...existingGallery, ...newGallery];
    }

    /* ===================== FILES ===================== */
    if (req.files?.collegeLogo?.[0]) {
      updates.collegeLogo = req.files.collegeLogo[0].path;
    }

    if (req.files?.collegeCoverPhoto?.[0]) {
      updates.collegeCoverPhoto = req.files.collegeCoverPhoto[0].path;
    }

    if (req.files?.collegeownerphoto?.[0]) {
      updates.collegeownerphoto = req.files.collegeownerphoto[0].path;
    }

    if (req.files?.collegebrochure?.[0]) {
      updates.collegebrochure = req.files.collegebrochure[0].path;
    }

    /* ===================== UPDATE ===================== */
    const updatedCollege = await College.findByIdAndUpdate(
      collegeId,
      { $set: updates },
      { new: true, runValidators: true },
    );

    return res.status(200).json({
      success: true,
      message: "College updated successfully",
      college: updatedCollege,
    });
  } catch (error) {
    console.error("UPDATE COLLEGE ERROR →", error);
    return res.status(500).json({
      success: false,
      message: "Error updating college",
      error: error.message,
    });
  }
};

// ====================== GET COLLEGES BY CITY ======================

export const getCollegesByCity = async (req, res) => {
  try {
    const { city } = req.params;

    if (!city) {
      return res.status(400).json({
        success: false,
        message: "City name is required",
      });
    }

    const colleges = await College.find({
      city: { $regex: new RegExp(`^${city}$`, "i") }, // case-insensitive
      isDeleted: false, // ✅ ONLY NON-DELETED COLLEGES
    });

    if (!colleges || colleges.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No colleges found in ${city}`,
      });
    }

    res.status(200).json({
      success: true,
      total: colleges.length,
      data: colleges,
    });
  } catch (error) {
    console.error("Get Colleges By City Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

export const getCollegesByState = async (req, res) => {
  try {
    const { state } = req.params;

    if (!state) {
      return res.status(400).json({
        success: false,
        message: "State is required",
      });
    }

    // ✅ Convert slug → readable text
    const cleanState = decodeURIComponent(state).replace(/-/g, " ").trim();

    // ✅ Fetch colleges (case-insensitive exact match)
    const colleges = await College.find({
      state: {
        $regex: new RegExp("^" + cleanState + "$", "i"),
      },
    }).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      total: colleges.length,
      data: colleges,
    });
  } catch (error) {
    console.log("Get Colleges By State Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ====================== GET SEARCH COLLEGE RESULT ======================

export const searchColleges = async (req, res) => {
  try {
    let { q, city } = req.query;

    const stopWords = ["college", "colleges", "in", "near", "best", "top"];

    let mainKeyword = q
      .toLowerCase()
      .split(" ")
      .filter((w) => !stopWords.includes(w))
      .join(" ")
      .trim();

    if (!mainKeyword) {
      mainKeyword = q.toLowerCase().trim();
    }

    // 🧹 Normalize inputs
    if (q) {
      q = q.trim().replace(/\s+/g, " ");
    }

    if (city) {
      city = city.trim().replace(/\s+/g, " ");
      if (city.toLowerCase() === "all") city = null;
    }

    if (!q && !city) {
      return res.status(400).json({
        success: false,
        message: "Search query or city is required",
      });
    }

    const lowerQ = q ? q.toLowerCase() : "";

    // 🧠 Intent detection
    const wantsHostel = lowerQ.includes("hostel") || lowerQ.includes("pg");
    const wantsCollege = lowerQ.includes("college");
    const wantsBlog =
      lowerQ.includes("blog") ||
      lowerQ.includes("article") ||
      lowerQ.includes("news");
    const wantsCourse = lowerQ.includes("course");

    // 🔍 Build smart regex: "bca college" -> /bca.*college/i
    const buildSmartRegex = (text) => {
      const parts = text.split(" ");
      return new RegExp(parts.join(".*"), "i");
    };

    const keywordRegex = mainKeyword
      ? new RegExp(mainKeyword.split(" ").join(".*"), "i")
      : null;

    /* =========================
       🔎 COLLEGE SEARCH
    ========================= */

    const collegeQuery = {};

    if (city) {
      collegeQuery.city = { $regex: city, $options: "i" };
    }

    if (!wantsCollege && keywordRegex) {
      collegeQuery.$or = [
        { collegeName: { $regex: keywordRegex } },
        { subtitle: { $regex: keywordRegex } },
        { metaDescription: { $regex: keywordRegex } },
      ];
    }

    let colleges = [];

    if (keywordRegex) {
      const keyword = mainKeyword;

      const pipeline = [
        ...(city
          ? [
              {
                $match: {
                  city: { $regex: city, $options: "i" },
                },
              },
            ]
          : []),

        {
          $addFields: {
            priority: {
              $add: [
                {
                  $cond: [
                    {
                      $regexMatch: {
                        input: "$collegeName",
                        regex: new RegExp("^" + keyword, "i"), // starts with
                      },
                    },
                    100,
                    0,
                  ],
                },
                {
                  $cond: [
                    {
                      $regexMatch: {
                        input: "$collegeName",
                        regex: new RegExp(keyword, "i"), // contains
                      },
                    },
                    50,
                    0,
                  ],
                },
                {
                  $cond: [
                    {
                      $regexMatch: {
                        input: "$subtitle",
                        regex: new RegExp(keyword, "i"),
                      },
                    },
                    10,
                    0,
                  ],
                },
              ],
            },
          },
        },

        {
          $match: {
            $or: [
              { collegeName: { $regex: keywordRegex } },
              { subtitle: { $regex: keywordRegex } },
              { metaDescription: { $regex: keywordRegex } },
            ],
          },
        },

        { $sort: { priority: -1 } },
        { $limit: wantsCollege ? 50 : 20 },
      ];

      colleges = await College.aggregate(pipeline);
    } else {
      colleges = wantsCollege
        ? await College.find(
            city ? { city: { $regex: city, $options: "i" } } : {},
          ).limit(50)
        : await College.find(collegeQuery).limit(20);
    }

    /* =========================
       🏨 HOSTEL SEARCH
    ========================= */

    const hostelQuery = {};

    if (city) {
      hostelQuery.city = { $regex: city, $options: "i" };
    }

    if (!wantsHostel && keywordRegex) {
      hostelQuery.$or = [
        { hostelName: { $regex: keywordRegex } },
        { description: { $regex: keywordRegex } },
        { metaDescription: { $regex: keywordRegex } },
      ];
    }

    const hostels = wantsHostel
      ? await Hostel.find(
          city ? { city: { $regex: city, $options: "i" } } : {},
        ).limit(50)
      : await Hostel.find(hostelQuery).limit(20);

    /* =========================
       📘 COURSE SEARCH
    ========================= */

    const courseQuery = {};

    if (!wantsCourse && keywordRegex) {
      courseQuery.$or = [
        { courseName: { $regex: keywordRegex } },
        { shortCourseName: { $regex: keywordRegex } },
        { description: { $regex: keywordRegex } },
      ];
    }

    const courses = wantsCourse
      ? await Course.find({}).limit(50)
      : await Course.find(courseQuery).limit(20);

    /* =========================
       📰 BLOG SEARCH
    ========================= */

    const blogQuery = {};

    if (!wantsBlog && keywordRegex) {
      blogQuery.$or = [
        { title: { $regex: keywordRegex } },
        { excerpt: { $regex: keywordRegex } },
        { content: { $regex: keywordRegex } },
      ];
    }

    const blogs = wantsBlog
      ? await blogSchema.find({}).limit(50)
      : await blogSchema.find(blogQuery).limit(20);

    /* =========================
       📦 FINAL RESPONSE
    ========================= */

    return res.status(200).json({
      success: true,
      query: q,
      city,
      intent: {
        wantsCollege,
        wantsHostel,
        wantsCourse,
        wantsBlog,
      },
      counts: {
        colleges: colleges.length,
        hostels: hostels.length,
        courses: courses.length,
        blogs: blogs.length,
      },
      data: {
        colleges,
        hostels,
        courses,
        blogs,
      },
    });
  } catch (error) {
    console.error("Search Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while searching",
      error: error.message,
    });
  }
};

export const searchcollegeSuggestions = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length < 2) {
      return res.json({
        success: true,
        cities: [],
        colleges: [],
        hostels: [],
        courses: [],
        blogs: [],
      });
    }

    const keyword = q.trim();

    // 🔐 Escape regex special chars
    const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // 🔍 Match anywhere in sentence/word
    const regex = new RegExp(escapeRegex(keyword), "i");

    const lowerQ = keyword.toLowerCase();

    // 🔍 Smart regex for partial match
    const smartRegex = new RegExp(keyword.split(" ").join(".*"), "i");

    /* ======================
       🏙️ Cities (from colleges & hostels)
    ====================== */
    const collegeCities = await College.distinct("city", {
      city: { $regex: smartRegex },
    });

    const hostelCities = await Hostel.distinct("city", {
      city: { $regex: smartRegex },
    });

    const cities = [...new Set([...collegeCities, ...hostelCities])].slice(
      0,
      8,
    );

    /* ======================
       🏫 Colleges
    ====================== */
    const colleges = await College.find({
      $or: [
        { collegeName: { $regex: smartRegex } },
        { subtitle: { $regex: smartRegex } },
      ],
    })
      .select("collegeName slug city")
      .limit(6);

    /* ======================
       🏨 Hostels
    ====================== */
    const hostels = await Hostel.find({
      $or: [
        { hostelName: { $regex: smartRegex } },
        { description: { $regex: smartRegex } },
      ],
    })
      .select("hostelName slug city")
      .limit(6);

    /* ======================
       📘 Courses
    ====================== */
    const courses = await Course.find({
      $or: [
        { shortCourseName: { $regex: smartRegex } },
        { courseName: { $regex: smartRegex } },
      ],
    })
      .select("shortCourseName slug")
      .limit(6);

    /* ======================
       📰 Blogs
    ====================== */
    const blogs = await blogSchema
      .find({
        $or: [
          { title: { $regex: smartRegex } },
          { excerpt: { $regex: smartRegex } },
        ],
      })
      .select("title slug")
      .limit(6);

    /* ======================
       📦 RESPONSE
    ====================== */
    return res.status(200).json({
      success: true,
      query: keyword,
      cities,
      colleges,
      hostels,
      courses,
      blogs,
    });
  } catch (error) {
    console.error("Suggestion Error:", error);
    res.status(500).json({
      success: false,
      message: "Suggestion fetch failed",
    });
  }
};

// ====================== GET COLLEGE by slug regrex ======================

export const getCollegeBySlugName = async (req, res) => {
  const { slug } = req.params;

  try {
    let college = await College.findOne({ slug });

    // 🔁 fallback for old links (ID-based)
    if (!college && /^[0-9a-fA-F]{24}$/.test(slug)) {
      college = await College.findById(slug);
    }

    if (!college) {
      return res.status(404).json({
        success: false,
        message: "College not found",
      });
    }

    res.json({ college });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ====================== College highlights ======================

export const upsertCollegeHighlight = async (req, res) => {
  try {
    const { collegeId, ...values } = req.body;

    if (!collegeId) {
      return res.status(400).json({ message: "College ID is required" });
    }

    const highlight = await collegehiglights.findOneAndUpdate(
      { collegeId },
      { $set: values },
      { new: true, upsert: true },
    );

    res.status(200).json({
      success: true,
      data: highlight,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getCollegeHighlightByCollege = async (req, res) => {
  try {
    const data = await collegehiglights.findOne({
      collegeId: req.params.collegeId,
    });

    res.status(200).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const editCollegeHighlight = async (req, res) => {
  try {
    const {
      collegeId,
      courses,
      students,
      campus,
      faculty,
      placements,
      partners,
    } = req.body;

    if (!collegeId) {
      return res.status(400).json({
        success: false,
        message: "collegeId is required",
      });
    }

    const updatedHighlight = await collegehiglights.findOneAndUpdate(
      { collegeId }, // find by college
      {
        $set: {
          courses,
          students,
          campus,
          faculty,
          placements,
          partners,
        },
      },
      {
        new: true, // return updated document
        upsert: true, // create if not exists
      },
    );

    res.status(200).json({
      success: true,
      message: "College highlights updated successfully",
      data: updatedHighlight,
    });
  } catch (error) {
    console.error("Edit College Highlight Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update college highlights",
    });
  }
};

export const getCollegeUniversities = async (req, res) => {
  try {
    const colleges = await College.find({
      collegeName: { $regex: "university", $options: "i" }, // filter by name
    }).populate("staff");

    res.status(200).json(colleges);
  } catch (error) {
    console.error("Error fetching university colleges:", error);
    res.status(500).json({ message: error.message || error });
  }
};

export const getNaacColleges = async (req, res) => {
  try {
    const { grade } = req.query; // e.g. A++, A+, A

    const filter = {
      naacGrade: { $exists: true, $ne: null, $ne: "" },
    };

    // If grade is passed → filter by that grade
    if (grade) {
      // support multiple: ?grade=A++,A+,A
      const grades = grade.split(",").map((g) => g.trim());
      filter.naacGrade = { $in: grades };
    }

    const colleges = await College.find(filter);

    res.status(200).json({
      success: true,
      total: colleges.length,
      data: colleges,
    });
  } catch (error) {
    console.error("Error fetching NAAC colleges:", error);
    res.status(500).json({ message: error.message });
  }
};

// controllers/footer.controller.js

export const getFooterUniversities = async (req, res) => {
  try {
    const universities = await College.aggregate([
      {
        $match: {
          collegeName: { $regex: "university", $options: "i" }, // only universities
        },
      },
      {
        $sample: { size: 6 }, // pick 6 random universities
      },
      {
        $project: {
          collegeName: 1,
          slug: 1,
        },
      },
    ]);

    res.json({
      success: true,
      data: universities,
    });
  } catch (err) {
    console.error("Footer University Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to load footer universities",
    });
  }
};

// controllers/college.controller.js

export const toggleCollegeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be boolean",
      });
    }

    // 1️⃣ Update college
    const college = await College.findByIdAndUpdate(
      id,
      { isActive },
      { new: true },
    );

    if (!college) {
      return res.status(404).json({
        success: false,
        message: "College not found",
      });
    }

    // 2️⃣ CASCADE → update all staff of that college
    await staffSchema.updateMany({ college: id }, { $set: { isActive } });

    return res.status(200).json({
      success: true,
      message: `College ${isActive ? "Activated" : "Deactivated"} successfully`,
      college,
    });
  } catch (error) {
    console.error("Toggle College Status Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update college status",
    });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const { userId } = req.params;

    // ✅ Blogs Created by this user
    const totalBlogs = await blogSchema.countDocuments({
      author: userId,
    });

    // ✅ Published Blogs by this user
    const publishedBlogs = await blogSchema.countDocuments({
      author: userId,
      status: "published",
    });

    // ✅ Total Colleges in Database (All Colleges)
    const totalColleges = await College.countDocuments({});

    // ✅ Pending Approvals (All Pending Colleges)
    const pendingApprovals = await College.countDocuments({
      approved: false,
    });

    res.status(200).json({
      blogsCreated: totalBlogs,
      blogsPublished: publishedBlogs,
      totalColleges: totalColleges,
      approvalsPending: pendingApprovals,
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

export const toggleCollegeApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { isApproved } = req.body;

    if (typeof isApproved !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isApproved must be a boolean",
      });
    }

    const college = await College.findByIdAndUpdate(
      id,
      { isApproved },
      { new: true },
    );

    if (!college) {
      return res.status(404).json({
        success: false,
        message: "College not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `College ${isApproved ? "approved" : "unapproved"} successfully`,
      college,
    });
  } catch (error) {
    console.error("Toggle Approval Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update approval status",
    });
  }
};

export const getCollegesForDashboard = async (req, res) => {
  try {
    const colleges = await College.find({ isDeleted: { $ne: true } })
      .populate("staff")
      .sort({ createdAt: -1 }); // newest first

    res.status(200).json(colleges);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
