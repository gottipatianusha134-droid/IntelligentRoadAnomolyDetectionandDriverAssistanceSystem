const express = require('express');
const router = express.Router();
const Detection = require('../models/Detection');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/stats', authMiddleware, async (req, res) => {
    try {
        const total = await Detection.countDocuments({ userId: req.user.id });
        const hazards = await Detection.countDocuments({ userId: req.user.id, hasHazard: true });
        const clear = total - hazards;

        res.json({ total, hazards, clear });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/log', authMiddleware, async (req, res) => {
    try {
        const { type, confidence, location, severity, hasHazard } = req.body;
        const record = await Detection.create({
            type: type || 'Clear',
            confidence: confidence ?? 0,
            location: location || 'Web Client',
            severity: severity || 'None',
            hasHazard: Boolean(hasHazard),
            userId: req.user.id,
        });
        res.status(201).json({ message: 'Logged', data: record });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/history', authMiddleware, async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
        const history = await Detection.find({ userId: req.user.id })
            .sort({ timestamp: -1 })
            .limit(limit);
        res.json({ detections: history });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
