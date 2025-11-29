import express from "express";
import authController from "../controllers/auth.controller.js";
import authenticate from "../middlewares/auth.middleware.js";

const router = express.Router();

// ====== AUTH ROUTES ======
router.post("/signup", authController.signup);
router.post("/login", authController.login);

// ====== 2FA ROUTES ======
router.post("/2fa/send", authenticate, authController.send2FA);
router.post("/2fa/verify", authenticate, authController.verify2FA);

export default router;

