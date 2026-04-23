import College from "../models/College.js";
import lead from "../models/lead.js";
import mongoose from "mongoose";
import moment from "moment";
// CREATE Lead
import Lead from "../models/lead.js";
import { sendEmail } from "../utils/sendemail.js";
import localuser from "../models/localuser.js";
import { sendOtpWhatsApp } from "../utils/sendwhatsappotp.js";
import { sendOtpEmail } from "../utils/sendsms.js";
import { generateOTP, otpExpiryTime } from "../utils/otp.js";

import { Parser } from "json2csv";

// ── Per-college isolation helpers ─────────────────────────────────────────────

// const isAdmittedByCollege = (lead, colgId) => {
//   const target = colgId.toString();

//   // If admittedBy array exists and has entries, use it exclusively
//   if (lead.admittedBy?.length) {
//     return lead.admittedBy.some((id) => {
//       const idStr = id?._id ? id._id.toString() : id?.toString();
//       return idStr === target;
//     });
//   }

//   // Only fall back to global isAdmitted if admittedBy field
//   // doesn't exist at all (truly old data before schema change)
//   if (lead.admittedBy === undefined || lead.admittedBy === null) {
//     return lead.isAdmitted ?? false;
//   }

//   // admittedBy exists but is empty [] — means no college has admitted yet
//   return false;
// };

const isAdmittedByCollege = (lead, colgId) => {
  if (lead.admittedBy && lead.admittedBy.length > 0) {
    return lead.admittedBy.some((id) => id?.toString() === colgId?.toString());
  }
  // ✅ Fallback for old data where admittedBy is empty/missing
  return lead.isAdmitted === true;
};

const resolveLeadStage = (docs, collegeId) => {
  if (!collegeId) return docs;
  return docs.map((doc) => {
    const d = doc.toObject ? doc.toObject() : { ...doc };
    const match = d.leadStageBy?.find(
      (s) => s.college?.toString() === collegeId,
    );
    if (match) d.leadStage = match.stage;
    return d;
  });
};

// const isRejectedByCollege = (lead, colgId) => {
//   const target = colgId.toString();

//   if (lead.rejectedBy?.length) {
//     return lead.rejectedBy.some((id) => {
//       const idStr = id?._id ? id._id.toString() : id?.toString();
//       return idStr === target;
//     });
//   }

//   if (lead.rejectedBy === undefined || lead.rejectedBy === null) {
//     return lead.isRejected ?? false;
//   }

//   return false;
// };

const isRejectedByCollege = (lead, colgId) => {
  if (lead.rejectedBy && lead.rejectedBy.length > 0) {
    return lead.rejectedBy.some((id) => id?.toString() === colgId?.toString());
  }
  // ✅ Fallback for old data where rejectedBy is empty/missing
  return lead.isRejected === true;
};

const getCollegeStage = (lead, colgId) => {
  const entry = lead.leadStageBy?.find(
    (s) => s.college.toString() === colgId.toString(),
  );
  return entry?.stage ?? lead.leadStage ?? "Pending";
};

