import mongoose from "mongoose";
import { Status } from "../../enums/status-enum.js";

const friendSchema = new mongoose.Schema({
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    receiverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    status: {
        type: Number,
        enum: [Status.REJECTED, Status.PENDING, Status.ACCEPTED],
        default: Status.PENDING,
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true // Automatically manages createdAt and updatedAt
});

// Compound indexes for performance
friendSchema.index({ senderId: 1, receiverId: 1 }, { unique: true }); // Prevent duplicates
friendSchema.index({ senderId: 1, status: 1 }); // Fast sender queries
friendSchema.index({ receiverId: 1, status: 1 }); // Fast receiver queries
friendSchema.index({ senderId: 1, receiverId: 1, status: 1 }); // Compound queries

// Static method: Get friendship between two users
friendSchema.statics.getFriendship = async function(userId1, userId2) {
    return await this.findOne({
        $or: [
            { senderId: userId1, receiverId: userId2 },
            { senderId: userId2, receiverId: userId1 }
        ]
    });
};

export default mongoose.model('Friend', friendSchema);