let lastBeepTime = 0;
let lastCameraLogTime = 0;
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

class DetectionStabilizer {
    constructor({ confirmFrames = 3, clearFrames = 5, minConfidence = 0.28 } = {}) {
        this.confirmFrames = confirmFrames;
        this.clearFrames = clearFrames;
        this.minConfidence = minConfidence;
        this.pendingLabel = null;
        this.pendingCount = 0;
        this.clearCount = 0;
        this.stable = { hasHazard: false, detections: [], imageBase64: null };
        this.phase = 'idle';
    }

    _filter(detections) {
        return (detections || []).filter((d) => d.confidence >= this.minConfidence);
    }

    _primaryLabel(detections) {
        const filtered = this._filter(detections);
        if (!filtered.length) return null;
        const scores = {};
        filtered.forEach((d) => {
            scores[d.label] = (scores[d.label] || 0) + d.confidence;
        });
        return Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
    }

    push(rawDetections, imageBase64) {
        const filtered = this._filter(rawDetections);
        const label = this._primaryLabel(rawDetections);

        if (label) {
            this.clearCount = 0;
            if (label === this.pendingLabel) {
                this.pendingCount += 1;
            } else {
                this.pendingLabel = label;
                this.pendingCount = 1;
            }

            if (this.pendingCount >= this.confirmFrames) {
                const locked = filtered.filter((d) => d.label === label);
                this.stable = {
                    hasHazard: true,
                    detections: locked.length ? locked : filtered,
                    imageBase64,
                };
                this.phase = 'locked';
            } else {
                this.phase = 'stabilizing';
            }
        } else {
            this.pendingLabel = null;
            this.pendingCount = 0;
            this.clearCount += 1;

            if (this.clearCount >= this.clearFrames) {
                this.stable = { hasHazard: false, detections: [], imageBase64: null };
                this.phase = 'clear';
            } else if (this.stable.hasHazard) {
                this.phase = 'holding';
            } else {
                this.phase = 'clear';
            }
        }

        return {
            ...this.stable,
            phase: this.phase,
            pendingLabel: this.pendingLabel,
            pendingCount: this.pendingCount,
        };
    }

    reset() {
        this.pendingLabel = null;
        this.pendingCount = 0;
        this.clearCount = 0;
        this.stable = { hasHazard: false, detections: [], imageBase64: null };
        this.phase = 'idle';
    }
}

function playWarningSound() {
    if (Date.now() - lastBeepTime < 2500) return;
    lastBeepTime = Date.now();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.5);
    gainNode.gain.setValueAtTime(0.4, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.5);
}

