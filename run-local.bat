@echo off
cd /d "%~dp0"
echo Dream Town Merge is available at http://localhost:8080
py -m http.server 8080
pause
