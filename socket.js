import { Server } from "socket.io";
import emitter from "./event-emitter.js";

let io;

export function initSocket(server) {
    io = new Server(server, { cors: { origin: "*" } });

    io.on("connection", (socket) => {
        console.log("User connected", socket.id);

        socket.on("join", (userId) => socket.join(userId));

        // Relay chat messages in real-time
        emitter.on("chat_message", ({ message, receiverId }) => {
            io.to(receiverId).emit("receive_message", message);
        });

        // Relay read receipts
        emitter.on("chat_read", ({ userId, chatId }) => {
            io.to(userId).emit("messages_read", { chatId });
        });

        // Booking notifications
        emitter.on("booking_status_changed", ({ user, booking, status }) => {
            io.to(user._id.toString()).emit("booking_update", { booking, status });
        });

        socket.on("disconnect", () => console.log("User disconnected", socket.id));
    });

    return io;
}
