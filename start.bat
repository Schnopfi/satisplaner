@echo off
title SatisPlaner - Local Server
cd /d "%~dp0"
echo Starte SatisPlaner unter http://localhost:8765 ...
start "" "http://localhost:8765"
python -m http.server 8765
pause
