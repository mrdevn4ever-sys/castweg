@echo off
setlocal
echo Castaway - The Broken Bell - Private Wi-Fi test
echo.
node -e "if (process.versions.node.split('.')[0] !== '24') process.exit(1); require('node:sqlite')" >NUL 2>&1
if errorlevel 1 (
  echo This multiplayer test requires Node.js 24 from https://nodejs.org/
  pause
  exit /b 1
)
set "MAX_GAMES=2"
node "%~dp0ops\lan.mjs"
if errorlevel 1 (
  pause
  exit /b 1
)
endlocal
