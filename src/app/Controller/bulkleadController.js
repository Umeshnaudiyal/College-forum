import XLSX from "xlsx";
import lead from "../models/lead.js";

const normalizePhone = (phone) => {
  if (!phone) return null;

  // Convert to string & remove everything except digits
  let cleaned = phone.toString().replace(/\D/g, "");

  // Handle Indian numbers (remove leading 91 if length > 10)
  if (cleaned.length > 10 && cleaned.startsWith("91")) {
    cleaned = cleaned.slice(-10);
  }

  return cleaned;
};

export const uploadbulkLeads = async (req, res) => {
  try {
    const { course, college } = req.body;

    if (!req.files)
      return res.status(400).json({ message: "Excel file is required" });

    // if (!college)
    //   return res.status(400).json({ message: "College are required" });

    const workbook = XLSX.readFile(req.files.leadfile[0].path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);

    let colgId = [];

    if (college) {
      if (Array.isArray(college)) {
        colgId = college.filter((id) => id && id !== "null");
      } else if (typeof college === "string") {
        colgId = college
          .split(",")
          .map((id) => id.trim())
          .filter((id) => id && id !== "null");
      }
    }

    // ✅ Step 1: Prepare + normalize + skip invalid numbers
    const formattedLeads = rows
      .map((row) => {
        const mobile = normalizePhone(row.MobileNo);
        if (!mobile || mobile.length < 10) return null;

        return {
          name: row.Name || "Any name",
          mobileNo: mobile,
          email: row?.Email || null,
          country: row?.country || "India",
          state: row?.state || "null",
          city: row?.city || "null",
          course:
            course && course !== "any" && course !== "null" && course !== ""
              ? course
              : null,
          leadType: row.leadType || "Fresh",
          sourceType: row.sourceType || "College Forum",
          status: row.status || "All Leads",
          followUpDate: row?.followUpDate || null,
          admissionDate: row.admissionDate ? new Date(row.admissionDate) : null,
          remarks: row?.remarks || null,
          college: colgId.length > 0 ? colgId : undefined,
          isAssignedToMainLead: true,
        };
      })
      .filter(Boolean);

    // ✅ Step 2: Remove duplicates inside file (by mobile)
    const uniqueMap = new Map();

    formattedLeads.forEach((lead) => {
      if (!uniqueMap.has(lead.mobileNo)) {
        uniqueMap.set(lead.mobileNo, lead);
      } else {
        // 🔁 replace with latest (optional but useful)
        uniqueMap.set(lead.mobileNo, lead);
      }
    });

    const uniqueLeads = Array.from(uniqueMap.values());

    // ✅ Step 3: Upsert (insert or replace)
    const operations = uniqueLeads.map((leadData) => ({
      updateOne: {
        filter: { mobileNo: leadData.mobileNo },
        update: { $set: leadData },
        upsert: true,
      },
    }));

    const result = await lead.bulkWrite(operations);

    return res.status(200).json({
      message: "Leads uploaded successfully",
      inserted: result.upsertedCount,
      updated: result.modifiedCount,
      totalProcessed: uniqueLeads.length,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error uploading leads", error });
  }
};
