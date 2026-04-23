import AuthorWriter from "../models/author-writer-schema.js";
import bcrypt from "bcrypt";
import { sendEmail } from "../utils/sendemail.js";
/* ============================
   ✅ CREATE Author/Writer
============================ */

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
    } = req.body;

    if (!f_name || !l_name || !email || !password || !role) {
      return res
        .status(400)
        .json({ success: false, message: "All required fields are required" });
    }

    let parsedPermissions = {};
    if (req.body.permissions) {
      parsedPermissions = JSON.parse(req.body.permissions);
    }

    const existingUser = await AuthorWriter.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let avatarPath = "";
    if (req.files?.authorAvatar) {
      avatarPath = req.files.authorAvatar[0].path;
    }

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
      isActive: false,
      isDeleted: false,
    });

    // ✅ Send welcome email (same pattern as your other emails)
    sendEmail({
      userEmail: email,
      subject: "👋 Welcome to CollegeForum — Your Account is Under Review",
      message: `
        <div style="margin:0; padding:0; background:#f4f6f9;">
          <table width="100%" cellpadding="0" cellspacing="0" border="0"
            style="background:#f4f6f9; padding:20px 0;">
            <tr>
              <td align="center">
                <table width="100%" cellpadding="0" cellspacing="0" border="0"
                  style="max-width:700px; width:100%; background:#ffffff;
                  border-radius:12px; overflow:hidden;
                  box-shadow:0 4px 12px rgba(0,0,0,0.08);">
 
                  <!-- HEADER -->
                  <tr>
                    <td style="background:linear-gradient(90deg,#1e3a8a,#1d4ed8);
                    padding:22px; color:#ffffff; text-align:left;">
                      <h1 style="margin:0; font-size:20px; font-weight:600;">
                        Welcome, ${f_name} ${l_name}! 🎉
                      </h1>
                      <p style="margin:6px 0 0; font-size:13px; opacity:0.9;">
                        Your ${role.charAt(0).toUpperCase() + role.slice(1)} account has been created on CollegeForum
                      </p>
                    </td>
                  </tr>
 
                  <!-- BODY -->
                  <tr>
                    <td style="padding:22px; font-family:Arial,sans-serif; color:#111827;">
 
                      <p style="margin-top:0; font-size:14px; line-height:1.6;">
                        Dear <b>${f_name}</b>,<br/><br/>
                        Your account has been successfully created on the <b>CollegeForum</b> platform.
                        Below are your login credentials — please keep them safe.
                      </p>
 
                      <!-- CREDENTIALS BOX -->
                      <div style="background:#f9fafb; border:1px solid #e5e7eb;
                        border-radius:10px; padding:16px; font-size:14px; margin:16px 0;">
                        <p style="margin:0 0 10px; font-weight:700; color:#111827;">🔐 Your Login Credentials</p>
                        <p style="margin:0 0 8px; color:#374151;">
                          <b>Email:</b> &nbsp;${email}
                        </p>
                        <p style="margin:0 0 8px; color:#374151;">
                          <b>Password:</b> &nbsp;
                          <span style="background:#dbeafe; color:#1e3a8a; padding:2px 10px;
                            border-radius:4px; font-family:monospace; font-size:14px;">
                            ${password}
                          </span>
                        </p>
                        <p style="margin:0; color:#374151;">
                          <b>Role:</b> &nbsp;${role.charAt(0).toUpperCase() + role.slice(1)}
                        </p>
                      </div>
 
                      <!-- REVIEW NOTICE -->
                      <div style="background:#fffbeb; border-left:4px solid #f59e0b;
                        border-radius:0 8px 8px 0; padding:14px 16px; font-size:14px; margin:16px 0;">
                        <p style="margin:0 0 6px; font-weight:700; color:#92400e;">⏳ Account Under Review</p>
                        <p style="margin:0; color:#78350f; line-height:1.6;">
                          Our team will review your profile before granting login access.
                          You will receive a separate <b>activation confirmation email</b> once approved.
                          Please allow <b>1–2 business days</b>.
                        </p>
                      </div>
 
 
                      <!-- SIGNATURE -->
                      <p style="margin-top:22px; font-size:14px;">
                        Regards,<br/>
                        <b>CollegeForum Team</b>
                      </p>

                      
                      <!-- SECURITY NOTE -->
                      <div style="background:#fef2f2; border:1px solid #fecaca;
                        border-radius:8px; padding:14px 16px; font-size:13px; margin:16px 0; color:#991b1b;">
                        🔒 <b>Security reminder:</b> Please change your password after your first login.
                        Never share your credentials with anyone.
                      </div>
 
                    </td>
                  </tr>
 
                  <!-- FOOTER -->
                  <tr>
                    <td style="background:#f3f4f6; text-align:center;
                      padding:14px; font-size:12px; color:#6b7280;">
                      © ${new Date().getFullYear()} CollegeForum • All Rights Reserved
                    </td>
                  </tr>
 
                </table>
              </td>
            </tr>
          </table>
        </div>
      `,
    });

    return res.status(201).json({
      success: true,
      message:
        "Author/Writer created successfully. A welcome email has been sent.",
      user: newUser,
    });
  } catch (error) {
    console.error("CREATE AUTHOR/WRITER ERROR:", error);
    return res.status(500).json({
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
    const { page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const users = await AuthorWriter.find()
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 })
      .select("-password"); // never send passwords

    const total = await AuthorWriter.countDocuments();

    res.status(200).json({ success: true, total, page: Number(page), users });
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
    const user = await AuthorWriter.findById(id).select("-password");

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Author/Writer not found" });
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching user",
      error: error.message,
    });
  }
};

