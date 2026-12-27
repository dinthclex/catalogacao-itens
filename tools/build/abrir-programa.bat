@echo off
rem Dois cliques: abre o programa com janela propria.
setlocal
chcp 65001 >nul
title Programa do compositor
call "%~dp0nucleo\ambiente.bat"
if errorlevel 1 goto erro
node "%~dp0abrir.mjs" programa
if errorlevel 1 goto erro
exit /b 0
:erro
echo.
pause
exit /b 1
