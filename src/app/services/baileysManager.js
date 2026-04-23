import makeWASocket, {
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason,
  Browsers, // ← import this
} from "@whiskeysockets/baileys";

import fs from "fs";
import path from "path";
import QRCode from "qrcode";
import { users, lastQR } from "../socket/socket.js";

export const sessions = {};
export const sessionStatus = {};
export const reconnectAttempts = {};

const sendToUser = (userId, data) => {
  const ws = users[userId];
  if (!ws || ws.readyState !== 1) return;
  ws.send(JSON.stringify(data));
};

// ─── Anti-ban: human-like random sleep ───────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

export const startWhatsApp = async (userId) => {
  try {
    if (sessions[userId]) {
      console.log("Session already running:", userId);
      return sessions[userId];
    }

    const sessionPath = path.join(process.cwd(), "sessions", userId);
    const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      auth: state,
      version,
      // FIX 1: Use official Baileys browser preset — not a custom string
      browser: Browsers.macOS("Desktop"),
      printQRInTerminal: false,
      syncFullHistory: false,
      // FIX 2: Appear as a real active session
      markOnlineOnConnect: true,
      connectTimeoutMs: 60000,
      // FIX 3: Don't sync all contacts/groups on startup (reduces traffic spike)
      shouldSyncHistoryMessage: () => false,
      // FIX 4: Only generate keys for needed message types
      generateHighQualityLinkPreview: false,
    });

    sessions[userId] = sock;
    sessionStatus[userId] = "starting";

    sock.ev.on(
      "connection.update",
      async ({ connection, qr, lastDisconnect }) => {
        if (qr) {
          const qrImage = await QRCode.toDataURL(qr);
          lastQR[userId] = qrImage;
          sessionStatus[userId] = "qr";
          sendToUser(userId, { type: "qr", qr: qrImage });
        }

        if (connection === "open") {
          console.log("WHATSAPP CONNECTED:", userId);
          sessionStatus[userId] = "connected";
          reconnectAttempts[userId] = 0;
          const number = sock?.user?.id?.split(":")[0];
          delete lastQR[userId];
          sendToUser(userId, { type: "connected", number });
        }

        if (connection === "close") {
          const statusCode = lastDisconnect?.error?.output?.statusCode;
          console.log("Connection closed:", statusCode);
          delete sessions[userId];
          sessionStatus[userId] = "disconnected";

          if (statusCode === DisconnectReason.loggedOut) {
            const sessionFolder = path.join(process.cwd(), "sessions", userId);
            if (fs.existsSync(sessionFolder)) {
              fs.rmSync(sessionFolder, { recursive: true, force: true });
            }
            delete sessions[userId];
            delete reconnectAttempts[userId];
            delete lastQR[userId];
            sendToUser(userId, { type: "loggedOut" });
            return;
          }

          if (statusCode === 515) {
            setTimeout(() => startWhatsApp(userId), 2000);
            return;
          }

          reconnectAttempts[userId] = (reconnectAttempts[userId] || 0) + 1;

          if (reconnectAttempts[userId] > 5) {
            delete sessions[userId];
            sessionStatus[userId] = "failed";
            sendToUser(userId, {
              type: "failed",
              message: "Max reconnect attempts reached. Please scan QR again.",
            });
            return;
          }

          const delay = Math.min(5000 * reconnectAttempts[userId], 30000);
          setTimeout(() => startWhatsApp(userId), delay);
        }
      },
    );

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("messages.upsert", ({ messages }) => {
      const msg = messages[0];
      if (!msg || msg.key.fromMe) return;
      const text =
        msg.message?.conversation ||
        msg.message?.extendedTextMessage?.text ||
        "";
      sendToUser(userId, { type: "message", from: msg.key.remoteJid, text });
    });

    return sock;
  } catch (error) {
    console.log("WhatsApp start error:", error);
  }
};

// FIX 5: Stagger session restores — one every 5 seconds, not all at once
export const restoreSessions = async () => {
  try {
    const sessionsPath = path.join(process.cwd(), "sessions");
    if (!fs.existsSync(sessionsPath)) return;

    const usersFolders = fs.readdirSync(sessionsPath);
    let delay = 0;

    for (const userId of usersFolders) {
      if (!sessions[userId]) {
        console.log(`Restoring session in ${delay / 1000}s:`, userId);
        setTimeout(() => startWhatsApp(userId), delay);
        delay += 5000; // stagger by 5s per session
      }
    }
  } catch (error) {
    console.log("Session restore error:", error);
  }
};
