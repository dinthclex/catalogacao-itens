# 224 · Parede, pilar, telhados, guilhotina, aletas, maçanetas e PC no Modo Edição (363ª, lote D)

## Travamento ao "Desconectar" a parede
- Não reproduziu no navegador de testes (mesmo com paredes unidas pelos vértices). Achado no código: várias ações do 2D chamam `View3D._rebuildScene` sempre que o contêiner do 3D existe, mesmo com o 3D fechado. Agora a reconstrução fica pendente enquanto o 3D está fora da tela (passo `rebuild3d-adiado363` no arquivo de passos) e roda uma vez ao voltar ao 3D.
- O arquivo de passos ganhou, no aviso de travamento da vez anterior, `rodandoNaHora` (qual intervalo/quadro/timeout estava rodando quando a página congelou; só com o gravador ligado) e `mapa` (id, nome, nº de paredes e objetos).

## Profundidade (z-fighting)
- O depth buffer de 24 bits perde precisão com a distância (aprox. z²/(near·2²⁴)): a 50 m com near = 5 cm, faces a menos de ~3 mm "brigam". Peças finas (placa, verso) precisam estar no mesmo sólido ou usar `polygonOffset` (desloca só a profundidade, não a posição).
- three.js — Material.polygonOffset: https://threejs.org/docs/#api/en/materials/Material.polygonOffset
- Placas de trânsito: o verso era um plano no mesmo plano da face de trás da chapa; agora o verso é a própria chapa e a face pintada usa polygonOffset.
- Escavação (359ª F): o oclusor do buraco tinha offset 2/4; com 0,25/2 o piso a −16,5 cm não "vaza" pelo chão em ângulo rasante.

## Telhados
- Cumeeira e espigão: peça em ∩ (meia-cana) sobre a aresta, boca para baixo; base montada com o "para cima" projetado perpendicular ao eixo da aresta (não gira de lado).
- Calha de beiral: perfil em U preso por baixo da telha (a borda de dentro entra sob a última fiada; a de fora um pouco mais alta), com suportes a cada ~0,9 m e cabeceiras. No beiral baixo da 1 água; nos dois beirais da 2 águas; nos 4 da 4 águas.
- Espessura: cerâmica ≈ 1,5 cm, fibrocimento 6 mm, metálica (mínimo visível 3 mm); face de baixo paralela e bordas fechadas célula a célula.
- Estrutura embaixo: a mesma "Estrutura de madeira para cobertura" (tesouras, terças, caibros, ripas), abaixada para ficar logo sob as águas.
- Telha colonial (capa e canal): canais lado a lado com a boca para cima; a capa (virada, com a ponta larga para o outro lado) apoia as bordas DENTRO dos dois canais vizinhos e passa por cima das abas — altura calculada nas duas pontas (o estreitamento de ~18% muda o encaixe).
- Telhado cônico: casca de fora + forro de dentro (BackSide) + anel fechando a borda — visível de baixo.

## Janela guilhotina (sash window)
- Duas folhas em dois trilhos verticais; a de baixo (trilho de dentro) sobe por trás da de cima; o encontro ("meeting rail") tem o fecho; puxadores de dedo embaixo. Em janelas reais há contrapeso ou mola em espiral nas laterais (aqui a folha fica onde foi deixada).
- Referência: https://en.wikipedia.org/wiki/Sash_window

## Aletas de veneziana
- Chapas de alumínio de 0,8–1,5 mm, perfis retos, em V, em Z ou curvos; a dobra na borda (aba de 5–10 mm) dá rigidez e funciona como pingadeira. Controles: dobra (frente/trás/ambas), para cima/baixo, largura, ângulo, deslocamento para dentro/fora, margem, cor.

## Grade de proteção
- Barras verticais (Ø 12 mm comum, 10–16 mm), travessas de barra chata a cada 20–40 cm, afastamento da parede quando as folhas abrem para o lado da grade. Agora: espaço 2–150 cm, travessas 5–300 cm (ou sem), distância 0–100 cm, barra 6–50 mm, sobra 0–50 cm.

## Maçaneta de alavanca
- A alavanca gira ~40–45° para recolher o trinco; a bola gira ~60–90°. Animação de 0,55 s ao abrir e ao fechar.
- A alavanca em arco: bucha no fim do pescoço e o braço nascendo de dentro dela num ombro mais grosso, afinando até a ponta (antes: tubo aberto encostado de lado no pescoço). Versão suave: ponta a ~4 cm da folha.

## PC por descrição
- Torre com espelho de I/O (PS/2, serial DB-9, paralela DB-25, VGA, DVI, HDMI, DisplayPort, USB-A em pares, USB-C, RJ-45, P2), 7 slots de expansão (GPU ocupa 2; rede RJ-45; Wi-Fi com 2 antenas), fonte (ventoinha com grade, IEC C14, chave) e painel frontal (power, reset, LED, USB, áudio).
