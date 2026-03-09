

import WhatsappMessage from "../models/whatsapp-message-schema.js";
import fs from "fs";
import { sessions } from "../services/baileysManager.js";


// SEND TEXT MESSAGE
export const sendTextMessage = async (req, res) => {
    try {

        const { userId, phone, message } = req.body;

        const sock = sessions[userId];

        if (!sock) {
            return res.status(400).json({
                success: false,
                message: "WhatsApp not connected",
            });
        }

        const jid = `91${phone}@s.whatsapp.net`;

        await sock.sendMessage(jid, { text: message });

        const saved = await WhatsappMessage.create({
            userId,
            from: userId,
            to: phone,
            message,
            type: "text",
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



// SEND MEDIA MESSAGE (PDF / IMAGE / FILE)
export const sendMediaMessage = async (req, res) => {
    try {

        const { userId, phone } = req.body;

        const sock = sessions[userId];

        if (!sock) {
            return res.status(400).json({
                success: false,
                message: "WhatsApp not connected",
            });
        }

        const file = req.file;

        const jid = `91${phone}@s.whatsapp.net`;

        const buffer = fs.readFileSync(file.path);

        await sock.sendMessage(jid, {
            document: buffer,
            mimetype: file.mimetype,
            fileName: file.originalname,
        });

        const saved = await WhatsappMessage.create({
            userId,
            from: userId,
            to: phone,
            type: "document",
            mediaUrl: file.path,
        });

        res.json({
            success: true,
            data: saved,
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Failed to send media",
        });
    }
};



// GET CHAT HISTORY
export const getMessages = async (req, res) => {

    try {

        const { userId, phone } = req.params;

        const messages = await WhatsappMessage.find({
            userId,
            $or: [{ from: phone }, { to: phone }],
        }).sort({ createdAt: 1 });

        res.json(messages);

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Failed to fetch messages",
        });

    }

};