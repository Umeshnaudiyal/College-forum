import { startWhatsApp } from "../services/baileysManager.js";

/*
================================
MEMORY STORES
================================
*/

export const users = {};
export const lastQR = {};

/*
================================
INIT WEBSOCKET
================================
*/

export const initSocket = (wss) => {
  wss.on("connection", (ws) => {
    console.log("WS CONNECTED");

    ws.on("message", async (msg) => {
      try {
        const data = JSON.parse(msg);

        /*
        ------------------------------
        USER REGISTER
        ------------------------------
        */

        if (data.type === "register") {
          const userId = data.userId;

          if (!userId) return;

          console.log("REGISTER EVENT:", userId);

          users[userId] = ws;

          /*
          Send cached QR if exists
          */

          if (lastQR[userId]) {
            ws.send(
              JSON.stringify({
                type: "qr",
                qr: lastQR[userId],
              }),
            );
          }
        }
      } catch (err) {
        console.log("Socket message error:", err);
      }
    });

    /*
    ------------------------------
    SOCKET CLOSED
    ------------------------------
    */

    ws.on("close", () => {
      console.log("WS DISCONNECTED");

      for (const userId in users) {
        if (users[userId] === ws) {
          delete users[userId];
          break;
        }
      }
    });

    /*
    ------------------------------
    SOCKET ERROR
    ------------------------------
    */

    ws.on("error", (err) => {
      console.log("WS ERROR:", err.message);
    });
  });
};
