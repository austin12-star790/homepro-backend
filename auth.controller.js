// src/controllers/auth.controller.js  (ESM VERSION)

import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { fileURLToPath } from "url";

// Fix __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ====== CONFIG ======
const usersPath = path.join(__dirname, "..", "data", "users.json");
const SECRET_KEY = process.env.JWT_SECRET || "your_jwt_secret_here";
const JWT_EXPIRES = "1d";

// ====== HELPERS ======
function readUsers() {
    try {
        if (!fs.existsSync(usersPath)) return [];
        const data = fs.readFileSync(usersPath, "utf8");
        return JSON.parse(data || "[]");
    } catch (err) {
        console.error("Error reading users.json:", err);
        return [];
    }
}

function saveUsers(users) {
    try {
        fs.writeFileSync(usersPath, JSON.stringify(users, null, 2));
    } catch (err) {
        console.error("Error writing users.json:", err);
    }
}

function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendEmail(to, subject, body) {
    console.log("📧 Mock Email Sent:");
    console.log("To:", to);
    console.log("Subject:", subject);
    console.log("Message:", body);
}

// ===========================================================
//  SIGNUP
// ===========================================================
async function signup(req, res) {
    const { name, email, password, role = "customer" } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ error: "All fields required" });
    }

    const users = readUsers();

    if (users.find((u) => u.email === email)) {
        return res.status(400).json({ error: "Email already exists" });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    const newUser = {
        id: Date.now(),
        name,
        email,
        password: hashedPassword,
        role,
        phone: "",
        avatarUrl: "/img/default-avatar.png",
        googleTokens: null,

        // 2FA fields
        twoFAEnabled: false,
        twoFACode: null,
        twoFACodeExpires: null,
    };

    users.push(newUser);
    saveUsers(users);

    const token = jwt.sign(
        { id: newUser.id, email: newUser.email, role: newUser.role },
        SECRET_KEY,
        { expiresIn: JWT_EXPIRES }
    );

    res.json({
        token,
        user: {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
        },
    });
}

// ===========================================================
//  LOGIN
// ===========================================================
async function login(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "All fields required" });
    }

    const users = readUsers();
    const user = users.find((u) => u.email === email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
        return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        SECRET_KEY,
        { expiresIn: JWT_EXPIRES }
    );

    res.json({
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
        twoFAEnabled: user.twoFAEnabled,
    });
}

// ===========================================================
//  SEND 2FA
// ===========================================================
async function send2FA(req, res) {
    const userId = req.user.id;

    const users = readUsers();
    const user = users.find((u) => u.id == userId);

    if (!user) return res.status(404).json({ error: "User not found" });

    const code = generateOTP();

    user.twoFACode = code;
    user.twoFACodeExpires = Date.now() + 10 * 60 * 1000;

    saveUsers(users);

    await sendEmail(
        user.email,
        "Your HomePro Connect 2FA Code",
        `Your verification code is: ${code}`
    );

    res.json({ success: true });
}

// ===========================================================
//  VERIFY 2FA
// ===========================================================
async function verify2FA(req, res) {
    const { code } = req.body;
    const userId = req.user.id;

    const users = readUsers();
    const user = users.find((u) => u.id == userId);

    if (!user || !user.twoFACode) {
        return res.status(400).json({ error: "No verification in progress." });
    }

    if (Date.now() > user.twoFACodeExpires) {
        return res.status(400).json({ error: "Verification code expired." });
    }

    if (user.twoFACode !== code) {
        return res.status(400).json({ error: "Invalid code." });
    }

    user.twoFAEnabled = true;
    user.twoFACode = null;
    user.twoFACodeExpires = null;

    saveUsers(users);

    res.json({ success: true });
}

// ===========================================================
//  EXPORT (ESM)
// ===========================================================
export default {
    signup,
    login,
    send2FA,
    verify2FA,
};



