// src/routes/customer-routes.js

import express from "express";
import auth from "../middleware/auth-middleware.js";
import controller from "../controllers/customer-controller.js";

const router = express.Router();

// --------------------
// Customer Profile
// --------------------
router.get("/me", auth("user"), controller.getProfile);
router.put("/me", auth("user"), controller.updateProfile);

// --------------------
// Browse Providers
// --------------------
router.get("/providers", auth("user"), controller.listProviders);
router.get("/providers/:id", auth("user"), controller.getProviderDetails);

// --------------------
// Bookings
// --------------------
router.post("/bookings", auth("user"), controller.createBooking);
router.get("/bookings", auth("user"), controller.getMyBookings);
router.get("/bookings/:id", auth("user"), controller.getBookingDetails);

// Cancel booking
router.put("/bookings/:id/cancel", auth("user"), controller.cancelBooking);

export default router;
