import XLSX from "xlsx";
import lead from "../models/lead.js";

export const uploadbulkLeads = async (req, res) => {
  try {
    const { course, college } = req.body; // from dropdowns
    console.log(course, college);
    if (!req.files)
      return res.status(400).json({ message: "Excel file is required" });
    if (!course || !college)
      return res.status(400).json({ message: "Course & College are required" });

    const workbook = XLSX.readFile(req.files.leadfile[0].path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const colgId = college.split(",");
    const rows = XLSX.utils.sheet_to_json(sheet);

    const leads = rows.map((row) => ({
      name: row.Name || "Any name",
      mobileNo: row.MobileNo,
      email: row?.Email || null,
      country: row?.country || "India",
      state: row?.state || "null",
      city: row?.city || "null",
      course: course || "Any Course",
      leadType: row.leadType || "Fresh",
      sourceType: row.sourceType || "self",
      status: row.status || "All Leads",
      followUpDate: row?.followUpDate || null,
      admissionDate: row.admissionDate ? new Date(row.admissionDate) : null,
      remarks: row?.remarks || null,
      college: colgId, // add college ID'
      isAssignedToMainLead: true,
    }));

    await lead.insertMany(leads);

    return res
      .status(200)
      .json({ message: "Leads uploaded successfully", total: leads.length });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error uploading leads", error });
  }
};
