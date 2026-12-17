@echo off
setlocal
pushd "%~dp0"
if errorlevel 1 (
  echo Could not open the Switchyard folder.
  pause
  exit /b 1
)
if not exist "src\local.mjs" goto extract
if not exist "migrations\0001_init.sql" goto extract
if not exist "public\index.html" goto extract
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found on PATH. Install Node.js 22.13 or later and reopen this launcher.
  goto fail
)
node -e "const [major,minor]=process.versions.node.split('.').map(Number); if (major<22||(major===22&&minor<13)) { console.error('Switchyard needs Node.js 22.13 or later. Found '+process.version); process.exit(1) }"
if errorlevel 1 goto fail
echo Starting Switchyard. Open the address shown after it is ready.
node ".\src\local.mjs"
if errorlevel 1 goto fail
popd
exit /b 0

:extract
echo The Switchyard project files are missing.
echo In File Explorer, right-click the downloaded ZIP and choose Extract All.
echo Open the extracted switchyard folder, then run start-windows.cmd there.
:fail
popd
pause
exit /b 1
