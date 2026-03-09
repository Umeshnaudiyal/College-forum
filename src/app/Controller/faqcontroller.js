import { FAQ } from "../models/faq.js";

export const createFaq = async (req, res) => {
  try {
    const { question, answer, collegeId, courseId } = req.body;

    // Basic validation
    if (!question || !answer) {
      return res.status(400).json({
        success: false,
        message: "Question and answer are required",
      });
    }

    // ❌ Neither provided
    if (!collegeId && !courseId) {
      return res.status(400).json({
        success: false,
        message: "Either collegeId or courseId is required",
      });
    }

    // ❌ Both provided
    if (collegeId && courseId) {
      return res.status(400).json({
        success: false,
        message: "FAQ can belong to either a college OR a course, not both",
      });
    }

    // ✅ Create FAQ
    const faq = await FAQ.create({
      question,
      answer,
      collegeId: collegeId || null,
      courseId: courseId || null,
    });

    res.status(201).json({
      success: true,
      message: "FAQ created successfully",
      data: faq,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getFaqs = async (req, res) => {
  try {
    const { collegeId, courseId } = req.query;

    // ❌ neither provided
    if (!collegeId && !courseId) {
      return res.status(400).json({
        success: false,
        message: "collegeId or courseId is required",
      });
    }

    // ❌ both provided
    if (collegeId && courseId) {
      return res.status(400).json({
        success: false,
        message: "Provide either collegeId or courseId, not both",
      });
    }

    const filter = {
      isActive: true,
      ...(collegeId && { collegeId }),
      ...(courseId && { courseId }),
    };

    const faqs = await FAQ.find(filter)
      .populate("collegeId", "collegeName")
      .populate("courseId", "fullCourseName")
      .sort({ order: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: faqs.length,
      data: faqs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateFaq = async (req, res) => {
  try {
    const { id } = req.params;
    const { question, answer, order } = req.body;

    const faq = await FAQ.findOne({ _id: id, isActive: true });

    if (!faq) {
      return res.status(404).json({
        success: false,
        message: "FAQ not found",
      });
    }

    // Update allowed fields only
    if (question !== undefined) faq.question = question;
    if (answer !== undefined) faq.answer = answer;
    if (order !== undefined) faq.order = order;

    await faq.save();

    res.status(200).json({
      success: true,
      message: "FAQ updated successfully",
      data: faq,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const softDeleteFaq = async (req, res) => {
  try {
    const { id } = req.params;

    const faq = await FAQ.findOneAndUpdate(
      { _id: id, isActive: true },
      { isActive: false },
      { new: true }
    );

    if (!faq) {
      return res.status(404).json({
        success: false,
        message: "FAQ not found or already deleted",
      });
    }

    res.status(200).json({
      success: true,
      message: "FAQ deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const hardDeleteFaq = async (req, res) => {
  try {
    await FAQ.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "FAQ permanently deleted",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

