@echo off
set "NPM=C:\Program Files\nodejs\npm.cmd"
if not exist "%NPM%" set "NPM=npm"

"%NPM%" start
exit /b %ERRORLEVEL%
