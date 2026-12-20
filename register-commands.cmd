@echo off
set "NPM=C:\Program Files\nodejs\npm.cmd"
if not exist "%NPM%" set "NPM=npm"

"%NPM%" run register
exit /b %ERRORLEVEL%
