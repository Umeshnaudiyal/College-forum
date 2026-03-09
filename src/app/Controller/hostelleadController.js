import HostelLead from "../models/hostelleadmanagement-schema.js";
import Hostel from "../models/hostelschema.js";
import { sendHostelMail } from "../utils/sendhostelmail.js";

/* ================= CREATE LEAD ================= */

/* ================= CREATE LEAD + SEND TO PAID HOSTELS ================= */
export const createHostelLead = async (req, res) => {
  try {
    const { name, mobileNo, email, country } = req.body;

    if (!name || !mobileNo) {
      return res.status(400).json({
        success: false,
        message: "Name and Mobile No are required",
      });
    }

    /* ===== Save Lead ===== */
    const lead = await HostelLead.create({
      name,
      mobileNo,
      email,
      country,
    });

    /* ===== Find All Paid Hostels ===== */
    const paidHostels = await Hostel.find({
      Package: "Paid",
      isDeleted: false,
    }).select("hostelName contactDetails.email");

    /* ===== Extract Emails ===== */
    const hostelEmails = paidHostels
      .map((h) => h.contactDetails?.email)
      .filter(Boolean); // remove null/undefined

    /* ===== Send Mail If Any Paid Hostel Exists ===== */
    if (hostelEmails.length > 0) {
      const emailHTML = `
        <h2>New Hostel Lead Received</h2>
        <p><b>Name:</b> ${name}</p>
        <p><b>Mobile:</b> ${mobileNo}</p>
        <p><b>Email:</b> ${email || "N/A"}</p>
        <hr/>
        <p>This lead was sent from College Forum.</p>
      `;

      await sendHostelMail(
        hostelEmails, // array of emails
        "🔥 New Hostel Lead Received",
        emailHTML
      );
    }

    res.status(201).json({
      success: true,
      message: "Lead created & sent to paid hostels",
      data: lead,
    });
  } catch (error) {
    console.error("Create Hostel Lead Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

/* ================= GET ALL LEADS (with filters & pagination) ================= */

export const getAllHostelLeads = async (req, res) => {
  try {
    const { page = 1, limit = 10, state } = req.query;

    const query = { isDeleted: false };

    if (state && state !== "null") query.state = state;
    // if (city && city !== "null") query.city = city;

    const leads = await HostelLead.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await HostelLead.countDocuments(query);

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      data: leads,
    });
  } catch (error) {
    console.error("Get Hostel Leads Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/* ================= GET SINGLE LEAD ================= */

export const getSingleHostelLead = async (req, res) => {
  try {
    const lead = await HostelLead.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    res.json({
      success: true,
      data: lead,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const softDeleteHostelLead = async (req, res) => {
  try {
    const lead = await HostelLead.findById(req.params.id);

    if (!lead || lead.isDeleted) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    lead.isDeleted = true;
    lead.deletedAt = new Date();

    await lead.save();

    res.json({
      success: true,
      message: "Lead deleted successfully (soft)",
    });
  } catch (error) {
    console.error("Soft Delete Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/* ================= DELETE LEAD ================= */
export const deleteHostelLead = async (req, res) => {
  try {
    const lead = await HostelLead.findById(req.params.id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    await lead.deleteOne();

    res.json({
      success: true,
      message: "Lead deleted successfully",
    });
  } catch (error) {
    console.error("Delete Lead Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const restoreHostelLead = async (req, res) => {
  try {
    const lead = await HostelLead.findOne({
      _id: req.params.id,
      isDeleted: true,
    });

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found or not deleted",
      });
    }

    lead.isDeleted = false;
    lead.deletedAt = null;
    await lead.save();

    res.json({
      success: true,
      message: "Lead restored successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};
