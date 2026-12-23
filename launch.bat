@echo off
title lakshmicrafts.sj Local Server
cd /d "%~dp0"
echo Starting lakshmicrafts.sj on http://localhost:8765/ ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0launch.ps1"
pause
