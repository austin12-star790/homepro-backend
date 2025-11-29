// src/models/Service.js

import mongoose from "mongoose";

const ServiceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },

    description: String,

    basePrice: {
        type: Number,
        required: true
    },

    category: {
        type: String,
        required: true
    },

    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

export default mongoose.model("Service", ServiceSchema);
