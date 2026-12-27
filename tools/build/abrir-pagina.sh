#!/bin/sh
# Abre a página interativa no navegador.
AQUI=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
. "$AQUI/nucleo/ambiente.sh"
exec node "$AQUI/abrir.mjs" pagina
