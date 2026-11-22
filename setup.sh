#!/usr/bin/env bash
# ========================================================
# SmartAttend AI - 1-Click Launch Script for Linux / macOS
# ========================================================
set -e

echo "========================================================"
echo "  SmartAttend AI - Intelligent Smart Attendance System  "
echo "  ArcFace Facial Recognition - Anti-Spoofing - ML Hub   "
echo "========================================================"

if ! command -v python3 &> /dev/null; then
    echo "[ERROR] python3 could not be found. Please install Python 3.10+."
    exit 1
fi

if [ ! -f .env ]; then
    echo "[INFO] Creating .env from .env.example..."
    cp .env.example .env
fi

echo "[INFO] Installing Python dependencies..."
python3 -m pip install -r requirements.txt

echo ""
echo "========================================================"
echo "[SUCCESS] Launching SmartAttend AI Backend & Web App..."
echo "- Web Dashboard:  http://localhost:8000"
echo "- Swagger API:    http://localhost:8000/docs"
echo "- Demo Logins:    Admin, Faculty, Student (1-Click switch)"
echo "========================================================"
echo ""

exec python3 -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
