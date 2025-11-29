// ======================================================================
// Merged Chat Controller (ESM + Combined Direct & Conversation APIs)
// ======================================================================

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";

import chatService from "./chat-service.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/message.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadPath = path.join(__dirname, "..", "uploads");

// ---------------------------------------------
// Upload Handling (multer)
// ---------------------------------------------
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadPath),
    filename: (req, file, cb) => cb(null, Date.now() + "_" + file.originalname),
});
const upload = multer({ storage });

// ======================================================================
// CONTROLLER
// ======================================================================
const chatController = {

    // ======================================================================
    // SECTION 1: Direct Chat API (chat-service)
    // ======================================================================

    async sendMessage(req, res) {
        try {
            const senderId = req.user.id;
            const { receiverId, text } = req.body;
            const attachments = req.files ? req.files.map(f => f.path) : [];

            const message = await chatService.sendMessage(senderId, receiverId, text, attachments);
            res.status(201).json(message);
        } catch (err) {
            console.error("❌ sendMessage error:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async getMessages(req, res) {
        try {
            const userId1 = req.user.id;
            const userId2 = req.params.userId;

            const messages = await chatService.getMessages(userId1, userId2);
            res.json(messages);
        } catch (err) {
            console.error("❌ getMessages error:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async markAsRead(req, res) {
        try {
            const userId1 = req.user.id;
            const userId2 = req.params.userId;

            const result = await chatService.markAsRead(userId1, userId2);
            res.json({ message: "Messages marked as read", updated: result.modifiedCount });
        } catch (err) {
            console.error("❌ markAsRead error:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async getUnreadCount(req, res) {
        try {
            const userId = req.user.id;
            const count = await chatService.getUnreadCount(userId);
            res.json({ unreadCount: count });
        } catch (err) {
            console.error("❌ getUnreadCount error:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    // ======================================================================
    // SECTION 2: Conversation-based API (from second controller)
    // ======================================================================

    async getConversations(req, res) {
        try {
            const conversations = await Conversation.find({ members: req.user.id }).sort({ updatedAt: -1 });
            res.json(conversations);
        } catch (err) {
            console.error("❌ getConversations error:", err);
            res.status(500).json({ error: "Failed to fetch conversations" });
        }
    },

    async getUnreadCountV2(req, res) {
        try {
            const count = await Message.countDocuments({
                receiver: req.user.id,
                read: false,
            });
            res.json({ unread: count });
        } catch (err) {
            console.error("❌ getUnreadCountV2 error:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async getConversationMessages(req, res) {
        try {
            const { conversationId } = req.params;
            const messages = await Message.find({ conversationId });
            res.json(messages);
        } catch (err) {
            console.error("❌ getConversationMessages error:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async sendConversationMessage(req, res) {
        try {
            const msg = await Message.create({
                conversationId: req.body.conversationId,
                sender: req.user.id,
                receiver: req.body.receiver,
                message: req.body.message || req.body.text,
                attachments: req.files?.map(f => f.filename) || [],
            });

            await Conversation.findByIdAndUpdate(req.body.conversationId, {
                lastMessage: msg.message,
                updatedAt: Date.now(),
            });

            res.json(msg);
        } catch (err) {
            console.error("❌ sendConversationMessage error:", err);
            res.status(500).json({ message: "Server error" });
        }
    },

    async markConversationAsRead(req, res) {
        try {
            await Message.updateMany(
                { conversationId: req.params.conversationId, receiver: req.user.id },
                { read: true }
            );

            res.json({ message: "Messages marked as read" });
        } catch (err) {
            console.error("❌ markConversationAsRead error:", err);
            res.status(500).json({ message: "Server error" });
        }
    }
};

export { chatController, upload };


