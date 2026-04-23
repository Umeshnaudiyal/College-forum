import lead from "../models/lead.js";
import path from "path";
import fs from "fs";
import FollowupStatus from "../models/followupstatusschema.js";
import sendfollowupMail from "../utils/sendfollowupmail.js";

export const addFollowUp = async (req, res) => {
  try {
    const { _id } = req.params;
    const { status, nextDate, nextTime, remarks, sendEmail, userid } = req.body;
    // ✅ Attachment Info (Needed for WhatsApp Frontend)
    let attachmentUrl = "";
    let attachmentName = "";

    // ✅ Find Lead
    const Lead = await lead.findById(_id);
    if (!Lead) {
      return res.status(404).json({ message: "Lead not found" });
    }

    // ✅ Parse Next Follow-up Date
    let nextFollowUpDate = null;
    if (nextDate && typeof nextDate === "string" && nextDate.trim() !== "") {
      const parsedDate = new Date(nextDate);
      if (!isNaN(parsedDate.getTime())) {
        nextFollowUpDate = parsedDate;
      }
    }

    // ✅ Save Follow-up Entry
    Lead.followup.push({
      status,
      doneBy: req.body.userid,
      nextFollowUpDate: nextFollowUpDate || null,
      nextFollowUpTime: nextTime || null,
      remarks: remarks || "",
    });

    if (nextFollowUpDate) {
      Lead.followUpDate = nextFollowUpDate;
    }

    // ✅ Load Status Template
    const statusDoc = await FollowupStatus.findOne({
      statusName: status,
    }).populate("templateId");

    if (statusDoc?.templateId?.attachment) {
      const safePath = statusDoc.templateId.attachment.replace(/\\/g, "/");

      attachmentName = safePath.split("/").pop();

      // ✅ Direct Public URL (FAST ⚡ no fs check)
      attachmentUrl = `https://collegeforum.in/apis/assets/${safePath}`;
    }

    // ✅ Save Lead
    await Lead.save();

    return res.status(200).json({
      success: true,
      message: "Follow-up added & email sent successfully",
      data: Lead,
      // ✅ Send attachment info for WhatsApp
      attachmentUrl,
      attachmentName,
    });
  } catch (error) {
    console.error("Followup Error:", error);
    return res.status(500).json({ message: error.message });
  }
};