/* =========================================
   ✅ UPDATE AUTHOR / WRITER USER
========================================= */

export const updateAuthorWriter = async (req, res) => {
  try {
    const { id } = req.params;
    const existingUser = await AuthorWriter.findById(id);

    if (!existingUser) {
      return res
        .status(404)
        .json({ success: false, message: "Author/Writer not found" });
    }

    let updateData = { ...req.body };

    if (req.body.permissions) {
      try {
        updateData.permissions = JSON.parse(req.body.permissions);
      } catch {
        return res
          .status(400)
          .json({ success: false, message: "Invalid permissions format" });
      }
    }

    if (req.files?.authorAvatar) {
      updateData.authorAvatar = req.files.authorAvatar[0].path;
    }

    // ❌ Never update password here
    delete updateData.password;

    // Merge permissions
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

    const updatedUser = await AuthorWriter.findByIdAndUpdate(id, updateData, {
      new: true,
    }).select("-password");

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
    ).select("-password");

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

/* ============================
   ✅ TOGGLE ACTIVE / INACTIVE
   Route: PUT /backend-auth/author-writer/toggle-active/:id
============================ */
export const toggleActiveStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await AuthorWriter.findById(id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Author/Writer not found" });
    }

    const wasInactive = user.isActive === false;
    user.isActive = !user.isActive;
    await user.save();

    // ✅ Send activation email only when going inactive → active
    if (user.isActive && wasInactive) {
      sendEmail({
        userEmail: user.email,
        subject: "🎉 Your CollegeForum Account is Now Active!",
        message: `
          <div style="margin:0; padding:0; background:#f4f6f9;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0"
              style="background:#f4f6f9; padding:20px 0;">
              <tr>
                <td align="center">
                  <table width="100%" cellpadding="0" cellspacing="0" border="0"
                    style="max-width:700px; width:100%; background:#ffffff;
                    border-radius:12px; overflow:hidden;
                    box-shadow:0 4px 12px rgba(0,0,0,0.08);">

                    <!-- HEADER -->
                    <tr>
                      <td style="background:linear-gradient(90deg,#16a34a,#22c55e);
                      padding:22px; color:#ffffff; text-align:left;">
                        <h1 style="margin:0; font-size:20px; font-weight:600;">
                          You're Approved, ${user.f_name}! ✅
                        </h1>
                        <p style="margin:6px 0 0; font-size:13px; opacity:0.9;">
                          Your CollegeForum account is now active and ready to use
                        </p>
                      </td>
                    </tr>

                    <!-- BODY -->
                    <tr>
                      <td style="padding:22px; font-family:Arial,sans-serif; color:#111827;">

                        <p style="margin-top:0; font-size:14px; line-height:1.6;">
                          Dear <b>${user.f_name} ${user.l_name}</b>,<br/><br/>
                          <b>Great news!</b> Our team has <b> reviewed </b> and <b>approved your profile</b>.
                          Your ${user.role.charAt(0).toUpperCase() + user.role.slice(1)} account
                          on <b style="color:blue;">CollegeForum </b> is now fully active.
                        </p>

                        <!-- APPROVED BOX -->
                        <div style="background:#f0fdf4; border:1px solid #bbf7d0;
                          border-radius:10px; padding:16px; font-size:14px; margin:16px 0;">
                          <p style="margin:0 0 8px; font-weight:700; color:#14532d;">✅ Account Details</p>
                          <p style="margin:0 0 6px; color:#374151;"><b>Email:</b> &nbsp;${user.email}</p>
                          <p style="margin:0; color:#374151;">
                            <b>Role:</b> &nbsp;${user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                          </p>
                        </div>

                        <!-- CTA BUTTON -->
                        <div style="text-align:center; margin-top:25px;">
                          <a href="https://collegeforum.in/login"
                            style="display:inline-block;
                            background:#1d4ed8;
                            color:#ffffff;
                            padding:14px 22px;
                            border-radius:8px;
                            text-decoration:none;
                            font-weight:600;
                            font-size:14px;">
                            Log In to Your Dashboard →
                          </a>
                        </div>

                     

                        <!-- SIGNATURE -->
                        <p style="margin-top:22px; font-size:14px;">
                          Regards,<br/>
                          <b style="color:blue;">CollegeForum Team</b>
                        </p>

                          <!-- SECURITY NOTE -->
                        <p style="margin-top:22px; font-size:13px; color:#991b1b; line-height:1.5;">
                         🔒 <b>Security reminder:</b>  Use the credentials sent in your welcome email to log in.
                          Please change your password after your first login.
                        </p>

                      </td>
                    </tr>

                    <!-- FOOTER -->
                    <tr>
                      <td style="background:#f3f4f6; text-align:center;
                        padding:14px; font-size:12px; color:#6b7280;">
                        © ${new Date().getFullYear()} CollegeForum • All Rights Reserved
                      </td>
                    </tr>

                  </table>
                </td>
              </tr>
            </table>
          </div>
        `,
      });
    }

    return res.status(200).json({
      success: true,
      message: `User ${user.isActive ? "activated" : "deactivated"} successfully`,
      isActive: user.isActive,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error toggling active status",
      error: error.message,
    });
  }
};
