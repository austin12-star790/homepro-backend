// src/controllers/customer-controller.js

import User from "../models/User.js";
import Provider from "../models/provider.js";
import Booking from "../models/booking.js";

const controller = {
    // -----------------------------
    // PROFILE
    // -----------------------------
    async getProfile(req, res) {
        try {
            const user = await User.findById(req.user.id).select("-password");
            return res.status(200).json(user);
        } catch (err) {
            return res.status(500).json({ error: "Unable to fetch profile" });
        }
    },

    async updateProfile(req, res) {
        try {
            await User.findByIdAndUpdate(req.user.id, req.body);
            return res.status(200).json({ message: "Profile updated" });
        } catch (err) {
            return res.status(500).json({ error: "Failed to update profile" });
        }
    },

    // -----------------------------
    // PROVIDER LISTING
    // -----------------------------
    async getProviders(req, res) {
        try {
            const providers = await Provider.find().select("-password");
            return res.status(200).json(providers);
        } catch (err) {
            return res.status(500).json({ error: "Failed to fetch providers" });
        }
    },

    async getProviderDetails(req, res) {
        try {
            const provider = await Provider.findById(req.params.id).select("-password");
            return res.status(200).json(provider);
        } catch (err) {
            return res.status(500).json({ error: "Unable to fetch provider details" });
        }
    },

    // -----------------------------
    // BOOKINGS
    // -----------------------------
    async createBooking(req, res) {
        try {
            const booking = await Booking.create({
                customer: req.user.id,
                provider: req.body.providerId,
                service: req.body.service,
                date: req.body.date,
                notes: req.body.notes
            });

            return res.status(201).json({
                message: "Booking created",
                booking
            });
        } catch (err) {
            return res.status(500).json({ error: "Failed to create booking" });
        }
    },

    async getMyBookings(req, res) {
        try {
            const bookings = await Booking.find({ customer: req.user.id }).populate("provider");
            return res.status(200).json(bookings);
        } catch (err) {
            return res.status(500).json({ error: "Unable to fetch bookings" });
        }
    },

    async getBookingDetails(req, res) {
        try {
            const booking = await Booking.findById(req.params.id).populate("provider customer");
            return res.status(200).json(booking);
        } catch (err) {
            return res.status(500).json({ error: "Booking not found" });
        }
    },

    async cancelBooking(req, res) {
        try {
            await Booking.findByIdAndUpdate(req.params.id, { status: "cancelled" });
            return res.status(200).json({ message: "Booking cancelled" });
        } catch (err) {
            return res.status(500).json({ error: "Unable to cancel booking" });
        }
    }
};

export default controller;

