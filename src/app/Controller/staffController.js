import bcrypt from "bcrypt";
import staffSchema from "../models/staff-schema.js";
import College from "../models/College.js";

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
