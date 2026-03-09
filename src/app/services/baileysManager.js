
import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion
} from "@whiskeysockets/baileys";
import fs from "fs";

import QRCode from "qrcode";

import { users } from "../socket/socket.js";
import { io } from "../../app.js";
import path from "path";


export const sessionStatus = {};
export const sessions = {};
export const reconnectAttempts = {};
export const startWhatsApp = async (userId) => {

    // prevent duplicate sessions
    if (sessions[userId] && sessionStatus[userId] === "connected") {
        console.log("Session already connected for:", userId);
        return sessions[userId];
    }


    const { state, saveCreds } = await useMultiFileAuthState(
        `sessions/${userId}`
    );

    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        auth: state,
        version,
        browser: ["CollegeForum", "Chrome", "1.0.0"],
    });

    sessions[userId] = sock;



    sock.ev.on("connection.update", async (update) => {

        const { connection, qr, lastDisconnect } = update;

        console.log("CONNECTION UPDATE:", update);

        if (qr) {

            console.log("QR GENERATED");

            sessionStatus[userId] = "qr";

            const qrImage = await QRCode.toDataURL(qr);

            const socketId = users[userId];

            if (socketId) {
                io.to(socketId).emit("qr", qrImage);
            }
        }

        if (connection === "open") {

            console.log("WHATSAPP CONNECTED:", userId);

            sessionStatus[userId] = "connected";

            const socketId = users[userId];

            if (socketId) {
                io.to(socketId).emit("connected", true);
            }
        }

        if (connection === "close") {

            sessionStatus[userId] = "disconnected";

            const statusCode = lastDisconnect?.error?.output?.statusCode;

            console.log("Disconnected:", lastDisconnect?.error);

            delete sessions[userId];

            if (statusCode === 401) {

                console.log("Session logged out. Removing session files...");

                const sessionPath = path.join(process.cwd(), "sessions", userId);

                if (fs.existsSync(sessionPath)) {
                    fs.rmSync(sessionPath, { recursive: true, force: true });
                }

                setTimeout(() => startWhatsApp(userId), 3000);

            } else {

                console.log("Reconnecting in 5 seconds...");

                setTimeout(() => startWhatsApp(userId), 5000);
            }
        }

    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("messages.upsert", ({ messages }) => {

        const msg = messages[0];

        if (!msg.key.fromMe) {

            const socketId = users[userId];

            if (socketId) {
                io.to(socketId).emit("message", {
                    from: msg.key.remoteJid,
                    text: msg.message?.conversation
                });
            }
        }

    });

};

export const restoreSessions = async () => {
    try {

        const sessionsPath = path.join(process.cwd(), "sessions");

        if (!fs.existsSync(sessionsPath)) return;

        const userFolders = fs.readdirSync(sessionsPath);

        for (const userId of userFolders) {

            if (!sessions[userId]) {
                console.log("Restoring WhatsApp session:", userId);
                setTimeout(() => {
                    startWhatsApp(userId);
                }, 5000);
            }

        }

    } catch (err) {
        console.log("Session restore error:", err);
    }
};