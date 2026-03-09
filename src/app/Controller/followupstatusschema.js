import followupstatusschema from "../models/followupstatusschema.js";

/* ================= CREATE ================= */

export const createFollowUpStatus = async (req, res) => {
  try {
    const { statusName, templateId } = req.body;

    if (!statusName || !templateId) {
      return res.status(400).json({
        success: false,
        message: "Status name and templateId are required",
      });
    }

    const exists = await followupstatusschema.findOne({ statusName });

    if (exists && !exists.isDeleted) {
      return res.status(409).json({
        success: false,
        message: "Follow-up status already exists",
      });
    }

    // 🔁 Restore if previously deleted
    if (exists && exists.isDeleted) {
      exists.templateId = templateId;
      exists.isDeleted = false;
      await exists.save();

      return res.status(200).json({
        success: true,
        message: "Follow-up status restored",
        data: exists,
      });
    }

    const status = await followupstatusschema.create({
      statusName,
      templateId,
    });

    res.status(201).json({
      success: true,
      data: status,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ================= READ ALL ================= */

export const getAllFollowUpStatus = async (req, res) => {
  try {
    const data = await followupstatusschema
      .find({ isDeleted: false })
      .populate("templateId");

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ================= READ SINGLE ================= */

export const getFollowUpStatusById = async (req, res) => {
  try {
    const data = await followupstatusschema
      .findOne({
        _id: req.params.id,
        isDeleted: false,
      })
      .populate("templateId");

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Follow-up status not found",
      });
    }

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ================= UPDATE ================= */

export const updateFollowUpStatus = async (req, res) => {
  try {
    const { statusName, templateId } = req.body;

    const updated = await followupstatusschema.findOneAndUpdate(
      { _id: req.params._id, isDeleted: false },
      { statusName, templateId },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Follow-up status not found or deleted",
      });
    }

    res.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ================= DELETE ================= */

export const deleteFollowUpStatus = async (req, res) => {
  try {
    const deleted = await followupstatusschema.findOneAndUpdate(
      { _id: req.params._id },
      { isDeleted: true },
      { new: true }
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Follow-up status not found or already deleted",
      });
    }

    res.json({
      success: true,
      message: "Follow-up status soft deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
