@echo off
rem Confere o Node.js e instala o Vite na primeira vez. Chamado pelos outros .bat.
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo O Node.js nao esta instalado neste computador.
  echo Baixe a versao LTS em https://nodejs.org , instale e rode este arquivo de novo.
  exit /b 1
)
node "%~dp0versao.cjs"
if errorlevel 1 exit /b 1
if exist "%~dp0..\node_modules\.package-lock.json" exit /b 0
echo Primeira vez: baixando o Vite. Precisa de internet e leva cerca de um minuto.
pushd "%~dp0.."
call npm ci --no-audit --no-fund
if errorlevel 1 (
  popd
  echo.
  echo A instalacao do Vite falhou. Confira a internet e tente de novo.
  exit /b 1
)
popd
exit /b 0
