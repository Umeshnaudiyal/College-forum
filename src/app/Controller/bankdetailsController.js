import bankDetails from "../models/bank-details.js";

export const createBankDetails = async (req, res) => {
  try {
    const {
      bankName,
      accountHolderName,
      accountNumber,
      ifscCode,
      branchName,
      courseName,
      college,
    } = req.body;

    const bankdetails = new bankDetails({
      bankName,
      accountHolderName,
      accountNumber,
      ifscCode,
      branchName,
      courseName,
      college,
      qrCode: req.files.qrCode[0].path || null,
    });

    await bankdetails.save();

    res.status(201).json({
      success: true,
      message: "Bank details saved successfully",
      data: bankdetails,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllBankDetails = async (req, res) => {
  try {
    const details = await bankDetails.find().sort({ createdAt: -1 });

    const formatted = details.map((item) => ({
      id: item._id,
      bankName: item.bankName,
      accountDetails: [
        item.accountHolderName,
        item.accountNumber,
        item.ifscCode,
        item.branchName,
      ],
      departments: item.courseName ? [item.courseName] : [], // since you stored single courseName (optional)
      barCode: item.qrCode ? item.qrCode : "N/A",
      status: "Active", // default since you didn’t store status
    }));

    res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateBankDetails = async (req, res) => {
  try {
    const { id } = req.params;

    // body fields from form
    const {
      bankName,
      accountHolderName,
      accountNumber,
      ifscCode,
      branchName,
      courseName,
      college,
    } = req.body;

    let updateData = {
      bankName,
      accountHolderName,
      accountNumber,
      ifscCode,
      branchName,
      courseName,
      college,
    };

    // If QR uploaded, replace it
    if (req.files?.qrCode && req.files.qrCode.length > 0) {
      updateData.qrCode = req.files.qrCode[0].path;
    }

    const result = await bankDetails.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Bank record not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Bank details updated successfully",
      data: result,
    });
  } catch (error) {
    console.error("Update Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// ⭐ Load Single Bank Details By ID
export const getBankDetailsById = async (req, res) => {
  try {
    const { id } = req.params;

    const record = await bankDetails.findById(id);

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Bank details not found",
      });
    }

    res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    console.error("LOAD ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

export const getBankDetailsBycollegeId = async (req, res) => {
  try {
    const { id } = req.params;
    // OR use req.query.collegeId if you prefer query-based filtering

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "College ID is required",
      });
    }

    const details = await bankDetails
      .find({ college: id })
      .sort({ createdAt: -1 });

    const formatted = details.map((item) => ({
      id: item._id,
      bankName: item.bankName,
      accountDetails: [
        item.accountHolderName,
        item.accountNumber,
        item.ifscCode,
        item.branchName,
      ],
      departments: item.courseName ? [item.courseName] : [],
      barCode: item.qrCode ? item.qrCode : "N/A",
      status: "Active",
    }));

    res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error("Get Bank By College Error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
