import mongoose from "mongoose";

const authorWriterSchema = new mongoose.Schema(
  {
    f_name: { type: String, required: true },
    l_name: { type: String, required: true },

    email: {
      type: String,
      required: true,
      unique: true,
    },
      
    password: { type: String, required: true },

    role: {
      type: String,
      required: true,
    },

    // ✅ Uploaded Avatar File
    authorAvatar: {
      type: String,
      default: "",
    },

    bio: {
      type: String,
      default: "",
    },

    // ✅ Social Links
    linkedinUrl: { type: String, default: "" },
    facebookUrl: { type: String, default: "" },
    xUrl: { type: String, default: "" },

    permissions: {
      blogs: {
        create: { type: Boolean, default: true },
        edit: { type: Boolean, default: true },
        publish: { type: Boolean, default: false },
        delete: { type: Boolean, default: false },
      },
      colleges: {
        add: { type: Boolean, default: false },
        edit: { type: Boolean, default: false },
        approve: { type: Boolean, default: false },
      },
    },

    // ✅ Soft Delete (existing)
    isDeleted: { type: Boolean, default: false },

    // ✅ NEW: Active/Inactive toggle by superadmin
    //    default: true — backward-compatible, all old users stay active
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const AuthorWriter =
  mongoose.models.authorWriterUser ||
  mongoose.model("authorWriterUser", authorWriterSchema);

export default AuthorWriter;
