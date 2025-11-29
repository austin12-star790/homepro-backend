// =======================================================================
// EMAIL SERVICE (Nodemailer + HTML Template Loader)
// =======================================================================

import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Fix ES module __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Template file location
const templatePath = path.join(__dirname, "..", "templates", "email.html");

// Create mail transporter
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: 587,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

// =======================================================================
// EMAIL SERVICE
// =======================================================================

const emailService = {

    // ---------------------------------------------------------------
    // Load HTML template and insert dynamic body content
    // ---------------------------------------------------------------
    loadTemplate(body) {
        try {
            const template = fs.readFileSync(templatePath, "utf8");
            return template.replace("{{body}}", body);
        } catch (err) {
            console.error("❌ Email template read error:", err);
            return body; // fallback to plain text
        }
    },

    // ---------------------------------------------------------------
    // Send email (HTML template or fallback text)
    // ---------------------------------------------------------------
    async send(to, subject, message) {
        try {
            const htmlMessage = emailService.loadTemplate(message);

            await transporter.sendMail({
                from: process.env.SMTP_FROM,
                to,
                subject,
                text: message,    // fallback (required by some SMTP servers)
                html: htmlMessage // send HTML using template
            });

            console.log(`📧 Email sent to ${to}`);
        } catch (err) {
            console.error("❌ Email send error:", err);
        }
    }
};

export default emailService;
