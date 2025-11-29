import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema({
    chatId: { type: String, required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String },
    attachments: [{ type: String }],
    read: { type: Boolean, default: false },
    readAt: { type: Date }
}, { timestamps: true });

export default mongoose.model("Message", MessageSchema);
