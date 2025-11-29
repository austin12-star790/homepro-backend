// src/models/User.js

import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },

    email: { 
        type: String, 
        required: true, 
        unique: true, 
        lowercase: true 
    },

    password: { type: String, required: true },

    phone: { type: String },

    role: {
        type: String,
        enum: ["user", "provider", "admin"],
        default: "user"
    },

    address: {
        street: String,
        city: String,
        state: String,
        zipcode: String
    },

    profileImage: { type: String } // cloud link
    ,
    fcmTokens: [{ type: String }]
}, { timestamps: true });

export default mongoose.model("User", UserSchema);
