const express = require("express");
const router = express.Router();
const { googleCallback } = require("../controllers/google.controller");
const { authenticate } = require("../controllers/booking.controller"); // JWT middleware

// Protect route with JWT
router.post("/callback", authenticate, googleCallback);

module.exports = router;
