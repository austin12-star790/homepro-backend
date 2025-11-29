const Message = require('../models/message');
const User = require('../models/user');
const pushService = require('../notifications/push-service');

const chatService = {

    // Generate chatId from two userIds (consistent)
    getChatId(user1, user2) {
        return [user1.toString(), user2.toString()].sort().join('_');
    },

    async sendMessage(senderId, receiverId, text, attachments = []) {
        const chatId = this.getChatId(senderId, receiverId);
        const message = await Message.create({
            chatId,
            sender: senderId,
            receiver: receiverId,
            text,
            attachments,
        });

        // Push notification
        try {
            const receiver = await User.findById(receiverId);
            const sender = await User.findById(senderId);
            if (receiver && sender) {
                await pushService.sendToUser(
                    receiver,
                    `New message from ${sender.name}`,
                    text || 'Sent an attachment',
                    { chatId }
                );
            }
        } catch (err) {
            console.error('Push notification failed:', err);
        }

        return message;
    },

    async getMessages(userId1, userId2) {
        const chatId = this.getChatId(userId1, userId2);
        return await Message.find({ chatId }).sort({ createdAt: 1 });
    },

    async markAsRead(userId1, userId2) {
        const chatId = this.getChatId(userId1, userId2);
        const result = await Message.updateMany(
            { chatId, receiver: userId1, read: false },
            { $set: { read: true, readAt: new Date() } }
        );
        return result;
    },

    async getUnreadCount(userId) {
        return await Message.countDocuments({ receiver: userId, read: false });
    },
};

module.exports = chatService;
