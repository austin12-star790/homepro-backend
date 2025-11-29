const Notification = require('../models/notification');
const emailService = require('./email-service');
const smsService = require('./sms-service');
const pushService = require('./push-service');

const notificationService = {
    async send({ user, title, message, type = 'system' }) {
        try {
            // Save in DB
            await Notification.create({ user: user._id, title, message, type });

            // Send Email
            if (user.email) {
                try { await emailService.send(user.email, title, message); } catch (e) { console.error('Email send failed:', e); }
            }

            // Send SMS
            if (user.phone) {
                try { await smsService.send(user.phone, message); } catch (e) { console.error('SMS send failed:', e); }
            }

            // Send Push
            try { await pushService.sendToUser(user, title, message); } catch (e) { console.error('Push send failed:', e); }
        } catch (err) {
            console.error('Notification service error:', err);
        }
    }
};

module.exports = notificationService;
