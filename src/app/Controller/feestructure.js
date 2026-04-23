import Course from "../models/add-course-schema.js";
import Department from "../models/Department-schema.js";
import feeStructure from "../models/fee-structure.js";

export const createFeeStructure = async (req, res) => {
  try {
    const { collegeId, courseId, feesPerYear, eligibilityCriteria, deptId } =
      req.body;

    // ✅ SAFE optional file handling
    let pdfPath = null;
    if (
      req.files &&
      req.files.feestructure &&
      req.files.feestructure.length > 0
    ) {
      pdfPath = req.files.feestructure[0].path;
    }

    const newFeeStructure = await feeStructure.create({
      collegeId,
      courseId,
      feesPerYear,
      eligibilityCriteria,
      feeStructurePdf: pdfPath, // can be null
      departmentId: deptId,
    });

    await Course.updateOne(
      { _id: courseId },
      { $addToSet: { college: collegeId } },
    );

    res.status(201).json({
      success: true,
      message: "Fee structure created successfully",
      data: newFeeStructure,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateFeeStructure = async (req, res) => {
  try {
    const { id } = req.params;

    const { feesPerYear, eligibilityCriteria } = req.body;

    // ✅ CHECK EXISTING RECORD
    const existing = await feeStructure.findById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Fee structure not found",
      });
    }

    // ✅ VALIDATION
    if (!feesPerYear || feesPerYear <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid fees required",
      });
    }

    if (!eligibilityCriteria || eligibilityCriteria.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: "Eligibility criteria is required",
      });
    }

    // ✅ FILE HANDLING (OPTIONAL UPDATE)
    let pdfPath = existing.feeStructurePdf;

    if (
      req.files &&
      req.files.feestructure &&
      req.files.feestructure.length > 0
    ) {
      const newFile = req.files.feestructure[0];

      // Optional: validate file type
      if (!newFile.mimetype.includes("pdf")) {
        return res.status(400).json({
          success: false,
          message: "Only PDF files allowed",
        });
      }

      pdfPath = newFile.path;

      // 🔥 OPTIONAL: delete old file (recommended)
      // const fs = require("fs");
      // if (existing.feeStructurePdf) {
      //   fs.unlink(existing.feeStructurePdf, () => {});
      // }
    }

    // ✅ UPDATE DATA
    const updated = await feeStructure.findByIdAndUpdate(
      id,
      {
        feesPerYear,
        eligibilityCriteria,
        feeStructurePdf: pdfPath,
      },
      { new: true },
    );

    res.status(200).json({
      success: true,
      message: "Fee structure updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Update Fee Error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getFeeStructure = async (req, res) => {
  try {
    const { collegeId, courseId } = req.params;

    const data = await feeStructure
      .find({ collegeId, courseId })
      .populate("collegeId")
      .populate("courseId");

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFeeStructurebycollegeId = async (req, res) => {
  try {
    const { collegeId } = req.params;

    const data = await feeStructure
      .find({ collegeId })
      .populate("courseId")
      .populate("departmentId");

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
