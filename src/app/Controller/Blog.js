import blogSchema from "../models/blog-schema.js";
import College from "../models/College.js";
import fs from "fs";
import path from "path";

export const createBlog = async (req, res) => {
  try {
    const {
      title,
      authorName, // ✅ keep
      author, // ✅ new optional user reference
      category,
      content,
      allowIndex,
      metaTitle,
      metaKeywords,
      metaDescription,
      featuredAlt,
      collegeId,
      slug,
      featuredTitle,
    } = req.body;

    const blog = new blogSchema({
      title,
      authorName,
      author: author || null,
      category,
      content,
      allowIndex: allowIndex === "true" || allowIndex === true,
      metaTitle,
      metaKeywords,
      metaDescription,
      featuredAlt,
      collegeId,
      slug,
      featuredTitle,
      featuredImage: req.files?.featuredImage?.[0]?.path || "",
    });

    await blog.save();

    if (collegeId) {
      await College.updateOne(
        { _id: collegeId },
        { $addToSet: { blog: blog._id } },
      );
    }

    return res.status(201).json({
      success: true,
      message: "Blog created successfully",
      data: blog,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

export const getAllBlogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = {
      $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
    };

    const [blogs, total] = await Promise.all([
      blogSchema
        .find(filter)
        .populate("author", "f_name l_name userAvatar bio role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      blogSchema.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: blogs,
      total,
      page,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getBlogById = async (req, res) => {
  try {
    const blog = await blogSchema
      .findOne({ slug: req.params.id })
      .populate("author");

    if (!blog) {
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });
    }

    return res.status(200).json({
      success: true,
      data: blog,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

export const getBlogsByNewsCategory = async (req, res) => {
  try {
    const blogs = await blogSchema
      .find({ category: "News" })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: blogs.length,
      data: blogs,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

export const getBlogsByExamsCategory = async (req, res) => {
  try {
    const blogs = await blogSchema
      .find({
        category: { $in: ["Exams", "Admit-Card"] },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: blogs.length,
      data: blogs,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

export const getnewsByCollegeId = async (req, res) => {
  try {
    const { _id } = req.params;
    const blogs = await blogSchema
      .find({ collegeId: _id })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: blogs.length,
      data: blogs,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

export const getnewsforcollege = async (req, res) => {
  try {
    const blogs = await blogSchema
      .find({
        $or: [
          { collegeId: { $exists: true } },
          { collegeId: null },
          { collegeId: "" },
        ],
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: blogs.length,
      data: blogs,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

export const updateBlog = async (req, res) => {
  try {
    const { id } = req.params;

    const blog = await blogSchema.findById(id);
    if (!blog || blog.isDeleted) {
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });
    }

    const {
      title,
      authorName,
      author, // ✅ new optional
      category,
      content,
      allowIndex,
      metaTitle,
      metaKeywords,
      metaDescription,
      featuredAlt,
      collegeId,
      slug,
      featuredTitle,
    } = req.body;

    // ✅ Update fields
    blog.title = title ?? blog.title;
    blog.authorName = authorName ?? blog.authorName;
    blog.author = author ?? blog.author;
    blog.category = category ?? blog.category;
    blog.content = content ?? blog.content;
    blog.allowIndex = allowIndex === "true" || allowIndex === true;
    blog.metaTitle = metaTitle ?? blog.metaTitle;
    blog.metaKeywords = metaKeywords ?? blog.metaKeywords;
    blog.metaDescription = metaDescription ?? blog.metaDescription;
    blog.featuredAlt = featuredAlt ?? blog.featuredAlt;
    blog.slug = slug ?? blog.slug;
    blog.featuredTitle = featuredTitle ?? blog.featuredTitle;

    // ✅ Handle college change
    if (collegeId && collegeId !== blog.collegeId) {
      if (blog.collegeId) {
        await College.updateOne(
          { _id: blog.collegeId },
          { $pull: { blog: blog._id } },
        );
      }

      await College.updateOne(
        { _id: collegeId },
        { $addToSet: { blog: blog._id } },
      );

      blog.collegeId = collegeId;
    }

    // ✅ Handle image replace
    if (req.files?.featuredImage?.[0]) {
      if (blog.featuredImage) {
        try {
          fs.unlinkSync(path.join(process.cwd(), blog.featuredImage));
        } catch (err) {}
      }

      blog.featuredImage = req.files.featuredImage[0].path;
    }

    await blog.save();

    return res.json({
      success: true,
      message: "Blog updated successfully",
      data: blog,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

export const softDeleteBlog = async (req, res) => {
  try {
    const { id } = req.params;

    const blog = await blogSchema.findById(id);
    if (!blog || blog.isDeleted) {
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });
    }

    blog.isDeleted = true;
    await blog.save();

    // Optional: remove from college
    if (blog.collegeId) {
      await College.updateOne(
        { _id: blog.collegeId },
        { $pull: { blog: blog._id } },
      );
    }

    return res.json({
      success: true,
      message: "Blog deleted successfully (soft delete)",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

export const getBlog = async (req, res) => {
  try {
    const { id } = req.params;

    const blog = await blogSchema.findOne({
      _id: id,
    });

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: blog,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};
