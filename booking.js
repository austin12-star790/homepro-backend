// models/booking.js
import fs from "fs";
import path from "path";

const BOOKINGS_PATH = path.join(process.cwd(), "src", "data", "bookings.json");

function load() {
    try {
        const data = fs.readFileSync(BOOKINGS_PATH, "utf8");
        return JSON.parse(data);
    } catch (err) {
        console.error("❌ Error reading bookings.json:", err);
        return [];
    }
}

function save(data) {
    try {
        fs.writeFileSync(BOOKINGS_PATH, JSON.stringify(data, null, 2));
    } catch (err) {
        console.error("❌ Error writing bookings.json:", err);
    }
}

function generateId() {
    return Math.floor(100000 + Math.random() * 900000);
}

function createBooking({ userId, providerId, providerName, service, when, notes, calendarSync, duration, googleEventId = null }) {
    const bookings = load();
    const newBooking = {
        id: generateId(),
        userId,
        providerId,
        providerName,
        service,
        when,
        duration,
        notes: notes || "",
        status: "upcoming",
        calendarSync: calendarSync || false,
        googleEventId,
        createdAt: new Date().toISOString()
    };
    bookings.push(newBooking);
    save(bookings);
    return newBooking;
}

function getBookingsByUser(userId) {
    return load().filter(b => b.userId === userId);
}

function getBooking(id) {
    return load().find(b => b.id === parseInt(id));
}

function updateBooking(id, updates) {
    const bookings = load();
    const index = bookings.findIndex(b => b.id === parseInt(id));
    if (index === -1) return null;
    bookings[index] = { ...bookings[index], ...updates, updatedAt: new Date().toISOString() };
    save(bookings);
    return bookings[index];
}

function deleteBooking(id) {
    const bookings = load();
    const newList = bookings.filter(b => b.id !== parseInt(id));
    save(newList);
    return bookings.length !== newList.length;
}

function cancelBooking(id) {
    const bookings = load();
    const index = bookings.findIndex(b => b.id === parseInt(id));
    if (index === -1) return null;
    bookings[index].status = "cancelled";
    bookings[index].updatedAt = new Date().toISOString();
    save(bookings);
    return bookings[index];
}

function completeBooking(id) {
    const bookings = load();
    const index = bookings.findIndex(b => b.id === parseInt(id));
    if (index === -1) return null;
    bookings[index].status = "completed";
    bookings[index].updatedAt = new Date().toISOString();
    save(bookings);
    return bookings[index];
}

// ✅ Export default for ESM
export default {
    load,
    save,
    createBooking,
    getBookingsByUser,
    getBooking,
    updateBooking,
    deleteBooking,
    cancelBooking,
    completeBooking
};

