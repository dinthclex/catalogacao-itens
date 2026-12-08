#!/usr/bin/env bash
# [348ª] Abre o app por um servidor local (Linux/macOS) — equivalente ao iniciar-servidor.bat do Windows.
# Pedido: "Certifique-se de o arquivo 'iniciar-servidor.bat' [...] tenta: PHP [...]; Node; Python (Flask ou Django); Caddy (com PHP-FPM); e
# outros [...] (Windows ou Linux). [...] acerte os tempos, pois se a página for lançada primeiro e o servidor ainda não, acaba aparecendo [erro]."
# Ordem: 1) PHP  2) Node.js  3) Caddy + php-fpm/php-cgi  4) Python (só os arquivos — sem gravar na pasta do app).
# O navegador só abre DEPOIS que o servidor responde (até 30 s). Uso: bash iniciar-servidor.sh   (porta: PORTA=8080 bash iniciar-servidor.sh)
cd "$(dirname "$0")" || exit 1
PORTA="${PORTA:-8000}"; URL="http://localhost:$PORTA/"
[ -f index.html ] || { echo "[ERRO] Este arquivo precisa ficar na MESMA pasta do index.html do app."; exit 1; }
responde() { curl -fs -o /dev/null --max-time 1 "http://127.0.0.1:$PORTA/index.html" 2>/dev/null || wget -q -O /dev/null -T 1 "http://127.0.0.1:$PORTA/index.html" 2>/dev/null; }
abrir() { (command -v xdg-open >/dev/null && xdg-open "$URL") || (command -v open >/dev/null && open "$URL") || echo "Abra no navegador: $URL"; }
if responde; then echo "O app já está rodando em $URL — abrindo o navegador."; abrir; exit 0; fi
acha() { for c in "$@"; do if command -v "$c" >/dev/null 2>&1; then command -v "$c"; return 0; elif [ -x "$c" ]; then echo "$c"; return 0; fi; done; return 1; }
PHP=$(acha php /opt/lampp/bin/php /usr/local/bin/php /opt/homebrew/bin/php)
NODE=$(acha node nodejs /usr/local/bin/node /opt/homebrew/bin/node)
CADDY=$(acha caddy /usr/local/bin/caddy)
PY=$(acha python3 python)
echo "============================================================"
echo " Catalogação de Itens — servidor local (porta $PORTA)"
echo "============================================================"
echo " Neste PC: $URL"
(hostname -I 2>/dev/null || ipconfig getifaddr en0 2>/dev/null) | tr ' ' '\n' | grep -E '^[0-9]+\.' | while read -r ip; do echo " Celulares e outros PCs da mesma rede: http://$ip:$PORTA/"; done
echo " Os dados gravados pelo servidor ficam em: $(pwd)/storage"
echo " Para parar: Ctrl+C"
echo "============================================================"
PIDS=()
trap 'kill "${PIDS[@]}" 2>/dev/null; exit 0' INT TERM
if [ -n "$PHP" ]; then echo "[PHP] $PHP"; "$PHP" -d post_max_size=512M -d upload_max_filesize=512M -d memory_limit=1024M -d max_execution_time=300 -S 0.0.0.0:"$PORTA" -t "$(pwd)" & PIDS+=($!)
elif [ -n "$NODE" ]; then echo "[Node.js] $NODE"; PORTA="$PORTA" "$NODE" server/receive.js & PIDS+=($!)
elif [ -n "$CADDY" ] && CGI=$(acha php-cgi php-fpm); then
  echo "[Caddy + PHP-FPM] $CADDY / $CGI"
  if [[ "$CGI" == *fpm* ]]; then "$CGI" -F -d listen=127.0.0.1:9123 & else "$CGI" -b 127.0.0.1:9123 & fi; PIDS+=($!)
  CF=$(mktemp); printf ':%s {\n  root * "%s"\n  php_fastcgi 127.0.0.1:9123\n  file_server\n  request_body {\n    max_size 512MB\n  }\n}\n' "$PORTA" "$(pwd)" > "$CF"
  "$CADDY" run --config "$CF" --adapter caddyfile & PIDS+=($!)
elif [ -n "$PY" ]; then echo "[Python] só os arquivos do app (sem PHP/Node o app abre, mas não grava na pasta storage do servidor)"; "$PY" -m http.server "$PORTA" --bind 0.0.0.0 & PIDS+=($!)
else echo "[ERRO] Não encontrei PHP, Node.js, Caddy nem Python. Instale o PHP (ex.: sudo apt install php-cli) ou o Node.js e rode de novo."; exit 1; fi
for i in $(seq 1 30); do responde && break; sleep 1; done
responde && echo "Servidor pronto. Abrindo $URL" || echo "[AVISO] O servidor demorou para responder — se a página der erro, recarregue (F5)."
abrir
wait
