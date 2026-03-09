import QuestionPaper from "../models/questionbank.js";
import archiver from "archiver";
import path from "path";
import fs from "fs";

/* SLUG HELPERS */
const unslugify = (slug = "") =>
  slug
    .replace(/-/g, " ")
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

/* ==========================
   CREATE QUESTION PAPER
========================== */

export const createQuestionPaper = async (req, res) => {
  try {
    const {
      title,
      slug,

      category,
      course,
      branch,
      semester,

      classLevel,
      board,
      stream,

      subject,
      year,

      description,
      about,
      pdfOptions,

      metaTitle,
      metaDescription,
      keywords,
      isFeatured,
    } = req.body;

    /* ==========================
       PDF REQUIRED (MULTIPLE)
       Field name stays: "pdf"
    ========================== */

    const pdfFiles = req.files?.pdf;

    if (!pdfFiles || pdfFiles.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one PDF file is required",
      });
    }

    /* Convert PDFs into Array of Paths */
    const pdfPaths = pdfFiles.map((file) => file.path);

    /* ==========================
       PDF OPTIONS PARSE
    ========================== */

    let parsedPdfOptions = [];

    if (pdfOptions) {
      parsedPdfOptions = JSON.parse(pdfOptions);

      // Attach real uploaded pdf path if needed
      parsedPdfOptions = parsedPdfOptions.map((opt, index) => ({
        label: opt.label,
        link: pdfPaths[index] || opt.link,
      }));
    }

    /* ==========================
       OPTIONAL IMAGES
    ========================== */

    const boardLogoFile = req.files?.boardLogo?.[0];
    const questionBankImageFile = req.files?.questionBankFeaturedImage?.[0];

    /* ==========================
       CREATE QUESTION PAPER
    ========================== */

    const paper = await QuestionPaper.create({
      title,
      slug,

      category,
      course,
      branch: branch || "",
      semester: semester || null,

      classLevel: classLevel || null,
      board: board || "",
      stream: stream || "All",

      subject,
      year,

      description,
      about,

      pdfOptions: parsedPdfOptions,

      /* MULTIPLE PDF SUPPORT */
      pdfUrl: pdfPaths, // ✅ Array of PDFs

      /* IMAGES */
      boardLogo: boardLogoFile?.path || "",
      questionBankFeaturedImage: questionBankImageFile?.path || "",

      /* SEO */
      metaTitle,
      metaDescription,

      keywords: keywords ? keywords.split(",").map((k) => k.trim()) : [],

      isFeatured: isFeatured === "true",
    });

    res.status(201).json({
      success: true,
      message: "Question Paper Created Successfully",
      data: paper,
    });
  } catch (error) {
    console.log("Create Error:", error);

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

/* =====================================
   2. GET ALL QUESTION PAPERS (User/Admin)
   Filters + Pagination
===================================== */
export const getAllQuestionPapers = async (req, res) => {
  try {
    const {
      category,
      course,
      branch,
      semester,

      classLevel,
      board,
      stream,

      subject,
      year,

      page,
      limit,
    } = req.query;

    const filter = {
      isDeleted: false,
      isPublished: true,
    };

    if (category) filter.category = category;
    if (course) filter.course = course;
    if (branch) filter.branch = branch;

    if (semester) filter.semester = Number(semester);

    if (classLevel) filter.classLevel = classLevel;
    if (board) filter.board = board;
    if (stream) filter.stream = stream;

    if (subject) filter.subject = subject;
    if (year) filter.year = Number(year);

    const pageNumber = Number(page) || 1;
    const pageLimit = Number(limit) || 10;
    const skip = (pageNumber - 1) * pageLimit;

    const [papers, total] = await Promise.all([
      QuestionPaper.find(filter)
        .sort({ year: -1, createdAt: -1 })
        .skip(skip)
        .limit(pageLimit),

      QuestionPaper.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: "Question Papers fetched successfully",
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageLimit),
      data: papers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching question papers",
      error: error.message,
    });
  }
};