async function runPrediction(imageBlob, conf = DEFAULT_CONF, options = {}) {
    const formData = new FormData();
    formData.append('image', imageBlob, 'scan.jpg');
    formData.append('conf', conf);
    if (options.skipLog) formData.append('skip_log', '1');

    const res = await fetch(API.predict, {
        method: 'POST',
        headers: { Authorization: authHeaders(false).Authorization },
        body: formData,
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Prediction failed');
    return data;
}

function severityClass(level) {
    if (level === 'High') return 'badge-high';
    if (level === 'Medium') return 'badge-medium';
    return 'badge-low';
}

function renderDetectionList(detections, containerId) {
    const list = document.getElementById(containerId);
    if (!list) return;

    if (!detections?.length) {
        list.innerHTML = '<p class="empty-hint">No hazards in this frame.</p>';
        return;
    }

    list.innerHTML = detections.map((d) => `
        <div class="detection-card">
            <div class="detection-card-top">
                <span class="detection-type">${d.label}</span>
                <span class="badge ${severityClass(d.danger_level)}">${d.danger_level}</span>
            </div>
            <div class="confidence-bar">
                <div class="confidence-fill" style="width:${(d.confidence * 100).toFixed(0)}%"></div>
            </div>
            <span class="detection-conf">${(d.confidence * 100).toFixed(1)}% confidence</span>
        </div>
    `).join('').replace(/div/g, 'div').replace(/<div/g, '<div').replace(/<\/div>/g, '</div>');
}

function updateUI(detections, imageBase64, imgElement, options = {}) {
    const dangerAlert = document.getElementById('dangerAlert');
    const confText = document.getElementById('confidenceText');
    const statusText = document.getElementById('statusText');
    const stabilityBadge = document.getElementById('stabilityBadge');
    const scanIndicator = document.getElementById('scanIndicator');

    if (scanIndicator) scanIndicator.classList.remove('active');

    if (imageBase64 && imgElement && options.showOverlay !== false) {
        imgElement.src = `data:image/jpeg;base64,${imageBase64}`;
        imgElement.classList.remove('hidden');
        imgElement.classList.toggle('overlay-visible', Boolean(detections?.length));
    }

    renderDetectionList(detections, options.listId || 'detectionList');

    if (detections && detections.length > 0) {
        if (dangerAlert) {
            dangerAlert.classList.remove('hidden');
            const maxDet = detections.reduce((a, b) => (a.confidence > b.confidence ? a : b));
            dangerAlert.innerHTML = '<span class="alert-icon">' + (typeof icon === 'function' ? icon('hazard') : '') + '</span> <strong>' + maxDet.label + '</strong> detected - ' + (maxDet.confidence * 100).toFixed(0) + '% confidence';
        }
        if (options.playSound !== false) playWarningSound();

        const maxDet = detections.reduce((a, b) => (a.confidence > b.confidence ? a : b));
        const confPercent = (maxDet.confidence * 100).toFixed(1);
        if (confText) {
            confText.textContent = `${confPercent}%`;
            confText.className = 'stat-value danger';
        }
        if (statusText) statusText.textContent = maxDet.label;
    } else {
        if (dangerAlert) dangerAlert.classList.add('hidden');
        if (confText) {
            confText.textContent = 'Safe';
            confText.className = 'stat-value safe';
        }
        if (statusText) statusText.textContent = 'All clear';
        if (imgElement && options.clearOverlayWhenSafe) {
            imgElement.classList.remove('overlay-visible');
        }
    }

    if (stabilityBadge && options.phase) {
        const labels = {
            idle: 'Ready',
            stabilizing: 'Stabilizing...',
            locked: 'Locked',
            holding: 'Holding last result',
            clear: 'Clear road',
        };
        stabilityBadge.textContent = labels[options.phase] || options.phase;
        stabilityBadge.className = `stability-badge phase-${options.phase}`;
    }
}

function initUploadLogic() {
    const fileInput = document.getElementById('fileInput');
    const resultContainer = document.getElementById('resultContainer');
    const resultImage = document.getElementById('resultImage');
    const scanBtn = document.getElementById('scanBtn');
    const dropZone = document.getElementById('dropZone');
    let currentFile = null;

    if (!fileInput) return;

    function handleFile(file) {
        if (!file) return;
        currentFile = file;
        resultImage.src = URL.createObjectURL(file);
        resultContainer.classList.remove('hidden');
        scanBtn.classList.remove('hidden');
    }

    fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));

    if (dropZone) {
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('drag-over');
        });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('drag-over');
            handleFile(e.dataTransfer.files[0]);
        });
    }

    const confSlider = document.getElementById('confSlider');
    const confValue = document.getElementById('confValue');
    if (confSlider && confValue) {
        confSlider.addEventListener('input', () => {
            confValue.textContent = `${Math.round(confSlider.value * 100)}%`;
        });
    }

    scanBtn.addEventListener('click', async () => {
        if (!currentFile) return;
        const scanIndicator = document.getElementById('scanIndicator');
        if (scanIndicator) scanIndicator.classList.add('active');

        scanBtn.textContent = 'Scanning…';
        scanBtn.disabled = true;

        try {
            const conf = getConfFromSlider('confSlider', DEFAULT_CONF);
            const data = await runPrediction(currentFile, conf);
            updateUI(data.detections, data.image, resultImage, {
                listId: 'detectionList',
                clearOverlayWhenSafe: false,
            });
        } catch (err) {
            alert(err.message || 'Failed to connect. Run start.ps1');
        } finally {
            scanBtn.textContent = 'Run AI Scan';
            scanBtn.disabled = false;
            if (scanIndicator) scanIndicator.classList.remove('active');
        }
    });
}

