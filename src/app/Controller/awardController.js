import Award from "../models/award-schema.js";

/*
CREATE AWARD
*/
export const createAward = async (req, res) => {
  try {
    const { collegeId, awardName, awardedBy, awardYear, description } =
      req.body;

    if (!collegeId || !awardName || !awardedBy || !awardYear) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing",
      });
    }

    const newAward = new Award({
      collegeId,
      awardName,
      awardedBy,
      awardYear,
      description,
    });

    await newAward.save();

    res.status(201).json({
      success: true,
      message: "Award added successfully",
      data: newAward,
    });
  } catch (error) {
    console.error("Create Award Error:", error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

/*
GET AWARDS BY COLLEGE
*/
export const getAwardsByCollege = async (req, res) => {
  try {
    const { collegeId } = req.params;

    const awards = await Award.find({
      collegeId,
      isDeleted: false,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: awards,
    });
  } catch (error) {
    console.error("Get Awards Error:", error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

/*
UPDATE AWARD
*/
export const updateAward = async (req, res) => {
  try {
    const { id } = req.params;
    const { awardName, awardedBy, awardYear, description } = req.body;

    const updatedAward = await Award.findByIdAndUpdate(
      id,
      {
        awardName,
        awardedBy,
        awardYear,
        description,
      },
      { new: true },
    );

    if (!updatedAward) {
      return res.status(404).json({
        success: false,
        message: "Award not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Award updated successfully",
      data: updatedAward,
    });
  } catch (error) {
    console.error("Update Award Error:", error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

/*
SOFT DELETE AWARD
*/
export const deleteAward = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedAward = await Award.findByIdAndUpdate(
      id,
      { isDeleted: true },
      { new: true },
    );

    if (!deletedAward) {
      return res.status(404).json({
        success: false,
        message: "Award not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Award deleted successfully",
    });
  } catch (error) {
    console.error("Delete Award Error:", error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
