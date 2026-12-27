@echo off
rem Dois cliques: abre a pagina interativa no navegador.
setlocal
chcp 65001 >nul
title Pagina interativa do compositor
call "%~dp0nucleo\ambiente.bat"
if errorlevel 1 goto erro
node "%~dp0abrir.mjs" pagina
if errorlevel 1 goto erro
exit /b 0
:erro
echo.
pause
exit /b 1