function initCameraLogic() {
    const video = document.getElementById('webcam');
    const resultImg = document.getElementById('resultFrame');
    const btn = document.getElementById('toggleCameraBtn');
    const stabilizer = new DetectionStabilizer({ confirmFrames: 3, clearFrames: 5, minConfidence: 0.28 });

    let isMonitoring = false;
    let stream = null;
    let loopId = null;
    let isProcessing = false;
    let lastStableHazard = false;

    if (!video) return;

    btn.addEventListener('click', async () => {
        if (!isMonitoring) {
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
                });
                video.srcObject = stream;
                btn.textContent = 'Stop Camera';
                btn.classList.replace('btn-primary', 'btn-danger');
                video.classList.remove('hidden');
                resultImg.classList.remove('hidden');
                resultImg.style.opacity = '0';
                stabilizer.reset();
                isMonitoring = true;
                processFrame();
            } catch {
                alert('Camera access denied. Allow camera permission and try again.');
            }
        } else {
            stream.getTracks().forEach((t) => t.stop());
            video.srcObject = null;
            btn.textContent = 'Start Camera';
            btn.classList.replace('btn-danger', 'btn-primary');
            video.classList.add('hidden');
            resultImg.classList.remove('overlay-visible');
            resultImg.classList.add('hidden');
            isMonitoring = false;
            clearTimeout(loopId);
            stabilizer.reset();
            updateUI([], null, resultImg, { phase: 'idle', clearOverlayWhenSafe: true });
        }
    });

    async function processFrame() {
        if (!isMonitoring) return;

        const scanIndicator = document.getElementById('scanIndicator');
        if (!isProcessing && video.videoWidth > 0) {
            isProcessing = true;
            if (scanIndicator) scanIndicator.classList.add('active');

            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0);

            canvas.toBlob(async (blob) => {
                try {
                    const conf = getConfFromSlider('confSlider', CAMERA_CONF);
                    const data = await runPrediction(blob, conf, { skipLog: true });
                    const stable = stabilizer.push(data.detections, data.image);

                    const showDetections = stable.hasHazard ? stable.detections : [];
                    const showImage = stable.hasHazard ? stable.imageBase64 : null;

                    updateUI(showDetections, showImage, resultImg, {
                        listId: 'detectionList',
                        phase: stable.phase,
                        playSound: stable.hasHazard && !lastStableHazard,
                        clearOverlayWhenSafe: true,
                        showOverlay: stable.hasHazard,
                    });

                    if (stable.hasHazard && !lastStableHazard && Date.now() - lastCameraLogTime > 8000) {
                        lastCameraLogTime = Date.now();
                        const top = stable.detections.reduce((a, b) => (a.confidence > b.confidence ? a : b));
                        await fetch(`${API.detections}/log`, {
                            method: 'POST',
                            headers: authHeaders(),
                            body: JSON.stringify({
                                type: top.label,
                                confidence: top.confidence,
                                severity: top.danger_level,
                                hasHazard: true,
                                location: 'Live Camera',
                            }),
                        }).catch(() => { });
                    }
                    lastStableHazard = stable.hasHazard;
                } catch (e) {
                    console.error('Inference error:', e.message);
                } finally {
                    isProcessing = false;
                    if (scanIndicator) scanIndicator.classList.remove('active');
                }
            }, 'image/jpeg', 0.88);
        }

        loopId = setTimeout(processFrame, CAMERA_SCAN_MS);
    }
}

async function refreshSystemHealth() {
    const badge = document.getElementById('mlStatusBadge');
    if (!badge) return;

    try {
        const res = await fetch(API.health);
        const data = await res.json();
        if (data.status === 'ok') {
            badge.textContent = 'Systems Online';
            badge.className = 'status-pill online';
        } else {
            badge.textContent = data.ml ? 'Partial' : 'ML Offline';
            badge.className = 'status-pill offline';
        }
    } catch {
        badge.textContent = 'Backend Offline';
        badge.className = 'status-pill offline';
    }
}

async function loadDashboardStats() {
    const totalEl = document.getElementById('statTotal');
    if (!totalEl) return;

    try {
        const res = await fetch(`${API.detections}/stats`, { headers: authHeaders() });
        if (!res.ok) throw new Error('stats failed');
        const data = await res.json();
        totalEl.textContent = data.total;
        document.getElementById('statHazards').textContent = data.hazards;
        document.getElementById('statClear').textContent = data.clear;

        // Animate stat bars
        const maxVal = Math.max(data.total, 1);
        document.getElementById('statBarTotal').style.width = `${(data.total / maxVal) * 100}%`;
        document.getElementById('statBarHazards').style.width = `${(data.hazards / maxVal) * 100}%`;
        document.getElementById('statBarClear').style.width = `${(data.clear / maxVal) * 100}%`;
    } catch {
        totalEl.textContent = '0';
        document.getElementById('statHazards').textContent = '0';
        document.getElementById('statClear').textContent = '0';
        document.getElementById('statBarTotal').style.width = '0%';
        document.getElementById('statBarHazards').style.width = '0%';
        document.getElementById('statBarClear').style.width = '0%';
    }

    const historyList = document.getElementById('historyList');
    if (!historyList) return;

    try {
        const res = await fetch(`${API.detections}/history?limit=8`, { headers: authHeaders() });
        const data = await res.json();

        if (!data.detections?.length) {
            historyList.innerHTML = '<p class="empty-hint">No scans yet. Use Upload or Live Camera.</p>';
            return;
        }

        historyList.innerHTML = data.detections.map((d) => {
            const time = new Date(d.timestamp).toLocaleString();
            const cls = d.hasHazard ? 'history-hazard' : 'history-clear';
            const status = d.hasHazard ? d.type + ' - ' + (d.confidence * 100).toFixed(0) + '%' : 'Clear road';
            const ic = typeof icon === 'function' ? icon(d.hasHazard ? 'hazard' : 'check') : '';
            return '<motionless class="history-row ' + cls + '">' +
                '<span class="history-icon-wrap">' + ic + '</span>' +
                '<span class="history-label">' + status + '</span>' +
                '<span class="history-time">' + time + '</span></motionless>';
        }).join('').replace(/<motionless/g, '<div').replace(/<\/motionless>/g, '</div>');
    } catch {
        historyList.innerHTML = '<p class="empty-hint">Could not load history.</p>';
    }
}

function initLogout() {
    const btn = document.getElementById('logoutBtn');
    if (!btn) return;
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.clear();
        window.location.href = 'login.html';
    });
}
