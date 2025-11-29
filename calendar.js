const { google } = require("googleapis");
const { oauth2Client } = require("./googleAuth");

async function createCalendarEvent(tokens, booking) {
  oauth2Client.setCredentials(tokens);

  const calendar = google.calendar({ version: "v3", auth: oauth2Client });

  const event = {
    summary: booking.service,
    location: booking.provider,
    description: booking.notes || "HomePro Connect booking",
    start: {
      dateTime: new Date(booking.when).toISOString(),
      timeZone: "UTC",
    },
    end: {
      dateTime: new Date(new Date(booking.when).getTime() + 60 * 60 * 1000).toISOString(),
      timeZone: "UTC",
    }
  };

  const res = await calendar.events.insert({
    calendarId: "primary",
    resource: event
  });

  return res.data;
}

module.exports = { createCalendarEvent };
