@echo off
title Sofra Zaman - server
cd /d "%~dp0"
echo.
echo   Sofra Zaman server
echo   Open: http://localhost:3000
echo   Stop: close this window (or press Ctrl+C)
echo.
node server.js
pause
