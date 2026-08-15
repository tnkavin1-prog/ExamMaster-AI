@echo off
title Examverse Production Server
cd /d "%~dp0"
echo ========================================================
echo               Examverse Production Server
echo ========================================================
echo.
echo Website URL: http://localhost:3000
echo.
:loop
"C:\Program Files\nodejs\node.exe" server.js
echo.
echo [!] Server process exited. Restarting in 3 seconds...
timeout /t 3 /nobreak >nul
goto loop
