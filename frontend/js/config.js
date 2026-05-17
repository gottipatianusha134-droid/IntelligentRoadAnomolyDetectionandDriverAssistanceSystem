const API_BASE = (window.location.port === '5000' || window.location.port === '')
    ? window.location.origin
    : 'http://localhost:5000';

const API = {
    auth: `${API_BASE}/api/auth`,
    predict: `${API_BASE}/api/ml/predict`,
    detections: `${API_BASE}/api/detections`,
    health: `${API_BASE}/api/health`,
};

const DEFAULT_CONF = '0.30';
const CAMERA_CONF = '0.32';
const CAMERA_SCAN_MS = 1600;

function authHeaders(json = true) {
    const token = localStorage.getItem('token');
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (json) headers['Content-Type'] = 'application/json';
    return headers;
}

function requireAuth() {
    if (!localStorage.getItem('token')) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

function getConfFromSlider(sliderId, fallback) {
    const el = document.getElementById(sliderId);
    if (!el) return fallback;
    return parseFloat(el.value).toFixed(2);
}
