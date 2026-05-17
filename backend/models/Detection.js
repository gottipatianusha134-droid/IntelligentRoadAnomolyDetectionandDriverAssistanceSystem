const mongoose = require('mongoose');

const DetectionSchema = new mongoose.Schema({
    type: {
        type: String,
        required: true,
    },
    confidence: {
        type: Number,
        required: true,
    },
    location: {
        type: String,
        default: 'Web Client',
    },
    severity: {
        type: String,
        default: 'Medium',
    },
    hasHazard: {
        type: Boolean,
        default: false,
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    timestamp: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Detection', DetectionSchema);
