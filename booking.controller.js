// =======================================================================
// src/controllers/booking-controller.js
// MERGED VERSION (MongoDB + JSON Fallback + Google Calendar Sync + Simple CRUD)
// =======================================================================

import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";
import { google } from "googleapis";
import fileUtils from "../../utils/fileutils.js";
import { fileURLToPath } from "url";
import Booking from "../models/booking.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const bookingsPath = path.join(__dirname, "..", "data", "bookings.json");
const SECRET_KEY = process.env.JWT_SECRET || "your_jwt_secret_here";

// =======================================================================
// JSON READ / WRITE HELPERS (Fallback)
// =======================================================================

function readBookings() {
    try {
        if (fileUtils) return fileUtils.readJSON(bookingsPath);
        if (!fs.existsSync(bookingsPath)) return [];
        return JSON.parse(fs.readFileSync(bookingsPath, "utf8") || "[]");
    } catch (err) {
        console.error("❌ Error reading bookings:", err);
        return [];
    }
}

function saveBookings(bookings) {
    try {
        if (fileUtils) return fileUtils.writeJSON(bookingsPath, bookings);
        fs.writeFileSync(bookingsPath, JSON.stringify(bookings, null, 2));
    } catch (err) {
        console.error("❌ Error saving bookings:", err);
    }
}

// =======================================================================
// GOOGLE CLIENT LOADER
// =======================================================================

function getGoogleClient(tokens) {
    const oAuth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        process.env.GOOGLE_REDIRECT_URI
    );
    oAuth2Client.setCredentials(tokens);
    return oAuth2Client;
}

// =======================================================================
// AUTH MIDDLEWARE USED BY ROUTES
// =======================================================================

export const authenticate = (req, res, next) => {
    const header = req.headers["authorization"];
    if (!header) return res.status(401).json({ error: "Missing Authorization header" });

    const token = header.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Invalid token" });

    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        req.user = decoded;
        req.userId = decoded.id;
        next();
    } catch {
        return res.status(401).json({ error: "Invalid or expired token" });
    }
};

// =======================================================================
// MAIN BOOKING CONTROLLER
// =======================================================================

