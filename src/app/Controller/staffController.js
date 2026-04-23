import bcrypt from "bcrypt";
import staffSchema from "../models/staff-schema.js";
import College from "../models/College.js";
import Lead from "../models/lead.js";
import loginlog from "../models/Attendance-schema.js";

// ─────────────────────────────────────────────────────────────────────────────
// Helper: get start & end of a date string "YYYY-MM-DD" in UTC+5:30
// ─────────────────────────────────────────────────────────────────────────────
const dayRange = (dateStr) => {
  const start = new Date(`${dateStr}T00:00:00+05:30`);
  const end = new Date(`${dateStr}T23:59:59.999+05:30`);
  return { start, end };
};

const isAdmittedByCollege = (lead, colgId) => {
  if (lead.admittedBy && lead.admittedBy.length > 0) {
    return lead.admittedBy.some((id) => id?.toString() === colgId?.toString());
  }
  // ✅ Fallback for old data where admittedBy is empty/missing
  return lead.isAdmitted === true;
};

export const createStaff = async (req, res) => {
  try {
    const {
      name,
      staffType,
      college,
      email,
      mobile,
      dob,
      gender,
      maritalStatus,
      dateOfJoining,
      password,
      country,
      state,
      city,
      address,
    } = req.body;

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const collegedata = await College.findById(college);

    // if (!collegedata) {
    //     return res.status(404).json({ message: "college not found" });
    // }

    const user = await staffSchema.findOne({ email });

    if (user) {
      res.status(409).json({
        message: "Cannot use same email",
      });
      return null;
    }

    const staff = new staffSchema({
      profilePhoto: req.files.profilePhoto[0].path,
      name,
      role: staffType,
      college,
      email,
      mobile,
      dob,
      gender,
      maritalStatus,
      dateOfJoining,
      password: hashedPassword,
      country,
      state,
      city,
      address,
    });

    await staff.save();
    await collegedata.staff.push(staff._id);
    // college.Totalcourse = department.courses.length;
    await collegedata.save();

    res.status(201).json({
      success: true,
      message: "Staff added successfully",
      data: staff,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to add staff",
      error: error.message,
    });
  }
};

// Get all staff

