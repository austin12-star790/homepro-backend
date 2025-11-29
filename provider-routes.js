// src/routes/provider-routes.js
import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import providerController from "../controllers/providers.controller.js";

const router = express.Router();

/**
 * Provider Routes for HomePro Connect
 * -----------------------------------
 * /providers/
 *   GET /me                     -> Get provider profile
 *   PUT /me                     -> Update provider profile
 *   GET /bookings/pending       -> List pending service bookings
 *   GET /bookings/active        -> List active jobs
 *   GET /bookings/history       -> Completed job history
 *   POST /bookings/:id/accept   -> Accept a booking request
 *   POST /bookings/:id/decline  -> Decline a booking request
 *   POST /bookings/:id/complete -> Mark job as completed
 */

// Get current provider profile
router.get('/me', authMiddleware(), providerController.getProfile);

// Update provider profile
router.put('/me', authMiddleware(), providerController.updateProfile);

// Booking lists
router.get('/bookings/pending', authMiddleware(), providerController.getPendingBookings);
router.get('/bookings/active', authMiddleware(), providerController.getActiveBookings);
router.get('/bookings/history', authMiddleware(), providerController.getBookingHistory);

// Booking actions
router.post('/bookings/:id/accept', authMiddleware(), providerController.acceptBooking);
router.post('/bookings/:id/decline', authMiddleware(), providerController.declineBooking);
router.post('/bookings/:id/complete', authMiddleware(), providerController.completeBooking);

export default router;

