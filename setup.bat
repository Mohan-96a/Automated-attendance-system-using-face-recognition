@echo off
TITLE SmartAttend AI - 1-Click Launch Script
echo ========================================================
echo   SmartAttend AI - Intelligent Smart Attendance System   
echo   ArcFace Facial Recognition - Anti-Spoofing - ML Hub    
echo ========================================================
echo.

:: Check for Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in PATH! Please install Python 3.10+.
    pause
    exit /b 1
)

:: Create .env if not exists
if not exist .env (
    echo [INFO] Creating .env from .env.example...
    copy .env.example .env
)

:: Install dependencies
echo [INFO] Checking Python dependencies...
python -m pip install -r requirements.txt

echo.
echo ========================================================
echo [SUCCESS] Launching SmartAttend AI Backend & Web App...
echo - Web Dashboard:  http://localhost:8000
echo - Swagger API:    http://localhost:8000/docs
echo - Demo Logins:    Admin, Faculty, Student (1-Click switch)
echo ========================================================
echo.

python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
pause
