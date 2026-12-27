@echo off
rem Dois cliques: compoe a versao de producao com o perfil padrao.
rem No terminal aceita opcoes:  compilar-producao.bat --ajuda
setlocal
chcp 65001 >nul
title Versao de producao
call "%~dp0nucleo\ambiente.bat"
if errorlevel 1 goto fim
node "%~dp0compor.mjs" %*
:fim
set "saiu=%errorlevel%"
if "%~1"=="" (
  echo.
  pause
)
exit /b %saiu%
