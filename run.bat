@echo off
title ResQ HealthCare Launcher
echo ==========================================
echo Starting ResQ HealthCare Platform...
echo ==========================================

echo [1/2] Starting Backend Server (Port 5000)...
start "ResQ Backend API (Port 5000)" cmd /k "cd /d %~dp0backend && npm start"

echo [2/2] Starting Frontend App (Port 5173)...
start "ResQ Frontend Client (Port 5173)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ==========================================
echo All services launched!
echo - Frontend: http://localhost:5173
echo - Backend:  http://localhost:5000
echo ==========================================
