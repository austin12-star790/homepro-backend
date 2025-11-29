// utils/fileUtils.js

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Fix __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Safely resolves paths relative to /utils directory.
 */
export function resolvePath(...segments) {
    return path.join(__dirname, "..", ...segments);
}

/**
 * Read JSON file synchronously.
 * @param {string} filePath
 * @returns {Array|Object}
 */
export function readJSON(filePath) {
    try {
        const data = fs.readFileSync(filePath, "utf8");
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading JSON file:", err);
        return [];
    }
}

/**
 * Write JSON file synchronously.
 * @param {string} filePath
 * @param {any} data
 */
export function writeJSON(filePath, data) {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
    } catch (err) {
        console.error("Error writing JSON file:", err);
    }
}

export default {
    resolvePath,
    readJSON,
    writeJSON,
};

