@echo off
:: SCROBS launcher -- Windows
:: Usage:  start.bat [command]
:: First time: start.bat setup
setlocal
set "SCRIPT_DIR=%~dp0"
if "%1"=="" (
    node "%SCRIPT_DIR%scripts\scrobs.js" help
) else (
    node "%SCRIPT_DIR%scripts\scrobs.js" %*
)
endlocal
