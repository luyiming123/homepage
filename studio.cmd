@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\astro\astro.js (
  call npm ci
  if errorlevel 1 goto failed
)
node studio\server.mjs
if errorlevel 1 goto failed
exit /b
:failed
echo Unable to start Homepage Studio. Check Node.js and npm.
pause