/* ==========================
   UPDATE QUESTION PAPER
========================== */

export const updateQuestionPaper = async (req, res) => {
  try {
    const { id } = req.params;

    /* FIND PAPER */
    const paper = await QuestionPaper.findById(id);

    if (!paper) {
      return res.status(404).json({
        success: false,
        message: "Question Paper not found",
      });
    }

    /* ==========================
       GET BODY FIELDS
    ========================== */

    const {
      title,
      slug,

      category,
      course,
      branch,
      semester,

      classLevel,
      board,
      stream,

      subject,
      year,

      pdfOptions,

      description,
      about,

      metaTitle,
      metaDescription,
      keywords,
      isFeatured,

      removeOldPdfs, // optional flag
    } = req.body;

    /* ==========================
       OPTIONAL FILES
    ========================== */

    const pdfFiles = req.files?.pdf; // ✅ correct name

    const boardLogoFile = req.files?.boardLogo?.[0];
    const questionBankImageFile = req.files?.questionBankFeaturedImage?.[0];

    /* ==========================
       UPDATE TEXT FIELDS
    ========================== */

    paper.title = title || paper.title;
    paper.slug = slug || paper.slug;

    paper.category = category || paper.category;
    paper.course = course || paper.course;
    paper.branch = branch || paper.branch;
    paper.semester = semester || paper.semester;

    paper.classLevel = classLevel || paper.classLevel;
    paper.board = board || paper.board;
    paper.stream = stream || paper.stream;

    paper.subject = subject || paper.subject;
    paper.year = year || paper.year;

    paper.description = description || paper.description;
    paper.about = about || paper.about;

    /* SEO */
    paper.metaTitle = metaTitle || paper.metaTitle;
    paper.metaDescription = metaDescription || paper.metaDescription;

    /* Keywords */
    paper.keywords = keywords
      ? keywords.split(",").map((k) => k.trim())
      : paper.keywords;

    /* Featured */
    paper.isFeatured =
      isFeatured !== undefined ? isFeatured === "true" : paper.isFeatured;

    if (pdfOptions) {
      const parsed = JSON.parse(pdfOptions);

      paper.pdfOptions = parsed.map((opt) => ({
        label: opt.label,
        link: opt.link,
      }));
    }
    /* ==========================
       UPDATE PDF FILES (MULTIPLE)
    ========================== */

    /* ==========================
   UPDATE PDF FILES
========================== */

    if (pdfFiles && pdfFiles.length > 0) {
      // Safety check
      if (!Array.isArray(paper.pdfUrl)) {
        paper.pdfUrl = paper.pdfUrl ? [paper.pdfUrl] : [];
      }

      const newPdfPaths = pdfFiles.map((file) => file.path);

      // Append new PDFs
      paper.pdfUrl.push(...newPdfPaths);
    }

    /* ==========================
       UPDATE IMAGES
    ========================== */

    if (boardLogoFile) {
      paper.boardLogo = boardLogoFile.path;
    }

    if (questionBankImageFile) {
      paper.questionBankFeaturedImage = questionBankImageFile.path;
    }

    /* SAVE */
    await paper.save();

    res.status(200).json({
      success: true,
      message: "Question Paper Updated Successfully",
      data: paper,
    });
  } catch (error) {
    console.log("Update Error:", error);

    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

export const getQuestionPaperById = async (req, res) => {
  try {
    const { id } = req.params;

    const paper = await QuestionPaper.findOne({
      _id: id,
      isDeleted: false,
    });

    if (!paper) {
      return res.status(404).json({
        success: false,
        message: "Question Paper not found",
      });
    }

    res.status(200).json({
      success: true,
      data: paper,
    });
  } catch (error) {
    console.log("Get Paper By ID Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

/* =====================================
   3. GET QUESTION PAPER BY SLUG (SEO Page)
===================================== */

export const getQuestionPaperBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const paper = await QuestionPaper.findOne({
      slug,
      isDeleted: false,
      isPublished: true,
    });

    if (!paper) {
      return res.status(404).json({
        message: "Question Paper not found",
      });
    }

    res.status(200).json({
      message: "Question Paper fetched successfully",
      data: paper,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching question paper",
      error: error.message,
    });
  }
};

export const getBranchesByCourse = async (req, res) => {
  try {
    const { course } = req.query;

    const branches = await QuestionPaper.distinct("branch", {
      course,
      isDeleted: false,
      isPublished: true,
    });

    res.status(200).json({
      success: true,
      data: branches,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching branches",
    });
  }
};

/* =====================================
   5. SOFT DELETE QUESTION PAPER (Admin)
===================================== */

export const softDeleteQuestionPaper = async (req, res) => {
  try {
    const { id } = req.params;

    const paper = await QuestionPaper.findById(id);

    if (!paper) {
      return res.status(404).json({
        message: "Question Paper not found",
      });
    }

    paper.isDeleted = true;
    await paper.save();

    res.status(200).json({
      message: "Question Paper soft deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting question paper",
      error: error.message,
    });
  }
};

/* =====================================
   6. RESTORE QUESTION PAPER (Admin)
===================================== */

export const restoreQuestionPaper = async (req, res) => {
  try {
    const { id } = req.params;

    const paper = await QuestionPaper.findById(id);

    if (!paper) {
      return res.status(404).json({
        message: "Question Paper not found",
      });
    }

    paper.isDeleted = false;
    await paper.save();

    res.status(200).json({
      message: "Question Paper restored successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Error restoring question paper",
      error: error.message,
    });
  }
};

/* =====================================
   7. TOGGLE PUBLISH STATUS (Admin)
===================================== */

export const togglePublishQuestionPaper = async (req, res) => {
  try {
    const { id } = req.params;

    const paper = await QuestionPaper.findById(id);

    if (!paper || paper.isDeleted) {
      return res.status(404).json({
        message: "Question Paper not found",
      });
    }

    paper.isPublished = !paper.isPublished;
    await paper.save();

    res.status(200).json({
      message: `Question Paper is now ${
        paper.isPublished ? "Published" : "Unpublished"
      }`,
      data: paper,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error toggling publish status",
      error: error.message,
    });
  }
};

/* =====================================
   8. GET FEATURED QUESTION PAPERS
===================================== */

export const getFeaturedQuestionPapers = async (req, res) => {
  try {
    const papers = await QuestionPaper.find({
      isFeatured: true,
      isDeleted: false,
      isPublished: true,
    }).sort({ year: -1 });

    res.status(200).json({
      message: "Featured Question Papers fetched successfully",
      data: papers,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching featured papers",
      error: error.message,
    });
  }
};

export const getPYQLandingData = async (req, res) => {
  try {
    const papers = await QuestionPaper.find({
      isDeleted: false,
      isPublished: true,
    }).select("course stream");

    /* ============================
       UNIQUE COURSES (DYNAMIC)
    ============================ */
    const courses = [
      ...new Set(
        papers
          .map((p) => p.course)
          .filter(Boolean)
          .map((c) => c.trim()),
      ),
    ];

    /* ============================
       UNIQUE STREAMS (DYNAMIC)
    ============================ */
    const streams = [
      ...new Set(
        papers
          .map((p) => p.stream)
          .filter(Boolean)
          .map((s) => s.trim()),
      ),
    ];

    res.status(200).json({
      success: true,
      message: "Landing Page Data Loaded Successfully",
      data: {
        courses, // ✅ ALL COURSES FROM DB
        streams, // ✅ ALL STREAMS FROM DB
      },
    });
  } catch (error) {
    console.log("Landing Error:", error);

    res.status(500).json({
      success: false,
      message: "Error fetching landing data",
    });
  }
};

export const getCourseLandingData = async (req, res) => {
  try {
    const { course } = req.query;

    if (!course) {
      return res.status(400).json({
        success: false,
        message: "Course is required",
      });
    }

    /* slug → name */
    const courseName = course.replace(/-/g, " ");

    const papers = await QuestionPaper.find({
      course: { $regex: new RegExp(`^${courseName}$`, "i") },
      isDeleted: false,
      isPublished: true,
    }).select("category board boardLogo branch");

    if (!papers.length) {
      return res.status(404).json({
        success: false,
        message: "No papers found for this course",
      });
    }

    const category = papers[0].category;

    /* ===========================
       SCHOOL → BOARDS
    ============================ */
    let boards = [];
    if (category === "School") {
      boards = [
        ...new Map(
          papers
            .filter((p) => p.board)
            .map((p) => [p.board, { name: p.board, logo: p.boardLogo }]),
        ).values(),
      ];
    }

    /* ===========================
       UG/PG → BRANCHES
    ============================ */
    let branches = [];
    if (category === "UG" || category === "PG") {
      branches = [
        ...new Set(
          papers.map((p) => p.branch).filter((b) => b && b.trim() !== ""),
        ),
      ];
    }

    /* ===========================
       COMPETITIVE → SUBJECTS
    ============================ */
    let subjects = [];
    if (category === "Competitive") {
      subjects = [...new Set(papers.map((p) => p.subject).filter(Boolean))];
    }

    res.status(200).json({
      success: true,
      data: {
        course: courseName.toUpperCase(),
        category,
        boards,
        branches,
        subjects,
      },
    });
  } catch (error) {
    console.log("Course Landing Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

export const getBoardLandingData = async (req, res) => {
  try {
    const { course, board } = req.query;

    if (!course || !board) {
      return res.status(400).json({
        success: false,
        message: "Course and Board are required",
      });
    }

    /* ===========================
       UNSLUGIFY COURSE + BOARD
    ============================ */

    const courseName = course.replace(/-/g, " ");
    const boardName = board.replace(/-/g, " ");

    /* ===========================
       FETCH PAPERS
    ============================ */

    const papers = await QuestionPaper.find({
      course: { $regex: new RegExp(`^${courseName}$`, "i") },
      board: { $regex: new RegExp(`^${boardName}$`, "i") },
      isDeleted: false,
      isPublished: true,
    }).select("subject year pdfUrl boardLogo");

    if (!papers.length) {
      return res.status(404).json({
        success: false,
        message: "No papers found for this board",
      });
    }

    /* ===========================
       BOARD LOGO (First Paper)
    ============================ */

    const boardLogo = papers[0]?.boardLogo || "";

    /* ===========================
       UNIQUE SUBJECTS LIST
    ============================ */

    const subjects = [...new Set(papers.map((p) => p.subject).filter(Boolean))];

    /* ===========================
       SUBJECT-WISE GROUPING
    ============================ */

    const subjectData = subjects.map((sub) => {
      const subPapers = papers.filter((p) => p.subject === sub);

      return {
        subject: sub,
        totalPapers: subPapers.length,
        years: [...new Set(subPapers.map((p) => p.year))].sort((a, b) => b - a),
      };
    });

    /* ===========================
       RESPONSE
    ============================ */

    res.status(200).json({
      success: true,
      message: "Board Landing Data Loaded Successfully",
      data: {
        course: courseName.toUpperCase(),
        board: boardName.toUpperCase(),
        boardLogo,
        subjects: subjectData,
      },
    });
  } catch (error) {
    console.log("Board Landing Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

export const getBoardPapers = async (req, res) => {
  try {
    const { course, value, page = 1, limit = 6 } = req.query;

    if (!course || !value) {
      return res.status(400).json({
        success: false,
        message: "Course and value are required",
      });
    }

    const courseName = course.replace(/-/g, " ");
    const selectedValue = value.replace(/-/g, " ");

    // Find one paper to detect category
    const sample = await QuestionPaper.findOne({
      course: { $regex: new RegExp(`^${courseName}$`, "i") },
      isDeleted: false,
      isPublished: true,
    });

    if (!sample) {
      return res.status(404).json({
        success: false,
        message: "No papers found for this course",
      });
    }

    // Build filter
    let filter = {
      course: { $regex: new RegExp(`^${courseName}$`, "i") },
      isDeleted: false,
      isPublished: true,
    };

    // ✅ School → Board
    if (sample.category === "School") {
      filter.board = { $regex: new RegExp(`^${selectedValue}$`, "i") };
    }

    // ✅ UG/PG → Branch
    else {
      filter.branch = { $regex: new RegExp(`^${selectedValue}$`, "i") };
    }

    const skip = (page - 1) * limit;

    const [papers, total] = await Promise.all([
      QuestionPaper.find(filter)
        .sort({ year: -1 })
        .skip(skip)
        .limit(Number(limit)),

      QuestionPaper.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: "Papers Loaded Successfully",
      category: sample.category,
      total,
      totalPages: Math.ceil(total / limit),
      data: papers,
    });
  } catch (error) {
    console.log("Board Papers Error:", error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

/* =====================================
   DOWNLOAD ALL PDFs AS ZIP
===================================== */

export const downloadQuestionPaperZip = async (req, res) => {
  try {
    const { pdfs } = req.body;

    if (!pdfs || pdfs.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No PDFs provided",
      });
    }

    // ✅ Set zip download
    res.attachment("question-papers.zip");

    const archive = archiver("zip", {
      zlib: { level: 9 },
    });

    archive.on("error", (err) => {
      throw err;
    });

    archive.pipe(res);

    // 🔥 Convert all pdf paths → full URLs
    const linksHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Download Question Papers</title>

  <style>
    body {
      margin: 0;
      font-family: "Segoe UI", Arial, sans-serif;
      background: linear-gradient(135deg, #0f766e, #16a34a);
      color: #1f2937;
    }

    .container {
      max-width: 700px;
      margin: 50px auto;
      background: #ffffff;
      border-radius: 16px;
      padding: 30px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.15);
      text-align: center;
    }

    h1 {
      margin-bottom: 10px;
      font-size: 24px;
      color: #111827;
    }

    p {
      color: #6b7280;
      font-size: 14px;
      margin-bottom: 25px;
    }

    .list {
      text-align: left;
      margin-top: 20px;
    }

    .item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 16px;
      border: 1px solid #e5e7eb;
      border-radius: 10px;
      margin-bottom: 12px;
      transition: all 0.2s ease;
    }

    .item:hover {
      background: #f9fafb;
      transform: translateY(-2px);
    }

    .title {
      font-weight: 600;
      font-size: 14px;
    }

    .btn {
      background: #2563eb;
      color: #fff;
      text-decoration: none;
      padding: 8px 14px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
    }

    .btn:hover {
      background: #1d4ed8;
    }

    .footer {
      margin-top: 25px;
      font-size: 12px;
      color: #9ca3af;
    }
  </style>
</head>

<body>
  <div class="container">
    <h1>📄 Download Question Papers</h1>
    <p>Your files are ready. Click below to download each paper.</p>

    <div class="list">
      ${pdfs
        .map(function (pdf, index) {
          const url = pdf.startsWith("http")
            ? pdf
            : "https://collegeforum.in/apis/assets/" + pdf;

          return (
            '<div class="item">' +
            '<div class="title">Question Paper ' +
            (index + 1) +
            "</div>" +
            '<a href="' +
            url +
            '" target="_blank" class="btn">Download</a>' +
            "</div>"
          );
        })
        .join("")}
    </div>

    <div class="footer">
      Powered by CollegeForum • Free Study Resources
    </div>
  </div>
</body>
</html>
`;

    // ✅ Add HTML file inside ZIP
    archive.append(linksHTML, { name: "download-links.html" });

    await archive.finalize();
  } catch (error) {
    console.log("ZIP ERROR:", error);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "ZIP failed",
      });
    }
  }
};
