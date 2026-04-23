import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import http from "http";
import { WebSocketServer } from "ws";

import database from "./config/db.js";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import whatsappRoutes from "./routes/whatsappRoutes.js";

import "dotenv/config";

import { startCronJobs } from "./app/cron/cronRunner.js";
import { initSocket } from "./app/socket/socket.js";
import { restoreSessions } from "./app/services/baileysManager.js";

export let wss;

export default async function main() {
  const PORT = process.env.PORT || 30015;

  // Start CRON jobs
  startCronJobs();

  // Connect Database
  await database();

  const app = express();

  app.use(
    cors({
      origin: "*",
    }),
  );

  app.use(bodyParser.json());

  // Static uploads
  app.use("/apis/assets/uploads", express.static("uploads"));

  /*
  ===============================
  ROUTES
  ===============================
  */

  app.use("/apis/whatsapp", whatsappRoutes);
  app.use("/apis/backend-auth", authRoutes);
  app.use("/apis/admin", adminRoutes);

  app.all("/apis", (req, res) => {
    res.send({
      msg: "Welcome to the College Forum's API's",
      status: 200,
    });
  });

  /*
  ===============================
  HTTP SERVER
  ===============================
  */

  const server = http.createServer(app);

  /*
  ===============================
  WEBSOCKET SERVER
  ===============================
  */

  const socketServer = http.createServer();

  wss = new WebSocketServer({ server: socketServer });

  socketServer.listen(8011, () => {
    console.log("WebSocket running on 8011");
  });

  initSocket(wss);

  /*
  ===============================
  START SERVER
  ===============================
  */

  server.listen(PORT, async () => {
    console.log(`Server running on PORT: ${PORT}`);
    await restoreSessions();
  });
}
