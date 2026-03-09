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

    // ==========================================
    // 📧 SEND EMAIL
    // ==========================================
    //     if (sendEmail && statusDoc?.templateId?.email) {
    //       const emailTemplate = statusDoc.templateId.email;

    //       if (!Lead.email || !Lead.email.includes("@")) {
    //         console.log("❌ Invalid Lead Email:", Lead.email);
    //       } else {
    //         let attachments = [];

    //         // ✅ Attachment Variables for Template

    //         // ==========================================
    //         // 📎 HANDLE ATTACHMENT
    //         // ==========================================
    //         if (emailTemplate.attachment) {
    //           const safePath = emailTemplate.attachment.replace(/\\/g, "/");
    //           const filePath = path.resolve("./", safePath);

    //           attachmentName = path.basename(filePath);

    //           // ✅ Public URL (File must be accessible)
    //           attachmentUrl = `https://collegeforum.in/apis/assets/${safePath}`;

    //           if (fs.existsSync(filePath)) {
    //             // Optional: real attachment
    //             attachments.push({
    //               filename: attachmentName,
    //               path: filePath,
    //             });

    //             console.log("✅ Attachment Added:", attachmentName);
    //           } else {
    //             console.log("❌ Attachment File Not Found:", filePath);
    //           }
    //         }

    //         // ==========================================
    //         // ✅ EMAIL HTML TEMPLATE
    //         // ==========================================
    //         const professionalTemplate = `
    // <!DOCTYPE html>
    // <html>
    // <head>
    //   <meta charset="UTF-8" />
    //   <title>${emailTemplate.subject}</title>
    // </head>

    // <body style="margin:0; padding:0; background:#f4f6f9; font-family: Arial, sans-serif;">

    // <table width="100%" cellpadding="0" cellspacing="0" style="padding:30px 0;">
    // <tr>
    // <td align="center">

    // <table width="650" cellpadding="0" cellspacing="0"
    // style="background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 4px 15px rgba(0,0,0,0.08);">

    // <!-- Header -->
    // <tr>
    // <td style="background:#1a73e8; padding:20px; text-align:center;">
    //   <h1 style="margin:0; font-size:22px; color:#fff;">
    //     🎓 CollegeForum CRM
    //   </h1>
    //   <p style="margin:5px 0 0; font-size:14px; color:#dbe9ff;">
    //     Admission Follow-up Update
    //   </p>
    // </td>
    // </tr>

    // <!-- Body -->
    // <tr>
    // <td style="padding:30px;">

    // <p style="font-size:15px; color:#333;">
    //   Hello <b>${Lead.name || "Student"}</b>,
    // </p>

    // <p style="font-size:15px; color:#555; line-height:1.6;">
    //   We are reaching out with an update regarding your admission enquiry.
    // </p>

    // <!-- ✅ Status Box -->
    // <div style="
    //   background:#f8fafc;
    //   border-left:5px solid #1a73e8;
    //   padding:15px;
    //   margin:20px 0;
    //   border-radius:8px;
    // ">
    //   <p style="margin:0; font-size:14px; color:#111;">
    //     <b>Status:</b> ${status}
    //   </p>

    //   ${
    //     nextFollowUpDate
    //       ? `<p style="margin:6px 0 0; font-size:14px;">
    //           <b>Next Follow-up:</b> ${nextFollowUpDate.toDateString()} ${
    //             nextTime || ""
    //           }
    //         </p>`
    //       : ""
    //   }

    //   ${
    //     remarks
    //       ? `<p style="margin:6px 0 0; font-size:14px;">
    //           <b>Remarks:</b> ${remarks}
    //         </p>`
    //       : ""
    //   }
    // </div>

    // <!-- ✅ Attachment Card INSIDE TEMPLATE -->
    // ${
    //   attachmentUrl
    //     ? `
    // <div style="
    //   margin-top:10px;
    //   padding:14px;
    //   border:1px solid #e2e8f0;
    //   border-radius:10px;
    //   background:#ffffff;
    // ">
    //   <p style="margin:0; font-size:14px; font-weight:bold;">
    //     📎 Attachment Included
    //   </p>

    //   <p style="margin:6px 0 10px; font-size:13px; color:#555;">
    //     File: <b>${attachmentName}</b>
    //   </p>

    //   <a href="${attachmentUrl}"
    //     style="
    //       display:inline-block;
    //       background:#1a73e8;
    //       color:white;
    //       padding:10px 18px;
    //       border-radius:6px;
    //       text-decoration:none;
    //       font-size:14px;
    //     ">
    //     Download File
    //   </a>
    // </div>
    // `
    //     : ""
    // }

    // <!-- Template Body -->
    // <div style="font-size:15px; color:#444; line-height:1.7; margin-top:15px;">
    //   ${emailTemplate.body || ""}
    // </div>

    // <!-- CTA -->
    // <div style="text-align:center; margin-top:25px;">
    //   <a href="https://collegeforum.in"
    //     style="
    //       background:#1a73e8;
    //       color:white;
    //       padding:12px 25px;
    //       text-decoration:none;
    //       font-size:15px;
    //       border-radius:8px;
    //       display:inline-block;
    //     ">
    //     Visit Admission Portal
    //   </a>
    // </div>

    // </td>
    // </tr>

    // <!-- Footer -->
    // <tr>
    // <td style="background:#f1f3f6; padding:15px; text-align:center;">
    //   <p style="margin:0; font-size:12px; color:#777;">
    //     © ${new Date().getFullYear()} CollegeForum CRM • All Rights Reserved
    //   </p>
    // </td>
    // </tr>

    // </table>

    // </td>
    // </tr>
    // </table>

    // </body>
    // </html>
    // `;

    //         // ✅ Send Mail
    //         await sendfollowupMail({
    //           to: Lead.email,
    //           subject: emailTemplate.subject || "Admission Update",
    //           html: professionalTemplate,
    //           attachments, // Gmail still shows at bottom
    //         });
    //       }
    //     }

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
