@echo off
cd /d "%~dp0"
curl.exe -fsS --max-time 2 http://127.0.0.1:8765/sample >nul 2>nul
if not errorlevel 1 (
  start "" "http://127.0.0.1:8765/"
  exit /b
)
..\env\Scripts\python.exe server.py --open
if errorlevel 1 pause
