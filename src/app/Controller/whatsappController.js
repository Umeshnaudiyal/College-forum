import whatsappMessageSchema from "../models/whatsapp-message-schema.js";
import {
  startWhatsApp,
  sessions,
  sessionStatus,
  reconnectAttempts,
} from "../services/baileysManager.js";

import fs from "fs";
import path from "path";
import { users, lastQR } from "../socket/socket.js";
import {
  addToQueue,
  canSendToday,
  getDailyCount,
  getQueueLength,
  clearQueue,
} from "../utils/messagesqueue.js";

const BASE_URL = "https://collegeforum.in/apis/assets";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const MIME_MAP = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const getExtension = (url) => {
  try {
    return new URL(url).pathname.split(".").pop().toLowerCase();
  } catch {
    return url.split("?")[0].split(".").pop().toLowerCase();
  }
};

const getFileType = (url) => {
  const ext = getExtension(url);
  if (["jpg", "jpeg", "png", "webp"].includes(ext))
    return { type: "image", ext };
  if (["mp4", "mov", "avi"].includes(ext)) return { type: "video", ext };
  if (["mp3", "wav", "ogg"].includes(ext)) return { type: "audio", ext };
  if (MIME_MAP[ext]) return { type: "document", ext };
  return { type: "document", ext: "pdf" };
};

const getFullMediaUrl = (url) => {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  const clean = url.startsWith("/") ? url.slice(1) : url;
  return `${BASE_URL}/${clean}`;
};

const buildPayload = (finalMediaUrl, message) => {
  if (!finalMediaUrl) return { payload: { text: message }, type: "text" };

  const { type, ext } = getFileType(finalMediaUrl);
  const mime = MIME_MAP[ext] || "application/octet-stream";
  const fileName = finalMediaUrl.split("/").pop().split("?")[0];

  switch (type) {
    case "image":
      return {
        payload: { image: { url: finalMediaUrl }, caption: message },
        type: "image",
      };
    case "video":
      return {
        payload: { video: { url: finalMediaUrl }, caption: message },
        type: "video",
      };
    case "audio":
      return {
        payload: {
          audio: { url: finalMediaUrl, mimetype: "audio/mp4" },
          mimetype: "audio/mp4",
        },
        type: "audio",
      };
    case "document":
    default:
      return {
        payload: {
          document: {
            url: finalMediaUrl,
            mimetype: mime, // ✅ mimetype INSIDE document{}
          },
          mimetype: mime, // ✅ also top-level (Baileys needs both)
          fileName: fileName || `file.${ext}`,
          caption: message,
        },
        type: "document",
      };
  }
};

// ─── Connect ──────────────────────────────────────────────────────────────────
export const connectWhatsApp = async (req, res) => {
  const { userId } = req.body;

  // ✅ Guard restored — prevents duplicate sockets
  if (sessions[userId]) {
    return res.json({
      success: true,
      message: "Session already running",
    });
  }

  await startWhatsApp(userId);
  res.json({ success: true, message: "WhatsApp connection started" });
};

// ─── Send message ─────────────────────────────────────────────────────────────
export const sendMessage = async (req, res) => {
  try {
    const { userId, phone, message, mediaUrl } = req.body;

    if (!sessions[userId]) {
      return res.status(400).json({
        success: false,
        message: "WhatsApp not connected",
      });
    }

    // ✅ Daily limit check
    if (!canSendToday(userId)) {
      return res.status(429).json({
        success: false,
        message: `Daily limit reached for this number (${getDailyCount(userId)} sent). Resume tomorrow.`,
      });
    }

    const jid = `91${phone}@s.whatsapp.net`;
    const finalMediaUrl = mediaUrl ? getFullMediaUrl(mediaUrl) : null;
    const { payload: messagePayload, type } = buildPayload(
      finalMediaUrl,
      message,
    );

    console.log("📦 Payload:", JSON.stringify(messagePayload, null, 2));
    console.log("🔗 URL:", finalMediaUrl);
    console.log(`📊 Daily count for ${userId}: ${getDailyCount(userId)}`);

    addToQueue(userId, async () => {
      const sock = sessions[userId];

      if (!sock) {
        console.warn("⚠️ Socket gone for", userId);
        return;
      }

      try {
        console.log("⏳ Sending:", jid, new Date().toISOString());

        await sleep(jitter(2000, 5000));
        await sock.sendMessage(jid, messagePayload);

        console.log("✅ Sent:", jid);

        await whatsappMessageSchema.create({
          userId,
          from: userId,
          to: phone,
          message,
          type,
          mediaUrl: mediaUrl || "",
        });
      } catch (err) {
        console.error("❌ Send failed:", err.message);
        try {
          await sock.sendMessage(jid, messagePayload);
        } catch (fe) {
          console.error("❌ Fallback failed:", fe.message);
        }
      }
    });

    res.json({
      success: true,
      message: "Message added to queue",
      queueLength: getQueueLength(userId),
      dailySent: getDailyCount(userId),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to send message" });
  }
};

// ─── Status ───────────────────────────────────────────────────────────────────
export const getWhatsappStatus = async (req, res) => {
  const { userId } = req.params;
  const status = sessionStatus[userId] || "disconnected";
  res.json({
    status,
    connected: status === "connected",
    queueLength: getQueueLength(userId),
    dailySent: getDailyCount(userId),
  });
};

// ─── Logout ───────────────────────────────────────────────────────────────────
export const logoutWhatsApp = async (req, res) => {
  try {
    const { userId } = req.body;
    const sock = sessions[userId];

    if (sock) {
      try {
        await sock.logout();
      } catch (e) {}
      if (sock.ws) sock.ws.close();
    }

    const sessionFolder = path.join(process.cwd(), "sessions", userId);
    if (fs.existsSync(sessionFolder)) {
      fs.rmSync(sessionFolder, { recursive: true, force: true });
    }

    delete sessions[userId];
    delete reconnectAttempts[userId];
    delete sessionStatus[userId];

    // Clear their pending queue on logout
    clearQueue(userId);

    const ws = users[userId];
    if (ws?.readyState === 1) {
      ws.send(JSON.stringify({ type: "loggedOut" }));
    }

    res.json({ success: true, message: "Logged out and session cleared" });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({ success: false, message: "Failed to logout" });
  }
};