const controller = {

    // ------------------------------------------------------------------
    // SIMPLE CREATE BOOKING (from 2nd controller)
    // ------------------------------------------------------------------
    async simpleCreate(req, res) {
        try {
            const newBooking = await Booking.create(req.body);
            res.json(newBooking);
        } catch (e) {
            res.status(500).json({ message: e.message });
        }
    },

    // ------------------------------------------------------------------
    // SIMPLE GET BOOKINGS (from 2nd controller)
    // ------------------------------------------------------------------
    async simpleGet(req, res) {
        try {
            const bookings = readBookings();
            res.json(bookings);
        } catch (e) {
            res.status(500).json({ message: e.message });
        }
    },

    // ------------------------------------------------------------------
    // GET BOOKINGS (User-Based, Mongo + JSON Fallback)
    // ------------------------------------------------------------------
    async getBookings(req, res) {
        try {
            let mongoAvailable = true;

            try { await Booking.findOne(); } 
            catch { mongoAvailable = false; }

            if (mongoAvailable) {
                const bookings = await Booking.find({ user: req.userId });
                return res.json({ bookings });
            }

            const all = readBookings();
            const bookings = all.filter(b => b.userId === req.userId);
            return res.json({ bookings });

        } catch (err) {
            console.error("❌ Get Bookings Error:", err);
            res.status(500).json({ error: "Failed to fetch bookings" });
        }
    },

    // ------------------------------------------------------------------
    // CREATE BOOKING (Mongo + JSON + Google Calendar)
    // ------------------------------------------------------------------
    async createBooking(req, res) {
        try {
            const {
                providerId,
                providerName,
                service,
                when,
                notes,
                duration,
                calendarSync
            } = req.body;

            if (!service || !when) {
                return res.status(400).json({ error: "Service and date/time are required" });
            }

            let googleEventId = null;

            // Google sync
            if (calendarSync && req.user.googleTokens) {
                try {
                    const oAuth2Client = getGoogleClient(req.user.googleTokens);
                    const calendar = google.calendar({ version: "v3", auth: oAuth2Client });

                    const start = new Date(when);
                    const end = new Date(start.getTime() + (duration || 60) * 60000);

                    const event = {
                        summary: service,
                        description: notes || "",
                        start: { dateTime: start.toISOString() },
                        end: { dateTime: end.toISOString() }
                    };

                    const result = await calendar.events.insert({
                        calendarId: "primary",
                        requestBody: event
                    });

                    googleEventId = result.data.id;
                } catch (err) {
                    console.error("❌ Google Sync Failed:", err);
                }
            }

            // Try MongoDB first
            try {
                const booking = await Booking.create({
                    user: req.userId,
                    provider: providerId,
                    providerName,
                    service,
                    when,
                    notes,
                    duration: duration || 60,
                    calendarSync: !!calendarSync,
                    googleEventId,
                    status: "pending"
                });

                return res.json({ success: true, booking });
            } catch {
                console.warn("⚠ MongoDB unavailable, using JSON fallback");
            }

            // JSON fallback
            const bookings = readBookings();
            const newBooking = {
                id: Date.now().toString(),
                userId: req.userId,
                providerId,
                providerName,
                service,
                when,
                notes,
                duration: duration || 60,
                calendarSync: !!calendarSync,
                googleEventId,
                status: "pending"
            };

            bookings.push(newBooking);
            saveBookings(bookings);

            return res.json({ success: true, booking: newBooking });

        } catch (err) {
            console.error("❌ Create Booking Error:", err);
            res.status(500).json({ error: "Internal server error" });
        }
    },

    // ------------------------------------------------------------------
    // UPDATE / RESCHEDULE
    // ------------------------------------------------------------------
    async updateBooking(req, res) {
        try {
            const id = req.params.id;
            const updates = req.body;

            let mongoAvailable = true;
            try { await Booking.findOne(); }
            catch { mongoAvailable = false; }

            if (mongoAvailable) {
                const booking = await Booking.findById(id);
                if (!booking) return res.status(404).json({ error: "Booking not found" });

                // Google update
                if (booking.calendarSync && booking.googleEventId && req.user.googleTokens) {
                    try {
                        const oAuth2Client = getGoogleClient(req.user.googleTokens);
                        const calendar = google.calendar({ version: "v3", auth: oAuth2Client });

                        const start = new Date(updates.when || booking.when);
                        const end = new Date(start.getTime() + (updates.duration || booking.duration) * 60000);

                        await calendar.events.update({
                            calendarId: "primary",
                            eventId: booking.googleEventId,
                            requestBody: {
                                summary: updates.service || booking.service,
                                description: updates.notes || booking.notes,
                                start: { dateTime: start.toISOString() },
                                end: { dateTime: end.toISOString() }
                            }
                        });
                    } catch (err) {
                        console.error("❌ Google Update Error:", err);
                    }
                }

                Object.assign(booking, updates, { status: "rescheduled" });
                await booking.save();

                return res.json({ success: true, booking });
            }

            // JSON fallback
            const list = readBookings();
            const booking = list.find(b => b.id == id);
            if (!booking) return res.status(404).json({ error: "Booking not found" });

            Object.assign(booking, updates, { status: "rescheduled" });
            saveBookings(list);

            return res.json({ success: true, booking });

        } catch (err) {
            console.error("❌ Update Error:", err);
            res.status(500).json({ error: "Failed to update booking" });
        }
    },

    // ------------------------------------------------------------------
    // CANCEL BOOKING
    // ------------------------------------------------------------------
    async cancelBooking(req, res) {
        try {
            const id = req.params.id;

            let mongoAvailable = true;
            try { await Booking.findOne(); }
            catch { mongoAvailable = false; }

            if (mongoAvailable) {
                const booking = await Booking.findById(id);
                if (!booking) return res.status(404).json({ error: "Not found" });

                if (booking.calendarSync && booking.googleEventId && req.user.googleTokens) {
                    try {
                        const oAuth2Client = getGoogleClient(req.user.googleTokens);
                        const calendar = google.calendar({ version: "v3", auth: oAuth2Client });
                        await calendar.events.delete({
                            calendarId: "primary",
                            eventId: booking.googleEventId
                        });
                    } catch (err) {
                        console.warn("⚠ Google Delete Failed:", err);
                    }
                }

                booking.status = "cancelled";
                await booking.save();
                return res.json({ success: true, booking });
            }

            const bookings = readBookings();
            const booking = bookings.find(b => b.id == id);
            if (!booking) return res.status(404).json({ error: "Not found" });

            booking.status = "cancelled";
            saveBookings(bookings);

            return res.json({ success: true, booking });

        } catch (err) {
            console.error("❌ Cancel Error:", err);
            res.status(500).json({ error: "Failed to cancel booking" });
        }
    },

    // ------------------------------------------------------------------
    // DELETE BOOKING
    // ------------------------------------------------------------------
    async deleteBooking(req, res) {
        try {
            const id = req.params.id;

            let mongoAvailable = true;
            try { await Booking.findOne(); } 
            catch { mongoAvailable = false; }

            if (mongoAvailable) {
                await Booking.findByIdAndDelete(id);
                return res.json({ deleted: true });
            }

            let bookings = readBookings();
            bookings = bookings.filter(b => b.id != id);
            saveBookings(bookings);

            res.json({ deleted: true });

        } catch (err) {
            console.error("❌ Delete Error:", err);
            res.status(500).json({ error: "Failed to delete booking" });
        }
    },

    // ------------------------------------------------------------------
    // MARK AS COMPLETED
    // ------------------------------------------------------------------
    async completeBooking(req, res) {
        try {
            const id = req.params.id;

            let mongoAvailable = true;
            try { await Booking.findOne(); }
            catch { mongoAvailable = false; }

            if (mongoAvailable) {
                const booking = await Booking.findById(id);
                if (!booking) return res.status(404).json({ error: "Not found" });
                booking.status = "completed";
                await booking.save();
                return res.json({ success: true, booking });
            }

            const bookings = readBookings();
            const booking = bookings.find(b => b.id == id);
            if (!booking) return res.status(404).json({ error: "Not found" });

            booking.status = "completed";
            saveBookings(bookings);

            res.json({ success: true, booking });

        } catch (err) {
            console.error("❌ Complete Error:", err);
            res.status(500).json({ error: "Failed to complete booking" });
        }
    },

    // ------------------------------------------------------------------
    // PROVIDER / ADMIN STATUS UPDATE
    // ------------------------------------------------------------------
    async updateStatus(req, res) {
        try {
            const id = req.params.id;
            const { status } = req.body;

            if (!status) return res.status(400).json({ error: "Status is required" });

            let mongoAvailable = true;
            try { await Booking.findOne(); }
            catch { mongoAvailable = false; }

            if (mongoAvailable) {
                const booking = await Booking.findById(id);
                if (!booking) return res.status(404).json({ error: "Booking not found" });

                booking.status = status;
                await booking.save();
                return res.json({ success: true, booking });
            }

            const bookings = readBookings();
            const booking = bookings.find(b => b.id == id);
            if (!booking) return res.status(404).json({ error: "Booking not found" });

            booking.status = status;
            saveBookings(bookings);

            return res.json({ success: true, booking });

        } catch (err) {
            console.error("❌ Status Update Error:", err);
            res.status(500).json({ error: "Failed to update booking status" });
        }
    }
};

export default controller;




