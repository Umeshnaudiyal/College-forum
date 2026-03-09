import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    f_name: String,
    l_name: String,
    email: String,
    phone: Number,
    password: String,
    role: String,

    // ✅ NEW FIELDS (won't affect existing users)  
    userAvatar: {
      type: String,
      default: "",
    },
    bio: {
      type: String,
      default: "",
    },
  },
  { timestamps: true },
);

const User = mongoose.model("newUser", userSchema);

export default User;
