# 346ª rodada (2ª entrega) — adaptação por prioridade, HUD, blocos com natureza, busca de rede e endereços da extensão

Pesquisa nº 161. Pedidos do usuário (resumidos): Malha Adaptativa e destaque do grupo adaptativo; faixa de informações no Ver em 3D; HUD
de performance robusto e configurável; prioridade das otimizações adaptativas (arrastar, incluir/remover, esgotar × rodízio); mudanças
fluidas com a adaptação ligada; Escavar/Aterrar no rodapé, blocos acima do chão, tampa com textura por 1 min, outros blocos e natureza;
botão Ver tudo; Especificações/Histórico em janelas separadas; ficha do dispositivo com construtor; busca inteligente de IP/MAC/máscara;
endereço do Znuny configurável na extensão; mapa completo na extensão e .js otimizado.

## 1. Resolução e qualidade dinâmicas (o que os motores fazem)
- Motores de jogo ajustam a resolução e a qualidade por **orçamento de tempo de quadro** e evitam reagir a um quadro isolado: a decisão usa
  uma janela de medições e histerese (baixa depressa quando o FPS fica bem abaixo, sobe devagar). Aplicado: janela de 1 s descartando um
  engasgo isolado (> 300 ms), 2 janelas seguidas para baixar (ou uma < 60 % do alvo), 3 com folga para devolver, espera de 2 s depois de
  mudar uma configuração ou remontar a cena, degraus de 5 % na escala de pixels (menos realocações do canvas).
- Ordem das otimizações: o usuário escolhe (lista arrastável). Dois modos: **esgotar** um campo (como era, 260ª) ou **rodízio** (um degrau
  de cada campo por vez, em ciclos — espalha a perda de qualidade).
- Malha adaptativa = trocar para o nível de detalhe mais simples mais cedo (THREE.LOD) e não desenhar as peças miúdas (< 6 cm) ao longe.
- Vidro com transmissão (refração) obriga o three.js a desenhar a cena numa textura extra; tirar a transmissão é o maior ganho do vidro.
  Espelho plano (Reflector) = uma cena a mais por espelho; reduzir a distância em que ele reflete. Metais: anisotropia e verniz (clearcoat)
  acrescentam cálculos por pixel.

## 2. HUD de desempenho
- Medidores como o stats.js e os de jogos mostram, além do FPS médio, o **tempo do quadro** e o **"1 % low"** (média dos 1 % quadros mais
  lentos) — o FPS médio esconde engasgos.
- **Tarefas longas** (> 50 ms) vêm da Long Tasks API (PerformanceObserver 'longtask').
- requestAnimationFrame para quando a aba não está visível — por isso um vigia de 1 s mantém o HUD atualizado e o devolve à página.
- `performance.memory` só existe no Chrome (heap JS).

## 3. Blocos e natureza (jogos de construção)
- Minecraft: terra com o topo livre (e luz) vira grama; grama coberta volta a terra; **areia e cascalho caem** (blocos com gravidade);
  minérios por profundidade — carvão mais perto da superfície, ferro no meio, diamante bem fundo e raro. Terraria e Valheim seguem a mesma
  ideia (camadas, materiais com comportamento próprio; Valheim acrescenta integridade estrutural).
- Aplicado em escala do app (células de 1 m): carvão a partir de 4 m, ferro a partir de 8 m, diamante a partir de 16 m; terra → grama em
  60 s (configurável); areia cai; madeira escurece em 10 min; pedra, alumínio e tijolo estáveis.

## 4. Busca de rede
- IPv4: 4 octetos 0–255 (RFC 791); máscara = 1s contíguos (CIDR, RFC 4632) — por isso 255.255.255.0 é máscara e 143.54.100.12 é IP.
- MAC: 6 pares hexadecimais (IEEE 802), com ":", "-" ou sem separador.
- Inventários de rede (GLPI, NetBox) guardam IP, máscara, gateway e MAC como campos tipados do equipamento — o app deduz o tipo pelo
  rótulo da especificação e, sem rótulo conhecido, pelo formato do valor; pesa mais em aparelhos (PC, impressora, projetor, switch…).
- Pedaço de IP ("143.54") só casa no começo de um octeto.

## 5. Extensão: endereços configuráveis e mapa .js
- MV3: `optional_host_permissions` + `chrome.permissions.request` (no clique do popup) + `chrome.scripting.registerContentScripts`
  (registro dinâmico, `persistAcrossSessions`) é o caminho documentado para scripts em sites escolhidos pelo usuário.
- `JSON.parse('…')` é mais rápido que um literal de objeto grande (> 10 kB) porque o analisador de JSON é mais simples que o de JavaScript
  (V8, "The cost of JavaScript in 2019").

## Fontes
- V8 — The cost of JavaScript in 2019: https://v8.dev/blog/cost-of-javascript-2019
- Chrome — Content scripts (dynamic declarations): https://developer.chrome.com/docs/extensions/mv3/content_scripts
- webext-dynamic-content-scripts (registro dinâmico por permissão): https://www.github.com/fregante/webext-dynamic-content-scripts
- Mozilla Discourse — permissões de host opcionais: https://discourse.mozilla.org/t/how-to-avoid-access-your-data-for-all-websites-permission/141370
- Distribuição de minérios (Minecraft 1.21): https://blog.berrybyte.net/minecraft-ore-distribution-guide-1-21-best-y-levels-for-every-ore/
- Gráfico de distribuição de minérios: https://www.minecraftmaps.com/tools/ore-distribution
- MDN — Long Tasks API / PerformanceLongTaskTiming: https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming
- stats.js: https://github.com/mrdoob/stats.js
- RFC 4632 (CIDR): https://www.rfc-editor.org/rfc/rfc4632
