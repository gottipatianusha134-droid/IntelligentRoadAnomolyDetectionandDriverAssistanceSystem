# RoadGuard AI - Start all services
$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot

Write-Host "=== RoadGuard AI Startup ===" -ForegroundColor Cyan

# Check MongoDB
try {
    $mongo = Get-Service -Name "MongoDB" -ErrorAction SilentlyContinue
    if ($mongo -and $mongo.Status -ne "Running") {
        Write-Host "Starting MongoDB service..." -ForegroundColor Yellow
        Start-Service MongoDB
    }
} catch {
    Write-Host "Note: Could not auto-start MongoDB. Ensure it is running on port 27017." -ForegroundColor Yellow
}

# ML inference API
Write-Host "Starting ML inference API (port 5001)..." -ForegroundColor Green
Start-Process powershell -ArgumentList @(
    "-NoExit", "-Command",
    "cd '$Root'; python ml-model/scripts/inference_api.py"
) -WindowStyle Normal

Start-Sleep -Seconds 4

# Backend + Frontend (port 5000)
Write-Host "Starting Backend + Frontend (port 5000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList @(
    "-NoExit", "-Command",
    "cd '$Root\backend'; npm start"
) -WindowStyle Normal

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "Open: http://localhost:5000/login.html" -ForegroundColor Cyan
Write-Host "Register, then use Upload or Live Camera." -ForegroundColor Cyan
Write-Host "Keep both PowerShell windows open while using the app." -ForegroundColor Yellow
