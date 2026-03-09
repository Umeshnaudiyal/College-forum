import University from "../models/university-schema.js";

export const CreateUniversity = async (req, res) => {
  try {
    const { universityName } = req.body;

    if (!universityName) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const existingUniversity = await University.findOne({ universityName });

    if (existingUniversity) {
      return res.status(409).json({
        success: false,
        message: "University with this name already exists",
      });
    }

    const university = new University({ universityName });

    await university.save();

    res.status(201).json({
      success: true,
      message: "University created successfully",
      data: university,
    });
  } catch (error) {
    console.error("Error creating University:", error);
    res.status(500).json({
      success: false,
      message: "Error creating University",
      error: error.message,
    });
  }
};

export const getUniversity = async (req, res) => {
  try {
    const universities = await University.find({ isDeleted: false }).sort({
      createdAt: -1,
    });

    res.status(200).json(universities);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateUniversity = async (req, res) => {
  try {
    const { id } = req.params;
    const { universityName } = req.body;

    // Validation
    if (!universityName || !universityName.trim()) {
      return res.status(400).json({
        success: false,
        message: "University name is required",
      });
    }

    // Check if university exists
    const university = await University.findById(id);

    if (!university) {
      return res.status(404).json({
        success: false,
        message: "University not found",
      });
    }

    // Optional: prevent duplicate names
    const alreadyExists = await University.findOne({
      universityName: universityName.trim(),
      _id: { $ne: id },
      isDeleted: false,
    });

    if (alreadyExists) {
      return res.status(409).json({
        success: false,
        message: "University with this name already exists",
      });
    }

    // Update
    university.universityName = universityName.trim();
    await university.save();

    res.status(200).json({
      success: true,
      message: "University updated successfully",
      data: university,
    });
  } catch (error) {
    console.error("Update university error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating university",
      error: error.message,
    });
  }
};

export const softDeleteUniversity = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if university exists
    const university = await University.findById(id);

    if (!university || university.isDeleted) {
      return res.status(404).json({
        success: false,
        message: "University not found",
      });
    }

    // Soft delete
    university.isDeleted = true;
    await university.save();

    res.status(200).json({
      success: true,
      message: "University deleted successfully",
    });
  } catch (error) {
    console.error("Soft delete university error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting university",
      error: error.message,
    });
  }
};
