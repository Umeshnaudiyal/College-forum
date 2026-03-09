
import mongoose from "mongoose";

const whatsappMessageSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        from: {
            type: String,
            required: true,
        },

        to: {
            type: String,
            required: true,
        },

        message: {
            type: String,
            default: "",
        },

        type: {
            type: String,
            enum: ["text", "image", "document", "video", "audio"],
            default: "text",
        },

        mediaUrl: {
            type: String,
            default: "",
        },

        timestamp: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

export default mongoose.model(
    "WhatsappMessage",
    whatsappMessageSchema
);