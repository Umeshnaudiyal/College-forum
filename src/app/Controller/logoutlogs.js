import mongoose from "mongoose";
import lead from "../models/lead.js";
import LogoutLog from "../models/logout-logs.js";
import loginlog from "../models/Attendance-schema.js";

const parseDate = (str) => {
  if (!str || str === "null" || str === "") return null;
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
};

/**
 * Mirrors filterFollowupsForCollege() used in getLeadCountsByCollegeId.
 * Only keeps followups whose doneBy.college matches colgId.
 * Requires leads to be fetched with populate({ path: "followup.doneBy", select: "college" })
 */
const filterFollowupsForCollege = (followups, colgId) => {
  return followups.filter((f) => {
    if (!f.doneBy) return false;
    const staffCollegeId = f.doneBy?.college?.toString?.();
    return staffCollegeId === colgId.toString();
  });
};

const isAdmittedByCollege = (l, cId) => {
  if (l.admittedBy?.length) {
    return l.admittedBy.some((id) => id?.toString() === cId.toString());
  }
  return l.isAdmitted ?? false;
};

const isRejectedByCollege = (l, cId) => {
  if (l.rejectedBy?.length) {
    return l.rejectedBy.some((id) => id?.toString() === cId.toString());
  }
  return l.isRejected ?? false;
};

// ─────────────────────────────────────────────────────────────────────────────
export const getLogoutStats = async (req, res) => {
  try {
    const { staffId } = req.params;
    const { collegeId } = req.query;

    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    // ── COLLEGE ADMIN MODE ────────────────────────────────────────────────────
    // Exactly mirrors getLeadCountsByCollegeId
    if (collegeId) {
      const leads = await lead
        .find({ college: { $in: [new mongoose.Types.ObjectId(collegeId)] } })
        .populate({
          path: "followup.doneBy",
          model: "Staff",
          select: "college",
        })
        .lean();

      let reFollowup = 0;
      let reFollowupDone = 0;
      let freshLeads = 0;
      let totalFollowupsToday = 0;

      console.log("Sample lead followups:", leads[0]?.followup?.slice(0, 2));
      console.log(
        "Filtered for college:",
        filterFollowupsForCollege(leads[0]?.followup || [], collegeId),
      );

      leads.forEach((l) => {
        const collegeFollowups = filterFollowupsForCollege(
          l.followup || [],
          collegeId,
        );

        // Fresh: no college-visible followup, not admitted/rejected, > 24h old
        if (collegeFollowups.length === 0) {
          if (
            !isAdmittedByCollege(l, collegeId) &&
            !isRejectedByCollege(l, collegeId)
          ) {
            const ageMs = Date.now() - new Date(l.createdAt).getTime();
            if (ageMs > 24 * 60 * 60 * 1000) freshLeads++;
          }
          return;
        }

        const sorted = [...collegeFollowups].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );

        // Total followups done today by this college's staff
        sorted.forEach((f) => {
          const d = new Date(f.createdAt);
          if (d >= todayStart && d <= todayEnd) totalFollowupsToday++;
        });

        // ── Re-followup & re-followup done ──────────────────────────────────────
        const schedulingFollowup = [...sorted].reverse().find((f) => {
          const nextDate = parseDate(f.nextFollowUpDate);
          if (!nextDate) return false;
          const nextDay = new Date(nextDate);
          nextDay.setHours(0, 0, 0, 0);
          return nextDay.getTime() === todayStart.getTime(); // back to ===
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
      });

      return res.status(200).json({
        reFollowup,
        reFollowupDone,
        freshLeads,
        totalFollowupsToday,
        hasPending: reFollowup > 0 || freshLeads > 0,
      });
    }

    // ── SUPER ADMIN MODE ──────────────────────────────────────────────────────
    // Exactly mirrors getLeadCounts
    const leads = await lead.find({}).lean();

    let reFollowup = 0;
    let reFollowupDone = 0;
    let freshLeads = 0;
    let totalFollowupsToday = 0;

    leads.forEach((l) => {
      // Fresh: no followups, not admitted, not rejected
      if (!l.followup?.length) {
        if (!l.isAdmitted && !l.isRejected) freshLeads++;
        return;
      }

      const sorted = [...l.followup].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      );

      // Total followups done today
      sorted.forEach((f) => {
        const d = new Date(f.createdAt);
        if (d >= todayStart && d <= todayEnd) totalFollowupsToday++;
      });

      const schedulingFollowup = sorted.findLast((f) => {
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
    });
    return res.status(200).json({
      reFollowup,
      reFollowupDone,
      freshLeads,
      totalFollowupsToday,
      hasPending: reFollowup > 0 || freshLeads > 0,
    });
  } catch (err) {
    console.error("getLogoutStats error:", err);
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /backend-auth/save-logout-log
// ─────────────────────────────────────────────────────────────────────────────

export const saveLogoutLog = async (req, res) => {
  try {
    const { staffId, collegeId, forceLogout, logoutReason, pendingStats } =
      req.body;

    // ── Get latest login time from loginlog ──────────────────────────────
    const lastLogin = await loginlog
      .findOne({ user: staffId })
      .sort({ loginTime: -1 });

    const loginAt = lastLogin?.loginTime || null;

    const log = new LogoutLog({
      staff: staffId,
      college: collegeId || null,
      loginAt, // ← from loginlog
      logoutAt: new Date(),
      forceLogout: forceLogout || false,
      logoutReason: forceLogout ? logoutReason || null : null,
      pendingStats: {
        reFollowup: pendingStats?.reFollowup || 0,
        reFollowupDone: pendingStats?.reFollowupDone || 0,
        freshLeads: pendingStats?.freshLeads || 0,
        totalFollowupsToday: pendingStats?.totalFollowupsToday || 0,
      },
    });

    await log.save();

    // ── Also update loginlog with logoutTime ─────────────────────────────
    if (lastLogin) {
      await loginlog.findByIdAndUpdate(lastLogin._id, {
        logoutTime: new Date(),
      });
    }

    return res.status(200).json({ message: "Logout log saved" });
  } catch (err) {
    console.error("saveLogoutLog error:", err);
    return res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /backend-auth/logout-logs?collegeId=xxx&staffId=yyy&page=1&limit=20
// ─────────────────────────────────────────────────────────────────────────────

export const getLogoutLogs = async (req, res) => {
  try {
    const { collegeId, date, forceLogout } = req.query;
    const filter = {};
    if (collegeId) filter.college = collegeId;
    if (forceLogout) filter.forceLogout = forceLogout === "true";
    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      filter.logoutAt = { $gte: start, $lte: end };
    }

    const logs = await LogoutLog.find(filter)
      .populate("staff", "name email role")
      .populate("college", "collegeName")
      .sort({ logoutAt: -1 })
      .lean();

    return res.status(200).json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
