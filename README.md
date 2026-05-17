# RoadGuard AI

RoadGuard AI is a full-stack road anomaly detection system for detecting potholes, cracks, and speed bumps using computer vision. It combines a browser-based frontend, a Node.js backend API, a Python ML inference service, and MongoDB persistence.

## What this project contains

- `frontend/` - static app UI pages and JavaScript
- `backend/` - Express API, auth, detection history, and ML proxy routes
- `ml-model/` - ML inference service, preprocessing, and training scripts
- `start.ps1` / `run_system.ps1` - startup scripts to launch backend, ML service, and frontend environment
- `overview` - architectural summary
- `NEXT_STEPS.md` - project status and next actions

## Key features

- User login and registration with JWT authentication
- Image upload scanning and live camera scanning
- Backend proxying of prediction requests to a Python ML service
- YOLOv8-based anomaly detection for potholes, cracks, and speed bumps
- Detection logging and dashboard analytics with MongoDB

## Setup and run

1. Install backend dependencies:
   ```powershell
   cd backend
   npm install
   ```

2. Install Python dependencies listed in `requirements.txt`.

3. Ensure MongoDB is running on `localhost:27017`.

4. From the project root, start the system:
   ```powershell
   cd c:\Intelligent_road_Anomoly_Detection
   .\start.ps1
   ```

5. Open the app in a browser at:
   - `http://localhost:5000/login.html`

## Notes for GitHub

- This repository excludes large dataset directories (`datasets/`, `datasets1/`, `processed_dataset/`, `processed_subset/`).
- The codebase and startup scripts are the main deliverables.
- If a reviewer wants to run the project, they only need to install dependencies, start MongoDB, and run `start.ps1`.

## Directory structure

- `frontend/` - UI pages, styles, JS
- `backend/` - API, models, routes, middleware
- `ml-model/` - inference API, training, and preprocessing
- `requirements.txt` - Python dependencies
- `start.ps1` - launch scripts for local startup

## Why this is impressive

- It shows end-to-end AI application development.
- It includes frontend, backend, and ML components.
- It demonstrates practical use of authentication, REST APIs, and model inference.
- It avoids large data files while keeping essential code visible.
