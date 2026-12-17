@echo off
setlocal
node "%~dp0scripts\windows-node.mjs" %*
exit /b %errorlevel%
