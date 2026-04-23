import loginlog from "../models/Attendance-schema.js";
import lead from "../models/lead.js";
import staffSchema from "../models/staff-schema.js";

// 🎯 When user logs in

export const recordLogin = async (userId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0); // beginning of the day

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // 🔍 Check if the user already logged in today
  const existingLog = await loginlog.findOne({
    user: userId,
    loginTime: {
      $gte: today, // loginTime >= today 00:00
      $lt: tomorrow, // loginTime < tomorrow 00:00
    },
  });

  if (existingLog) {
    // 👌 Already logged in today → return existing log
    return existingLog;
  }

  // 🆕 Create new log for new day
  const newLog = await loginlog.create({
    user: userId,
    loginTime: new Date(),
    logoutTime: null,
  });

  return newLog;
};

export const getloginlogs = async (req, res) => {
  try {
    const { _id } = req.params;
    const recorduser = await loginlog.find({ _id });

    res.status(200).json(recorduser);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

export const recordLogout = async (userId) => {
  const log = await loginlog
    .findOne({
      user: userId,
      logoutTime: null,
    })
    .sort({ loginTime: -1 });

  if (!log) return null;

  log.logoutTime = new Date();
  await log.save();

  return log;
};

export const getAttendanceLogs = async (req, res) => {
  try {
    const { date } = req.query;

    // Build date range — start and end of the requested day
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    // 1️⃣ Get all active staff
    const allStaff = await staffSchema
      .find({ isDeleted: false })
      .select("name email role staffType profilePhoto college")
      .populate("college", "name");

    // 2️⃣ Get all login logs for that day
    const logs = await loginlog.find({
      loginTime: { $gte: targetDate, $lt: nextDay },
    });

    // 3️⃣ Map logs to staff
    const logsMap = {};
    logs.forEach((log) => {
      logsMap[log.user.toString()] = log;
    });

    // After building the logs, add this before building attendance array:

    // 6️⃣ Get today's followups grouped by doneBy
    const todayFollowups = await lead
      .find({
        "followup.createdAt": { $gte: targetDate, $lt: nextDay },
      })
      .select("name mobileNo leadType followup");

    // Build a map: staffId -> [{ leadName, mobile, leadType, followupEntry }]
    const followupMap = {};

    todayFollowups.forEach((lead) => {
      lead.followup.forEach((f) => {
        if (!f.doneBy) return;
        const createdAt = new Date(f.createdAt);
        if (createdAt < targetDate || createdAt >= nextDay) return; // only today's

        const key = f.doneBy.toString();
        if (!followupMap[key]) followupMap[key] = [];
        followupMap[key].push({
          leadId: lead._id,
          leadName: lead.name,
          mobile: lead.mobileNo,
          leadType: lead.leadType,
          status: f.status,
          remarks: f.remarks,
          nextFollowUpDate: f.nextFollowUpDate,
          nextFollowUpTime: f.nextFollowUpTime,
          createdAt: f.createdAt,
        });
      });
    });

    // 4️⃣ Build attendance rows — attach followups to each staff
    const attendance = allStaff.map((staff) => {
      const log = logsMap[staff._id.toString()];
      const staffFollowups = followupMap[staff._id.toString()] || [];

      // ✅ Working hours calculation
      let workingHrs = null;
      if (log?.loginTime && log?.logoutTime) {
        const diffMs = new Date(log.logoutTime) - new Date(log.loginTime);
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        workingHrs = diffHrs >= 12 ? "N/A" : `${diffHrs}h ${diffMins}m`;
      }

      // ✅ Status calculation
      let status = "Absent";
      let isLate = false;
      if (log?.loginTime) {
        const loginHour = new Date(log.loginTime).getHours();
        const loginMin = new Date(log.loginTime).getMinutes();
        isLate = loginHour > 10 || (loginHour === 10 && loginMin > 30);
        status = isLate ? "Late" : "On Time";
      }

      return {
        staffId: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        staffType: staff.staffType,
        profilePhoto: staff.profilePhoto,
        college: staff.college?.name || null,
        loginTime: log?.loginTime || null,
        logoutTime: log?.logoutTime || null,
        workingHrs,
        status,
        isPresent: !!log,
        followupsToday: staffFollowups,
        followupCount: staffFollowups.length,
      };
    });

    // 4️⃣ Build response — every staff gets a row (present or absent)

    // 5️⃣ Summary stats
    const present = attendance.filter((a) => a.isPresent).length;
    const absent = attendance.filter((a) => !a.isPresent).length;
    const onTime = attendance.filter((a) => a.status === "On Time").length;
    const late = attendance.filter((a) => a.status === "Late").length;

    return res.status(200).json({
      date: targetDate.toLocaleDateString("en-CA"),
      summary: { total: allStaff.length, present, absent, onTime, late },
      attendance,
    });
  } catch (err) {
    console.error("Attendance fetch error:", err);
    return res.status(500).json({ message: err.message });
  }
};

/* ================================================
   GET SINGLE STAFF ATTENDANCE HISTORY
   GET /admin/attendance/:staffId?month=2025-04
================================================ */
export const getStaffAttendanceHistory = async (req, res) => {
  try {
    const { staffId } = req.params;
    const { month } = req.query; // format: "2025-04"

    let startDate, endDate;

    if (month) {
      const [year, mon] = month.split("-").map(Number);
      startDate = new Date(year, mon - 1, 1);
      endDate = new Date(year, mon, 1);
    } else {
      // Default: current month
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    }

    const logs = await loginlog
      .find({
        user: staffId,
        loginTime: { $gte: startDate, $lt: endDate },
      })
      .sort({ loginTime: -1 });

    const formatted = logs.map((log) => {
      let workingHrs = null;
      if (log.loginTime && log.logoutTime) {
        const diffMs = new Date(log.logoutTime) - new Date(log.loginTime);
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        workingHrs = diffHrs >= 12 ? "N/A" : `${diffHrs}h ${diffMins}m`;
      }

      return {
        date: new Date(log.loginTime).toISOString().split("T")[0],
        loginTime: log.loginTime,
        logoutTime: log.logoutTime,
        workingHrs,
      };
    });

    return res.status(200).json({ staffId, logs: formatted });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/* ================================================
   GET STAFF MONTHLY ATTENDANCE (calendar view)
   GET /admin/staff/:staffId/attendance?month=4&year=2026
   Returns: { records: { "2026-04-15": { status, loginTime, logoutTime, workingHrs, lateReason } } }
================================================ */

export const getStaffMonthlyAttendance = async (req, res) => {
  try {
    const { staffId } = req.params;
    const { month, year } = req.query;

    const mon = parseInt(month) || new Date().getMonth() + 1;
    const yr = parseInt(year) || new Date().getFullYear();

    const startDate = new Date(yr, mon - 1, 1);
    const endDate = new Date(yr, mon, 1);

    const logs = await loginlog.find({
      user: staffId,
      loginTime: { $gte: startDate, $lt: endDate },
    });

    const records = {};

    logs.forEach((log) => {
      const dateKey = new Date(log.loginTime).toISOString().split("T")[0]; // "YYYY-MM-DD"

      let workingHrs = null;
      if (log.loginTime && log.logoutTime) {
        const diffMs = new Date(log.logoutTime) - new Date(log.loginTime);
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        workingHrs = diffHrs >= 12 ? "N/A" : `${diffHrs}h ${diffMins}m`;
      }

      const loginHour = new Date(log.loginTime).getHours();
      const loginMin = new Date(log.loginTime).getMinutes();
      const isLate = loginHour > 10 || (loginHour === 10 && loginMin > 30);

      records[dateKey] = {
        status: isLate ? "Late" : "On Time",
        loginTime: log.loginTime,
        logoutTime: log.logoutTime || null,
        workingHrs,
        lateReason: isLate ? "After 10:30 AM" : null,
      };
    });

    return res.status(200).json({ staffId, records });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/* ================================================
   GET STAFF ATTENDANCE SUMMARY
   GET /admin/staff/:staffId/attendance-summary
   Returns: { thisMonthLate, thisMonthPresent, totalLate, totalPresent }
================================================ */
export const getStaffAttendanceSummary = async (req, res) => {
  try {
    const { staffId } = req.params;

    const now = new Date();

    // This month range
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    // All time
    const allLogs = await loginlog
      .find({ user: staffId })
      .sort({ loginTime: 1 });

    const thisMonthLogs = allLogs.filter((log) => {
      const t = new Date(log.loginTime);
      return t >= thisMonthStart && t < thisMonthEnd;
    });

    const countLate = (logs) =>
      logs.filter((log) => {
        const h = new Date(log.loginTime).getHours();
        const m = new Date(log.loginTime).getMinutes();
        return h > 10 || (h === 10 && m > 30);
      }).length;

    return res.status(200).json({
      thisMonthLate: countLate(thisMonthLogs),
      thisMonthPresent: thisMonthLogs.length,
      totalLate: countLate(allLogs),
      totalPresent: allLogs.length,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};


