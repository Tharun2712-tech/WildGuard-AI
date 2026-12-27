@echo off
title WildGuard AI - Quick Start
color 0A

echo.
echo ================================================================
echo        WILDGUARD AI - STARTUP VERIFICATION
echo ================================================================
echo.

:: Check Python
echo [1/4] Checking Python...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python not found! Please install Python 3.10 or 3.11
    pause
    exit /b 1
)
echo [OK] Python found

:: Check Node
echo [2/4] Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found! Please install Node.js from nodejs.org
    pause
    exit /b 1
)
echo [OK] Node.js found

:: Check/Create Backend venv
echo [3/4] Checking Backend Environment...
if not exist "backend\venv\Scripts\activate.bat" (
    echo [INFO] Creating virtual environment...
    cd backend
    python -m venv venv
    call venv\Scripts\activate.bat
    echo [INFO] Installing backend dependencies (this may take a few minutes)...
    pip install --quiet -r requirements.txt
    cd ..
    echo [OK] Backend setup complete
) else (
    echo [OK] Backend environment ready
)

:: Check Frontend node_modules
echo [4/4] Checking Frontend Environment...
if not exist "frontend\node_modules" (
    echo [INFO] Installing frontend dependencies (this may take a few minutes)...
    cd frontend
    call npm install
    cd ..
    echo [OK] Frontend setup complete
) else (
    echo [OK] Frontend environment ready
)

echo.
echo ================================================================
echo            ENVIRONMENT CHECK COMPLETE!
echo ================================================================
echo.
echo All systems ready. Starting WildGuard AI...
echo.
echo Backend will start on: http://127.0.0.1:8000
echo Frontend will start on: http://localhost:5173
echo.
echo Press any key to launch...
pause >nul

:: Start Backend
echo.
echo [Starting Backend API...]
start "WildGuard Backend" cmd /k "cd /d %~dp0backend && call venv\Scripts\activate.bat && uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

:: Wait for backend to start
timeout /t 5 /nobreak >nul

:: Start Frontend
echo [Starting Frontend Dashboard...]
start "WildGuard Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

:: Wait for frontend to start
timeout /t 5 /nobreak >nul

:: Open browser
echo [Opening browser...]
start http://localhost:5173

echo.
echo ================================================================
echo          WILDGUARD AI IS NOW RUNNING!
echo ================================================================
echo.
echo Dashboard:  http://localhost:5173
echo API Docs:   http://127.0.0.1:8000/docs
echo.
echo To stop the servers, close the terminal windows.
echo.
pause
