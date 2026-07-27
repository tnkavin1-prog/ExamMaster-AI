@echo off
title ExamMaster AI Server
cd /d "%~dp0"
echo Starting ExamMaster AI...
echo.
echo Checking dependencies...
call npm install
echo.
echo Once it says "Ready", open your browser to:  http://localhost:3000
echo Keep this window open while using the site. Close it to stop.
echo.
call npm run dev
pause
