// =====================================================================
// HomePro Connect — FINAL MERGED server.js (ESM)
// Express + Providers.json + Auth + Bookings + Nodemailer + MongoDB + Google Calendar + Admin Panel
// =====================================================================

import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import cors from "cors";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import { google } from "googleapis";
import { fileURLToPath } from "url";

// Routes & Controllers (ES Modules)
import authRoutes from "./src/routes/auth.routes.js";
import bookingRoutes from "./src/routes/booking.routes.js";
import providerRoutes from "./src/routes/provider-routes.js";
import adminRoutes from "./src/routes/admin.routes.js";

import Booking from "./src/models/booking.js";

// =====================================================================
// __dirname for ESM
// =====================================================================
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// =====================================================================
// MIDDLEWARE
// =====================================================================
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// =====================================================================
// DATABASE CONNECTION
// =====================================================================
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.error("❌ MongoDB error:", err));

// =====================================================================
// PROVIDERS JSON FILE ROUTES
// =====================================================================
const providersPath = path.join(__dirname, "src", "providers.json");

// GET: Fetch all providers
app.get("/api/providers", (req, res) => {
  fs.readFile(providersPath, "utf8", (err, data) => {
    if (err) return res.status(500).json({ error: "Error reading providers file" });
    res.json(JSON.parse(data));
  });
});

// POST: Add a provider
app.post("/api/providers", (req, res) => {
  const newProvider = req.body;
  fs.readFile(providersPath, "utf8", (err, data) => {
    if (err) return res.status(500).json({ error: "Error reading providers" });
    const providers = JSON.parse(data);
    newProvider.id = Date.now();
    providers.push(newProvider);
    fs.writeFile(providersPath, JSON.stringify(providers, null, 2), err => {
      if (err) return res.status(500).json({ error: "Error saving provider" });
      res.json({ success: true, provider: newProvider });
    });
  });
});

// =====================================================================
// HEALTH CHECK
// =====================================================================
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", server: "HomePro Connect Backend" });
});

// =====================================================================
// AUTH + BOOKING + PROVIDER ROUTES
// =====================================================================
app.use("/api/auth", authRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/providers", providerRoutes);

// =====================================================================
// ADMIN ROUTES
// =====================================================================
app.use("/api/admin", adminRoutes);

// =====================================================================
// PATCH: UPDATE BOOKING STATUS
// =====================================================================
app.patch("/api/bookings/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: "Booking not found" });

    booking.status = status;
    await booking.save();

    res.json({ booking });
  } catch (err) {
    console.error("Status update error:", err);
    res.status(500).json({ error: "Failed to update booking status" });
  }
});

// =====================================================================
// EMAIL REMINDERS — Nodemailer
// =====================================================================
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// POST: Send booking reminder email
app.post("/api/bookings/remind", async (req, res) => {
  const { email, service, provider, when } = req.body;

  if (!email) return res.status(400).json({ error: "Missing email" });

  try {
    await transporter.sendMail({
      from: `"HomePro Connect" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "📅 Booking Reminder",
      html: `
        <h2>Your Upcoming Booking</h2>
        <p><strong>Service:</strong> ${service}</p>
        <p><strong>Provider:</strong> ${provider}</p>
        <p><strong>Date & Time:</strong> ${new Date(when).toLocaleString()}</p>
        <p>This is a friendly reminder from HomePro Connect!</p>
      `,
    });

    res.json({ success: true, message: "Email reminder sent" });
  } catch (err) {
    console.error("Email error:", err);
    res.status(500).json({ error: "Failed to send email" });
  }
});

// =====================================================================
// GOOGLE CALENDAR INTEGRATION
// =====================================================================
const oAuth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

// Redirect URL for Google OAuth
app.get("/api/google/redirect", async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).send("Missing code");

  try {
    const { tokens } = await oAuth2Client.getToken(code);
    oAuth2Client.setCredentials(tokens);
    res.json({ success: true, tokens });
  } catch (err) {
    console.error("Google OAuth error:", err);
    res.status(500).json({ error: "Failed to get Google tokens" });
  }
});

// Add event to Google Calendar
async function addBookingToGoogleCalendar(event) {
  const calendar = google.calendar({ version: "v3", auth: oAuth2Client });

  try {
    const response = await calendar.events.insert({
      calendarId: "primary",
      requestBody: {
        summary: event.service,
        description: `Provider: ${event.provider}`,
        start: { dateTime: event.when },
        end: { dateTime: new Date(new Date(event.when).getTime() + 60 * 60 * 1000).toISOString() },
      },
    });
    return response.data;
  } catch (err) {
    console.error("Google Calendar error:", err);
    return null;
  }
}

// Create booking + calendar + reminder email
app.post("/api/bookings/google", async (req, res) => {
  const { userId, email, service, provider, when } = req.body;

  if (!email || !service || !provider || !when)
    return res.status(400).json({ error: "Missing required fields" });

  try {
    // Save booking
    const booking = new Booking({
      userId,
      service,
      provider,
      when,
      status: "scheduled",
      notes: ""
    });
    await booking.save();

    // Google Calendar
    const calendarEvent = { service, provider, when: new Date(when).toISOString() };
    const calendarData = await addBookingToGoogleCalendar(calendarEvent);

    // Email confirmation
    await transporter.sendMail({
      from: `"HomePro Connect" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "📅 Your Booking is Scheduled",
      html: `
        <h2>Booking Confirmation</h2>
        <p><strong>Service:</strong> ${service}</p>
        <p><strong>Provider:</strong> ${provider}</p>
        <p><strong>Date & Time:</strong> ${new Date(when).toLocaleString()}</p>
        <p>Your booking has been added to your Google Calendar.</p>
      `
    });

    res.json({ success: true, booking, googleCalendarEvent: calendarData });

  } catch (err) {
    console.error("Booking creation error:", err);
    res.status(500).json({ error: "Failed to create booking" });
  }
});

// =====================================================================
// DEFAULT ROUTE
// =====================================================================
app.get("/", (req, res) => res.send("HomePro Connect Backend Running..."));

// =====================================================================
// START SERVER
// =====================================================================
app.listen(PORT, () => console.log(`🚀 HomePro backend running on port ${PORT}`));







