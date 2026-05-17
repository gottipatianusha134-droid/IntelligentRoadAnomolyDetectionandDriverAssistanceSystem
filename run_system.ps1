Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "    ROADGUARD AI - SYSTEM ORCHESTRATOR    " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Kill stale processes on ports 3000, 5000, 5001
Write-Host "[0] Clearing ports 3000, 5000, 5001..." -ForegroundColor Gray
@(3000, 5000, 5001) | ForEach-Object {
    $port = $_
    Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | ForEach-Object {
        Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
    }
}
Start-Sleep -Seconds 2
Write-Host "   Ports cleared." -ForegroundColor Gray

# Boot Backend API (Port 5000)
Write-Host "[1] Booting Node.js Auth Backend (Port 5000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit -Command `"Set-Location '$PWD\backend'; npm start`""
Start-Sleep -Seconds 2

# Boot Frontend Static Server (Port 3000)
Write-Host "[2] Booting Frontend Web Server (Port 3000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit -Command `"Set-Location '$PWD\backend'; node frontend_server.js`""
Start-Sleep -Seconds 2

# Boot Python AI Engine (Port 5001)
Write-Host "[3] Booting Python Neural Engine (Port 5001)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit -Command `"Set-Location '$PWD'; python ml-model/scripts/inference_api.py`""
Start-Sleep -Seconds 5

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host " All Systems Online!" -ForegroundColor Green
Write-Host " Opening Dashboard at http://localhost:3000" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

# Open browser at the proper HTTP URL (not file://)
Start-Process "http://localhost:3000/login.html"

Write-Host "Press any key to exit this launcher." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
