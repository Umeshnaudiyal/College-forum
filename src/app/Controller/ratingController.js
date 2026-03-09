import ratingschema from "../models/ratingschema.js";
// CREATE RATING
// -----------------------------
export const createRating = async (req, res) => {
  try {
    const data = req.body;

    if (!data.collegeId)
      return res.status(400).json({
        success: false,
        msg: "collegeId is required",
      });

    if (!data.email)
      return res.status(400).json({
        success: false,
        msg: "Email is required",
      });

    // Normalize email
    data.email = data.email.toLowerCase();

    // 🔍 Check existing (active) rating
    const existingRating = await ratingschema.findOne({
      collegeId: data.collegeId,
      email: data.email,
      isDeleted: false,
    });

    if (existingRating) {
      return res.status(409).json({
        success: false,
        msg: "You have already submitted a rating for this college",
      });
    }

    const newRating = await ratingschema.create(data);

    res.status(201).json({
      success: true,
      msg: "Rating submitted successfully and sent for approval",
      data: newRating,
    });
  } catch (err) {
    // 🔐 Mongo unique index safety
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        msg: "You have already submitted a rating for this college",
      });
    }

    console.error("CREATE RATING ERROR:", err);
    res.status(500).json({
      success: false,
      msg: "Something went wrong",
    });
  }
};

// -----------------------------
// GET RATINGS (ALL OR BY COLLEGE)
// -----------------------------
export const getRatings = async (req, res) => {
  try {
    const { collegeid } = req.params;

    let query = {
      $and: [
        {
          $or: [
            { status: "approved" },
            { status: { $exists: false } }, // old data
          ],
        },
        {
          $or: [
            { isDeleted: false },
            { isDeleted: { $exists: false } }, // old data
          ],
        },
      ],
    };

    if (collegeid) {
      query.collegeId = collegeid;
    }

    const ratings = await ratingschema.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: ratings.length,
      data: ratings,
    });
  } catch (err) {
    console.error("GET RATINGS ERROR:", err);
    res.status(500).json({ success: false, msg: err.message });
  }
};

export const getAllRatingsForAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";

    const skip = (page - 1) * limit;

    // ✅ Base filter (soft delete + backward compatibility)
    let matchStage = {
      $or: [{ isDeleted: false }, { isDeleted: { $exists: false } }],
    };

    // ✅ Aggregation pipeline
    let pipeline = [
      {
        $match: matchStage,
      },
      {
        // 🔗 Join with College collection
        $lookup: {
          from: "colleges", // ⚠️ must be EXACT collection name in MongoDB
          localField: "collegeId",
          foreignField: "_id",
          as: "college",
        },
      },
      {
        $unwind: {
          path: "$college",
          preserveNullAndEmptyArrays: true,
        },
      },
    ];

    // 🔍 Search filter
    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
            { "college.collegeName": { $regex: search, $options: "i" } },
          ],
        },
      });
    }

    // 📊 Count total
    const countPipeline = [...pipeline, { $count: "total" }];
    const countResult = await ratingschema.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    // 📄 Pagination + sort
    pipeline.push(
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
    );

    const data = await ratingschema.aggregate(pipeline);

    res.json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: data.map((r) => ({
        ...r,
        collegeId: r.college || null, // 👈 keep frontend unchanged
      })),
    });
  } catch (err) {
    console.error("ADMIN RATINGS PAGINATION ERROR:", err);
    res.status(500).json({ success: false, msg: err.message });
  }
};

export const updateRatingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // "approved" | "rejected"

    const rating = await ratingschema.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    );

    res.json({
      success: true,
      message: "Rating status updated",
      data: rating,
    });
  } catch (err) {
    res.status(500).json({ success: false, msg: err.message });
  }
};

export const softDeleteRating = async (req, res) => {
  try {
    const { id } = req.params;

    await ratingschema.findByIdAndUpdate(id, {
      isDeleted: true,
      deletedAt: new Date(),
    });

    res.json({
      success: true,
      message: "Rating deleted (soft)",
    });
  } catch (err) {
    res.status(500).json({ success: false, msg: err.message });
  }
};

export const updateMyRating = async (req, res) => {
  try {
    const { collegeId, email, rating, message, categories } = req.body;

    const updated = await ratingschema.findOneAndUpdate(
      { collegeId, email: email.toLowerCase(), isDeleted: false },
      {
        rating,
        message,
        categories,
        status: "pending", // re-approval
      },
      { new: true },
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        msg: "Rating not found",
      });
    }

    res.json({
      success: true,
      msg: "Rating updated and sent for re-approval",
      data: updated,
    });
  } catch (err) {
    res.status(500).json({ success: false, msg: err.message });
  }
};
