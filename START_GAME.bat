@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (set "PYTHON=python") else (set "PYTHON=py -3")
%PYTHON% -c "import sys; assert sys.version_info.major==3" || (echo Install Python 3 to start the multiplayer server. & pause & exit /b 1)
echo Keep this window open. Open http://127.0.0.1:8004 in two browser profiles to test.
start "" /b %PYTHON% -c "import webbrowser,time; time.sleep(1.5); webbrowser.open('http://127.0.0.1:8004/online.html')"
%PYTHON% multiplayer\server.py
pause
