@echo off
setlocal
cd /d "%~dp0"
echo Castaway - The Broken Bell
echo.
node -e "if(process.versions.node.split('.')[0] !== '24') process.exit(1); require('node:sqlite')" >NUL 2>&1
if errorlevel 1 (
  echo Multiplayer requires Node.js 24 from https://nodejs.org/
  echo For solo play open web\index.html in your browser.
  pause
  exit /b 1
)
set "HOST=127.0.0.1"
set "PORT=8080"
set "MAX_GAMES=2"
echo Open http://127.0.0.1:8080/ when the server is listening.
echo For two players use a separate private browser window for the second guest.
echo Keep this window open. Press Ctrl+C to stop the server.
node server.mjs
if errorlevel 1 pause
endlocal
