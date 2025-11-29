// src/models/Provider.js

import mongoose from "mongoose";

const ProviderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },

    categories: [{ type: String }],  // ex: plumbing, electrical, cleaning

    bio: { type: String },
    experienceYears: { type: Number, default: 0 },

    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },

    serviceAreas: [{ type: String }], // cities, zip codes

    hourlyRate: { type: Number, required: true },

    isApproved: { type: Boolean, default: false } // admin approval
}, { timestamps: true });

export default mongoose.model("Provider", ProviderSchema);