export const createLead = async (req, res) => {
  try {
    const { mobileNo, email, college, course, message, ...otherFields } =
      req.body;

    // =============================================
    // ✅ STEP 1: Check for existing lead by mobile or email
    // =============================================

    let existingLead = null;

    if (mobileNo && email) {
      existingLead = await Lead.findOne({
        mobileNo: mobileNo,
        email: email,
      });
    }
    if (existingLead) {
      // =============================================
      // ✅ STEP 2: Lead exists — check college scenario
      // =============================================

      const incomingCollegeId = college?.toString();

      // Normalize existing colleges to string array for comparison
      const existingCollegeIds = (existingLead.college || []).map((c) =>
        c.toString(),
      );

      const isSameCollege =
        incomingCollegeId && existingCollegeIds.includes(incomingCollegeId);

      if (isSameCollege) {
        // ── Duplicate enquiry for same college: just update fields, skip duplicate
        const updatedLead = await Lead.findByIdAndUpdate(
          existingLead._id,
          {
            $set: {
              ...otherFields,
              // Optionally update message if new one provided
              ...(message && { message }),
            },
          },
          { new: true },
        )
          .populate("college")
          .populate("course");

        return res.status(200).json({
          success: true,
          message:
            "Lead already exists for this college. Updated existing lead.",
          data: updatedLead,
          leadId: updatedLead._id.toString(),
          isDuplicate: true,
        });
      } else {
        // ── New college/course: push into existing lead's arrays

        const updateQuery = {
          $set: {
            ...otherFields,
            ...(message && { message }),
          },
        };

        // Add new college if not already present
        if (
          incomingCollegeId &&
          !existingCollegeIds.includes(incomingCollegeId)
        ) {
          updateQuery.$addToSet = { college: incomingCollegeId };

          // Also attach lead to the new college document
          const collegeData = await College.findById(incomingCollegeId);
          if (collegeData && !collegeData.lead.includes(existingLead._id)) {
            collegeData.lead.push(existingLead._id);
            await collegeData.save();
          }
        }

        if (course && mongoose.Types.ObjectId.isValid(course)) {
          // ✅ course is a single ObjectId, not array — just $set it
          updateQuery.$set = {
            ...updateQuery.$set,
            course: course,
          };
        }

        const updatedLead = await Lead.findByIdAndUpdate(
          existingLead._id,
          updateQuery,
          { new: true },
        )
          .populate("college")
          .populate("course");

        return res.status(200).json({
          success: true,
          message: "New college/course added to existing lead.",
          data: updatedLead,
          leadId: updatedLead._id.toString(),
          isUpdated: true,
        });
      }
    }

    // =============================================
    // ✅ STEP 3: No existing lead — create fresh
    // =============================================

    // ✅ Sanitize course — ignore if not a valid ObjectId
    const isValidCourse = course && mongoose.Types.ObjectId.isValid(course);

    const Leaddata = new Lead({
      ...otherFields,
      mobileNo,
      email,
      college: college ? [college] : [],
      course: isValidCourse ? course : undefined, // ← only set if valid ObjectId
      message,
      isAssignedToMainLead: true,
      verified: {
        email: false,
        otp: false,
        call: false,
      },
    });
    await Leaddata.save();

    // Attach lead to college document
    if (college) {
      const collegeData = await College.findById(college);
      if (collegeData) {
        collegeData.lead.push(Leaddata._id);
        await collegeData.save();
      }
    }

    // ===============================
    // ✅ PROMOTIONAL BANNER URL
    // ===============================
    const promoBanner = "https://collegeforum.in/dsommobile.png"; // replace with your banner link

    // ===================================================
    // ✅ 1. SEND EMAIL TO ROOT ADMIN (Lead Notification)
    // ===================================================

    sendEmail({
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
        sendEmail({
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

    return res.status(201).json({
      success: true,
      message: "Lead Created Successfully",
      data: Leaddata,
      leadId: Leaddata._id.toString(),
    });
  } catch (error) {
    console.error("Create Lead Error:", error);
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const sendLeadOtp = async (req, res) => {
  try {
    const { leadId } = req.body;

    const lead = await Lead.findById(leadId);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    const otp = generateOTP();
    lead.otp = otp;
    lead.otpExpiry = otpExpiryTime();

    await lead.save({ validateBeforeSave: false }); // ✅ skip full re-validation

    sendOtpEmail(lead.email, otp);

    if (lead.mobileNo) {
      sendOtpWhatsApp(lead.mobileNo, lead.name, otp);
    }

    res.json({
      success: true,
      message: "OTP sent to Email & WhatsApp",
    });
  } catch (err) {
    console.error("sendLeadOtp error:", err.message); // ✅ add this to confirm
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

export const verifyLeadOtp = async (req, res) => {
  try {
    const { leadId, otp } = req.body;

    const lead = await Lead.findById(leadId);

    if (!lead) {
      return res.status(400).json({
        success: false,
        message: "Lead not found",
      });
    }

    if (lead.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    if (lead.otpExpiry < new Date()) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    // ✅ Use findByIdAndUpdate to bypass Mongoose validation entirely
    const updatedLead = await Lead.findByIdAndUpdate(
      leadId,
      {
        $set: {
          "verified.otp": true,
          "verified.email": true,
        },
        $unset: {
          otp: "",
          otpExpiry: "",
        },
      },
      { new: true },
    );

    res.json({
      success: true,
      message: "Lead OTP verified successfully",
      data: updatedLead,
    });
  } catch (err) {
    console.error("verifyLeadOtp error:", err.message);
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

export const getAllLead = async (req, res) => {
  try {
    // ===============================
    // PAGINATION
    // ===============================
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    monthStart.setHours(0, 0, 0, 0);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    const ignoredDelayStatuses = [
      // "Call Back Tomorrow",
      "Not Interested",
      "Wrong Information",
      "Sent Payment Link",
    ];

    // Safely parses "Sat Jan 31 2026 10:19:26 GMT+0530 (India Standard Time)"
    const parseDate = (str) => {
      if (!str || str === "null" || str === "") return null;
      const d = new Date(str);
      return isNaN(d.getTime()) ? null : d;
    };

    // ===============================
    // BASE QUERY
    // ===============================
    let query = {};

    if (req.query.country) query.country = req.query.country;
    if (req.query.state) query.state = req.query.state;
    if (req.query.city) query.city = req.query.city;
    if (req.query.sourceType) query.sourceType = req.query.sourceType;
    if (req.query.course) query.course = req.query.course;

    if (req.query.leadType) {
      query.leadType = { $regex: new RegExp(`^${req.query.leadType}$`, "i") };
    }

    if (req.query.college) {
      query.college = new mongoose.Types.ObjectId(req.query.college);
    }

    if (req.query.fresh === "true") {
      query.$and = [
        ...(query.$and || []),

        // ❌ EXCLUDE REJECTED ONLY HERE
        {
          isRejected: { $ne: true },
        },

        // ONLY NO FOLLOWUPS
        {
          followup: { $size: 0 },
        },

        // NOT ADMITTED
        {
          isAdmitted: { $ne: true },
        },
      ];
    }

    if (req.query.notAssigned === "true") {
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { college: { $exists: false } },
            { college: null },
            { college: { $size: 0 } }, // handles empty array []
          ],
        },
        { isRejected: { $ne: true } },
        { isAdmitted: { $ne: true } },
      ];
    }
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, "i");

      const pipeline = [
        { $match: query },

        // LOOKUPS
        {
          $lookup: {
            from: "colleges",
            localField: "college",
            foreignField: "_id",
            as: "college",
          },
        },
        {
          $lookup: {
            from: "courses",
            localField: "course",
            foreignField: "_id",
            as: "course",
          },
        },

        // SEARCH
        {
          $match: {
            $or: [
              { name: searchRegex },
              { mobileNo: searchRegex },
              { email: searchRegex },
              { "college.collegeName": searchRegex },
              { "course.courseName": searchRegex },
            ],
          },
        },

        {
          $group: {
            _id: "$_id",
            doc: { $first: "$$ROOT" },
          },
        },
        {
          $replaceRoot: { newRoot: "$doc" },
        },

        {
          $addFields: {
            leadStage: {
              $cond: {
                if: {
                  $and: [
                    { $gt: [{ $size: { $ifNull: ["$leadStageBy", []] } }, 0] },
                    { $toBool: req.query.college }, // only when college filter is active
                  ],
                },
                then: {
                  $let: {
                    vars: {
                      match: {
                        $arrayElemAt: [
                          {
                            $filter: {
                              input: { $ifNull: ["$leadStageBy", []] },
                              as: "s",
                              cond: {
                                $eq: [
                                  "$$s.college",
                                  new mongoose.Types.ObjectId(
                                    req.query.college,
                                  ),
                                ],
                              },
                            },
                          },
                          0,
                        ],
                      },
                    },
                    in: { $ifNull: ["$$match.stage", "$leadStage"] },
                  },
                },
                else: "$leadStage",
              },
            },
          },
        },

        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ];

      const data = await lead.aggregate(pipeline);

      const populated = await lead.populate(data, [
        { path: "followup.doneBy", select: "name email" },
      ]);

      const totalCountPipeline = [
        { $match: query },

        {
          $lookup: {
            from: "colleges",
            localField: "college",
            foreignField: "_id",
            as: "college",
          },
        },
        {
          $lookup: {
            from: "courses",
            localField: "course",
            foreignField: "_id",
            as: "course",
          },
        },

        {
          $match: {
            $or: [
              { name: searchRegex },
              { mobileNo: searchRegex },
              { email: searchRegex },
              { "college.collegeName": searchRegex },
              { "course.courseName": searchRegex },
            ],
          },
        },

        // ✅ GROUP HERE ALSO
        {
          $group: { _id: "$_id" },
        },

        { $count: "total" },
      ];

      const totalResult = await lead.aggregate(totalCountPipeline);

      return res.status(200).json({
        data: resolveLeadStage(populated, req.query.college),
        pagination: {
          totalRecords: totalResult[0]?.total || 0,
          totalPages: Math.ceil((totalResult[0]?.total || 0) / limit),
          currentPage: page,
          limit,
        },
      });
    }

    if (req.query.status === "admitted") {
      query.isAdmitted = true;
      delete query.isRejected;
    }

    if (req.query.status === "rejected") {
      query.isRejected = true;
    }

    // ── Simple followup filters (createdAt is real Date — fine) ──
    if (req.query.followUp === "today") {
      const pipeline = [
        { $match: { ...query } },
        {
          $match: {
            followup: {
              $elemMatch: { createdAt: { $gte: todayStart, $lte: todayEnd } },
            },
          },
        },
        {
          $addFields: {
            lastTodayFollowupTime: {
              $max: {
                $map: {
                  input: {
                    $filter: {
                      input: "$followup",
                      as: "f",
                      cond: {
                        $and: [
                          { $gte: ["$$f.createdAt", todayStart] },
                          { $lte: ["$$f.createdAt", todayEnd] },
                        ],
                      },
                    },
                  },
                  as: "f",
                  in: "$$f.createdAt",
                },
              },
            },
          },
        },
        { $sort: { lastTodayFollowupTime: -1 } }, // ← latest today-followup first
        { $skip: skip },
        { $limit: limit },
      ];

      const data = await lead.aggregate(pipeline);
      const populated = await lead.populate(data, [
        { path: "college" },
        { path: "course" },
        { path: "followup.doneBy", select: "name email" },
      ]);

      const totalRecords = await lead.countDocuments({
        ...query,
        followup: {
          $elemMatch: { createdAt: { $gte: todayStart, $lte: todayEnd } },
        },
      });

      return res.status(200).json({
        data: resolveLeadStage(populated, req.query.college),
        pagination: {
          totalRecords,
          totalPages: Math.ceil(totalRecords / limit),
          currentPage: page,
          limit,
        },
      });
    }

    if (req.query.followUp === "yesterday") {
      const yStart = new Date(todayStart);
      yStart.setDate(yStart.getDate() - 1);
      const yEnd = new Date(todayEnd);
      yEnd.setDate(yEnd.getDate() - 1);
      query.followup = {
        $elemMatch: { createdAt: { $gte: yStart, $lte: yEnd } },
      };
    }

    if (req.query.followUp === "last7days") {
      const last7 = new Date(todayStart);
      last7.setDate(last7.getDate() - 7);
      query.followup = {
        $elemMatch: { createdAt: { $gte: last7, $lte: todayEnd } },
      };
    }

    if (req.query.followUp === "visit") {
      delete query.isRejected;
      query.isRejected = { $ne: true };
      query.followup = { $elemMatch: { status: "College Visit" } };
    }

    // ── Multi followup status filter ─────────────────────────────────────

    if (req.query.followupStatuses && req.query.followUp !== "delay") {
      const statuses = req.query.followupStatuses
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const pipeline = [
        { $match: query },
        { $match: { "followup.0": { $exists: true } } },
        {
          $addFields: {
            lastFollowup: {
              $arrayElemAt: [
                {
                  $slice: [
                    {
                      $sortArray: {
                        input: "$followup",
                        sortBy: { createdAt: 1 },
                      },
                    },
                    -1,
                  ],
                },
                0,
              ],
            },
          },
        },
        // ✅ $in instead of $eq — matches any of the selected statuses
        { $match: { "lastFollowup.status": { $in: statuses } } },
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ];

      const data = await lead.aggregate(pipeline);
      const totalPipeline = [...pipeline.slice(0, -2), { $count: "total" }];
      const total = await lead.aggregate(totalPipeline);
      const populated = await lead.populate(data, [
        { path: "college" },
        { path: "course" },
        { path: "followup.doneBy", select: "name email" },
      ]);

      return res.status(200).json({
        data: resolveLeadStage(populated, req.query.college),
        pagination: {
          totalRecords: total[0]?.total || 0,
          totalPages: Math.ceil((total[0]?.total || 0) / limit),
          currentPage: page,
          limit,
        },
      });
    }
    // ===============================
    // DELAY — aggregation with $toDate
    // ===============================
    if (req.query.followUp === "delay") {
      const delayDay = req.query.delayDay ? parseInt(req.query.delayDay) : null;
      const pipeline = [
        { $match: query },

        // must have followups
        { $match: { "followup.0": { $exists: true } } },

        // get last followup
        {
          $addFields: {
            lastFollowup: {
              $arrayElemAt: [
                {
                  $slice: [
                    {
                      $sortArray: {
                        input: "$followup",
                        sortBy: { createdAt: 1 },
                      },
                    },
                    -1,
                  ],
                },
                0,
              ],
            },
          },
        },
      ];

      const allLeads = await lead.aggregate(pipeline);

      const filtered = allLeads.filter((l) => {
        const last = l.lastFollowup;
        if (!last?.nextFollowUpDate) return false;
        const d = new Date(last.nextFollowUpDate);
        if (isNaN(d.getTime())) return false;
        d.setHours(0, 0, 0, 0);
        if (l.isRejected || l.isAdmitted) return false;
        if (ignoredDelayStatuses.includes(last.status)) return false;
        if (d >= todayStart) return false; // must be overdue

        // NEW: if a specific day is requested, match exactly
        if (delayDay !== null) {
          const diffMs = todayStart - d;
          const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
          if (diffDays !== delayDay) return false;
        }

        if (req.query.followupStatuses) {
          const statuses = req.query.followupStatuses
            .split(",")
            .map((s) => s.trim());
          if (!statuses.includes(last.status)) return false;
        }
        return true;
      });

      // sort + paginate
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const totalRecords = filtered.length;
      const paginated = filtered.slice(skip, skip + limit);

      // populate
      const populated = await lead.populate(paginated, [
        { path: "college" },
        { path: "course" },
        { path: "followup.doneBy", select: "name email" },
      ]);

      return res.status(200).json({
        data: resolveLeadStage(populated, req.query.college),
        pagination: {
          totalRecords,
          totalPages: Math.ceil(totalRecords / limit),
          currentPage: page,
          limit,
        },
      });
    }

    // ===============================
    if (req.query.followUp === "month") {
      // Fetch ALL leads that have at least one followup (no date filter in DB)
      const baseQuery = { ...query, "followup.0": { $exists: true } };

      const allLeads = await lead
        .find(baseQuery)
        .populate("college")
        .populate("course")
        .populate({
          path: "followup.doneBy",
          model: "Staff",
          select: "name email",
        })
        .lean();

      // Filter: last followup's nextFollowUpDate falls within current month
      // const filtered = allLeads.filter((l) => {
      //   const sorted = [...l.followup].sort(
      //     (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      //   );

      //   const last = sorted[sorted.length - 1];

      //   if (!last?.nextFollowUpDate) return false;

      //   const d = parseDate(last.nextFollowUpDate);

      //   return d !== null && d >= monthStart && d <= monthEnd;
      // });

      const filtered = allLeads.filter((l) =>
        l.followup.some((f) => {
          const d = new Date(f.createdAt);
          return d >= monthStart && d <= monthEnd;
        }),
      );

      // Sort, paginate in JS
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const totalRecords = filtered.length;
      const paginated = filtered.slice(skip, skip + limit);

      return res.status(200).json({
        data: paginated,
        pagination: {
          totalRecords,
          totalPages: Math.ceil(totalRecords / limit),
          currentPage: page,
          limit,
        },
      });
    }

    if (req.query.followupType === "freshFollowup") {
      query["followup.0"] = { $exists: true }; // has at least one followup
      query.$and = [
        ...(query.$and || []),
        { followup: { $not: { $elemMatch: { status: "Re-Followup" } } } },
        { followup: { $not: { $elemMatch: { status: "Re-Followup Done" } } } },
      ];
    }

    if (req.query.interested === "true") {
      const pipeline = [
        { $match: query },
        {
          $match: {
            "followup.0": { $exists: true },
            isRejected: { $ne: true },
          },
        },

        // Get LAST followup
        {
          $addFields: {
            lastFollowup: {
              $arrayElemAt: [
                {
                  $slice: [
                    {
                      $sortArray: {
                        input: "$followup",
                        sortBy: { createdAt: 1 },
                      },
                    },
                    -1,
                  ],
                },
                0,
              ],
            },
          },
        },

        // ✅ FILTER ONLY INTERESTED
        {
          $match: {
            "lastFollowup.status": "Interested",
          },
        },

        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ];

      const data = await lead.aggregate(pipeline);

      const total = await lead.aggregate([
        ...pipeline.slice(0, -3),
        { $count: "total" },
      ]);

      const populated = await lead.populate(data, [
        { path: "college" },
        { path: "course" },
        { path: "followup.doneBy", select: "name email" },
      ]);

      return res.status(200).json({
        data: resolveLeadStage(populated, req.query.college),
        pagination: {
          totalRecords: total[0]?.total || 0,
          totalPages: Math.ceil((total[0]?.total || 0) / limit),
          currentPage: page,
          limit,
        },
      });
    }

    if (
      req.query.followupType === "reFollowup" ||
      req.query.followupType === "reFollowupDone"
    ) {
      const baseQuery = { ...query, "followup.0": { $exists: true } };

      const statuses = req.query.followupStatuses
        ? req.query.followupStatuses.split(",").map((s) => s.trim())
        : req.query.followupStatus
          ? [req.query.followupStatus]
          : [];

      const allLeads = await lead
        .find(baseQuery)
        .populate("college")
        .populate("course")
        .populate({
          path: "followup.doneBy",
          model: "Staff",
          select: "name email",
        })
        .lean();

      const filtered = allLeads.filter((l) => {
        if (l.isRejected || l.isAdmitted) return false;
        const sorted = [...l.followup].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );

        // Find the followup that scheduled nextFollowUpDate = today
        const schedulingFollowup = sorted.findLast((f) => {
          const nextDate = parseDate(f.nextFollowUpDate);
          if (!nextDate) return false;
          const nextDay = new Date(nextDate);
          nextDay.setHours(0, 0, 0, 0);
          return nextDay.getTime() === todayStart.getTime();
        });

        if (!schedulingFollowup) return false;

        const schedulingTime = new Date(schedulingFollowup.createdAt);

        // Check if a NEWER followup was taken today after the scheduling one
        const hasDoneFollowupToday = sorted.some((f) => {
          const createdAt = new Date(f.createdAt);
          return (
            createdAt >= todayStart &&
            createdAt <= todayEnd &&
            createdAt > schedulingTime
          );
        });

        if (req.query.followupType === "reFollowup") {
          return !hasDoneFollowupToday; // scheduled today, not yet acted on
        } else {
          return hasDoneFollowupToday; // scheduled today AND acted on
        }
      });

      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const totalRecords = filtered.length;
      const paginated = filtered.slice(skip, skip + limit);

      return res.status(200).json({
        data: paginated,
        pagination: {
          totalRecords,
          totalPages: Math.ceil(totalRecords / limit),
          currentPage: page,
          limit,
        },
      });
    }
    // ===============================
    // STANDARD PATH
    // ===============================
    const totalRecords = await lead.countDocuments(query);

    const leads = await lead
      .find(query)
      .populate("college")
      .populate("course")
      .populate("followup.doneBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    const selectedCollegeId = req.query.college;

    const processedLeads = leads.map((l) => {
      const doc = l.toObject();
      if (selectedCollegeId && doc.leadStageBy?.length) {
        const match = doc.leadStageBy.find(
          (s) => s.college?.toString() === selectedCollegeId,
        );
        if (match) doc.leadStage = match.stage;
      }
      return doc;
    });

    return res.status(200).json({
      data: processedLeads,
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

export const getLeadFilters = async (req, res) => {
  try {
    const filters = await lead.aggregate([
      {
        $group: {
          _id: null,
          countries: { $addToSet: "$country" },
          states: { $addToSet: "$state" },
          cities: { $addToSet: "$city" },
          sources: { $addToSet: "$sourceType" },
          leadTypes: { $addToSet: "$leadType" },
        },
      },
    ]);

    const colleges = await lead.aggregate([
      { $unwind: "$college" },
      {
        $lookup: {
          from: "colleges",
          localField: "college",
          foreignField: "_id",
          as: "collegeData",
        },
      },
      { $unwind: "$collegeData" },
      {
        $group: {
          _id: "$collegeData._id",
          name: { $first: "$collegeData.collegeName" },
        },
      },
    ]);

    res.json({
      ...filters[0],
      colleges: colleges.map((c) => ({ _id: c._id, collegeName: c.name })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getLeadCounts = async (req, res) => {
  try {
    const now = new Date();

    // ── Today boundaries ──
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    // ── Yesterday boundaries ──
    const yesterdayStart = new Date(todayStart);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);

    const yesterdayEnd = new Date(todayEnd);
    yesterdayEnd.setDate(yesterdayEnd.getDate() - 1);

    // ── Last 7 days start ──
    const last7DaysStart = new Date(todayStart);
    last7DaysStart.setDate(last7DaysStart.getDate() - 7);

    // ── This month: 1st → last day, FULL month range ──
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    monthStart.setHours(0, 0, 0, 0);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0); // last day
    monthEnd.setHours(23, 59, 59, 999);

    // ── Statuses exempt from delay ──
    const ignoredDelayStatuses = [
      // "Call Back Tomorrow",
      "Not Interested",
      "Wrong Information",
      "Sent Payment Link",
      // "Interested",
    ];

    // ── Safe date parser ──
    // Handles "Sat Jan 31 2026 10:19:26 GMT+0530 (India Standard Time)"
    // Also handles ISO strings, null, "null", ""
    const parseDate = (str) => {
      if (!str || str === "null" || str === "") return null;
      const d = new Date(str);
      return isNaN(d.getTime()) ? null : d;
    };

    const leads = await lead.find({}).lean();
    const todayLeads = await lead.countDocuments({
      createdAt: { $gte: todayStart, $lte: todayEnd },
    });
    const rejected = await lead.countDocuments({ isRejected: true });

    let todayFollowUp = 0;
    let freshFollowup = 0;
    let reFollowup = 0;
    let reFollowupDone = 0;
    let yesterdayFollowUp = 0;
    let last7DaysFollowUp = 0;
    let monthFollowUp = 0;
    let delayedFollowUp = 0; // today delay (existing)
    let yesterdayDelay = 0; // NEW
    let last7DaysDelay = 0;
    let totalVisits = 0;
    let admitted = 0;
    let hot = 0;
    let cold = 0;
    let fresh = 0;
    let interested = 0;
    const delayCounts = {};

    leads.forEach((l) => {
      // ── Admission / Rejection — always count, before early return ──
      if (l.isAdmitted) admitted++;

      if (!l.followup?.length) {
        if (!l.isAdmitted && !l.isRejected) fresh++;
        return;
      }

      // ── Lead type ──
      const type = (l.leadType || "").toLowerCase();
      if (type === "hot") hot++;
      if (type === "cold") cold++;

      // ── Fresh: no followups, not rejected, not admitted ──

      // Sort followups by createdAt ascending → last element = true latest
      const sorted = [...l.followup].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      );
      const last = sorted[sorted.length - 1];

      // ── TODAY ──
      const hasTodayFollowup = sorted.some((f) => {
        const d = new Date(f.createdAt);
        return d >= todayStart && d <= todayEnd;
      });
      if (hasTodayFollowup) todayFollowUp++;

      // ── RE-FOLLOWUP & RE-FOLLOWUP DONE ──
      // Find the followup that scheduled nextFollowUpDate = today
      const schedulingFollowup = sorted.findLast((f) => {
        const nextDate = parseDate(f.nextFollowUpDate);
        if (!nextDate) return false;
        const nextDay = new Date(nextDate);
        nextDay.setHours(0, 0, 0, 0);
        return nextDay.getTime() === todayStart.getTime();
      });

      if (schedulingFollowup) {
        // ✅ Skip rejected and admitted leads
        if (l.isRejected || l.isAdmitted) {
          // do nothing
        } else {
          const schedulingTime = new Date(schedulingFollowup.createdAt);
          const hasDoneFollowupToday = sorted.some((f) => {
            const createdAt = new Date(f.createdAt);
            return (
              createdAt >= todayStart &&
              createdAt <= todayEnd &&
              createdAt > schedulingTime
            );
          });

          if (hasDoneFollowupToday) {
            reFollowupDone++;
          } else {
            reFollowup++;
          }
        }
      }
      // ── YESTERDAY ──
      const hasYesterday = sorted.some((f) => {
        const d = new Date(f.createdAt);
        return d >= yesterdayStart && d <= yesterdayEnd;
      });
      if (hasYesterday) yesterdayFollowUp++;

      // ── LAST 7 DAYS ──
      const hasLast7 = sorted.some((f) => {
        const d = new Date(f.createdAt);
        return d >= last7DaysStart && d <= todayEnd;
      });
      if (hasLast7) last7DaysFollowUp++;

      // ── THIS MONTH ──
      // Check last followup's nextFollowUpDate falls anywhere in current month
      // (includes future dates in same month — e.g. followup scheduled for March 30)
      // Uses parseDate() to handle the GMT+0530 string format stored in DB
      // ── THIS MONTH ──
      const hasMonthFollowup = sorted.some((f) => {
        const d = new Date(f.createdAt);
        return d >= monthStart && d <= monthEnd;
      });
      if (hasMonthFollowup) monthFollowUp++;

      // ── COLLEGE VISITS ──
      const hasVisit = sorted.some((f) => f.status === "College Visit");
      if (hasVisit && !l.isRejected) totalVisits++;

      // ── DELAY ──
      if (last?.nextFollowUpDate && !l.isRejected && !l.isAdmitted) {
        const nextDate = parseDate(last.nextFollowUpDate);
        if (nextDate) {
          const nextDay = new Date(nextDate);
          nextDay.setHours(0, 0, 0, 0);
          const isIgnored = ignoredDelayStatuses.includes(last.status);

          if (!isIgnored && nextDay < todayStart) {
            // All delays count (existing)
            delayedFollowUp++;

            // Per-day bucket (1–29 days ago)
            const diffMs = todayStart - nextDay;
            const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
            if (diffDays >= 1 && diffDays <= 29) {
              delayCounts[diffDays] = (delayCounts[diffDays] || 0) + 1;
            }
          }
        }
      }

      if (last?.status === "Interested" && !l.isRejected) {
        interested++;
      }
    });

    res.status(200).json({
      totalLeads: leads.length,
      todayFollowUp,
      yesterdayFollowUp,
      last7DaysFollowUp,
      freshFollowup,
      reFollowup,
      todayLeads,
      reFollowupDone,
      monthFollowUp,
      delayedFollowUp,
      yesterdayDelay,
      last7DaysDelay,
      admitted,
      rejected,
      totalVisits,
      hot,
      cold,
      fresh,
      interested,
      delayCounts,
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

    const { college, course, followup, ...updateFields } = req.body;

    const updateQuery = {
      $set: {
        ...updateFields,
      },
    };

    // ✅ HANDLE COURSE (ObjectId)
    if (course === null) {
      updateQuery.$set.course = null; // ✅ allow removing course
    } else if (mongoose.Types.ObjectId.isValid(course)) {
      updateQuery.$set.course = course; // ✅ valid update
    }

    // ✅ HANDLE COLLEGE (ARRAY OF ObjectId)
    if (Array.isArray(college)) {
      updateQuery.$set.college = college;
    }

    // ✅ HANDLE FOLLOWUP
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

export const updateVerification = async (req, res) => {
  try {
    const { _id } = req.params;
    const { type, value } = req.body; // type = email | otp | call

    if (!mongoose.Types.ObjectId.isValid(_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Lead ID",
      });
    }

    // ✅ Validate type
    const allowedTypes = ["email", "otp", "call"];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification type",
      });
    }

    const updatedLead = await Lead.findByIdAndUpdate(
      _id,
      {
        $set: {
          [`verified.${type}`]: value,
        },
      },
      { new: true },
    );

    return res.status(200).json({
      success: true,
      message: `${type} verification updated`,
      data: updatedLead,
    });
  } catch (error) {
    console.error("Verification Update Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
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

export const exportLeadsCSV = async (req, res) => {
  try {
    const {
      search,
      country,
      state,
      city,
      sourceType,
      course,
      leadType,
      followupStatuses,
      followupType,
      followUp,
      status,
      interested,
      college,
    } = req.query;

    // ───────────── BASE QUERY ─────────────
    let query = {};

    if (country) query.country = country;
    if (state) query.state = state;
    if (city) query.city = city;
    if (sourceType) query.sourceType = sourceType;
    if (leadType) query.leadType = leadType;

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { mobileNo: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    if (college) {
      query.college = college;
    }

    // ───────────── FETCH DATA ─────────────
    let leads = await Lead.find(query)
      .populate("course")
      .populate("college")
      .lean();

    // ───────────── FOLLOWUP STATUS FILTER ─────────────
    let statuses = [];
    if (followupStatuses) {
      statuses = followupStatuses.split(",").map((s) => s.trim());
    }

    // ───────────── DATE HELPERS ─────────────
    const now = new Date();

    const parseDate = (d) => {
      if (!d) return null;
      const date = new Date(d);
      if (isNaN(date)) return null;
      date.setHours(0, 0, 0, 0);
      return date;
    };

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);
    if (followUp === "today") {
      processedLeads = processedLeads.filter((l) =>
        l.followup.some((f) => {
          const d = new Date(f.createdAt);
          return d >= todayStart && d <= todayEnd;
        }),
      );

      // ← Sort by the latest today-followup time descending
      processedLeads.sort((a, b) => {
        const latestA = Math.max(
          ...a.followup
            .filter((f) => {
              const d = new Date(f.createdAt);
              return d >= todayStart && d <= todayEnd;
            })
            .map((f) => new Date(f.createdAt).getTime()),
        );
        const latestB = Math.max(
          ...b.followup
            .filter((f) => {
              const d = new Date(f.createdAt);
              return d >= todayStart && d <= todayEnd;
            })
            .map((f) => new Date(f.createdAt).getTime()),
        );
        return latestB - latestA;
      });
    }

    if (followUp === "yesterday") {
      const yStart = new Date(todayStart);
      yStart.setDate(yStart.getDate() - 1);

      const yEnd = new Date(todayEnd);
      yEnd.setDate(yEnd.getDate() - 1);

      leads = leads.filter((l) =>
        l.followup?.some((f) => {
          const d = new Date(f.createdAt);
          return d >= yStart && d <= yEnd;
        }),
      );
    }

    if (followUp === "last7days") {
      const last7 = new Date(todayStart);
      last7.setDate(last7.getDate() - 7);

      leads = leads.filter((l) =>
        l.followup?.some((f) => {
          const d = new Date(f.createdAt);
          return d >= last7 && d <= todayEnd;
        }),
      );
    }

    if (followUp === "month") {
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      monthEnd.setHours(23, 59, 59, 999);

      leads = leads.filter((l) =>
        l.followup?.some((f) => {
          const d = new Date(f.createdAt);
          return d >= monthStart && d <= monthEnd;
        }),
      );
    }
    if (String(interested) === "true") {
      leads = leads.filter((l) => {
        if (!l.followup?.length) return false;

        const sorted = [...l.followup].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );

        const last = sorted[sorted.length - 1];

        return last?.status?.toLowerCase() === "interested";
      });
    }

    if (statuses.length > 0 && followUp !== "delay") {
      leads = leads.filter((l) => {
        if (!l.followup?.length) return false;

        const sorted = [...l.followup].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );

        const last = sorted[sorted.length - 1];

        return statuses.includes(last?.status);
      });
    }

    if (followUp === "delay") {
      leads = leads.filter((l) => {
        if (!l.followup?.length) return false;

        const last = l.followup[l.followup.length - 1];

        if (!last?.nextFollowUpDate) return false;

        const d = new Date(last.nextFollowUpDate);
        if (isNaN(d.getTime())) return false;

        d.setHours(0, 0, 0, 0);

        if (l.isRejected || l.isAdmitted) return false;

        const isDelayed = d < today;

        if (!isDelayed) return false;

        if (statuses.length > 0 && !statuses.includes(last.status)) {
          return false;
        }

        return true;
      });
    }

    // ───────────── FOLLOWUP TYPE (IMPORTANT) ─────────────
    if (followupType === "reFollowup" || followupType === "reFollowupDone") {
      leads = leads.filter((l) => {
        if (!l.followup?.length) return false;
        if (l.isRejected || l.isAdmitted) return false;

        const sorted = [...l.followup].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );

        const schedulingFollowup = sorted.findLast((f) => {
          const nextDate = parseDate(f.nextFollowUpDate);
          if (!nextDate) return false;

          const nextDay = new Date(nextDate);
          nextDay.setHours(0, 0, 0, 0);

          return nextDay.getTime() === today.getTime();
        });

        if (!schedulingFollowup) return false;

        const schedulingTime = new Date(schedulingFollowup.createdAt);

        const hasDoneFollowupToday = sorted.some((f) => {
          const createdAt = new Date(f.createdAt);
          return createdAt >= today && createdAt > schedulingTime;
        });

        if (followupType === "reFollowup") {
          return !hasDoneFollowupToday;
        } else {
          return hasDoneFollowupToday;
        }
      });
    }

    // ───────────── CSV FORMAT ─────────────
    const data = leads.map((l) => {
      const last = l.followup?.[l.followup.length - 1];

      return {
        Name: l.name,
        Phone: l.mobileNo,
        Email: l.email,
        Country: l.country,
        State: l.state,
        City: l.city,
        Course: l.course?.shortCourseName || "",
        College: l.college?.[0]?.collegeName || "",
        Status: last?.status || "",
        NextFollowUpDate: last?.nextFollowUpDate || "",
        CreatedAt: l.createdAt,
      };
    });

    const parser = new Parser();
    const csv = parser.parse(data);

    res.header("Content-Type", "text/csv");
    res.attachment("filtered-leads.csv");
    return res.send(csv);
  } catch (err) {
    console.error("CSV Export Error:", err);
    res.status(500).json({ message: "CSV export failed" });
  }
};
// ─── Shared helper ────────────────────────────────────────────────────────────

const filterFollowupsForCollege = (followups = [], colgId) =>
  followups.filter(
    (f) => f.doneBy && f.doneBy.college?.toString() === colgId.toString(),
  );

// ─── Shared populate config ───────────────────────────────────────────────────

const doneByPopulate = {
  path: "followup.doneBy",
  model: "Staff",
  select: "name email college",
};

// GET LEADS BY COLLEGE ID   =============================================================================

export const getleadbycollegeId = async (req, res) => {
  try {
    const { colgId } = req.params;
    if (!colgId)
      return res.status(400).json({ message: "College ID is required" });

    // ── Pagination ────────────────────────────────────────────────────────────
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const skip = (page - 1) * limit;

    // ── Date helpers ──────────────────────────────────────────────────────────
    const now = new Date();
    const getDayRange = (date) => {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    };

    const { start: todayStart, end: todayEnd } = getDayRange(now);

    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    const { start: yStart, end: yEnd } = getDayRange(yesterday);

    const last7Start = new Date(todayStart);
    last7Start.setDate(last7Start.getDate() - 7);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    monthStart.setHours(0, 0, 0, 0);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    const ignoredDelayStatuses = [
      // "Call Back Tomorrow",
      "Not Interested",
      "Wrong Information",
      "Sent Payment Link",
    ];

    const parseDate = (str) => {
      if (!str || str === "null" || str === "") return null;
      const d = new Date(str);
      return isNaN(d.getTime()) ? null : d;
    };

    // ── Base query ────────────────────────────────────────────────────────────
    let baseQuery = { college: { $in: [colgId] } };

    if (req.query.status === "admitted") {
      baseQuery.$or = [
        { admittedBy: new mongoose.Types.ObjectId(colgId) },
        // Old data: field doesn't exist OR is empty array → fall back to global flag
        { admittedBy: { $exists: false }, isAdmitted: true },
        { admittedBy: { $size: 0 }, isAdmitted: true },
      ];
    }
    if (req.query.status === "rejected") {
      baseQuery.$or = [
        { rejectedBy: new mongoose.Types.ObjectId(colgId) },
        { rejectedBy: { $exists: false }, isRejected: true },
        { rejectedBy: { $size: 0 }, isRejected: true },
      ];
    }

    let andConditions = [];

    ["country", "state", "city", "sourceType", "course"].forEach((field) => {
      if (req.query[field]) baseQuery[field] = req.query[field];
    });

    if (req.query.leadType) {
      baseQuery.leadType = {
        $regex: new RegExp(`^${req.query.leadType}$`, "i"),
      };
    }

    if (req.query.search) {
      andConditions.push({
        $or: [
          { name: { $regex: req.query.search, $options: "i" } },
          { mobileNo: { $regex: req.query.search, $options: "i" } },
          { email: { $regex: req.query.search, $options: "i" } },
        ],
      });
    }

    // if (req.query.fresh === "true") {
    //   andConditions.push(
    //     { followup: { $size: 0 } },
    //     { isAdmitted: { $ne: true } },
    //     { isRejected: { $ne: true } },
    //   );
    // }

    const followUp = req.query.followUp;

    // NOTE: These $elemMatch conditions fetch leads broadly —
    // we then post-filter followups per-college and remove empty results.
    if (followUp === "today")
      andConditions.push({
        followup: {
          $elemMatch: { createdAt: { $gte: todayStart, $lte: todayEnd } },
        },
      });
    if (followUp === "yesterday")
      andConditions.push({
        followup: { $elemMatch: { createdAt: { $gte: yStart, $lte: yEnd } } },
      });
    if (followUp === "last7days")
      andConditions.push({
        followup: {
          $elemMatch: { createdAt: { $gte: last7Start, $lte: todayEnd } },
        },
      });
    if (followUp === "month")
      andConditions.push({
        followup: {
          $elemMatch: { createdAt: { $gte: monthStart, $lte: monthEnd } },
        },
      });
    if (followUp === "visit")
      andConditions.push({
        followup: { $elemMatch: { status: "College Visit" } },
      });

    // ── RE-FOLLOWUP & RE-FOLLOWUP DONE ───────────────────────────────────────
    if (
      req.query.followupType === "reFollowup" ||
      req.query.followupType === "reFollowupDone"
    ) {
      const allLeads = await lead
        .find({ college: { $in: [colgId] }, "followup.0": { $exists: true } })
        .populate("college")
        .populate("course")
        .populate(doneByPopulate)
        .lean();

      const filtered = allLeads.filter((l) => {
        // Filter followups to this college only first
        if (isRejectedByCollege(l, colgId) || isAdmittedByCollege(l, colgId))
          return false;
        const collegeFollowups = filterFollowupsForCollege(l.followup, colgId);
        if (!collegeFollowups.length) return false;

        const sorted = [...collegeFollowups].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );

        const schedulingFollowup = [...sorted].reverse().find((f) => {
          const nextDate = parseDate(f.nextFollowUpDate);
          if (!nextDate) return false;
          const nextDay = new Date(nextDate);
          nextDay.setHours(0, 0, 0, 0);
          return nextDay.getTime() === todayStart.getTime();
        });

        if (!schedulingFollowup) return false;

        const schedulingTime = new Date(schedulingFollowup.createdAt);
        const hasDoneFollowupToday = sorted.some((f) => {
          const createdAt = new Date(f.createdAt);
          return (
            createdAt >= todayStart &&
            createdAt <= todayEnd &&
            createdAt > schedulingTime
          );
        });

        return req.query.followupType === "reFollowup"
          ? !hasDoneFollowupToday
          : hasDoneFollowupToday;
      });

      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const totalRecords = filtered.length;
      const paginated = filtered.slice(skip, skip + limit).map((l) => ({
        ...l,
        followup: filterFollowupsForCollege(l.followup, colgId),
      }));

      return res.status(200).json({
        data: paginated,
        pagination: {
          totalRecords,
          totalPages: Math.ceil(totalRecords / limit),
          currentPage: page,
          limit,
        },
      });
    }

    // ── Multi followup status (college) ──────────────────────────────────
    // if (req.query.followupStatuses && followUp !== "delay") {
    //   const statuses = req.query.followupStatuses
    //     .split(",")
    //     .map((s) => s.trim())
    //     .filter(Boolean);
    //   andConditions.push({
    //     $expr: {
    //       $in: [
    //         {
    //           $arrayElemAt: [
    //             {
    //               $map: {
    //                 input: {
    //                   $slice: [
    //                     {
    //                       $sortArray: {
    //                         input: "$followup",
    //                         sortBy: { createdAt: 1 },
    //                       },
    //                     },
    //                     -1,
    //                   ],
    //                 },
    //                 as: "f",
    //                 in: "$$f.status",
    //               },
    //             },
    //             0,
    //           ],
    //         },
    //         statuses, // ✅ array of selected statuses
    //       ],
    //     },
    //   });
    // }

    // ── Interested ────────────────────────────────────────────────────────────
    if (req.query.interested === "true") {
      const allLeads = await lead
        .find({ college: { $in: [colgId] }, "followup.0": { $exists: true } })
        .populate("college")
        .populate("course")
        .populate(doneByPopulate)
        .lean();

      const filtered = allLeads.filter((l) => {
        if (isRejectedByCollege(l, colgId)) return false; // ← add this
        const collegeFollowups = filterFollowupsForCollege(l.followup, colgId);
        // ... rest unchanged
        if (!collegeFollowups.length) return false;

        const sorted = [...collegeFollowups].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );
        const last = sorted[sorted.length - 1];
        return last?.status === "Interested";
      });

      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const totalRecords = filtered.length;
      const paginated = filtered.slice(skip, skip + limit).map((l) => ({
        ...l,
        followup: filterFollowupsForCollege(l.followup, colgId),
      }));

      return res.status(200).json({
        data: paginated,
        pagination: {
          totalRecords,
          totalPages: Math.ceil(totalRecords / limit),
          currentPage: page,
          limit,
        },
      });
    }

    // ── Final query ───────────────────────────────────────────────────────────
    const finalQuery =
      andConditions.length > 0
        ? { ...baseQuery, $and: andConditions }
        : baseQuery;

    // ── Delay filter ──────────────────────────────────────────────────────────
    if (followUp === "delay") {
      const allLeads = await lead
        .find({ college: { $in: [colgId] }, "followup.0": { $exists: true } })
        .populate("college")
        .populate("course")
        .populate(doneByPopulate)
        .lean();

      const filtered = allLeads.filter((l) => {
        if (isRejectedByCollege(l, colgId) || isAdmittedByCollege(l, colgId))
          return false;

        const collegeFollowups = filterFollowupsForCollege(l.followup, colgId);
        if (!collegeFollowups.length) return false;

        const sorted = [...collegeFollowups].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );
        const last = sorted[sorted.length - 1];

        if (!last?.nextFollowUpDate) return false;
        const nextDate = parseDate(last.nextFollowUpDate);
        if (!nextDate) return false;

        const nextDay = new Date(nextDate);
        nextDay.setHours(0, 0, 0, 0);
        const isOverdue = nextDay < todayStart;

        const isIgnored = ignoredDelayStatuses.includes(last.status);
        if (!isOverdue || isIgnored) return false;

        // ── Exact day filter ──────────────────────────────────────────────────
        if (req.query.delayDay) {
          const targetDay = parseInt(req.query.delayDay);
          if (!isNaN(targetDay)) {
            const nextDay = new Date(nextDate);
            nextDay.setHours(0, 0, 0, 0);
            const diffDays = Math.round(
              (todayStart - nextDay) / (1000 * 60 * 60 * 24),
            );
            if (diffDays !== targetDay) return false;
          }
        }

        // Replace the single followupStatus check inside delay's .filter():
        if (req.query.followupStatuses) {
          const statuses = req.query.followupStatuses
            .split(",")
            .map((s) => s.trim());
          if (!statuses.includes(last.status)) return false; // ✅ use last directly
        } else if (
          req.query.followupStatus &&
          last.status !== req.query.followupStatus
        ) {
          return false;
        }
        return true;
      });

      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const totalRecords = filtered.length;
      const paginated = filtered.slice(skip, skip + limit).map((l) => ({
        ...l,
        followup: filterFollowupsForCollege(l.followup, colgId),
      }));

      return res.status(200).json({
        data: paginated,
        pagination: {
          totalRecords,
          totalPages: Math.ceil(totalRecords / limit),
          currentPage: page,
          limit,
        },
      });
    }

    // ── Normal flow ───────────────────────────────────────────────────────────
    const allMatchingLeads = await lead
      .find(finalQuery)
      .populate("college")
      .populate("course")
      .populate(doneByPopulate)
      .sort({ createdAt: -1 })
      .lean();

    // Post-filter: filter followups per college, then for date-based filters
    // remove leads that have NO visible followups for this college
    let processedLeads = allMatchingLeads.map((l) => ({
      ...l,
      followup: filterFollowupsForCollege(l.followup, colgId),
    }));

    // ── Post-filter: followupStatuses on college-isolated followups ───────
    if (req.query.followupStatuses && followUp !== "delay") {
      const statuses = req.query.followupStatuses
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      processedLeads = processedLeads.filter((l) => {
        if (isRejectedByCollege(l, colgId)) return false; // ← add this
        const sorted = [...l.followup].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );
        const last = sorted[sorted.length - 1];
        return last && statuses.includes(last.status);
      });
    }

    // For followup date filters, remove leads whose college-filtered followups
    // don't actually fall in the requested range
    if (followUp === "today") {
      processedLeads = processedLeads.filter((l) =>
        l.followup.some((f) => {
          const d = new Date(f.createdAt);
          return d >= todayStart && d <= todayEnd;
        }),
      );
    }
    if (followUp === "yesterday") {
      processedLeads = processedLeads.filter((l) =>
        l.followup.some((f) => {
          const d = new Date(f.createdAt);
          return d >= yStart && d <= yEnd;
        }),
      );
    }
    if (followUp === "last7days") {
      processedLeads = processedLeads.filter((l) =>
        l.followup.some((f) => {
          const d = new Date(f.createdAt);
          return d >= last7Start && d <= todayEnd;
        }),
      );
    }
    if (followUp === "month") {
      processedLeads = processedLeads.filter((l) =>
        l.followup.some((f) => {
          const d = new Date(f.createdAt);
          return d >= monthStart && d <= monthEnd;
        }),
      );
    }

    if (followUp === "visit") {
      processedLeads = processedLeads.filter(
        (l) =>
          !isRejectedByCollege(l, colgId) && // ← add this
          l.followup.some((f) => f.status === "College Visit"),
      );
    }

    // ⚠️ Fresh filter — must run AFTER college isolation so leads with
    // other-college followups (but none for THIS college) are treated as fresh
    if (req.query.fresh === "true") {
      processedLeads = processedLeads.filter((l) => {
        const nonAdminFollowups = l.followup.filter(
          (f) => f.doneBy && f.doneBy._id, // admin followups have empty/null doneBy
        );
        return (
          nonAdminFollowups.length === 0 &&
          !isAdmittedByCollege(l, colgId) &&
          !isRejectedByCollege(l, colgId)
        );
      });
    }

    // Paginate after post-filtering (since we fetched all and filtered in JS)
    const totalRecords = processedLeads.length;
    const paginated = processedLeads.slice(skip, skip + limit);

    return res.status(200).json({
      data: paginated,
      pagination: {
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit),
        currentPage: page,
        limit,
      },
    });
  } catch (error) {
    console.error("Get Leads By College Error:", error);
    return res
      .status(500)
      .json({ message: "Failed to fetch leads", error: error.message });
  }
};

export const getLeadFiltersByCollege = async (req, res) => {
  try {
    const { colgId } = req.params;

    if (!colgId) {
      return res.status(400).json({ message: "College ID is required" });
    }

    const baseMatch = {
      college: { $in: [new mongoose.Types.ObjectId(colgId)] },
    };

    const filters = await lead.aggregate([
      { $match: baseMatch },
      {
        $group: {
          _id: null,
          countries: { $addToSet: "$country" },
          states: { $addToSet: "$state" },
          cities: { $addToSet: "$city" },
          sources: { $addToSet: "$sourceType" },
          leadTypes: { $addToSet: "$leadType" },
        },
      },
    ]);

    const courses = await lead.aggregate([
      { $match: baseMatch },
      {
        $lookup: {
          from: "courses",
          localField: "course",
          foreignField: "_id",
          as: "courseData",
        },
      },
      { $unwind: "$courseData" },
      {
        $group: {
          _id: "$courseData._id",
          name: { $first: "$courseData.shortCourseName" },
        },
      },
    ]);

    res.json({
      ...(filters[0] || {}),
      courses,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
// GET LEAD COUNTS BY COLLEGE ID =============================================================================

export const getLeadCountsByCollegeId = async (req, res) => {
  try {
    const { colgId } = req.params;
    if (!colgId)
      return res.status(400).json({ message: "College ID is required" });

    const now = new Date();

    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    const yesterdayStart = new Date(todayStart);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);
    const yesterdayEnd = new Date(todayEnd);
    yesterdayEnd.setDate(yesterdayEnd.getDate() - 1);

    const last7DaysStart = new Date(todayStart);
    last7DaysStart.setDate(last7DaysStart.getDate() - 7);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    monthStart.setHours(0, 0, 0, 0);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    const ignoredDelayStatuses = [
      // "Call Back Tomorrow",
      "Not Interested",
      "Wrong Information",
      "Sent Payment Link",
    ];

    const parseDate = (str) => {
      if (!str || str === "null" || str === "") return null;
      const d = new Date(str);
      return isNaN(d.getTime()) ? null : d;
    };

    // Fetch all leads for this college WITH doneBy.college populated
    const leads = await lead
      .find({ college: { $in: [colgId] } })
      .populate({ path: "followup.doneBy", model: "Staff", select: "college" })
      .lean();

    const todayLeads = await lead.countDocuments({
      college: { $in: [colgId] },
      createdAt: { $gte: todayStart, $lte: todayEnd },
    });

    const rejected = await lead.countDocuments({
      college: { $in: [colgId] },
      $or: [
        { rejectedBy: new mongoose.Types.ObjectId(colgId) },
        { rejectedBy: { $exists: false }, isRejected: true },
        { rejectedBy: { $size: 0 }, isRejected: true },
      ],
    });

    let todayFollowUp = 0;
    let yesterdayFollowUp = 0;
    let last7DaysFollowUp = 0;
    let monthFollowUp = 0;
    let delayedFollowUp = 0;
    let totalVisits = 0;
    let admitted = 0;
    let hot = 0,
      cold = 0,
      fresh = 0;
    let reFollowup = 0,
      reFollowupDone = 0,
      freshFollowup = 0,
      interested = 0;

    let delayCounts = {};

    leads.forEach((l) => {
      if (isAdmittedByCollege(l, colgId)) admitted++;

      const collegeFollowups = filterFollowupsForCollege(
        l.followup || [],
        colgId,
      );

      // if (collegeFollowups.length === 0) {
      //   if (!isAdmittedByCollege(l, colgId) && !isRejectedByCollege(l, colgId))
      //     fresh++;
      //   return;
      // }

      const nonAdminCollegeFollowups = collegeFollowups.filter(
        (f) => f.doneBy && f.doneBy._id,
      );

      if (nonAdminCollegeFollowups.length === 0) {
        if (!isAdmittedByCollege(l, colgId) && !isRejectedByCollege(l, colgId))
          fresh++;
        if (collegeFollowups.length === 0) return; // ← only skip followup counts if truly no followups
      }

      // Lead type counts (only for leads with college-visible followups)
      const type = (l.leadType || "").toLowerCase();
      if (type === "hot") hot++;
      if (type === "cold") cold++;

      const sorted = [...collegeFollowups].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      );
      const last = sorted[sorted.length - 1];

      // ── Today followup ────────────────────────────────────────────────────
      if (
        sorted.some((f) => {
          const d = new Date(f.createdAt);
          return d >= todayStart && d <= todayEnd;
        })
      )
        todayFollowUp++;

      // ── Yesterday ─────────────────────────────────────────────────────────
      if (
        sorted.some((f) => {
          const d = new Date(f.createdAt);
          return d >= yesterdayStart && d <= yesterdayEnd;
        })
      )
        yesterdayFollowUp++;

      // ── Last 7 days ───────────────────────────────────────────────────────
      if (
        sorted.some((f) => {
          const d = new Date(f.createdAt);
          return d >= last7DaysStart && d <= todayEnd;
        })
      )
        last7DaysFollowUp++;

      // ── Month ─────────────────────────────────────────────────────────────
      if (last?.createdAt) {
        const d = new Date(last.createdAt);
        if (d >= monthStart && d <= monthEnd) monthFollowUp++;
      }

      // ── College visit ─────────────────────────────────────────────────────

      if (
        sorted.some((f) => f.status === "College Visit") &&
        !isRejectedByCollege(l, colgId)
      )
        totalVisits++;

      // ── Re-followup & re-followup done ────────────────────────────────────
      if (!isRejectedByCollege(l, colgId) && !isAdmittedByCollege(l, colgId)) {
        const schedulingFollowup = [...sorted].reverse().find((f) => {
          const nextDate = parseDate(f.nextFollowUpDate);
          if (!nextDate) return false;
          const nextDay = new Date(nextDate);
          nextDay.setHours(0, 0, 0, 0);
          return nextDay.getTime() === todayStart.getTime();
        });

        if (schedulingFollowup) {
          const schedulingTime = new Date(schedulingFollowup.createdAt);
          const hasDoneFollowupToday = sorted.some((f) => {
            const createdAt = new Date(f.createdAt);
            return (
              createdAt >= todayStart &&
              createdAt <= todayEnd &&
              createdAt > schedulingTime
            );
          });
          if (hasDoneFollowupToday) reFollowupDone++;
          else reFollowup++;
        }
      }
      // ── Delay ─────────────────────────────────────────────────────────────

      if (last?.nextFollowUpDate) {
        const nextDate = parseDate(last.nextFollowUpDate);
        if (nextDate) {
          const nextDay = new Date(nextDate);
          nextDay.setHours(0, 0, 0, 0);
          if (
            nextDay < todayStart &&
            !ignoredDelayStatuses.includes(last.status) &&
            !isRejectedByCollege(l, colgId) &&
            !isAdmittedByCollege(l, colgId)
          ) {
            delayedFollowUp++;
            const diffDays = Math.round(
              (todayStart - nextDay) / (1000 * 60 * 60 * 24),
            );
            if (diffDays >= 1 && diffDays <= 29) {
              delayCounts[diffDays] = (delayCounts[diffDays] || 0) + 1;
            }
          }
        }
      }

      // ── Interested ────────────────────────────────────────────────────────
      if (last?.status === "Interested" && !isRejectedByCollege(l, colgId)) {
        interested++;
      }
    });

    return res.status(200).json({
      totalLeads: leads.length,
      todayLeads,
      todayFollowUp,
      yesterdayFollowUp,
      last7DaysFollowUp,
      monthFollowUp,
      delayedFollowUp,
      admitted,
      rejected,
      totalVisits,
      hot,
      cold,
      fresh,
      freshFollowup,
      reFollowup,
      reFollowupDone,
      interested,
      delayCounts,
    });
  } catch (error) {
    console.error("College Lead Count Error:", error);
    return res.status(500).json({
      message: "Failed to fetch college lead counts",
      error: error.message,
    });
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

// controllers/leadController.js =============================================================================

export const rejectLead = async (req, res) => {
  try {
    const { id } = req.params;
    const { colgId } = req.body; // college admin sends their college ID

    const leadData = await Lead.findById(id);
    if (!leadData) return res.status(404).json({ message: "Lead not found" });

    if (colgId) {
      // ── College staff: isolate rejection to this college only ──────────────
      await Lead.updateOne(
        { _id: id },
        { $addToSet: { rejectedBy: colgId } }, // addToSet prevents duplicates
      );
    } else {
      // ── Superadmin: update global field as before ──────────────────────────
      leadData.isRejected = true;
      leadData.isAdmitted = false;
      await leadData.save();
    }

    res.json({ success: true, message: "Lead rejected successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const admitLead = async (req, res) => {
  try {
    const { id } = req.params;
    const { colgId } = req.body; // college admin sends their college ID

    const leadData = await Lead.findById(id);
    if (!leadData) return res.status(404).json({ message: "Lead not found" });

    if (colgId) {
      // ── College staff: isolate admission to this college only ──────────────
      await Lead.updateOne({ _id: id }, { $addToSet: { admittedBy: colgId } });
    } else {
      // ── Superadmin: update global field as before ──────────────────────────
      leadData.isAdmitted = true;
      leadData.isRejected = false;
      leadData.admissionDate = new Date();
      await leadData.save();
    }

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

export const updateLeadStage = async (req, res) => {
  try {
    const { _id } = req.params;
    const { leadStage, colgId } = req.body; // college admin sends their college ID

    if (colgId) {
      // ── College staff: upsert stage into leadStageBy array ─────────────────
      const leadData = await Lead.findById(_id);
      if (!leadData)
        return res
          .status(404)
          .json({ success: false, message: "Lead not found" });

      const exists = leadData.leadStageBy?.some(
        (s) => s.college.toString() === colgId.toString(),
      );

      if (exists) {
        await Lead.updateOne(
          { _id, "leadStageBy.college": colgId },
          { $set: { "leadStageBy.$.stage": leadStage } },
        );
      } else {
        await Lead.updateOne(
          { _id },
          { $push: { leadStageBy: { college: colgId, stage: leadStage } } },
        );
      }
    } else {
      // ── Superadmin: update global leadStage as before ──────────────────────
      await Lead.findByIdAndUpdate(_id, { leadStage }, { new: true });
    }

    const updatedLead = await Lead.findById(_id);
    res.json({ success: true, data: updatedLead });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const sendBrochureTrack = async (req, res) => {
  try {
    const { leadId, mode } = req.body;

    const userId = req.user?._id || null;
    const collegeId = req.user?.college || null; // null = superadmin

    const lead = await Lead.findById(leadId);

    if (!lead) {
      return res.status(404).json({ message: "Lead not found" });
    }

    // ✅ push tracking
    lead.brochureSent.push({
      sentBy: userId,
      college: collegeId,
      mode,
    });

    await lead.save();

    res.json({ success: true, message: "Brochure tracked" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error tracking brochure" });
  }
};
