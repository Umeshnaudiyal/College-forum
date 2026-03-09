import College from "../models/College.js";
import lead from "../models/lead.js";
import mongoose from "mongoose";
import moment from "moment";
// CREATE Lead
import Lead from "../models/lead.js";
import { sendEmail } from "../utils/sendemail.js";

export const createLead = async (req, res) => {
  try {
    const Leaddata = new Lead({
      ...req.body,
      isAssignedToMainLead: true,

    });

    await Leaddata.save();

    // Attach lead to college
    if (req.body.college) {
      const collegedata = await College.findById(req.body.college);
      if (collegedata) {
        collegedata.lead.push(Leaddata._id);
        await collegedata.save();
      }
    }

    // ===============================
    // ✅ PROMOTIONAL BANNER URL
    // ===============================
    const promoBanner = "https://collegeforum.in/dsommobile.png"; // replace with your banner link

    // ===================================================
    // ✅ 1. SEND EMAIL TO ROOT ADMIN (Lead Notification)
    // ===================================================

    await sendEmail({
      userEmail: "collegeforum360@gmail.com",
      subject: "📩 New Admission Lead Received",
      message: `
    <div style="margin:0; padding:0; background:#f4f6f9;">

      <!-- MAIN WRAPPER -->
      <table width="100%" cellpadding="0" cellspacing="0" border="0"
        style="background:#f4f6f9; padding:20px 0;">
        <tr>
          <td align="center">

            <!-- CONTAINER -->
            <table width="100%" cellpadding="0" cellspacing="0" border="0"
              style="max-width:700px; width:100%; background:#ffffff;
              border-radius:12px; overflow:hidden;
              box-shadow:0 4px 12px rgba(0,0,0,0.08);">

              <!-- HEADER -->
              <tr>
                <td style="background:linear-gradient(90deg,#1d4ed8,#2563eb);
                padding:22px; color:#ffffff; text-align:left;">

                  <h1 style="margin:0; font-size:20px; font-weight:600;">
                    📌 New Admission Lead Generated
                  </h1>

                  <p style="margin:6px 0 0; font-size:13px; opacity:0.9;">
                    CollegeForum Lead Notification System
                  </p>

                </td>
              </tr>

              <!-- BODY -->
              <tr>
                <td style="padding:22px; font-family:Arial,sans-serif; color:#111827;">

                  <p style="margin-top:0; font-size:14px; line-height:1.6;">
                    Hello Admin,<br/><br/>
                    A new admission enquiry has been submitted successfully on
                    <b>CollegeForum</b>.
                  </p>

                  <!-- DETAILS CARD -->
                  <div style="background:#f9fafb;
                    border:1px solid #e5e7eb;
                    border-radius:10px;
                    padding:16px;
                    font-size:14px;">

                    <p style="margin:0 0 8px;">
                      <b>Name:</b> ${Leaddata.name}
                    </p>

                    <p style="margin:0 0 8px;">
                      <b>Mobile:</b> ${Leaddata.mobileNo}
                    </p>

                    <p style="margin:0 0 8px;">
                      <b>Email:</b> ${Leaddata.email || "N/A"}
                    </p>

                    <p style="margin:0 0 8px;">
                      <b>State:</b> ${Leaddata.state || "N/A"}
                    </p>

                    <p style="margin:0 0 8px;">
                      <b>City:</b> ${Leaddata.city || "N/A"}
                    </p>

                    <p style="margin:0 0 8px;">
                      <b>Source:</b> ${Leaddata.sourceType}
                    </p>

                    <p style="margin:0;">
                      <b>Lead Type:</b> ${Leaddata.leadType}
                    </p>

                  </div>

                  <!-- MESSAGE -->
                  <div style="margin-top:18px;
                    padding:14px;
                    border-radius:10px;
                    background:#eef2ff;
                    border-left:5px solid #2563eb;">

                    <p style="margin:0; font-size:14px; color:#1e3a8a;">
                      <b>Student Message:</b><br/>
                      ${Leaddata.message || "No message provided."}
                    </p>
                  </div>

                  <!-- NOTE -->
                  <p style="margin-top:20px; font-size:13px; color:#6b7280;">
                    Please login to Admin Dashboard to manage this lead.
                  </p>

                  <!-- PROMOTION SECTION -->
                  <div style="margin-top:30px;
                    border-top:1px solid #e5e7eb;
                    padding-top:18px;">

                    <p style="margin:0 0 14px;
                      font-size:13px;
                      color:#6b7280;">
                      Sponsored
                    </p>

                    <!-- RESPONSIVE BANNER -->
                    <a href="https://dsom.in" target="_blank">
                      <img
                        src="${promoBanner}"
                        alt="Promotional Banner"
                        style="width:100%;
                        max-width:100%;
                        height:auto;
                        border-radius:10px;
                        border:1px solid #e5e7eb;"
                      />
                    </a>

                  </div>

                </td>
              </tr>

              <!-- FOOTER -->
              <tr>
                <td style="background:#f3f4f6;
                  text-align:center;
                  padding:14px;
                  font-size:12px;
                  color:#6b7280;">

                  © ${new Date().getFullYear()} CollegeForum • Automated Notification

                </td>
              </tr>

            </table>

          </td>
        </tr>
      </table>

    </div>
    `,
    });

    // ===================================================
    // ✅ 2. SEND THANK YOU MAIL TO USER (Professional)
    // ===================================================

    if (Leaddata.email) {
      await sendEmail({
        userEmail: Leaddata.email,
        subject: "🎓 Thank You for Contacting CollegeForum",
        message: `
      <div style="margin:0; padding:0; background:#f4f6f9;">

        <!-- MAIN WRAPPER -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0"
          style="background:#f4f6f9; padding:20px 0;">
          <tr>
            <td align="center">

              <!-- CONTAINER -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0"
                style="max-width:700px; width:100%; background:#ffffff;
                border-radius:12px; overflow:hidden;
                box-shadow:0 4px 12px rgba(0,0,0,0.08);">

                <!-- HEADER -->
                <tr>
                  <td style="background:linear-gradient(90deg,#16a34a,#22c55e);
                  padding:22px; color:#ffffff; text-align:left;">

                    <h1 style="margin:0; font-size:20px; font-weight:600;">
                      Thank You, ${Leaddata.name}! 🎉
                    </h1>

                    <p style="margin:6px 0 0; font-size:13px; opacity:0.9;">
                      Your Admission Enquiry Has Been Successfully Received
                    </p>

                  </td>
                </tr>

                <!-- BODY -->
                <tr>
                  <td style="padding:22px; font-family:Arial,sans-serif; color:#111827;">

                    <p style="margin-top:0; font-size:14px; line-height:1.6;">
                      Dear <b>${Leaddata.name}</b>,<br/><br/>
                      Thank you for reaching out to <b>CollegeForum</b>.
                      We appreciate your interest in admission guidance and support.
                    </p>

                    <p style="font-size:14px; line-height:1.6;">
                      Our expert counselling team has received your enquiry and will contact you shortly with help regarding:
                    </p>

                    <!-- SUPPORT LIST -->
                    <div style="background:#f9fafb;
                      border:1px solid #e5e7eb;
                      border-radius:10px;
                      padding:16px;
                      font-size:14px;">

                      <p style="margin:0 0 8px;">✅ Best colleges based on your profile</p>
                      <p style="margin:0 0 8px;">✅ Admission process & eligibility</p>
                      <p style="margin:0 0 8px;">✅ Scholarships & fee structure</p>
                      <p style="margin:0;">✅ Career counselling support</p>

                    </div>

                    <!-- CTA BUTTON -->
                    <div style="text-align:center; margin-top:25px;">
                      <a href="https://collegeforum.in"
                        style="display:inline-block;
                        background:#1d4ed8;
                        color:#ffffff;
                        padding:14px 22px;
                        border-radius:8px;
                        text-decoration:none;
                        font-weight:600;
                        font-size:14px;">
                        Explore Colleges & Scholarships →
                      </a>
                    </div>

                    <!-- NOTE -->
                    <p style="margin-top:22px; font-size:13px; color:#6b7280; line-height:1.5;">
                      If you have any urgent queries, simply reply to this email and our team will assist you.
                    </p>

                    
                    <!-- SIGNATURE -->
                    <p style="margin-top:25px; font-size:14px;">
                      Regards,<br/>
                      <b>CollegeForum Admission Support Team</b>
                    </p>

                    <!-- PROMOTION SECTION -->
                    <div style="margin-top:30px;
                      border-top:1px solid #e5e7eb;
                      padding-top:18px;">

                    

                      <p style="margin:0 0 14px;
                        font-size:13px;
                        color:#6b7280;">
                      Sponsored
                      </p>

                      <!-- RESPONSIVE BANNER -->
                      <a href="https://dsom.in" target="_blank">
                        <img
                          src="${promoBanner}"
                          alt="Promotional Banner"
                          style="width:100%;
                          max-width:100%;
                          height:auto;
                          border-radius:10px;
                          border:1px solid #e5e7eb;"
                        />
                      </a>

                    </div>


                  </td>
                </tr>

                <!-- FOOTER -->
                <tr>
                  <td style="background:#f3f4f6;
                    text-align:center;
                    padding:14px;
                    font-size:12px;
                    color:#6b7280;">

                    © ${new Date().getFullYear()} CollegeForum • All Rights Reserved

                  </td>
                </tr>

              </table>

            </td>
          </tr>
        </table>

      </div>
      `,
      });
    }

    // ================= RESPONSE =================
    res.status(201).json({
      success: true,
      message: "Lead Created + Emails Sent Successfully",
      data: Leaddata,
    });
  } catch (error) {
    console.error("Create Lead Error:", error);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const getAllLead = async (req, res) => {
  try {
    let query = {
      isRejected: false, // ❗ always hide rejected by default
    };

    query.$or = [
      { isAssignedToMainLead: true },
      { isAssignedToMainLead: { $exists: false } },
    ];

    // ===============================
    // PAGINATION PARAMS
    // ===============================
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // ===============================
    // BASIC FILTERS
    // ===============================
    if (req.query.country) query.country = req.query.country;
    if (req.query.state) query.state = req.query.state;
    if (req.query.city) query.city = req.query.city;
    if (req.query.sourceType) query.sourceType = req.query.sourceType;
    if (req.query.leadType) query.leadType = req.query.leadType;
    if (req.query.course) query.course = req.query.course;

    // ===============================
    // SEARCH
    // ===============================
    if (req.query.search) {
      query.$and = [
        {
          $or: [
            { name: { $regex: req.query.search, $options: "i" } },
            { mobileNo: { $regex: req.query.search, $options: "i" } },
            { email: { $regex: req.query.search, $options: "i" } },
          ],
        },
        {
          $or: [
            { isAssignedToMainLead: true },
            { isAssignedToMainLead: { $exists: false } },
          ],
        },
      ];

      // Remove old $or to prevent overwrite
      delete query.$or;
    }

    // ===============================
    // STATUS FILTERS (🔥 FIXED)
    // ===============================
    if (req.query.status === "admitted") {
      query.isAdmitted = true;
      delete query.isRejected;
    }

    if (req.query.status === "rejected") {
      query.isRejected = true;
    }

    // ===============================
    // FOLLOW-UP FILTERS
    // ===============================
    if (req.query.followUp) {
      const start = new Date();
      start.setHours(0, 0, 0, 0);

      const end = new Date();
      end.setHours(23, 59, 59, 999);

      // ===============================
      // FOLLOW-UP FILTERS (UPGRADED)
      // ===============================
      if (req.query.followUp) {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        // TODAY
        if (req.query.followUp === "today") {
          query.followup = {
            $elemMatch: {
              createdAt: { $gte: todayStart, $lte: todayEnd },
            },
          };
        }

        // YESTERDAY
        if (req.query.followUp === "yesterday") {
          const yStart = new Date(todayStart);
          yStart.setDate(yStart.getDate() - 1);

          const yEnd = new Date(todayEnd);
          yEnd.setDate(yEnd.getDate() - 1);

          query.followup = {
            $elemMatch: {
              createdAt: { $gte: yStart, $lte: yEnd },
            },
          };
        }

        // LAST 7 DAYS
        if (req.query.followUp === "last7days") {
          const last7 = new Date();
          last7.setDate(last7.getDate() - 7);

          query.followup = {
            $elemMatch: {
              createdAt: { $gte: last7 },
            },
          };
        }

        // THIS MONTH

        if (req.query.followUp === "month") {
          const startMonth = new Date();
          startMonth.setDate(1);
          startMonth.setHours(0, 0, 0, 0);

          query.followup = {
            $elemMatch: {
              nextFollowUpDate: { $gte: startMonth },
            },
          };
        }

        // EXISTING
        if (req.query.followUp === "delay") {
          query.followup = {
            $elemMatch: {
              nextFollowUpDate: { $lt: todayStart },
              status: {
                $nin: [
                  "Call Back Tomorrow",
                  "Not Interested",
                  "Wrong Information",
                  "Sent Payment Link",
                ],
              },
            },
          };
        }

        if (req.query.followUp === "visit") {
          query.followup = {
            $elemMatch: {
              status: "College Visit",
            },
          };
        }
      }
    }

    // ===============================
    // TOTAL COUNT
    // ===============================
    const totalRecords = await lead.countDocuments(query);

    // ===============================
    // FETCH DATA
    // ===============================
    const leads = await lead
      .find(query)
      .populate("college")
      .populate("course")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json({
      data: leads,
      pagination: {
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit),
        currentPage: page,
        limit,
      },
    });
  } catch (error) {
    console.error("Get Leads Error:", error);
    res.status(500).json({
      message: "Failed to fetch leads",
      error: error.message,
    });
  }
};

export const getLeadCounts = async (req, res) => {
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const yesterdayStart = new Date(start);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);

    const yesterdayEnd = new Date(end);
    yesterdayEnd.setDate(yesterdayEnd.getDate() - 1);

    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [
      totalLeads,
      todayFollowUp,
      yesterdayFollowUp,
      last7DaysFollowUp,
      monthFollowUp,
      delayedFollowUp,
      admitted,
      rejected,
      totalVisits,
    ] = await Promise.all([
      lead.countDocuments({ isRejected: false }),

      // TODAY
      lead.countDocuments({
        isRejected: false,
        followup: {
          $elemMatch: {
            createdAt: { $gte: start, $lte: end },
          },
        },
      }),

      // YESTERDAY
      lead.countDocuments({
        isRejected: false,
        followup: {
          $elemMatch: {
            createdAt: { $gte: yesterdayStart, $lte: yesterdayEnd },
          },
        },
      }),

      // LAST 7 DAYS
      lead.countDocuments({
        isRejected: false,
        followup: {
          $elemMatch: {
            createdAt: { $gte: last7Days },
          },
        },
      }),

      // THIS MONTH
      lead.countDocuments({
        isRejected: false,
        followup: {
          $elemMatch: {
            createdAt: { $gte: monthStart },
          },
        },
      }),

      // DELAY
      lead.countDocuments({
        isRejected: false,
        followup: {
          $elemMatch: {
            nextFollowUpDate: { $lt: start },
          },
        },
      }),

      lead.countDocuments({ isAdmitted: true }),
      lead.countDocuments({ isRejected: true }),

      // VISITS
      lead.countDocuments({
        isRejected: false,
        followup: {
          $elemMatch: {
            status: "College Visit",
          },
        },
      }),
    ]);

    res.status(200).json({
      totalLeads,
      todayFollowUp,
      yesterdayFollowUp,
      last7DaysFollowUp,
      monthFollowUp,
      delayedFollowUp,
      admitted,
      rejected,
      totalVisits,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch lead counts",
      error: error.message,
    });
  }
};

