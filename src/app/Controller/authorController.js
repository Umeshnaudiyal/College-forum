import AuthorWriter from "../models/author-writer-schema.js";
import bcrypt from "bcrypt";
/* ============================
   ✅ CREATE Author/Writer
============================ */

/* =========================================
   ✅ CREATE AUTHOR / WRITER USER
========================================= */
export const createAuthorWriter = async (req, res) => {
  try {
    const {
      f_name,
      l_name,
      email,
      password,
      role,
      bio,
      linkedinUrl,
      facebookUrl,
      xUrl,
      permissions,
    } = req.body;

    /* ===============================
       ✅ Validation
    =============================== */
    if (!f_name || !l_name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "All required fields are required",
      });
    }

    let parsedPermissions = {};

    if (req.body.permissions) {
      parsedPermissions = JSON.parse(req.body.permissions);
    }

    /* ===============================
       ✅ Check Existing User
    =============================== */
    const existingUser = await AuthorWriter.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    /* ===============================
       ✅ Hash Password (Only Create)
    =============================== */
    const hashedPassword = await bcrypt.hash(password, 10);

    /* ===============================
       ✅ Handle Avatar Upload
       (Same as your QuestionPaper Style)
    =============================== */
    let avatarPath = "";

    if (req.files?.authorAvatar) {
      avatarPath = req.files.authorAvatar[0].path;
    }

    /* ===============================
       ✅ Create New Author/Writer
    =============================== */
    const newUser = await AuthorWriter.create({
      f_name,
      l_name,
      email,
      password: hashedPassword,
      role,

      bio: bio || "",
      linkedinUrl: linkedinUrl || "",
      facebookUrl: facebookUrl || "",
      xUrl: xUrl || "",

      permissions: parsedPermissions || {},

      authorAvatar: avatarPath,
    });

    res.status(201).json({
      success: true,
      message: "Author/Writer created successfully",
      user: newUser,
    });
  } catch (error) {
    console.error("CREATE AUTHOR/WRITER ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Error creating Author/Writer",
      error: error.message,
    });
  }
};

/* ============================
   ✅ GET All Author/Writers
============================ */

export const getAllAuthorWriters = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const skip = (page - 1) * limit;

    const filter = {
      $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
    };

    const users = await AuthorWriter.find(filter)
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const total = await AuthorWriter.countDocuments(filter);

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching Author/Writers",
      error: error.message,
    });
  }
};

/* ============================
   ✅ GET Single Author/Writer
============================ */
export const getSingleAuthorWriter = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await AuthorWriter.findOne({
      _id: id,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Author/Writer not found",
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching user",
      error: error.message,
    });
  }
};

/* ============================
   ✅ UPDATE Author/Writer
============================ */

/* =========================================
   ✅ UPDATE AUTHOR / WRITER USER
========================================= */
export const updateAuthorWriter = async (req, res) => {
  try {
    const { id } = req.params;

    /* ===============================
       ✅ Find Existing User
    =============================== */
    const existingUser = await AuthorWriter.findById(id);

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "Author/Writer not found",
      });
    }

    /* ===============================
       ✅ Prepare Update Data
    =============================== */
    let updateData = {
      ...req.body,
    };

    /* ===============================
       ✅ Handle Permissions Properly
       (FormData sends JSON string)
    =============================== */
    if (req.body.permissions) {
      try {
        updateData.permissions = JSON.parse(req.body.permissions);
      } catch (err) {
        return res.status(400).json({
          success: false,
          message: "Invalid permissions format",
        });
      }
    }

    /* ===============================
       ✅ Handle Avatar Upload (Optional)
    =============================== */
    if (req.files?.authorAvatar) {
      updateData.authorAvatar = req.files.authorAvatar[0].path;
    }

    /* ===============================
       ❌ Never Update Password Here
    =============================== */
    if (updateData.password) {
      delete updateData.password;
    }

    /* ===============================
       ✅ Merge Permissions Instead of Overwriting
       (Important for nested objects)
    =============================== */
    if (updateData.permissions) {
      updateData.permissions = {
        ...existingUser.permissions,
        ...updateData.permissions,

        blogs: {
          ...existingUser.permissions.blogs,
          ...updateData.permissions.blogs,
        },

        colleges: {
          ...existingUser.permissions.colleges,
          ...updateData.permissions.colleges,
        },
      };
    }

    /* ===============================
       ✅ Update Author/Writer User
    =============================== */
    const updatedUser = await AuthorWriter.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    res.status(200).json({
      success: true,
      message: "Author/Writer updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("UPDATE AUTHOR/WRITER ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Error updating Author/Writer",
      error: error.message,
    });
  }
};

/* ============================
   ✅ SOFT DELETE Author/Writer
============================ */
export const softDeleteAuthorWriter = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedUser = await AuthorWriter.findByIdAndUpdate(
      id,
      { isDeleted: true },
      { new: true },
    );

    if (!deletedUser) {
      return res.status(404).json({
        success: false,
        message: "Author/Writer not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Author/Writer soft deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting Author/Writer",
      error: error.message,
    });
  }
};

/* ============================
   ✅ RESTORE Author/Writer
============================ */
export const restoreAuthorWriter = async (req, res) => {
  try {
    const { id } = req.params;

    const restoredUser = await AuthorWriter.findByIdAndUpdate(
      id,
      { isDeleted: false },
      { new: true },
    );

    res.status(200).json({
      success: true,
      message: "Author/Writer restored successfully",
      data: restoredUser,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error restoring Author/Writer",
      error: error.message,
    });
  }
};
