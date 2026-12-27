@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  python connect_render.py
) else (
  py -3 connect_render.py
)
pause
