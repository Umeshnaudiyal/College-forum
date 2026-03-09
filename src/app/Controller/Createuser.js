import User from "../models/User.js";
import bcrypt from "bcrypt";

const Createsuperadmin = async (req, res) => {
  const hash = await bcrypt.hash(req.body.password, 10);
  const user = new User({
    f_name: req.body.first_name,
    l_name: req.body.last_name,
    email: req.body.email,
    role: req.body.role,
    phone: req.body.phone,
    password: hash,
  });

  user.save().then(() => {
    return res.json({
      msg: "User saved successfully",
      user: user,
    });
  });
};

export default Createsuperadmin;

export const updateUserProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const { f_name, l_name, phone, bio, password } = req.body;

    const updateData = {};

    if (f_name) updateData.f_name = f_name;
    if (l_name) updateData.l_name = l_name;
    if (phone) updateData.phone = phone;
    if (bio !== undefined) updateData.bio = bio;

    // ✅ NEW FIELD
    if (req.files?.userAvatar?.[0]) {
      updateData.userAvatar = req.files.userAvatar[0].path;
    }

    if (password && password.length >= 6) {
      const hash = await bcrypt.hash(password, 10);
      updateData.password = hash;
    }

    const user = await User.findByIdAndUpdate(id, updateData, { new: true });

    res.json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
