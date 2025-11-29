
const emitter = require('../../utils/event-emitter');
const notificationService = require('./notification-service');
const chatService = require('../chat/chat-service');

// Booking updates
emitter.on('booking_status_changed', async ({ user, booking, status }) => {
    try {
        await notificationService.send({
            user,
            title: 'Booking Update',
            message: `Your booking #${booking._id} is now ${status}`,
            type: 'booking',
        });
    } catch (err) {
        console.error('Notification event handler error (booking_status_changed):', err);
    }
});

// Chat messages
emitter.on('chat_message', ({ message, receiverId }) => {
    // For real-time, Socket.io listeners will push this
});

// Chat read receipts
emitter.on('chat_read', ({ userId, chatId }) => {
    // Notify sender about read status
});
