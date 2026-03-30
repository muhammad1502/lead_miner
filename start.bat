@echo off
echo ============================================
echo   LeadMiner v4.0 - Starting All Services
echo ============================================

:: Start Flask backend
echo [1/2] Starting Python backend...
cd backend
python -m venv ..\venv 2>nul
call ..\venv\Scripts\activate
pip install flask flask-cors playwright 2>nul
playwright install chromium 2>nul
start "LeadMiner Backend" cmd /k "call ..\venv\Scripts\activate && python server.py"
cd ..

:: Install frontend deps and start dev server
echo [2/2] Starting React frontend...
cd frontend
call npm install
start "LeadMiner Frontend" cmd /k "npm run dev"
cd ..

echo.
echo ============================================
echo  LeadMiner is starting!
echo  Open: http://localhost:5173
echo ============================================
timeout /t 3
start http://localhost:5173
