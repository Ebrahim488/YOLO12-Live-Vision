@echo off
cd /d "%~dp0"
if not exist env\Scripts\python.exe python -m venv env
if errorlevel 1 goto failed
env\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto failed
call web\Launch.cmd
exit /b
:failed
echo Installation failed. Check Python and the connection.
pause
