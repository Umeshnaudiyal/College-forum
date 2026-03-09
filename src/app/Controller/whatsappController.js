
import whatsappMessageSchema from "../models/whatsapp-message-schema.js";
import { startWhatsApp, sessions, sessionStatus } from "../services/baileysManager.js";

export const connectWhatsApp = async (req, res) => {

    const { userId } = req.body;

    if (sessions[userId]) {
        return res.json({
            success: true,
            message: "Session already running"
        });
    }

    await startWhatsApp(userId);

    res.json({
        success: true,
        message: "WhatsApp connection started"
    });

};

export const sendMessage = async (req, res) => {
    try {

        const { userId, phone, message, mediaUrl } = req.body;

        const sock = sessions[userId];

        if (!sock) {
            return res.status(400).json({
                success: false,
                message: "WhatsApp not connected",
            });
        }

        const jid = `91${phone}@s.whatsapp.net`;

        if (mediaUrl) {

            await sock.sendMessage(jid, {
                image: { url: mediaUrl },
                caption: message,
            });

        } else {

            await sock.sendMessage(jid, {
                text: message,
            });

        }

        const saved = await whatsappMessageSchema.create({
            userId,
            from: userId,
            to: phone,
            message,
            type: mediaUrl ? "image" : "text",
            mediaUrl: mediaUrl || "",
        });

        res.json({
            success: true,
            data: saved,
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            success: false,
            message: "Failed to send message",
        });

    }
};

export const getWhatsappStatus = async (req, res) => {

    const { userId } = req.params;

    const status = sessionStatus[userId] || "disconnected";

    res.json({
        status,
        connected: status === "connected"
    });

};