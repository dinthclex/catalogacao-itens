#!/bin/sh
# Abre o programa com janela própria.
AQUI=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
. "$AQUI/nucleo/ambiente.sh"
exec node "$AQUI/abrir.mjs" programa
