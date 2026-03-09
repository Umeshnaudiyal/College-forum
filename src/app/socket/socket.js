import { Server } from "socket.io";


export const users = {};

export const initSocket = (io) => {

    io.on("connection", (socket) => {

        console.log("SOCKET CONNECTED:", socket.id);

        socket.on("register", (userId) => {

            console.log("REGISTER EVENT:", userId);

            users[userId] = socket.id;

        });

        socket.on("disconnect", () => {

            console.log("SOCKET DISCONNECTED:", socket.id);

            for (const userId in users) {
                if (users[userId] === socket.id) {
                    delete users[userId];
                }
            }

        });

    });

};