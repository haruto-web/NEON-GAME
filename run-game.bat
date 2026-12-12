@echo off
setlocal

set "GAME_PAGE=%~dp0index.html"

if not exist "%GAME_PAGE%" (
    echo ERROR: index.html was not found next to this launcher.
    echo Make sure you extracted the complete NEON-GAME folder.
    pause
    exit /b 1
)

echo NEON-GAME needs no extra downloads or setup.
echo Opening the game in your default browser...
start "" "%GAME_PAGE%"
exit /b 0
