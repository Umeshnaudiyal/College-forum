import Course from "../models/add-course-schema.js";
import Department from "../models/Department-schema.js";

export const CreateDepartment = async (req, res) => {
  try {
    const { Departmentname } = req.body;

    if (!Departmentname) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const existingDepartment = await Department.findOne({
      Departmentname,
    });

    if (existingDepartment) {
      return res.status(409).json({
        success: false,
        message: "Department with this name already exists",
      });
    }

    const department = new Department({ Departmentname });
    await department.save();
    res.status(201).json({
      success: true,
      message: "Course created successfully",
      data: Department,
    });
  } catch (error) {
    console.error("Error creating course:", error);
    res.status(500).json({
      success: false,
      message: "Error creating course",
      error: error.message,
    });
  }
};

export const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find().populate("courses");
    res.json(departments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getDepartmentById = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id).populate(
      "courses"
    );
    if (!department)
      return res.status(404).json({ message: "Department not found" });
    res.json(department);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { Departmentname } = req.body;

    // Validation
    if (!Departmentname || !Departmentname.trim()) {
      return res.status(400).json({
        success: false,
        message: "Course name is required",
      });
    }

    // Check if department exists
    const department = await Department.findById(id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    // Prevent duplicate course names
    const alreadyExists = await Department.findOne({
      Departmentname: Departmentname.trim(),
      _id: { $ne: id },
      isDeleted: false,
    });

    if (alreadyExists) {
      return res.status(409).json({
        success: false,
        message: "Course with this name already exists",
      });
    }

    // Update
    department.Departmentname = Departmentname.trim();
    await department.save();

    res.status(200).json({
      success: true,
      message: "Course updated successfully",
      data: department,
    });
  } catch (error) {
    console.error("Update course error:", error);
    res.status(500).json({
      success: false,
      message: "Error updating course",
      error: error.message,
    });
  }
};
