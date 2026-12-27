#!/bin/sh
# Compõe a versão de produção com o perfil padrão.  Opções:  sh compilar-producao.sh --ajuda
AQUI=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
. "$AQUI/nucleo/ambiente.sh"
exec node "$AQUI/compor.mjs" "$@"
