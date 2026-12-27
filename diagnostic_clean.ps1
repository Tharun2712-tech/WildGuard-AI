# WildGuard AI - Automated Diagnostic Script
# Run this to check if everything is working

Write-Host "`n????????????????????????????????????????????????????" -ForegroundColor Cyan
Write-Host "?   WildGuard AI - System Diagnostic Tool        ?" -ForegroundColor Cyan
Write-Host "????????????????????????????????????????????????????`n" -ForegroundColor Cyan

$allGood = $true

# Test 1: Check if backend is running
Write-Host "?? Test 1: Backend Server" -ForegroundColor Yellow
try {
    $backend = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/health" -UseBasicParsing -TimeoutSec 5
    $json = $backend.Content | ConvertFrom-Json
    if ($backend.StatusCode -eq 200) {
        Write-Host "   ? Backend ONLINE (Port 8000)" -ForegroundColor Green
        Write-Host "   ?? Status: $($json.status)" -ForegroundColor Gray
        Write-Host "   ?? Model: $($json.active_model)" -ForegroundColor Gray
        Write-Host "   ?? Database: $($json.database)" -ForegroundColor Gray
    } else {
        Write-Host "   ? Backend returned status $($backend.StatusCode)" -ForegroundColor Red
        $allGood = $false
    }
} catch {
    Write-Host "   ? Backend NOT responding on port 8000" -ForegroundColor Red
    Write-Host "   ?? Start backend: cd backend; .\venv\Scripts\activate; uvicorn app.main:app --reload" -ForegroundColor Yellow
    $allGood = $false
}

Write-Host ""

# Test 2: Check if frontend is running
Write-Host "?? Test 2: Frontend Server" -ForegroundColor Yellow
try {
    $frontend = Invoke-WebRequest -Uri "http://localhost:5173/" -UseBasicParsing -TimeoutSec 5
    if ($frontend.StatusCode -eq 200) {
        Write-Host "   ? Frontend ONLINE (Port 5173)" -ForegroundColor Green
        if ($frontend.Content -match 'root') {
            Write-Host "   ??  React root div: Found" -ForegroundColor Gray
        }
        if ($frontend.Content -match 'vite') {
            Write-Host "   ? Vite: Detected" -ForegroundColor Gray
        }
    } else {
        Write-Host "   ? Frontend returned status $($frontend.StatusCode)" -ForegroundColor Red
        $allGood = $false
    }
} catch {
    Write-Host "   ? Frontend NOT responding on port 5173" -ForegroundColor Red
    Write-Host "   ?? Start frontend: cd frontend; npm run dev" -ForegroundColor Yellow
    $allGood = $false
}

Write-Host ""

# Test 3: Check key API endpoints
Write-Host "?? Test 3: API Endpoints" -ForegroundColor Yellow

$endpoints = @(
    "/api/health",
    "/api/analytics/summary",
    "/api/events",
    "/api/alerts"
)

foreach ($endpoint in $endpoints) {
    try {
        $response = Invoke-WebRequest -Uri "http://127.0.0.1:8000$endpoint" -UseBasicParsing -TimeoutSec 3 -Method Get
        if ($response.StatusCode -eq 200) {
            Write-Host "   ? $endpoint ? 200 OK" -ForegroundColor Green
        } else {
            Write-Host "   ??  $endpoint ? $($response.StatusCode)" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "   ? $endpoint ? Failed" -ForegroundColor Red
        $allGood = $false
    }
}

Write-Host ""

# Test 4: Check processes
Write-Host "?? Test 4: Running Processes" -ForegroundColor Yellow
$node = Get-Process -Name "node" -ErrorAction SilentlyContinue
$python = Get-Process -Name "python" -ErrorAction SilentlyContinue
$uvicorn = Get-Process -Name "uvicorn" -ErrorAction SilentlyContinue

if ($node) {
    Write-Host "   ? Node.js processes: $($node.Count)" -ForegroundColor Green
} else {
    Write-Host "   ??  No Node.js processes found" -ForegroundColor Yellow
}

if ($python -or $uvicorn) {
    $count = ($python.Count + $uvicorn.Count)
    Write-Host "   ? Python/Uvicorn processes: $count" -ForegroundColor Green
} else {
    Write-Host "   ??  No Python/Uvicorn processes found" -ForegroundColor Yellow
}

Write-Host ""

# Test 5: Check files exist
Write-Host "?? Test 5: Critical Files" -ForegroundColor Yellow

$files = @(
    ".\frontend\src\App.jsx",
    ".\frontend\src\pages\Dashboard.jsx",
    ".\frontend\src\pages\Detect.jsx",
    ".\frontend\src\pages\Landing.jsx",
    ".\frontend\src\pages\Settings.jsx",
    ".\backend\app\main.py",
    ".\backend\app\api\endpoints.py"
)

$missingFiles = 0
foreach ($file in $files) {
    if (Test-Path $file) {
        Write-Host "   ? $file" -ForegroundColor Green
    } else {
        Write-Host "   ? $file MISSING" -ForegroundColor Red
        $missingFiles++
        $allGood = $false
    }
}

Write-Host ""

# Final Report
Write-Host "????????????????????????????????????????????????????" -ForegroundColor Cyan
if ($allGood -and $missingFiles -eq 0) {
    Write-Host "?  ? ALL SYSTEMS OPERATIONAL                     ?" -ForegroundColor Green
    Write-Host "????????????????????????????????????????????????????" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "? Everything is working correctly!" -ForegroundColor Green
    Write-Host ""
    Write-Host "?? Access your app at: http://localhost:5173" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "If pages appear blank in your browser:" -ForegroundColor Yellow
    Write-Host "  1. Press Ctrl + Shift + R (hard refresh)" -ForegroundColor White
    Write-Host "  2. Open browser console (F12) and check for errors" -ForegroundColor White
    Write-Host "  3. Open QUICK_TEST.html in your browser for detailed tests" -ForegroundColor White
    Write-Host "  4. Try a different browser" -ForegroundColor White
} else {
    Write-Host "?  ??  ISSUES DETECTED                           ?" -ForegroundColor Red
    Write-Host "????????????????????????????????????????????????????" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "? Some components are not working correctly" -ForegroundColor Red
    Write-Host ""
    Write-Host "?? Troubleshooting:" -ForegroundColor Yellow
    Write-Host "  1. Check that both servers are running" -ForegroundColor White
    Write-Host "  2. Read DIAGNOSTIC_STEPS.md for detailed help" -ForegroundColor White
    Write-Host "  3. Run the commands shown above to start servers" -ForegroundColor White
}

Write-Host ""
Write-Host "?? Additional diagnostic files available:" -ForegroundColor Cyan
Write-Host "   ? QUICK_TEST.html - Browser-based diagnostic tool" -ForegroundColor Gray
Write-Host "   ? DIAGNOSTIC_STEPS.md - Step-by-step guide" -ForegroundColor Gray
Write-Host "   ? LOCKED_STATE_SUMMARY.md - Full configuration docs" -ForegroundColor Gray
Write-Host "   ? FINAL_STATUS.md - Technical verification report" -ForegroundColor Gray
Write-Host ""

# Pause so user can read
Write-Host "Press any key to exit..." -ForegroundColor DarkGray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
