@echo off
cd /d "%~dp0"
start "" /min cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:8799"
node servidor.mjs
pause
