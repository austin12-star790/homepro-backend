const twilio = require('twilio');

const client = twilio(
    process.env.TWILIO_SID,
    process.env.TWILIO_TOKEN
);

const smsService = {
    async send(phone, message) {
        try {
            if (!phone) return;
            await client.messages.create({
                to: phone,
                from: process.env.TWILIO_FROM,
                body: message,
            });
        } catch (err) {
            console.error('SMS error:', err);
        }
    },
};

module.exports = smsService;
