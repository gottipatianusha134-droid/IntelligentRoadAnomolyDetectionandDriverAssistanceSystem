const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const ML_API_URL = process.env.ML_API_URL || 'http://127.0.0.1:5001';

router.get('/', async (req, res) => {
    const mongoOk = mongoose.connection.readyState === 1;
    let mlOk = false;

    try {
        const mlRes = await fetch(`${ML_API_URL}/health`, { signal: AbortSignal.timeout(3000) });
        if (mlRes.ok) {
            const body = await mlRes.json();
            mlOk = body.model_loaded === true;
        }
    } catch {
        mlOk = false;
    }

    res.json({
        status: mongoOk && mlOk ? 'ok' : 'degraded',
        mongo: mongoOk,
        ml: mlOk,
    });
});

module.exports = router;
