@echo off
echo Starting Resume Genius Application...
echo.

echo Starting Backend Server...
start "Backend" cmd /k "cd backend && uvicorn server:app --reload --host 0.0.0.0 --port 8000"

timeout /t 2 /nobreak > nul

echo Starting Frontend Server...
start "Frontend" cmd /k "cd frontend && npm start -- --disable-eslint"

echo.
echo Both servers are starting in separate windows.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000 (or check the console for port)
echo.
pause