export const getAllStaff = async (req, res) => {
  try {
    const staff = await staffSchema.find().populate("college");
    res.status(200).json(staff);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//Update api for staff

export const updatestaff = async (req, res) => {
  try {
    const { _id } = req.params;
    const updatedstaff = await staffSchema.findByIdAndUpdate(_id, req.body); //it returns a response that is stored iin updated user.
    if (!updatedstaff) {
      res.json({
        message: "staff not found",
      });
    }
    //but if you have updated the user successfully
    res.status(200).json({
      success: true,
      staff: updatedstaff,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// delete staff

export const deletestaff = async (req, res) => {
  try {
    const { _id } = req.params;
    const staff = await staffSchema.findByIdAndUpdate(_id, { isDeleted: true });
    res.status(200).json(staff);
  } catch (error) {
    res.status(500).json({ message: error });
    console.log(error);
  }
};

//Get staff by college Id.

export const getstaffbycollegeid = async (req, res) => {
  try {
    const { _id } = req.params;
    const staff = await staffSchema.find({ college: _id }).populate("college");
    res.status(200).json(staff);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const activateStaff = async (req, res) => {
  try {
    const { id } = req.params;

    await staffSchema.findByIdAndUpdate(id, {
      isDeleted: false,
    });

    res.status(200).json({ message: "Staff activated successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Shared helpers (identical logic used by college controller)
// ─────────────────────────────────────────────────────────────────────────────

const parseDate = (str) => {
  if (!str || str === "null" || str === "") return null;
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
};

const ignoredStatuses = [
  "Not Interested",
  "Wrong Information",
  "Sent Payment Link",
];

/**
 * Filter followups that were done BY this specific staff member
 * AND belong to that staff member's own college (mirrors filterFollowupsForCollege).
 */
const filterFollowupsForStaff = (followups, staffId, collegeId) => {
  return (followups || []).filter((f) => {
    if (!f.doneBy) return false;
    const doneBySid = (f.doneBy._id || f.doneBy).toString();
    if (doneBySid !== staffId.toString()) return false;
    // college scope guard — matches only when populated
    if (collegeId && f.doneBy.college) {
      const fCollegeId = (f.doneBy.college._id || f.doneBy.college).toString();
      if (fCollegeId !== collegeId.toString()) return false;
    }
    return true;
  });
};

/**
 * Check whether this lead is rejected/admitted in the context of this staff's college.
 * Falls back to global flags when college-scoped arrays are absent (mirrors college controller).
 */
const isIgnoredForStaff = (lead, collegeId) => {
  // admitted
  const admittedBy = lead.admittedBy;
  const isAdmitted =
    admittedBy && Array.isArray(admittedBy) && admittedBy.length
      ? admittedBy.some((id) => id?.toString() === collegeId?.toString())
      : !!lead.isAdmitted;

  // rejected
  const rejectedBy = lead.rejectedBy;
  const isRejected =
    rejectedBy && Array.isArray(rejectedBy) && rejectedBy.length
      ? rejectedBy.some((id) => id?.toString() === collegeId?.toString())
      : rejectedBy === undefined ||
          (Array.isArray(rejectedBy) && rejectedBy.length === 0)
        ? !!lead.isRejected
        : false;

  const lastFollowup = lead._lastFollowup || null;
  const lastStatus = lastFollowup?.status || "";

  return isAdmitted || isRejected || ignoredStatuses.includes(lastStatus);
};

// College controller (CORRECT)
const isRejectedByCollege = (lead, colgId) => {
  if (lead.rejectedBy && lead.rejectedBy.length > 0) {
    return lead.rejectedBy.some((id) => id?.toString() === colgId?.toString());
  }
  return lead.isRejected === true; // ← always falls back cleanly
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /staff-logs/daily?date=YYYY-MM-DD
// Summary for ALL staff on a given day
// ─────────────────────────────────────────────────────────────────────────────

export const getDailyStaffLogs = async (req, res) => {
  try {
    const dateStr = req.query.date || new Date().toISOString().slice(0, 10);
    const { start, end } = dayRange(dateStr);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // ── 1. Sessions ────────────────────────────────────────────────────────
    const sessions = await loginlog
      .find({ loginTime: { $gte: start, $lte: end } })
      .lean();

    // ── 2. Staff ───────────────────────────────────────────────────────────
    const allStaff = await staffSchema
      .find({ isDeleted: false })
      .select("name email role college")
      .populate("college", "collegeName")
      .lean();

    const staffMap = {};
    allStaff.forEach((s) => {
      const sid = s._id.toString();
      staffMap[sid] = {
        staffId: sid,
        name: s.name,
        email: s.email,
        role: s.role,
        collegeId: s.college?._id?.toString() || null,
        college: s.college?.collegeName || null,
        sessions: [],
        followupsTaken: 0,
        freshLeadsCalled: 0,
        reFollowupDone: 0,
        reFollowupPending: 0,
        delayedFollowups: 0,
        delayedLeads: [],
      };
    });

    // ── 3. Attach Sessions ─────────────────────────────────────────────────
    sessions.forEach((session) => {
      const sid = String(session.user);
      const staff = staffMap[sid];
      if (!staff) return;

      const login = new Date(session.loginTime);
      const logout = session.logoutTime ? new Date(session.logoutTime) : null;

      let workingHrs = null;
      if (login && logout) {
        const diff = logout - login;
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        workingHrs = `${h}h ${m}m`;
      }

      staff.sessions.push({
        loginTime: session.loginTime,
        logoutTime: session.logoutTime || null,
        workingHrs,
        isLate:
          login.getHours() > 10 ||
          (login.getHours() === 10 && login.getMinutes() > 30),
        forceLogout: session.forceLogout || false,
        logoutReason: session.logoutReason || null,
      });
    });

    // ── 4. Leads ───────────────────────────────────────────────────────────
    // Populate doneBy with college so filterFollowupsForStaff can scope correctly
    const leads = await Lead.find({})
      .populate({ path: "followup.doneBy", model: "Staff", select: "college" })
      .select(
        "name followup leadType isAdmitted isRejected admittedBy rejectedBy",
      )
      .lean();

    // ── 5. Main logic (mirrors college controller exactly) ─────────────────
    leads.forEach((lead) => {
      const followups = lead.followup || [];

      // Count followupsTaken and freshLeadsCalled per-lead (not per-entry)
      const staffIdsTouchedToday = new Set();
      followups.forEach((fu) => {
        if (!fu.doneBy?._id) return;
        const sid = fu.doneBy._id.toString();
        const staff = staffMap[sid];
        if (!staff) return;

        if (staff.collegeId) {
          const fuCollegeId = (
            fu.doneBy.college?._id || fu.doneBy.college
          )?.toString();
          if (fuCollegeId && fuCollegeId !== staff.collegeId) return;
        }

        const d = new Date(fu.createdAt);
        if (d >= start && d <= end) {
          if (!staffIdsTouchedToday.has(sid)) {
            staffIdsTouchedToday.add(sid);
            staff.followupsTaken++;
            if (lead.leadType === "Fresh") staff.freshLeadsCalled++;
          }
        }
      });

      // For re-followup + delay: determine the responsible staff
      // using the SAME schedulingFollowup logic as the college controller.
      // We must evaluate this per-staff because each staff owns their own leads.
      // Find all unique staff IDs who touched this lead
      const staffIds = [
        ...new Set(
          followups
            .filter((f) => f.doneBy?._id)
            .map((f) => f.doneBy._id.toString()),
        ),
      ];

      staffIds.forEach((sid) => {
        const staff = staffMap[sid];
        if (!staff) return;

        // Get only this staff's followups for this lead (college-scoped)
        const staffFollowups = filterFollowupsForStaff(
          followups,
          sid,
          staff.collegeId,
        );
        if (!staffFollowups.length) return;

        const sorted = [...staffFollowups].sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
        );
        const last = sorted[sorted.length - 1];

        // Store last for isIgnoredForStaff
        lead._lastFollowup = last;

        const isRejected = isRejectedByCollege(lead, staff.collegeId);
        const isAdmitted = isAdmittedByCollege(lead, staff.collegeId);
        const isIgnored = isRejected || isAdmitted;
        // ── Re-followup (identical to college controller) ──────────────────
        const schedulingFollowup = [...sorted].reverse().find((f) => {
          const nextDate = parseDate(f.nextFollowUpDate);
          if (!nextDate) return false;
          const nextDay = new Date(nextDate);
          nextDay.setHours(0, 0, 0, 0);
          return nextDay.getTime() === start.getTime();
        });

        if (schedulingFollowup && !isIgnored) {
          const schedulingTime = new Date(schedulingFollowup.createdAt);
          const hasDoneToday = sorted.some((f) => {
            const d = new Date(f.createdAt);
            return d >= start && d <= end && d > schedulingTime;
          });
          if (hasDoneToday) staff.reFollowupDone++;
          else staff.reFollowupPending++;
        }

        // ── Delay (identical to college controller) ────────────────────────
        if (last?.nextFollowUpDate) {
          const nextDate = parseDate(last.nextFollowUpDate);
          if (nextDate) {
            nextDate.setHours(0, 0, 0, 0);
            if (nextDate < start && !isIgnored) {
              staff.delayedFollowups++;
              staff.delayedLeads.push({
                leadId: lead._id,
                leadName: lead.name,
                dueDate: last.nextFollowUpDate,
                lastStatus: last.status,
                daysPending: Math.floor((today - nextDate) / 86400000),
              });
            }
          }
        }
      });
    });

    // ── 6. Response ────────────────────────────────────────────────────────
    const logs = Object.values(staffMap).map((s) => {
      const latestSession = s.sessions.sort(
        (a, b) => new Date(b.loginTime) - new Date(a.loginTime),
      )[0];

      return {
        staffId: s.staffId,
        name: s.name,
        email: s.email,
        role: s.role,
        college: s.college,
        loginTime: latestSession?.loginTime || null,
        logoutTime: latestSession?.logoutTime || null,
        workingHrs: latestSession?.workingHrs || null,
        isLate: latestSession?.isLate || false,
        forceLogout: latestSession?.forceLogout || false,
        logoutReason: latestSession?.logoutReason || null,
        stats: {
          followupsTaken: s.followupsTaken,
          freshLeadsCalled: s.freshLeadsCalled,
          reFollowupDone: s.reFollowupDone,
          reFollowupPending: s.reFollowupPending,
          delayedFollowups: s.delayedFollowups,
          delayedLeads: s.delayedLeads.slice(0, 10),
        },
      };
    });

    return res.status(200).json({
      date: dateStr,
      total: logs.length,
      logs,
    });
  } catch (err) {
    console.error("[getDailyStaffLogs]", err);
    return res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /staff-logs/daily/:staffId?date=YYYY-MM-DD
// Deep detail for ONE staff member on a given day
// ─────────────────────────────────────────────────────────────────────────────

export const getStaffDailyDetail = async (req, res) => {
  try {
    const { staffId } = req.params;
    const dateStr = req.query.date || new Date().toISOString().slice(0, 10);
    const { start, end } = dayRange(dateStr);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // ── Sessions ───────────────────────────────────────────────────────────
    const sessions = await loginlog
      .find({ user: staffId, loginTime: { $gte: start, $lte: end } })
      .lean();

    // ── Staff ──────────────────────────────────────────────────────────────
    const staff = await staffSchema
      .findById(staffId)
      .populate("college", "name")
      .lean();

    const collegeId = staff?.college?._id?.toString() || null;

    // ── Leads (only where this staff has a followup) ───────────────────────
    // Populate doneBy.college so filterFollowupsForStaff works correctly
    const leads = await Lead.find({ "followup.doneBy": staffId })
      .populate({ path: "followup.doneBy", model: "Staff", select: "college" })
      .select(
        "name followup leadType isAdmitted isRejected admittedBy rejectedBy mobileNo",
      )
      .lean();

    // ── Accumulators ───────────────────────────────────────────────────────
    const followupsToday = [];
    const delayedLeads = [];
    let reFollowupPending = 0;
    let reFollowupDone = 0;
    let freshLeadsCalled = 0;

    // ── Main loop (mirrors getDailyStaffLogs + college controller) ─────────
    leads.forEach((lead) => {
      // All followups done by this staff for this lead (college-scoped)
      const staffFollowups = filterFollowupsForStaff(
        lead.followup,
        staffId,
        collegeId,
      );
      if (!staffFollowups.length) return;

      const sorted = [...staffFollowups].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      );
      const last = sorted[sorted.length - 1];

      // Store last for isIgnoredForStaff

      const isRejected = isRejectedByCollege(lead, collegeId);
      const isAdmitted = isAdmittedByCollege(lead, collegeId);
      const isIgnored = isRejected || isAdmitted;

      // ── Followups taken today (identical counting to college todayFollowUp)
      sorted.forEach((fu) => {
        const d = new Date(fu.createdAt);
        if (d >= start && d <= end) {
          followupsToday.push({
            leadId: lead._id,
            leadName: lead.name,
            mobileNo: lead.mobileNo,
            status: fu.status,
            note: fu.note || null,
            nextFollowUpDate: fu.nextFollowUpDate || null,
            createdAt: fu.createdAt,
            leadType: lead.leadType,
          });
          if (lead.leadType === "Fresh") freshLeadsCalled++;
        }
      });

      // ── Re-followup (identical to college controller) ──────────────────
      const schedulingFollowup = [...sorted].reverse().find((f) => {
        const nextDate = parseDate(f.nextFollowUpDate);
        if (!nextDate) return false;
        const nextDay = new Date(nextDate);
        nextDay.setHours(0, 0, 0, 0);
        return nextDay.getTime() === start.getTime();
      });

      if (schedulingFollowup && !isIgnored) {
        const schedulingTime = new Date(schedulingFollowup.createdAt);
        const hasDoneToday = sorted.some((f) => {
          const d = new Date(f.createdAt);
          return d >= start && d <= end && d > schedulingTime;
        });
        if (hasDoneToday) reFollowupDone++;
        else reFollowupPending++;
      }

      // ── Delay (identical to college controller) ────────────────────────
      if (last?.nextFollowUpDate) {
        const nextDate = parseDate(last.nextFollowUpDate);
        if (nextDate) {
          nextDate.setHours(0, 0, 0, 0);
          if (nextDate < start && !isIgnored) {
            delayedLeads.push({
              leadId: lead._id,
              leadName: lead.name,
              mobileNo: lead.mobileNo,
              dueDate: last.nextFollowUpDate,
              lastStatus: last.status,
              daysPending: Math.floor((today - nextDate) / 86400000),
            });
          }
        }
      }
    });

    // ── Sessions ───────────────────────────────────────────────────────────
    const sessionData = sessions.map((s) => {
      const login = new Date(s.loginTime);
      const logout = s.logoutTime ? new Date(s.logoutTime) : null;

      let workingHrs = null;
      if (login && logout) {
        const diff = logout - login;
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        workingHrs = `${h}h ${m}m`;
      }

      return {
        loginTime: s.loginTime,
        logoutTime: s.logoutTime || null,
        workingHrs,
        isLate:
          login.getHours() > 10 ||
          (login.getHours() === 10 && login.getMinutes() > 30),
        forceLogout: s.forceLogout || false,
        logoutReason: s.logoutReason || null,
      };
    });

    return res.status(200).json({
      date: dateStr,
      staff: {
        staffId,
        name: staff?.name,
        role: staff?.role,
        college: staff?.college?.name || null,
      },
      sessions: sessionData,
      stats: {
        followupsTaken: followupsToday.length,
        freshLeadsCalled,
        reFollowupDone,
        reFollowupPending,
        delayedCount: delayedLeads.length,
      },
      followupsToday,
      delayedLeads,
    });
  } catch (err) {
    console.error("[getStaffDailyDetail]", err);
    return res.status(500).json({ message: err.message });
  }
};
