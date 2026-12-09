@echo off
title MyBudget
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"
if not exist node_modules (
  echo First run: installing dependencies, this may take a minute...
  call npm.cmd install
)
rem Fixed port: the browser stores data per address, so a different port looks like lost data
echo Starting MyBudget at http://localhost:5173 - close this window to stop the app.
call npm.cmd run dev -- --open --port 5173 --strictPort
pause
