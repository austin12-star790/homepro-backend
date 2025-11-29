// =======================================================================
// src/routes/booking.routes.js
// ES MODULE VERSION (matches controller)
// =======================================================================

import express from "express";
import controller, { authenticate } from "../controllers/booking.controller.js";
import { allowRoles } from "../middlewares/roles.js";

const router = express.Router();

// =======================================================================
// CUSTOMER ROUTES
// =======================================================================

router.post("/", authenticate, allowRoles("customer"), controller.createBooking);

router.get("/", authenticate, allowRoles("customer"), controller.getBookings);

router.put("/:id", authenticate, allowRoles("customer"), controller.updateBooking);

router.put("/:id/cancel", authenticate, allowRoles("customer"), controller.cancelBooking);

router.put("/:id/complete", authenticate, allowRoles("customer"), controller.completeBooking);

router.delete("/:id", authenticate, allowRoles("customer"), controller.deleteBooking);

// =======================================================================
// PROVIDER ROUTES
// =======================================================================

router.patch("/:id/status", authenticate, allowRoles("provider"), controller.updateStatus);

// =======================================================================
// ADMIN ROUTES
// =======================================================================

router.get("/admin/all", authenticate, allowRoles("admin"), controller.getBookings);

// =======================================================================
// EXPORT
// =======================================================================

export default router;





