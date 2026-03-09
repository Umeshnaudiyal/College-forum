import Lead from "../models/lead.js";
import Staff from "../models/staff-schema.js";
import {
  generateSuperAdminTemplate,
  generateCollegeAdminTemplate,
  generateCounsellorTemplate,
} from "../utils/leadreportJob.js";
import { sendLeadEmail } from "./emailservice.js";

export const sendDailyLeadReport = async () => {
  try {
    // ============================
    // 🕒 DATE RANGE (8AM → 8AM)
    // ============================
    const today8AM = new Date();
    today8AM.setHours(15, 0, 0, 0);

    const yesterday8AM = new Date(today8AM);
    yesterday8AM.setDate(today8AM.getDate() - 1);

    // ============================
    // 👥 STAFF
    // ============================
    const staffList = await Staff.find({
      isActive: true,
      isDeleted: false,
    }).populate("college", "collegeName");

    // ============================
    // 📅 FOLLOWUPS (DONE BY STAFF 🔥)
    // ============================
    const leadsWithFollowups = await Lead.find({
      followup: { $exists: true, $ne: [] },
    })
      .populate("followup.doneBy", "name")
      .populate("college", "collegeName");

    const staffFollowupMap = {};

    leadsWithFollowups.forEach((lead) => {
      lead.followup.forEach((f) => {
        const date = new Date(f.createdAt);

        if (date < yesterday8AM || date > today8AM) return;

        // ✅ if doneBy exists → count normally
        if (f.doneBy) {
          const staffId = f.doneBy._id.toString();
          staffFollowupMap[staffId] = (staffFollowupMap[staffId] || 0) + 1;
        }

        // 🔥 OPTIONAL: fallback to admin
        else {
          const collegeId = lead.college?.[0]?._id.toString();

          const admin = staffList.find(
            (s) =>
              s.college?._id.toString() === collegeId &&
              s.role.toLowerCase().includes("admin"),
          );

          if (admin) {
            const adminId = admin._id.toString();
            staffFollowupMap[adminId] = (staffFollowupMap[adminId] || 0) + 1;
          }
        }
      });
    });

    // ============================
    // 🎓 ADMISSIONS
    // ============================
    const admissionsLeads = await Lead.find({
      isAdmitted: true,
      admissionDate: { $gte: yesterday8AM, $lt: today8AM },
    }).populate("college", "collegeName");

    // ============================
    // ❌ REJECTIONS
    // ============================
    const rejectedLeads = await Lead.find({
      isRejected: true,
      updatedAt: { $gte: yesterday8AM, $lt: today8AM },
    }).populate("college", "collegeName");

    // ============================
    // 🧠 STAFF SUMMARY (SUPER ADMIN)
    // ============================
    const staffSummary = {};

    staffList.forEach((staff) => {
      const staffId = staff._id.toString();

      staffSummary[staffId] = {
        staffName: staff.name,
        collegeName: staff.college?.collegeName || "-",
        followups: staffFollowupMap[staffId] || 0,
        admissions: 0,
        rejections: 0,
      };
    });

    // Admissions count
    admissionsLeads.forEach((lead) => {
      const cid = lead.college?.[0]?._id?.toString();

      Object.values(staffSummary).forEach((s) => {
        if (s.collegeName === lead.college?.[0]?.collegeName) {
          s.admissions++;
        }
      });
    });

    // Rejections count
    rejectedLeads.forEach((lead) => {
      Object.values(staffSummary).forEach((s) => {
        if (s.collegeName === lead.college?.[0]?.collegeName) {
          s.rejections++;
        }
      });
    });

    // ============================
    // 📧 SUPER ADMIN EMAIL
    // ============================
    await sendLeadEmail({
      to: "umeshnauriyal0007@gmail.com",
      subject: "📊 Daily Staff Report",
      html: generateSuperAdminTemplate(staffSummary),
    });

    // ============================
    // 📧 STAFF EMAILS
    // ============================
    for (const staff of staffList) {
      if (!staff.email) continue;

      const role = staff.role.toLowerCase();
      const cid = staff.college?._id?.toString();

      // 👉 ALL STAFF OF SAME COLLEGE
      const collegeStaff = staffList.filter(
        (s) => s.college?._id.toString() === cid,
      );

      // 👉 ROWS FOR ADMIN TABLE
      const rows = collegeStaff.map((s) => {
        const sid = s._id.toString();

        return {
          name: s.name,
          role: s.role,
          followups: staffFollowupMap[sid] || 0,
          admissions: admissionsLeads.filter(
            (l) => l.college?.[0]?._id?.toString() === cid,
          ).length,
          rejections: rejectedLeads.filter(
            (l) => l.college?.[0]?._id?.toString() === cid,
          ).length,
        };
      });

      try {
        // ============================
        // 🧑‍💼 ADMIN EMAIL
        // ============================
        if (role.includes("admin")) {
          await sendLeadEmail({
            to: staff.email,
            subject: `📊 ${staff.college?.collegeName} Report`,
            html: generateCollegeAdminTemplate(
              rows,
              staff.name,
              staff.college?.collegeName,
            ),
          });
        }

        // ============================
        // 🧑‍🏫 COUNSELLOR EMAIL
        // ============================
        else {
          const myFollowups = staffFollowupMap[staff._id.toString()] || 0;

          await sendLeadEmail({
            to: staff.email,
            subject: "📅 Follow-up Reminder",
            html: generateCounsellorTemplate(staff.name, myFollowups),
          });
        }

        console.log("✅ Sent to:", staff.email);
      } catch (err) {
        console.log("❌ Failed:", staff.email, err.message);
      }
    }

    console.log("✅ All Emails Sent Successfully");
  } catch (error) {
    console.error("❌ Cron Error:", error);
  }
};
