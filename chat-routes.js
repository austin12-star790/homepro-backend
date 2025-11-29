// src/routes/chat-routes.js

import express from "express";
import multer from "multer";

import auth from "../middlewares/auth.middleware.js";
import chatController from "../controllers/chat-controller.js";

const router = express.Router();

// Configure file upload (supports multiple attachments)
const upload = multer({ dest: "uploads/" });

// ----------------------------
// Conversations
// ----------------------------

// Get all conversations for logged-in user
router.get("/conversations", auth(), chatController.getConversations);

// Get unread message count
router.get("/unread/count", auth(), chatController.getUnreadCount);

// ----------------------------
// Messages
// ----------------------------

// Get messages from a conversation (user-to-user)
router.get("/:conversationId", auth(), chatController.getMessages);

// Send message (supports multiple attachments)
router.post(
    "/send",
    auth(),
    upload.array("attachments"), // keep full multi-file support
    chatController.sendMessage
);

// Mark messages in a conversation as read
router.put("/:conversationId/read", auth(), chatController.markAsRead);

export default router;

