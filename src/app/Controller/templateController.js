import lead from "../models/lead.js";
import Template from "../models/template.js";
import fs from "fs";
// ====================== ADD TEMPLATE ======================

export const addTemplate = async (req, res) => {
  // ================= CREATE TEMPLATE =================
  try {
    const { name, whatsappMessage, emailSubject, emailBody, college } =
      req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Template name is required",
      });
    }

    const whatsappAttachment = req.files?.whatsappAttachment?.[0]?.path || null;

    const emailAttachment = req.files?.emailAttachment?.[0]?.path || null;

    const template = await Template.create({
      name,
      whatsapp: {
        message: whatsappMessage || "",
        attachment: whatsappAttachment,
      },
      email: {
        subject: emailSubject || "",
        body: emailBody || "",
        attachment: emailAttachment,
      },
      college,
    });

    // if (req.body.name) {
    //   const leaddata = await lead.findOne({followupschema[]:req.body.name});
    //   template.push(Leaddata._id);
    //   await collegedata.save();
    // }

    res.status(201).json({
      success: true,
      message: "Template created successfully",
      data: template,
    });
  } catch (error) {
    console.error("Create Template Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// ================= EDIT TEMPLATE =================
export const editTemplate = async (req, res) => {
  try {
    const { id } = req.params;

    const { name, whatsappMessage, emailSubject, emailBody } = req.body;

    const template = await Template.findById(id);

    if (!template) {
      return res.status(404).json({
        success: false,
        message: "Template not found",
      });
    }

    // update fields only if provided
    if (name) template.name = name;

    if (whatsappMessage !== undefined)
      template.whatsapp.message = whatsappMessage;

    if (emailSubject !== undefined) template.email.subject = emailSubject;

    if (emailBody !== undefined) template.email.body = emailBody;

    if (req.files?.whatsappAttachment?.[0]) {
      template.whatsapp.attachment = req.files.whatsappAttachment[0].path;
    }

    if (req.files?.emailAttachment?.[0]) {
      template.email.attachment = req.files.emailAttachment[0].path;
    }

    await template.save();

    res.status(200).json({
      success: true,
      message: "Template updated successfully",
      data: template,
    });
  } catch (error) {
    console.error("Edit Template Error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ====================== DELETE TEMPLATE ======================
export const deleteTemplate = async (req, res) => {
  try {
    const { _id } = req.params;

    const deletedTemplate = await Template.findByIdAndDelete(id);

    if (!deletedTemplate) {
      return res.status(404).json({
        success: false,
        message: "Template not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Template deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting template",
      error: error.message,
    });
  }
};

// ================= GET ALL TEMPLATES =================
export const getAllTemplates = async (req, res) => {
  try {
    const templates = await Template.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: templates,
    });
  } catch (error) {
    console.error("Get Templates Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch templates",
      error: error.message,
    });
  }
};

export const getMyTemplates = async (req, res) => {
  try {
    const templates = await Template.find({
      college: req.params.id, // 🔐 only own templates
      isDeleted: false, // 🗑️ exclude soft-deleted
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: templates,
    });
  } catch (error) {
    console.error("Get My Templates Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch templates",
      error: error.message,
    });
  }
};

const handleDelete = async (id) => {
  if (!confirm("Are you sure you want to delete this template?")) return;

  await axios.delete(`${API_URL}/admin/delete-template/${id}`, {
    withCredentials: true,
  });

  fetchTemplates(); // refresh table
};

// ================= SOFT DELETE TEMPLATE =================
export const softDeleteTemplate = async (req, res) => {
  try {
    const template = await Template.findOneAndUpdate(
      {
        _id: req.params.id,
      },
      { isDeleted: true },
      { new: true }
    );

    if (!template) {
      return res.status(404).json({
        success: false,
        message: "Template not found or access denied",
      });
    }

    res.status(200).json({
      success: true,
      message: "Template deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
