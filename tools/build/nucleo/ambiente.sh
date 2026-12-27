# Confere o Node.js e instala o Vite na primeira vez. Lido pelos outros .sh; espera a pasta da ferramenta em $AQUI.
if ! command -v node >/dev/null 2>&1; then
  echo "O Node.js não está instalado neste computador."
  echo "Baixe a versão LTS em https://nodejs.org (ou use o gerenciador de pacotes do sistema) e rode de novo."
  exit 1
fi
node "$AQUI/nucleo/versao.cjs" || exit 1
if [ ! -f "$AQUI/node_modules/.package-lock.json" ]; then
  echo "Primeira vez: baixando o Vite. Precisa de internet e leva cerca de um minuto."
  (cd "$AQUI" && npm ci --no-audit --no-fund) || { echo "A instalação do Vite falhou. Confira a internet e tente de novo."; exit 1; }
fi
