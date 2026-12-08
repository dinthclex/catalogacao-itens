@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
cd /d "%~dp0"
title Catalogacao de Itens - servidor local
rem [322a] Abre o app por um servidor local, pronto para o PC e para celulares/outros PCs da mesma rede Wi-Fi.
rem [348a] Pedido: "Certifique-se de o arquivo 'iniciar-servidor.bat' [...] tenta: PHP (no PATH ou no XAMPP ou no Laragon); Node; Python
rem   (Flask ou Django); Caddy (com PHP-FPM); e outros que possam rodar servidor. Considerando os seus caminhos padrao primeiro (no PATH) ou em
rem   outros caminhos no sistema [...] acerte os tempos, pois se a pagina for lancada primeiro e o servidor ainda nao, acaba aparecendo [erro]."
rem   Ordem: 1) PHP (PATH, XAMPP, Laragon, WAMP, Scoop, Chocolatey, Program Files)  2) Node.js (PATH, Program Files)
rem          3) Caddy + PHP-FPM (php-cgi)  4) Python (so os arquivos: sem gravar na pasta do app -- nao ha backend Flask/Django do app).
rem   O navegador so abre DEPOIS que o servidor responde (espera ate 30 s). Se a porta ja tem o app rodando, so abre o navegador.
set PORTA=8000
if not exist "index.html" (
  echo [ERRO] Este arquivo precisa ficar na MESMA pasta do index.html do app.
  pause & exit /b 1
)
set URL=http://localhost:%PORTA%/

rem ---------- ja esta rodando? ----------
call :responde
if !OK!==1 (
  echo O app ja esta rodando em %URL% -- abrindo o navegador.
  start "" "%URL%"
  timeout /t 3 >nul
  exit /b 0
)

rem ---------- procurar PHP ----------
set PHP=
where php >nul 2>nul && set PHP=php
for %%P in ("C:\xampp\php\php.exe" "D:\xampp\php\php.exe" "C:\wamp\bin\php\php.exe" "%ProgramFiles%\PHP\php.exe" "%USERPROFILE%\scoop\apps\php\current\php.exe") do (
  if not defined PHP if exist %%P set PHP=%%~P
)
if not defined PHP for /d %%D in ("C:\laragon\bin\php\php-*" "D:\laragon\bin\php\php-*" "C:\wamp64\bin\php\php*" "C:\wamp\bin\php\php*" "C:\tools\php*") do (
  if not defined PHP if exist "%%~D\php.exe" set PHP=%%~D\php.exe
)
rem ---------- procurar Node ----------
set NODE=
where node >nul 2>nul && set NODE=node
if not defined NODE if exist "%ProgramFiles%\nodejs\node.exe" set NODE=%ProgramFiles%\nodejs\node.exe
if not defined NODE if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set NODE=%LOCALAPPDATA%\Programs\nodejs\node.exe
rem ---------- Caddy + php-cgi ----------
set CADDY=
where caddy >nul 2>nul && set CADDY=caddy
if not defined CADDY if exist "%USERPROFILE%\scoop\apps\caddy\current\caddy.exe" set CADDY=%USERPROFILE%\scoop\apps\caddy\current\caddy.exe
rem ---------- Python ----------
set PY=
where py >nul 2>nul && set PY=py -3
if not defined PY where python >nul 2>nul && set PY=python

echo ============================================================
echo  Catalogacao de Itens - servidor local (porta %PORTA%)
echo ============================================================
echo  Neste PC:            %URL%
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do call :ip %%a
echo.
echo  Os dados gravados pelo servidor ficam em: %cd%\storage
echo  Deixe esta janela aberta enquanto usar o app. Para parar: feche a janela ou Ctrl+C.
echo  Se o Windows perguntar sobre o Firewall, permita em "Redes privadas" (para os celulares conectarem).
echo ============================================================

if defined PHP (
  echo [PHP] !PHP!
  start "" /b "!PHP!" -d post_max_size=512M -d upload_max_filesize=512M -d memory_limit=1024M -d max_execution_time=300 -S 0.0.0.0:%PORTA% -t "%cd%"
  goto :esperar
)
if defined NODE (
  echo [Node.js] !NODE!
  start "" /b "!NODE!" server\receive.js
  goto :esperar
)
if defined CADDY (
  set CGI=
  where php-cgi >nul 2>nul && set CGI=php-cgi
  if not defined CGI for %%P in ("C:\xampp\php\php-cgi.exe" "C:\laragon\bin\php\php-cgi.exe") do if not defined CGI if exist %%P set CGI=%%~P
  if defined CGI (
    echo [Caddy + PHP-FPM] !CADDY! / !CGI!
    start "" /b "!CGI!" -b 127.0.0.1:9123
    > "%TEMP%\Caddyfile-catalogacao" echo :%PORTA% {
    >> "%TEMP%\Caddyfile-catalogacao" echo   root * "%cd%"
    >> "%TEMP%\Caddyfile-catalogacao" echo   php_fastcgi 127.0.0.1:9123
    >> "%TEMP%\Caddyfile-catalogacao" echo   file_server
    >> "%TEMP%\Caddyfile-catalogacao" echo   request_body { max_size 512MB }
    >> "%TEMP%\Caddyfile-catalogacao" echo }
    start "" /b "!CADDY!" run --config "%TEMP%\Caddyfile-catalogacao" --adapter caddyfile
    goto :esperar
  )
)
if defined PY (
  echo [Python] so os arquivos do app ^(sem PHP/Node o app abre, mas nao grava na pasta storage do servidor^).
  start "" /b !PY! -m http.server %PORTA% --bind 0.0.0.0
  goto :esperar
)
echo.
echo [ERRO] Nao encontrei PHP, Node.js, Caddy nem Python neste computador.
echo   - PHP: XAMPP (https://www.apachefriends.org), Laragon (https://laragon.org) ou https://windows.php.net/download
echo   - ou Node.js: https://nodejs.org
echo   Depois de instalar, de dois cliques neste arquivo de novo.
pause
exit /b 1

:esperar
rem espera o servidor responder antes de abrir o navegador (ate 30 s)
set /a N=0
:laco
call :responde
if !OK!==1 goto :abrir
set /a N+=1
if !N! GEQ 30 (
  echo [AVISO] O servidor demorou para responder. Abrindo o navegador mesmo assim -- se aparecer erro, recarregue a pagina ^(F5^).
  goto :abrir
)
timeout /t 1 /nobreak >nul
goto :laco
:abrir
echo Servidor pronto. Abrindo %URL%
start "" "%URL%"
echo.
echo (o servidor continua rodando nesta janela; feche-a para parar)
:manter
timeout /t 3600 >nul
goto :manter

:responde
set OK=0
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 'http://127.0.0.1:%PORTA%/index.html'; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul && set OK=1
exit /b 0

:ip
set _ip=%1
echo  Celulares e outros PCs da mesma rede:  http://%_ip%:%PORTA%/
exit /b 0
