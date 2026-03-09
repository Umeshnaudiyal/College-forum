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
      { $addToSet: { college: collegeId } }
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
