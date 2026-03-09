import contact from "../models/contact.js";
import { sendEmail } from "../utils/sendemail.js";

export const submitContactForm = async (req, res) => {
  try {
    const { name, email, subject, category, message } = req.body;

    if (!name || !email || !subject || !category || !message) {
      return res.status(400).json({
        success: false,
        message: "All fields required",
      });
    }

    // ✅ Save to DB
    const Contact = await contact.create({
      name,
      email,
      subject,
      category,
      message,
    });

    // ✅ Send Email to Admin
    // ✅ Send Email to Admin (Beautiful HTML Template)
    await sendEmail({
      userEmail: email || "noreply@collegeforum.in",
      subject: `📩 New Contact Message: ${subject}`,
      name,
      category,
      message: `
<div style="font-family: Arial, Helvetica, sans-serif; background:#f8fafc; padding:20px;">
  <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:10px; overflow:hidden; border:1px solid #e5e7eb;">
    
    <!-- HEADER -->
    <div style="background:linear-gradient(135deg, #1d4ed8, #2563eb); color:#ffffff; padding:18px 22px;">
      <h2 style="margin:0; font-size:20px;">📨 New Contact Message</h2>
      <p style="margin:4px 0 0; font-size:13px; opacity:0.9;">
        CollegeForum Website Contact Form
      </p>
    </div>

    <!-- BODY -->
    <div style="padding:22px; color:#111827; font-size:14px; line-height:1.7;">

      <p style="margin-top:0;">
        You have received a new message from <b>CollegeForum Contact Page</b>. Details are below:
      </p>

      <!-- INFO TABLE -->
      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse; font-size:14px;">
        <tr>
          <td style="padding:8px 0; color:#6b7280; width:140px;">Name</td>
          <td style="padding:8px 0;"><b>${name}</b></td>
        </tr>
        <tr>
          <td style="padding:8px 0; color:#6b7280;">Email</td>
          <td style="padding:8px 0;">${email}</td>
        </tr>
        <tr>
          <td style="padding:8px 0; color:#6b7280;">Category</td>
          <td style="padding:8px 0;"><b>${category}</b></td>
        </tr>
        <tr>
          <td style="padding:8px 0; color:#6b7280;">Subject</td>
          <td style="padding:8px 0;">${subject}</td>
        </tr>
      </table>

      <!-- MESSAGE BOX -->
      <div style="margin-top:18px; padding:14px 16px; background:#f9fafb; border-left:4px solid #2563eb; border-radius:4px;">
        <p style="margin:0; color:#374151;">
          <b>Message:</b><br/>
          ${message}
        </p>
      </div>

      <!-- ACTION NOTE -->
      <p style="margin-top:20px; font-size:13px; color:#6b7280;">
        Please respond to this user at <b>${email}</b> as soon as possible.
      </p>

    </div>

    <!-- FOOTER -->
    <div style="background:#f3f4f6; padding:12px 20px; font-size:12px; color:#6b7280; text-align:center;">
      © ${new Date().getFullYear()} CollegeForum. This is an automated system notification.
    </div>

  </div>
</div>
`,
    });

    res.status(201).json({
      success: true,
      message: "Contact submitted successfully",
      data: Contact._id,
    });
  } catch (error) {
    console.error("Contact Submit Error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ============================
   GET ALL CONTACTS (ADMIN)
============================ */

export const getAllContacts = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const contacts = await contact
      .find()
      .sort({ createdAt: -1 }) // newest first
      .skip(skip)
      .limit(limit);

    const total = await contact.countDocuments();

    res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: contacts,
    });
  } catch (error) {
    console.error("Get Contacts Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch contacts",
    });
  }
};

/* ============================
   GET SINGLE CONTACT
============================ */
export const getContactById = async (req, res) => {
  try {
    const contact = await contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
      });
    }

    res.status(200).json({
      success: true,
      data: contact,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching contact",
    });
  }
};
