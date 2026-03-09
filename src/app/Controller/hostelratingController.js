import HostelReview from "../models/hostelrating-schema.js";

/* ================= CREATE REVIEW ================= */

export const createHostelReview = async (req, res) => {
  try {
    const { hostelId, rating, name, email, message, categories } = req.body;

    if (!hostelId || !rating || !name || !email) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing",
      });
    }

    const review = await HostelReview.create({
      hostelId,
      rating,
      name,
      email,
      message,
      categories,
      status: "pending", // ⏳ needs admin approval
    });

    res.status(201).json({
      success: true,
      message: "Review submitted successfully and sent for approval",
      data: review,
    });
  } catch (error) {
    console.error("CREATE HOSTEL REVIEW ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to submit review",
    });
  }
};

/* ================= PUBLIC: GET HOSTEL REVIEWS ================= */
export const getHostelReviews = async (req, res) => {
  try {
    const { hostelId } = req.params;

    const reviews = await HostelReview.find({
      hostelId,
      $and: [
        {
          $or: [
            { status: "approved" },
            { status: { $exists: false } }, // backward compatibility
          ],
        },
        {
          $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
        },
      ],
    }).sort({ createdAt: -1 });

    const avgRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / (reviews.length || 1);

    res.json({
      success: true,
      data: reviews,
      averageRating: Number(avgRating.toFixed(1)),
      totalReviews: reviews.length,
    });
  } catch (error) {
    console.error("GET HOSTEL REVIEWS ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch reviews",
    });
  }
};

/* ================= ADMIN: GET ALL HOSTEL REVIEWS (PAGINATED) ================= */

export const getAllHostelReviewsForAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";

    const skip = (page - 1) * limit;

    // Base match (soft delete + backward compatibility)
    let matchStage = {
      $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
    };

    const pipeline = [
      { $match: matchStage },

      // Join hostel collection
      {
        $lookup: {
          from: "hostels", // ⚠️ collection name in MongoDB
          localField: "hostelId",
          foreignField: "_id",
          as: "hostel",
        },
      },
      { $unwind: { path: "$hostel", preserveNullAndEmptyArrays: true } },
    ];

    // 🔍 Search
    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
            { "hostel.hostelName": { $regex: search, $options: "i" } },
          ],
        },
      });
    }

    // Count pipeline
    const countPipeline = [...pipeline, { $count: "total" }];
    const countResult = await HostelReview.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    // Data pipeline
    pipeline.push(
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
    );

    const data = await HostelReview.aggregate(pipeline);

    res.json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data,
    });
  } catch (error) {
    console.error("ADMIN HOSTEL REVIEW SEARCH ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch hostel reviews",
    });
  }
};

/* ================= ADMIN: APPROVE / REJECT ================= */

export const updateHostelReviewStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // approved | rejected

    if (!["approved", "rejected"].includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid status" });
    }

    const review = await HostelReview.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    );

    res.json({
      success: true,
      message: "Review status updated",
      data: review,
    });
  } catch (error) {
    console.error("UPDATE HOSTEL REVIEW STATUS ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update status",
    });
  }
};

/* ================= ADMIN: SOFT DELETE ================= */

export const softDeleteHostelReview = async (req, res) => {
  try {
    const { id } = req.params;

    await HostelReview.findByIdAndUpdate(id, {
      isDeleted: true,
      deletedAt: new Date(),
    });

    res.json({
      success: true,
      message: "Review deleted (soft)",
    });
  } catch (error) {
    console.error("SOFT DELETE HOSTEL REVIEW ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete review",
    });
  }
};
