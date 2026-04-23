import express from "express";
import {
  connectWhatsApp,
  getWhatsappStatus,
  logoutWhatsApp,
  sendMessage,
} from "../app/Controller/whatsappController.js";
import {
  getMessages,
  sendMediaMessage,
  sendTextMessage,
} from "../app/Controller/whatsappmessageController.js";
import upload from "../app/middleware/uploadmulter.js";

const router = express.Router();

router.post("/connect", connectWhatsApp);

router.post("/send-message", sendMessage);

router.post("/send", sendMessage);

router.post("/logout", logoutWhatsApp);

// router.post(
//     "/send-media",
//     upload.fields([
//         { name: "document", maxCount: 1 },
//         { name: "image", maxCount: 1 },
//     ]),
//     sendMediaMessage
// );

router.get("/status/:userId", getWhatsappStatus);

router.get("/history/:userId/:phone", getMessages);

export default router;
