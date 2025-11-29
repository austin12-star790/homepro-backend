const admin = require('firebase-admin');

if (!admin.apps.length) {
    try {
        const creds = process.env.FCM_CREDENTIALS ? JSON.parse(process.env.FCM_CREDENTIALS) : null;
        admin.initializeApp({
            credential: creds ? admin.credential.cert(creds) : admin.credential.applicationDefault(),
        });
    } catch (err) {
        console.warn('FCM init warning:', err);
    }
}

// Try to require the User model if available (may be ESM in some setups)
let UserModel = null;
try {
    UserModel = require('../models/User');
} catch (e) {
    // ignore — caller may pass full user object
}

const pushService = {
    // sendToUser: accepts a user document/object (with fcmTokens)
    async sendToUser(user, title, message, data = {}) {
        try {
            if (!user || !user.fcmTokens || user.fcmTokens.length === 0) return;

            const payload = {
                notification: { title, body: message },
                data,
            };

            for (const token of user.fcmTokens) {
                try {
                    await admin.messaging().sendToDevice(token, payload);
                } catch (err) {
                    console.error('Push sendToDevice error for token', token, err);
                }
            }
        } catch (err) {
            console.error('Push notification error:', err);
        }
    },

    // send: convenience function that accepts either a user object or a userId
    async send(userOrId, title, message, data = {}) {
        try {
            if (!userOrId) return;

            // If passed a user object
            if (typeof userOrId === 'object' && userOrId.fcmTokens) {
                return await this.sendToUser(userOrId, title, message, data);
            }

            // If passed an id and we have a User model, load it
            if (UserModel) {
                try {
                    const user = await UserModel.findById(userOrId).lean();
                    if (!user) return;
                    return await this.sendToUser(user, title, message, data);
                } catch (err) {
                    console.error('Push: failed to load user model for id', userOrId, err);
                }
            }

            // Nothing to do if we can't resolve user
        } catch (err) {
            console.error('Push send error:', err);
        }
    },
};

module.exports = pushService;
