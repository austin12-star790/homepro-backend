// src/controllers/google.controller.js
import { google } from "googleapis";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Optional: store users in JSON
const usersPath = path.join(__dirname, "..", "data", "users.json");

// Helper: read users JSON
function readUsers() {
  if (!fs.existsSync(usersPath)) return [];
  return JSON.parse(fs.readFileSync(usersPath, "utf8") || "[]");
}

// Helper: save users JSON
function saveUsers(users) {
  fs.writeFileSync(usersPath, JSON.stringify(users, null, 2));
}

// Load OAuth client
function getOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}

// Controller: handle Google OAuth callback
export const googleCallback = async (req, res) => {
  try {
    const { code } = req.body;
    const userId = req.userId; // From JWT middleware

    if (!code) return res.status(400).json({ error: "Missing code" });

    const oAuth2Client = getOAuth2Client();

    // Exchange code for tokens
    const { tokens } = await oAuth2Client.getToken(code);

    // Save tokens to user's record
    const users = readUsers();
    const user = users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    user.googleTokens = tokens;
    saveUsers(users);

    res.json({ success: true, tokens });
  } catch (err) {
    console.error("❌ Google callback error:", err);
    res.status(500).json({ error: "Failed to connect Google account" });
  }
};

