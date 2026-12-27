@echo off
title WildGuard AI Launcher
color 0A
echo =======================================================
echo          WILDGUARD AI: SYSTEM LAUNCHER
echo    Intelligent Wildlife Intrusion and Monitoring System
echo =======================================================
echo.

:: 1. Backend environment check
echo [1/3] Checking Backend Python Environment...
if not exist "backend\venv\Scripts\activate.bat" (
    echo [Setup] First-time setup detected. Creating virtual environment...
    cd /d backend
    python -m venv venv
    call venv\Scripts\activate.bat
    echo [Setup] Installing backend dependencies...
    pip install -r requirements.txt
    cd ..
) else (
    echo [OK] Backend virtual environment found.
)

:: 2. Frontend environment check
echo [2/3] Checking Frontend Dependencies...
if not exist "frontend\node_modules" (
    echo [Setup] First-time setup detected. Installing Node packages...
    cd /d frontend
    call npm install
    cd ..
) else (
    echo [OK] Frontend node_modules found.
)

:: 3. Launch Services
echo [3/3] Launching WildGuard Services...

echo Starting FastAPI Backend on Port 8000...
start "WildGuard Backend API" cmd /k "cd /d backend && call venv\Scripts\activate.bat && uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

timeout /t 3 /nobreak >nul

echo Starting React Vite Frontend on Port 5173...
start "WildGuard React Dashboard" cmd /k "cd /d frontend && npm run dev"

timeout /t 3 /nobreak >nul

echo Opening browser at http://localhost:5173/
start http://localhost:5173/

echo.
echo =======================================================
echo  WildGuard AI is now running successfully!
echo  - Frontend Dashboard: http://localhost:5173/
echo  - Backend REST API:   http://127.0.0.1:8000/docs
echo =======================================================
echo.
pause
