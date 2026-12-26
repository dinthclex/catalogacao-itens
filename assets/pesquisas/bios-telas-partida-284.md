# 284 — BIOS: as telas das fotos, outras parecidas e as novas com mouse

377ª rodada, lote 10. Pedido: "faça uma sistemática de BIOS [...] Implemente a navegação, o tipo de letra, mesmo a resolução usada. Implemente algum
jeito de se poder acessar a BIOS, ao iniciar um PC. Pesquise sobre outras BIOS, como telas semelhantes e outras mais novas (que usam o mouse também)."

## O que foi medido nas fotos e nos três vídeos

| Item | Medida |
|---|---|
| Modo de vídeo | texto, 80 colunas × 25 linhas |
| Letra | a VGA de 8 × 16 pontos, ou seja, 640 × 400 pontos na tela inteira |
| Diferença para a VGA comum | só o "I" é mais largo e o "v" é reto; o resto é igual, ponto a ponto |
| Monitor das fotos | 16:9, por isso as letras aparecem esticadas na largura |
| Animação do título | 64 retângulos de 10 pontos, um ao lado do outro, na primeira linha |
| Tons | sobem em 32 degraus e descem em 32: preto a azul (0000AA) nas telas cinza e azul; preto a cinza (AAAAAA) na tela preta |
| Velocidade | a onda anda para a direita um retângulo por batida do temporizador do PC (18,2 por segundo): 3,5 s por volta |
| Janela "Options" | largura do maior texto + 4 (mínimo 22), centralizada, com sombra de uma coluna e uma linha |
| Mensagens | caixa branca, linha azul; o botão escolhido fica branco no preto |

O vídeo da tela preta foi o que deixou contar os retângulos: neles o texto é preto e não esconde a emenda.

## As outras famílias de tela

| Desenho | Onde aparece | Como navega |
|---|---|---|
| Abas em azul e cinza (fotos) | placas de mesa de 2000 a 2012 | ← → trocam a aba, ↑ ↓ o item, Enter abre a lista, F10 salva |
| Abas em ciano com ajuda à direita | notebooks e máquinas virtuais | F2 para entrar, − e + mudam, F9 padrão, F10 salva |
| Duas colunas, azul com letra amarela | placas dos anos 1990 e 2000 | PgUp/PgDn mudam, F6/F7 carregam padrões, perguntas com Y/N |
| Janelas com mouse em modo texto | 1993 | ícones e mouse, abandonada pouco depois |
| UEFI gráfica | placas de 2011 em diante | mouse: modo fácil com resumo e ordem de partida que se arrasta; F7 abre o avançado, F8 a partida, F10 mostra as mudanças antes de salvar |

A de janelas de 1993 não virou modelo no app. As outras quatro viraram: **clássica em abas (fotos)**, **cinza e ciano**, **duas colunas** e
**gráfica com mouse**. As marcas são fictícias; as posições, as teclas e as cores são as reais de cada família.

## Como a BIOS se liga ao PC simulado

- Os números das telas (processador, pentes, discos, rede, temperatura) vêm das peças do PC. A temperatura e a rotação mudam enquanto a tela está aberta.
- Mudar um ajuste tem efeito: ordem de partida, disco ou porta USB desligados, rede e som da placa-mãe, tela de fabricante, senha ao ligar,
  o que fazer quando a energia volta, partida pela rede.
- **Limpar a CMOS** apaga os ajustes e as senhas, como tirar a pilha da placa.
- O relógio da BIOS é só dela: não muda a hora do sistema simulado.

## Exportação

- **Simulador de BIOS**: um .html de menos de 200 KB. Cada parte do código se guarda ao carregar, por isso a exportação funciona até com o app
  aberto direto do computador, sem pedir pasta.
- **PC simulado**: um .html de 2,8 MB ou um .zip. A lista de arquivos foi achada abrindo a página e, um por um, os programas dos sistemas.
- No Chrome, todas as páginas abertas direto do computador dividem o mesmo armazenamento. A página exportada guarda tudo com um prefixo só
  dela, para não misturar com o app nem com outra página exportada.

## Fontes

- Modo fácil, F7, F8, F10 e arrastar a ordem de partida: https://www.asus.com/support/FAQ/1044236
- Menu em duas colunas, telas e teclas: https://www.manualslib.com/manual/453011/Ecs-661gx-M7.html?page=32
- História das telas, com a de janelas e mouse de 1993: https://www.dosdays.co.uk/topics/bios_ami.php
- Abas em ciano de notebook: https://manualmachine.com/fujitsu/lifebookp8020bios/1220661-guide
- Códigos de bipe: https://www.thomas-krenn.com/en/wiki/AMI_BIOS_Beep_Codes_Overview
