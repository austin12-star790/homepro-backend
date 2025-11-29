// src/services/customer-service.js

const User = require('../models/User');
const Provider = require('../models/provider');
const Service = require('../models/service');
const Booking = require('../models/booking');

const customerService = {

    // -------------------------------------------------------------
    // PROFILE
    // -------------------------------------------------------------
    async getProfile(userId) {
        try {
            const user = await User.findById(userId);
            if (!user) return { status: 404, data: { message: "User not found" }};

            return { status: 200, data: user };
        } catch {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    async updateProfile(userId, updates) {
        try {
            const updated = await User.findByIdAndUpdate(userId, updates, { new: true });
            return { status: 200, data: updated };
        } catch {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    // -------------------------------------------------------------
    // PROVIDER BROWSING
    // -------------------------------------------------------------
    async getProviders(query) {
        try {
            const filter = {};

            if (query.category) filter.categories = query.category;
            if (query.city) filter.serviceAreas = query.city;

            const providers = await Provider
                .find(filter)
                .populate("user");

            return { status: 200, data: providers };
        } catch {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    async getProviderDetails(providerId) {
        try {
            const provider = await Provider
                .findById(providerId)
                .populate("user");

            if (!provider) {
                return { status: 404, data: { message: "Provider not found" }};
            }

            return { status: 200, data: provider };
        } catch {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    // -------------------------------------------------------------
    // BOOKINGS
    // -------------------------------------------------------------
    async createBooking(userId, payload) {
        try {
            const { providerId, serviceId, date, address, notes } = payload;

            const provider = await Provider.findById(providerId);
            const service = await Service.findById(serviceId);

            if (!provider || !service) {
                return { status: 404, data: { message: "Invalid provider or service" }};
            }

            const booking = await Booking.create({
                user: userId,
                provider: providerId,
                service: serviceId,
                date,
                address,
                notes,
                price: service.basePrice,
                status: "pending"
            });

            return { status: 201, data: booking };
        } catch (err) {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    async getMyBookings(userId) {
        try {
            const bookings = await Booking
                .find({ user: userId })
                .populate("provider")
                .populate("service");

            return { status: 200, data: bookings };
        } catch {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    async getBookingDetails(userId, bookingId) {
        try {
            const booking = await Booking
                .findOne({ _id: bookingId, user: userId })
                .populate("provider")
                .populate("service");

            if (!booking) {
                return { status: 404, data: { message: "Booking not found" }};
            }

            return { status: 200, data: booking };
        } catch {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    async cancelBooking(userId, bookingId) {
        try {
            const booking = await Booking.findOne({
                _id: bookingId,
                user: userId,
                status: { $in: ["pending", "accepted"] }
            });

            if (!booking) {
                return { status: 404, data: { message: "Cannot cancel booking" }};
            }

            booking.status = "cancelled";
            await booking.save();

            return { status: 200, data: booking };
        } catch {
            return { status: 500, data: { message: "Server error" }};
        }
    }
};

module.exports = customerService;
