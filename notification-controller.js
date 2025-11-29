// src/controllers/notification-controller.js

import Notification from "../models/notification.js";

export const notificationController = {
  getNotifications: async (req, res) => {
    try {
      const notifications = await Notification.find({ userId: req.user.id })
        .sort({ createdAt: -1 });
      res.json(notifications);
    } catch (err) {
      console.error("❌ Get notifications error:", err);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  },

  markRead: async (req, res) => {
    try {
      await Notification.findByIdAndUpdate(req.params.id, { read: true });
      res.json({ message: "Notification read" });
    } catch (err) {
      console.error("❌ Mark notification read error:", err);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  },

  clearAll: async (req, res) => {
    try {
      await Notification.deleteMany({ userId: req.user.id });
      res.json({ message: "All notifications cleared" });
    } catch (err) {
      console.error("❌ Clear notifications error:", err);
      res.status(500).json({ error: "Failed to clear notifications" });
    }
  },
};

