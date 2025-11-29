// ======================================================================
// backend/controllers/admin.controller.js
// Admin Logic (Stats, Users, Providers, Bookings) — ESM version
// ======================================================================

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// JSON paths
const usersPath = path.join(__dirname, "..", "data", "users.json");
const providersPath = path.join(__dirname, "..", "data", "providers.json");
const bookingsPath = path.join(__dirname, "..", "data", "bookings.json");

// Safe JSON reader
function readJSON(file) {
  try {
    if (!fs.existsSync(file)) return [];
    return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch (err) {
    console.error("❌ JSON Parse Error:", err);
    return [];
  }
}

// ===============================
// 1. Dashboard Stats
// ===============================
export const getStats = (req, res) => {
  const users = readJSON(usersPath);
  const providers = readJSON(providersPath);
  const bookings = readJSON(bookingsPath);

  res.json({
    success: true,
    users: users.length,
    providers: providers.length,
    bookings: bookings.length
  });
};

// ===============================
// 2. Get All Users
// ===============================
export const getAllUsers = (req, res) => {
  const users = readJSON(usersPath);
  res.json({ success: true, users });
};

// ===============================
// 3. Get Providers
// ===============================
export const getAllProviders = (req, res) => {
  const providers = readJSON(providersPath);
  res.json({ success: true, providers });
};

// ===============================
// 4. Get All Bookings
// ===============================
export const getAllBookings = (req, res) => {
  const bookings = readJSON(bookingsPath);
  res.json({ success: true, bookings });
};

// ===============================
// 5. Update Booking Status
// ===============================
export const updateBookingStatus = (req, res) => {
  const id = req.params.id;
  const { status } = req.body;

  if (!["pending", "approved", "declined", "completed"].includes(status)) {
    return res.status(400).json({
      success: false,
      error: "Invalid status value"
    });
  }

  const bookings = readJSON(bookingsPath);
  const booking = bookings.find(b => b.id == id);

  if (!booking) {
    return res.status(404).json({ success: false, error: "Booking not found" });
  }

  booking.status = status;
  fs.writeFileSync(bookingsPath, JSON.stringify(bookings, null, 2));

  res.json({
    success: true,
    message: "Booking status updated successfully",
    booking
  });
};

