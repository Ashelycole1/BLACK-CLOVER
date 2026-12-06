@echo off
rem Double-click to play with your phone as the controller (same Wi-Fi). Builds the game the first time.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Get the LTS version from https://nodejs.org and run this again. & pause & exit /b 1)
if not exist node_modules (echo First run: installing dependencies... & call npm install || (pause & exit /b 1))
if not exist game\dist\index.html (echo Building the game for the remote server... & call npm run build || (pause & exit /b 1))
start "" https://localhost:8443/game/
call npm run remote
pause
