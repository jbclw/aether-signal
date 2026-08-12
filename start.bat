@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul

title AETHER Signal Station

cd /d "%~dp0"

echo.
echo  ============================================================
echo   AETHER - Signal Station  /  One-Click Launcher
echo  ============================================================
echo.

REM --- Step 1: Check Node.js ---
where node >nul 2>nul
if errorlevel 1 (
  echo  [X] Node.js not found. Please install it: https://nodejs.org
  echo.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do set "NODE_VER=%%v"
echo  [1/3] Node.js version: %NODE_VER%

REM --- Step 2: Check dependencies ---
if not exist "node_modules\vite\package.json" (
  echo  [2/3] Dependencies missing, installing...
  call npm.cmd install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo  [X] Install failed. Check your network and retry.
    pause
    exit /b 1
  )
) else (
  echo  [2/3] Dependencies ready
)

REM --- Step 3: Start dev server ---
echo  [3/3] Starting dev server...
echo.
echo  ------------------------------------------------------------
echo   Local:    http://localhost:5173/
echo   Tip:      Press Ctrl+C to stop
echo  ------------------------------------------------------------
echo.

REM Auto-open browser after ~3 seconds (ping used as reliable delay)
start "" /b cmd /c "ping -n 4 127.0.0.1 >nul && start http://localhost:5173/"

call npx.cmd vite --port 5173 --host

endlocal
