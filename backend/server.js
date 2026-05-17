const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const detectionRoutes = require('./routes/detectionRoutes');
const mlRoutes = require('./routes/mlRoutes');
const healthRoutes = require('./routes/healthRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/road_anomaly_db';

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/detections', detectionRoutes);
app.use('/api/ml', mlRoutes);
app.use('/api/health', healthRoutes);

app.get('/api', (req, res) => {
    res.json({ message: 'RoadGuard API is running' });
});

const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

app.get('/', (req, res) => {
    res.redirect('/login.html');
});

mongoose.connect(MONGO_URI)
    .then(() => {
        console.log('Connected to MongoDB:', MONGO_URI);
        app.listen(PORT, () => {
            console.log(`Backend + Frontend: http://localhost:${PORT}`);
            console.log(`Login: http://localhost:${PORT}/login.html`);
            console.log(`ML engine must run on ${process.env.ML_API_URL || 'http://127.0.0.1:5001'}`);
        });
    })
    .catch((err) => {
        console.error('MongoDB connection error:', err.message);
        console.error('Start MongoDB, then run this server again.');
        process.exit(1);
    });