export const updatelead = async (req, res) => {
  try {
    const { _id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Lead ID",
      });
    }

    const { college, followup, ...updateFields } = req.body;

    // 🔥 Remove invalid ObjectId fields
    if (!updateFields.course) {
      delete updateFields.course;
    }

    const updateQuery = {
      $set: {
        ...updateFields,
      },
    };

    // ✅ REPLACE colleges completely (ADD + REMOVE)
    if (Array.isArray(college)) {
      updateQuery.$set.college = college;
    }

    // ✅ Handle follow-up push
    if (followup && typeof followup === "object") {
      updateQuery.$push = {
        followup,
      };
    }

    const updatedLead = await Lead.findByIdAndUpdate(_id, updateQuery, {
      new: true,
      runValidators: true,
    })
      .populate("college")
      .populate("course");

    if (!updatedLead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Lead updated successfully",
      lead: updatedLead,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getFilteredLeads = async (req, res) => {
  try {
    const filter = req.query.filter; // all, todayFollowUp, todayVisit, todayDelay, rejected

    let query = { isRejected: false };

    const today = moment().startOf("day");

    switch (filter) {
      case "all":
        query = { isRejected: false };
        break;

      case "todayFollowUp":
        query = {
          isRejected: false,
          followup: {
            $elemMatch: {
              nextFollowUpDate: {
                $gte: today.toDate(),
                $lte: today.endOf("day").toDate(),
              },
            },
          },
        };
        break;

      case "todayVisit":
        query = {
          isAdmitted: true,
          admissionDate: {
            $gte: today.toDate(),
            $lte: today.endOf("day").toDate(),
          },
        };
        break;

      case "todayDelay":
        query = {
          isRejected: false,
          followup: {
            $elemMatch: {
              nextFollowUpDate: { $lt: today.toDate() },
            },
          },
        };
        break;

      case "rejected":
        query = { isRejected: true };
        break;

      case "admitted":
        query = { isAdmitted: true };
        break;

      default:
        query = { isRejected: false };
    }

    const leads = await lead.find(query);

    res.json({
      success: true,
      count: leads.length,
      data: leads,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getleadbycollegeId = async (req, res) => {
  try {
    const { colgId } = req.params;
    const Lead = await lead
      .find({ college: colgId, isRejected: false })
      .populate("college")
      .populate("course");
    res.status(200).json(Lead);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getfollowuplead = async (req, res) => {
  try {
    const leads = await lead
      .find(query)
      .populate("college")
      .populate("course")
      .sort({ createdAt: -1 });

    res.status(200).json(leads);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// controllers/leadController.js

export const rejectLead = async (req, res) => {
  try {
    const { id } = req.params;

    const leadData = await Lead.findById(id);
    if (!leadData) return res.status(404).json({ message: "Lead not found" });

    leadData.isRejected = true;
    leadData.isAdmitted = false;

    await leadData.save();

    res.json({ success: true, message: "Lead rejected successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const admitLead = async (req, res) => {
  try {
    const { id } = req.params;

    const leadData = await Lead.findById(id);
    if (!leadData) return res.status(404).json({ message: "Lead not found" });

    leadData.isAdmitted = true;
    leadData.isRejected = false;
    leadData.admissionDate = new Date();

    await leadData.save();

    res.json({ success: true, message: "Lead admitted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createQuestionPaperDownloadLead = async (req, res) => {
  try {
    const { name, email, phone, stream, percentage } = req.body;

    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        message: "Name and Mobile required",
      });
    }

    // Prevent duplicate
    const existing = await Lead.findOne({ mobileNo: phone });

    if (existing) {
      return res.status(200).json({
        success: true,
        message: "Already Registered",
        alreadyRegistered: true,
      });
    }

    // Save as Download Lead (Not Assigned)
    const lead = await Lead.create({
      name,
      email,
      mobileNo: phone,

      leadType: "QuestionPaperDownload",
      sourceType: "Website",

      message: `Stream: ${stream}, Percentage: ${percentage}`,

      isAssignedToMainLead: false, // ✅ Important
    });

    res.status(201).json({
      success: true,
      message: "Download Lead Saved (Pending Assignment)",
      data: lead,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const assignDownloadLeadToMain = async (req, res) => {
  try {
    const { id } = req.params;

    const lead = await Lead.findById(id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    lead.isAssignedToMainLead = true;
    lead.leadType = "Fresh"; // convert into normal lead

    await lead.save();

    res.status(200).json({
      success: true,
      message: "Lead assigned successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Assignment failed",
    });
  }
};

export const getPendingDownloadLeads = async (req, res) => {
  try {
    const leads = await Lead.find({
      leadType: "QuestionPaperDownload",
      isAssignedToMainLead: false,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: leads,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch download leads",
    });
  }
};
