import blogSchema from "../models/blog-schema.js";
import College from "../models/College.js";
import fs from "fs";
import path from "path";

export const createBlog = async (req, res) => {
  try {
    const {
      title,
      authorName,
      author,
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
      faq,
      showPopup,
    } = req.body;

    let parsedFaq = [];

    if (faq) {
      try {
        parsedFaq = typeof faq === "string" ? JSON.parse(faq) : faq;
      } catch (err) {
        parsedFaq = [];
      }
    }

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
      showPopup: showPopup === "true" || showPopup === true,
      faq: parsedFaq,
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

    const { category, search } = req.query;

    // ✅ PUBLIC: only approved + legacy blogs
    let filter = {
      $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
      $and: [
        {
          $or: [
            { isApproved: true },
            { isApproved: null },
            { isApproved: { $exists: false } }, // legacy
          ],
        },
      ],
    };

    if (category && category !== "blog") {
      filter.category = new RegExp(`^${category}$`, "i");
    }

    if (search && search.trim() !== "") {
      filter.$and.push({
        $or: [
          { title: { $regex: search, $options: "i" } },
          { metaDescription: { $regex: search, $options: "i" } },
        ],
      });
    }

    const [blogs, total] = await Promise.all([
      blogSchema
        .find(filter)
        .populate("author", "f_name l_name userAvatar bio role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      blogSchema.countDocuments(filter),
    ]);

    const formattedBlogs = blogs.map((blog) => ({
      ...blog._doc,
      authorName: blog.author
        ? `${blog.author.f_name || ""} ${blog.author.l_name || ""}`.trim()
        : "Admin",
    }));

    res.json({
      success: true,
      data: formattedBlogs,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("Get Blogs Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch blogs",
      error: error.message,
    });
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

export const getBlogsForDashboard = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const { search, approvalFilter } = req.query;

    // Dashboard: show all non-deleted
    let filter = {
      $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
    };

    // ✅ Approval filter — only false = pending, everything else = approved
    if (approvalFilter === "approved") {
      filter.isApproved = { $ne: false };
    } else if (approvalFilter === "pending") {
      filter.isApproved = false;
    }
    // "all" → no extra filter

    // ✅ Search
    if (search && search.trim() !== "") {
      filter.$and = [
        {
          $or: [
            { title: { $regex: search, $options: "i" } },
            { metaDescription: { $regex: search, $options: "i" } },
            { authorName: { $regex: search, $options: "i" } },
            { category: { $regex: search, $options: "i" } },
          ],
        },
      ];
    }

    const baseDeleted = {
      $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
    };

    const [blogs, total, totalAll, totalApproved, totalPending] =
      await Promise.all([
        blogSchema
          .find(filter)
          .populate("author", "f_name l_name userAvatar bio role")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),

        blogSchema.countDocuments(filter),

        // all non-deleted
        blogSchema.countDocuments(baseDeleted),

        // approved = not explicitly false (true + null + missing)
        blogSchema.countDocuments({
          ...baseDeleted,
          isApproved: { $ne: false },
        }),

        // pending = explicitly false
        blogSchema.countDocuments({
          ...baseDeleted,
          isApproved: false,
        }),
      ]);

    const formattedBlogs = blogs.map((blog) => ({
      ...blog._doc,
      authorName: blog.author
        ? `${blog.author.f_name || ""} ${blog.author.l_name || ""}`.trim()
        : blog.authorName || "Admin",
    }));

    res.json({
      success: true,
      data: formattedBlogs,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      counts: {
        all: totalAll,
        approved: totalApproved,
        pending: totalPending,
      },
    });
  } catch (error) {
    console.error("Dashboard Blogs Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard blogs",
      error: error.message,
    });
  }
};

export const toggleBlogApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { isApproved } = req.body;

    if (typeof isApproved !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isApproved must be a boolean",
      });
    }

    const blog = await blogSchema.findByIdAndUpdate(
      id,
      { isApproved },
      { new: true },
    );

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Blog ${isApproved ? "approved" : "unapproved"} successfully`,
      blog,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to toggle blog approval",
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
      author,
      faq,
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
      showPopup,
    } = req.body;

    let parsedFaq;

    if (faq) {
      try {
        parsedFaq = typeof faq === "string" ? JSON.parse(faq) : faq;
      } catch {
        parsedFaq = blog.faq;
      }
    }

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
    blog.showPopup = showPopup === "true" || showPopup === true;
    if (parsedFaq) {
      blog.faq = parsedFaq;
    }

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
