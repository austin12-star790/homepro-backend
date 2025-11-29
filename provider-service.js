// src/services/provider-service.js

import Provider from "../models/Provider.js";
import Booking from "../models/Booking.js";

const providerService = {
    // Profile ---------------------------------------------------------
    async getProfile(providerId) {
        try {
            const provider = await Provider.findById(providerId).populate("user");
            if (!provider) return { status: 404, data: { message: "Provider not found" }};
            return { status: 200, data: provider };
        } catch (err) {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    async updateProfile(providerId, updates) {
        try {
            const updated = await Provider.findByIdAndUpdate(providerId, updates, { new: true });
            return { status: 200, data: updated };
        } catch (err) {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    // Bookings --------------------------------------------------------
    async getBookings(providerId, status) {
        try {
            const bookings = await Booking
                .find({ provider: providerId, status })
                .populate("user")
                .populate("service");

            return { status: 200, data: bookings };
        } catch (err) {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    async acceptBooking(providerId, bookingId) {
        try {
            const booking = await Booking.findOne({
                _id: bookingId, provider: providerId, status: "pending"
            });

            if (!booking) return {
                status: 404, data: { message: "Booking not found or not pending" }
            };

            booking.status = "accepted";
            await booking.save();

            return { status: 200, data: booking };
        } catch (err) {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    async declineBooking(providerId, bookingId) {
        try {
            const booking = await Booking.findOne({
                _id: bookingId, provider: providerId, status: "pending"
            });

            if (!booking) return {
                status: 404, data: { message: "Booking not found or not pending" }
            };

            booking.status = "declined";
            await booking.save();

            return { status: 200, data: booking };
        } catch (err) {
            return { status: 500, data: { message: "Server error" }};
        }
    },

    async completeBooking(providerId, bookingId) {
        try {
            const booking = await Booking.findOne({
                _id: bookingId, provider: providerId, status: "accepted"
            });

            if (!booking) return {
                status: 404, data: { message: "Booking not found or not active" }
            };

            booking.status = "completed";
            booking.completedAt = new Date();
            await booking.save();

            return { status: 200, data: booking };
        } catch (err) {
            return { status: 500, data: { message: "Server error" }};
        }
    }
};

export default providerService;
