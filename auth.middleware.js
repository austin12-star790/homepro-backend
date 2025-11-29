// src/middleware/auth-middleware.js

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Fix __dirname for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SECRET_KEY = process.env.JWT_SECRET || "your_jwt_secret_here";

// Path to fallback JSON user storage
const usersPath = path.join(__dirname, "..", "data", "users.json");

// Fallback read for JSON users
function readUsers() {
    if (!fs.existsSync(usersPath)) return [];
    try {
        const data = fs.readFileSync(usersPath, "utf8");
        return JSON.parse(data || "[]");
    } catch (err) {
        console.error("Error reading users.json:", err);
        return [];
    }
}

// =========================================================
//   MAIN AUTH MIDDLEWARE (supports Mongo + JSON fallback)
// =========================================================
export default function auth(requiredRole = null) {
    return async (req, res, next) => {
        try {
            // Get bearer token
            const token = req.headers.authorization?.split(" ")[1];
            if (!token) {
                return res.status(401).json({ message: "Missing or invalid token" });
            }

            // Validate token
            let decoded;
            try {
                decoded = jwt.verify(token, SECRET_KEY);
            } catch (err) {
                return res.status(401).json({ message: "Invalid or expired token" });
            }

            // Try MongoDB user first
            let user = null;
            try {
                user = await User.findById(decoded.id);
            } catch {
                user = null;
            }

            // Fallback: JSON user
            if (!user) {
                const users = readUsers();
                const legacyUser = users.find((u) => u.id == decoded.id);

                if (!legacyUser) {
                    return res.status(401).json({ message: "User not found" });
                }

                user = {
                    _id: legacyUser.id,
                    email: legacyUser.email,
                    role: legacyUser.role || "user",
                };
            }

            // Role protected route?
            if (requiredRole && user.role !== requiredRole) {
                return res.status(403).json({ message: "Forbidden" });
            }

            // Attach user to request
            req.user = {
                id: user._id.toString(),
                email: user.email,
                role: user.role,
            };

            next();
        } catch (err) {
            console.error("🔴 Auth Middleware Error:", err);
            res.status(401).json({ message: "Authentication failed" });
        }
    };
}



