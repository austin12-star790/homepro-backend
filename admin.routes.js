// ======================================================================
// backend/routes/admin.routes.js
// Admin Routes (Protected + Role-Based)
// ======================================================================

import express from "express";
import * as adminController from "../controllers/admin.controller.js";
import authenticate from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/roles.js";

const router = express.Router();

// Admin-only middleware
const adminOnly = [authenticate(), allowRoles("admin")]; 

/**
 * Admin Statistics
 */
router.get("/stats", adminOnly, adminController.getStats);

/**
 * All Users List
 */
router.get("/users", adminOnly, adminController.getAllUsers);

/**
 * All Providers List
 */
router.get("/providers", adminOnly, adminController.getAllProviders);

/**
 * All Bookings List
 */
router.get("/bookings", adminOnly, adminController.getAllBookings);

/**
 * Update Booking Status
 */
router.patch("/booking/:id/status", adminOnly, adminController.updateBookingStatus);

export default router;


