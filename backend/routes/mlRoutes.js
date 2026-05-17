const express = require('express');
const multer = require('multer');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const Detection = require('../models/Detection');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });
const ML_API_URL = process.env.ML_API_URL || 'http://127.0.0.1:5001';

router.post('/predict', authMiddleware, upload.single('image'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No image provided' });
    }

    const conf = req.body.conf || '0.30';
    const skipLog = req.body.skip_log === '1' || req.body.skip_log === 'true';

    try {
        const formData = new FormData();
        formData.append('image', new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname || 'image.jpg');
        formData.append('conf', conf);

        const mlRes = await fetch(`${ML_API_URL}/predict`, {
            method: 'POST',
            body: formData,
            signal: AbortSignal.timeout(60000),
        });

        if (!mlRes.ok) {
            const errText = await mlRes.text();
            return res.status(502).json({ error: 'ML engine error', detail: errText });
        }

        const data = await mlRes.json();

        if (!skipLog) {
            const topDetection = data.detections?.length
                ? data.detections.reduce((a, b) => (a.confidence > b.confidence ? a : b))
                : null;

            await Detection.create({
                type: topDetection ? topDetection.label : 'Clear',
                confidence: topDetection ? topDetection.confidence : 0,
                location: req.body.location || 'Web Client',
                severity: topDetection ? topDetection.danger_level : 'None',
                hasHazard: Boolean(data.detections?.length),
                userId: req.user.id,
            });
        }

        res.json(data);
    } catch (err) {
        if (err.name === 'TimeoutError' || err.cause?.code === 'ECONNREFUSED') {
            return res.status(503).json({
                error: 'ML engine offline. Run: python ml-model/scripts/inference_api.py',
            });
        }
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
