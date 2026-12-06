@echo off
rem Double-click to play Clover Arena. Installs dependencies the first time, then opens the game in your browser.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Get the LTS version from https://nodejs.org and run this again. & pause & exit /b 1)
if not exist node_modules (echo First run: installing dependencies, this takes a minute... & call npm install || (echo npm install failed. Check your internet connection. & pause & exit /b 1))
echo Starting Clover Arena at http://localhost:5173 ...
start "" http://localhost:5173
call npm run dev
pause
