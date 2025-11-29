// ======================================================================
// provider-controller.js
// HomePro Connect – Provider Controller (MongoDB + JSON fallback)
// ======================================================================

import fs from "fs";
import path from "path";
import Provider from "../models/provider.js";
import Booking from "../models/booking.js";
import Service from "../models/service.js";

import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// JSON fallback file
const providersJsonPath = path.join(__dirname, "..", "data", "providers.json");

// ----------------------------------------------------------------------
// JSON Helpers
// ----------------------------------------------------------------------
function loadJsonProviders() {
    if (!fs.existsSync(providersJsonPath)) return [];
    const data = fs.readFileSync(providersJsonPath, "utf8");
    return JSON.parse(data);
}

function saveJsonProviders(list) {
    fs.writeFileSync(providersJsonPath, JSON.stringify(list, null, 2));
}

// ======================================================================
// CONTROLLER
// ======================================================================
const controller = {
    // ------------------------------------------------------------------
    // PROVIDER PROFILE
    // ------------------------------------------------------------------
    async getProfile(req, res) {
        try {
            const provider = await Provider.findById(req.user.id).select("-password");
            return res.json(provider);
        } catch (err) {
            console.error("Get provider profile error:", err);
            return res.status(500).json({ error: "Unable to fetch provider profile" });
        }
    },

    async updateProfile(req, res) {
        try {
            await Provider.findByIdAndUpdate(req.user.id, req.body);
            return res.json({ message: "Profile updated" });
        } catch (err) {
            console.error("Update provider profile error:", err);
            return res.status(500).json({ error: "Failed to update profile" });
        }
    },

    // ------------------------------------------------------------------
    // GET ALL PROVIDERS (MongoDB + JSON fallback)
    // ------------------------------------------------------------------
    async getProviders(req, res) {
        const { q, category, price } = req.query;

        try {
            let mongoAvailable = true;

            try {
                await Provider.findOne();
            } catch {
                mongoAvailable = false;
            }

            let providers = [];

            if (mongoAvailable) {
                // MongoDB mode
                const filter = {};
                if (q) filter.name = new RegExp(q, "i");
                if (category) filter.category = category;
                if (price) filter.price = price;

                providers = await Provider.find(filter).sort({ name: 1 });
            } else {
                // JSON fallback mode
                providers = loadJsonProviders();

                if (q) providers = providers.filter(p =>
                    p.name.toLowerCase().includes(q.toLowerCase())
                );
                if (category) providers = providers.filter(p => p.category === category);
                if (price) providers = providers.filter(p => p.price === price);
            }

            return res.json(providers);
        } catch (err) {
            console.error("GET providers error:", err);
            return res.status(500).json({ error: "Failed to fetch providers" });
        }
    },

    // ------------------------------------------------------------------
    // GET SINGLE PROVIDER
    // ------------------------------------------------------------------
    async getProviderById(req, res) {
        try {
            const provider = await Provider.findById(req.params.id);
            if (!provider) return res.status(404).json({ error: "Provider not found" });

            return res.json(provider);
        } catch (err) {
            console.error("GET provider error:", err);
            return res.status(500).json({ error: "Failed to fetch provider" });
        }
    },

    // ------------------------------------------------------------------
    // CREATE PROVIDER
    // ------------------------------------------------------------------
    async createProvider(req, res) {
        try {
            const provider = new Provider({
                name: req.body.name,
                category: req.body.category,
                service: req.body.service,
                price: req.body.price,
                rating: req.body.rating || 4.8,
                description: req.body.description || "",
                image: req.body.image || ""
            });

            await provider.save();

            return res.json({ success: true, provider });
        } catch (err) {
            console.error("CREATE provider error:", err);
            return res.status(500).json({ error: "Failed to create provider" });
        }
    },

    // ------------------------------------------------------------------
    // UPDATE PROVIDER
    // ------------------------------------------------------------------
    async updateProvider(req, res) {
        try {
            const updated = await Provider.findByIdAndUpdate(req.params.id, req.body, {
                new: true,
                runValidators: true
            });

            if (!updated) return res.status(404).json({ error: "Provider not found" });

            return res.json({ success: true, provider: updated });
        } catch (err) {
            console.error("UPDATE provider error:", err);
            return res.status(500).json({ error: "Failed to update provider" });
        }
    },

    // ------------------------------------------------------------------
    // DELETE PROVIDER
    // ------------------------------------------------------------------
    async deleteProvider(req, res) {
        try {
            const deleted = await Provider.findByIdAndDelete(req.params.id);
            if (!deleted) return res.status(404).json({ error: "Provider not found" });

            return res.json({ success: true });
        } catch (err) {
            console.error("DELETE provider error:", err);
            return res.status(500).json({ error: "Failed to delete provider" });
        }
    },

    // ------------------------------------------------------------------
    // SERVICES (Provider-owned)
    // ------------------------------------------------------------------
    async getMyServices(req, res) {
        try {
            const services = await Service.find({ provider: req.user.id });
            return res.json(services);
        } catch (err) {
            console.error("Get services error:", err);
            return res.status(500).json({ error: "Unable to fetch services" });
        }
    },

    async addService(req, res) {
        try {
            const service = await Service.create({
                provider: req.user.id,
                title: req.body.title,
                price: req.body.price,
                description: req.body.description
            });

            return res.json({ message: "Service added", service });
        } catch (err) {
            console.error("Add service error:", err);
            return res.status(500).json({ error: "Failed to add service" });
        }
    },

    async updateService(req, res) {
        try {
            await Service.findByIdAndUpdate(req.params.serviceId, req.body);
            return res.json({ message: "Service updated" });
        } catch (err) {
            console.error("Update service error:", err);
            return res.status(500).json({ error: "Failed to update service" });
        }
    },

    async deleteService(req, res) {
        try {
            await Service.findByIdAndDelete(req.params.serviceId);
            return res.json({ message: "Service removed" });
        } catch (err) {
            console.error("Delete service error:", err);
            return res.status(500).json({ error: "Failed to delete service" });
        }
    },

    // ------------------------------------------------------------------
    // BOOKINGS FOR PROVIDER
    // ------------------------------------------------------------------
    async getBookings(req, res) {
        try {
            const bookings = await Booking.find({ provider: req.user.id }).populate("customer");
            return res.json(bookings);
        } catch (err) {
            console.error("Get provider bookings error:", err);
            return res.status(500).json({ error: "Unable to fetch bookings" });
        }
    },

    async updateBookingStatus(req, res) {
        try {
            await Booking.findByIdAndUpdate(req.params.id, { status: req.body.status });
            return res.json({ message: "Status updated" });
        } catch (err) {
            console.error("Booking status update error:", err);
            return res.status(500).json({ error: "Failed to update status" });
        }
    },

    // Get pending bookings for provider
    async getPendingBookings(req, res) {
        try {
            const bookings = await Booking.find({ provider: req.user.id, status: "pending" }).populate("customer").populate("service");
            return res.json(bookings);
        } catch (err) {
            console.error("Get pending bookings error:", err);
            return res.status(500).json({ error: "Unable to fetch pending bookings" });
        }
    },

    // Get active bookings for provider
    async getActiveBookings(req, res) {
        try {
            const bookings = await Booking.find({ provider: req.user.id, status: "active" }).populate("customer").populate("service");
            return res.json(bookings);
        } catch (err) {
            console.error("Get active bookings error:", err);
            return res.status(500).json({ error: "Unable to fetch active bookings" });
        }
    },

    // Get booking history for provider
    async getBookingHistory(req, res) {
        try {
            const bookings = await Booking.find({ provider: req.user.id, status: "completed" }).populate("customer").populate("service");
            return res.json(bookings);
        } catch (err) {
            console.error("Get booking history error:", err);
            return res.status(500).json({ error: "Unable to fetch booking history" });
        }
    },

    // Accept a booking
    async acceptBooking(req, res) {
        try {
            await Booking.findByIdAndUpdate(req.params.id, { status: "active" });
            return res.json({ message: "Booking accepted" });
        } catch (err) {
            console.error("Accept booking error:", err);
            return res.status(500).json({ error: "Failed to accept booking" });
        }
    },

    // Decline a booking
    async declineBooking(req, res) {
        try {
            await Booking.findByIdAndUpdate(req.params.id, { status: "declined" });
            return res.json({ message: "Booking declined" });
        } catch (err) {
            console.error("Decline booking error:", err);
            return res.status(500).json({ error: "Failed to decline booking" });
        }
    },

    // Complete a booking
    async completeBooking(req, res) {
        try {
            await Booking.findByIdAndUpdate(req.params.id, { status: "completed" });
            return res.json({ message: "Booking completed" });
        } catch (err) {
            console.error("Complete booking error:", err);
            return res.status(500).json({ error: "Failed to complete booking" });
        }
    },

    // ------------------------------------------------------------------
    // JSON IMPORT / EXPORT
    // ------------------------------------------------------------------
    async importFromJson(req, res) {
        try {
            const jsonProviders = loadJsonProviders();
            await Provider.insertMany(jsonProviders);

            return res.json({ success: true, count: jsonProviders.length });
        } catch (err) {
            console.error("IMPORT error:", err);
            return res.status(500).json({ error: "Failed to import providers" });
        }
    },

    async exportToJson(req, res) {
        try {
            const providers = await Provider.find();
            saveJsonProviders(providers);

            return res.json({ success: true, message: "Providers exported to JSON" });
        } catch (err) {
            console.error("EXPORT error:", err);
            return res.status(500).json({ error: "Failed to export providers" });
        }
    },

    // ------------------------------------------------------------------
    // Simple JSON-only method (from second snippet)
    // ------------------------------------------------------------------
    async getAllJson(req, res) {
        try {
            const providers = loadJsonProviders();
            res.json(providers);
        } catch (err) {
            console.error("GET all JSON providers error:", err);
            res.status(500).json({ message: err.message });
        }
    }
};

export default controller;


