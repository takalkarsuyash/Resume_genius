# PowerShell script to start Resume Genius application
Write-Host "Starting Resume Genius Application..." -ForegroundColor Green
Write-Host ""

# Function to start a process in background
function Start-BackgroundProcess {
    param([string]$Command, [string]$WorkingDir, [string]$Name)

    Write-Host "Starting $Name..." -ForegroundColor Yellow
    $process = Start-Process -FilePath "cmd.exe" -ArgumentList "/c $Command" -WorkingDirectory $WorkingDir -PassThru -WindowStyle Normal
    return $process
}

# Start backend
$backendProcess = Start-BackgroundProcess -Command "uvicorn server:app --reload --host 0.0.0.0 --port 8000" -WorkingDir "backend" -Name "Backend Server"

# Wait a moment for backend to initialize
Start-Sleep -Seconds 2

# Start frontend
$frontendProcess = Start-BackgroundProcess -Command "npm start -- --disable-eslint" -WorkingDir "frontend" -Name "Frontend Server"

Write-Host ""
Write-Host "Both servers are starting in separate windows." -ForegroundColor Green
Write-Host "Backend: http://localhost:8000" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:3000 (or check the console for port)" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press any key to exit (servers will continue running)..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
