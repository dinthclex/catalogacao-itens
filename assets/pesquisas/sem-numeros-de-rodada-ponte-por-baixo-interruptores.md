# 63. Sem números de rodada no código e nos dados, ponte da estrada vista por baixo, novos interruptores e onde está a perseguição policial (250ª rodada, 15/10/2026)

**Pedidos:**

1. "Retire os números de rodadas também dos três lugares que não são configurações: campos dentro dos dados dos mapas (pai227, camadasNos227, grupo224, script227), marcadores de migração (_redesenho2DSobDemandaV217), ids e classes de HTML e CSS (mc-debug-setores245, .vc249)."
2. "Sobre o objeto estrada, não está se podendo ver a ponte, das estradas, por baixo."
3. "Sobre o objeto 'interruptor (tecla vertical)', aquela saliência que tem na tecla na parte mais comprida do botão, deve ficar na parte menos comprida. Pesquise sobre outros tipos de interruptores e implemente no nosso projeto colocando o mesmo nível de detalhamento também."
4. "Há uma implementação do 'World's Scariest Police Chases', onde está e como acessar no app?"

## 1. Nomes sem número de rodada

### Como foi feito

1. **Inventário:** todos os identificadores que terminam (ou têm no meio) um número de 100 a 249, em `js/`, `css/`, `index.html` e nos mapas de `assets/exemplos/`. Eram 1.350 nomes distintos.
2. **Triagem:** só entraram os nomes cujo arquivo cita a rodada com o mesmo número (`[227ª]` etc.), o que separa os marcadores de rodada das medidas e dos códigos. Ficaram de fora, por serem medidas ou códigos:
   - `escritorio160`, mesa de 160 cm;
   - `branco200`, quadro de 200 cm;
   - `t100`, 0–100 km/h;
   - `DN150`, diâmetro do tubo;
   - `code128`, código de barras;
   - `r160`, revisão do three.js;
   - `bomb193`, telefone de emergência;
   - ids de SVG (`path123`), cores (`#cab243`) e modelos com medida (`mon_238_fhd`, `isopor_120x49`).
3. **Nomes novos:**
   - 718 trocas: 461 automáticas (o nome sem o número, com o encaixe em camelCase) e 257 escolhidas à mão pela função;
   - escolha manual onde o nome sem número já existia ou dois nomes virariam um só (por exemplo, `_q242` e `_q241` são marcas de dois remendos diferentes);
   - o derivado segue o prefixo escolhido: `k247comp` → `kitPredioComp`, `_cam227Aplicar` → `_camadasAplicar`.
4. **Verificação antes de aplicar** (script):
   - nenhum nome novo colide com um existente;
   - dois nomes antigos nunca viram o mesmo;
   - nenhum id ou classe composto (`mc-…-…`) repete.
5. **Aplicação:**
   - troca por fronteira de palavra em 181 arquivos (3.652 ocorrências);
   - blocos base64 longos protegidos (imagens embutidas);
   - os mapas de exemplo foram migrados com a mesma tabela, inclusive os grandes (campus do IF, 22 MB).
6. **Atributos `data-*`:** o HTML guarda o nome do atributo em minúsculas. Os que ficaram com maiúscula viraram kebab-case, para continuar casando com `dataset`: `data-restauro-ponto` ↔ `dataset.restauroPonto`. Foram 14 nomes.

A tabela completa, antigo → novo, está em `nomes-antigos-e-novos.json`.

### Exemplos

| antes | agora | o que é |
|---|---|---|
| `pai227`, `grupo224`, `script227`, `camadasNos227`, `camadasAbaAtiva227`, `camadasOrdem229`, `visivelProprio227`, `abrev227` | `grupoPai`, `grupoCamada`, `scriptCamada`, `camadasNos`, `camadasAbaAtiva`, `camadasOrdem`, `visivelPropria`, `abrevCamada` | campos das camadas gravados no mapa |
| `if240`, `lgrp_if240`, `layer_if240_*` | `camadaIf`, `lgrp_if`, `layer_if_*` | camadas importadas do campus do IF |
| `inst248`, `marginais247` (chave), `v245` | `instalacoesEstado`, `marginaisAtivas`, `versaoPlaca` | estado gravado nos objetos |
| `_redesenho2DSobDemandaV217` | `_redesenho2DSobDemanda` | marcador de migração |
| `mc-debug-setores245`, `mc-debug-setores238`, `mc-painel-quadro242`, `mc-est244-busca` | `mc-debug-setores`, `mc-debug-chunksCaixas`, `mc-painel-quadroTempos`, `mc-tiposEstr-busca` | ids das Configurações 3D |
| `.vc249`, `.pq242`, `.cam227-*`, `.gls227`, `.fc246`, `.ac238-*`, `.as240-*`, `.tc247-*` | `.visaoCorte`, `.painelQuadro`, `.camadas-*`, `.grupoConfig`, `.filmeObra`, `.arranhaCompacto-*`, `.assadorUi-*`, `.tracadoCab-*` | classes de janelas e painéis |
| `.pp239-*` (dois usos) | `.projecoesPainel` (pilar) e `.perseguicao-*` (perseguição policial) | o mesmo prefixo servia a duas coisas; foi separado |
| `robo230`, `cs241`, `_cs241`, `tun248`, `D241` | `roboHumanoide`, `vivoCorte`, `_corteBlocos`, `tuneisTerreno`, `Dsp` | marcas e variáveis internas |

### O que continua com número

- **Nomes de arquivo:** os mapas de exemplo `mapa-exemplo-24x-*.json` e as pesquisas.
- **Comentários de histórico:** como `[227ª]`.
- **Versões:** como `catalogo-v1033`.
- **Medidas e códigos:** listados acima.

### Testes

- Os testes das rodadas 243 a 249 e os mapas de exemplo foram rodados de novo.
- Cinco verificações dependem do tempo da simulação. Falharam com vários testes ao mesmo tempo e passaram sozinhas, e a das marginais também falha às vezes na versão anterior:
  - marginais logo após outro mapa;
  - cancelas;
  - ventiladores;
  - tambor da lavanderia;
  - destaque das projeções ao fechar a janela.
- O teste das marginais passou a esperar a montagem.

## 2. Ponte da estrada vista por baixo (`od-estradas.js`)

**Causa:** a laje do tabuleiro elevado (1,1 m) era varrida com o perfil no sentido inverso. Com isso, as três faces (lateral, fundo e lateral) ficavam viradas para dentro e eram descartadas por quem olhava de baixo ou de lado.

**Agora:**

- o perfil vai da lateral esquerda para o fundo e depois para a lateral direita, com as normais para fora;
- os cantos são duplicados para as arestas ficarem vivas;
- a ferrovia já estava certa, porque o perfil dela usa o sentido oposto.

## 3. Interruptores (`js/eletrica/el-dispositivos.js`)

### Friso da tecla

- O friso agora corre no sentido **curto** da tecla (12 × 1,2 mm na largura de 21 mm), junto a uma das pontas.
- Antes corria no sentido comprido, ao longo dos 43,5 mm.
- Vale para o modelo de tecla vertical (o padrão) e para o deitado.

### Tipos novos

Pesquisa nos catálogos Pial Plus, Tramontina, Margirius, Key West, Gira e Leviton.

| tipo (catálogo) | frente | comportamento (duplo clique no Modo Navegação, ou script `alternar()`) |
|---|---|---|
| Interruptor bipolar 25 A | tecla com "I" e "O" gravados e vinco central; 4 bornes (L1, L2, C1, C2) | liga/desliga os dois polos (chuveiro, aquecedor) |
| Interruptor com luz | tecla com janela de acrílico e LED | **localizador:** aceso com a luz desligada; **piloto:** aceso com a carga ligada (painel) |
| Dimmer rotativo | botão Ø 19 mm serrilhado (18 frisos), anel, escala de 9 pontos e linha indicadora | desligado → liga no último nível; ligado → baixa 25 %; abaixo de 25 % → desliga. Nível de 10 a 100 % também no painel. As luminárias comandadas acendem nesse nível, inclusive no ciclo dia/noite. |
| Variador de ventilador | botão com marcas 0, 1, 2, 3 | desligado → 1 → 2 → 3; comanda os ventiladores do mesmo piso a até 6 m (liga, desliga e muda a velocidade das pás) |
| Touch de vidro | vidro escuro com reflexo, anel e símbolo "liga" em LED | LED azul ligado e vermelho fraco desligado (localizador) |
| Sensor de presença | lente de Fresnel em domo facetado, LED de detecção, trimpots de tempo e sensibilidade | liga sozinho quando alguém (a câmera) entra no cone de 120° a até 5 m; desliga depois da temporização (25 s a 3 min, de fábrica 30 s); modo manual opcional |
| Com chave | tambor cromado com fenda, marcas 0/I e chave (palheta e cabeça com furo) | a chave gira 90° |
| De alavanca (toggle) | porca sextavada, bucha roscada, haste afunilada com bola | a alavanca bascula ±24° |
| De cartão (hotel) | caixa com fenda de 58 mm, guia, LED-guia piscando e cartão ISO (85,6 × 54 mm, chip e faixa) | inserir o cartão liga; retirar desliga depois do atraso (padrão 10 s, ajustável) |

**Onde ficam e como aparecem:**

- **Catálogo:** em Elétrica.
- **Painel de propriedades:** os módulos também podem ser escolhidos em "Módulo 1, 2, 3", e o painel ganhou os ajustes de cada tipo.
- **Planta:** o símbolo recebe o sufixo D, V, T, S, K, A, C, L ou 2P.

**Mapa de exemplo:** `mapa-exemplo-250-interruptores.json`, com os 10 tipos na parede, um quadro, uma luminária ligada ao dimmer a 60 % e um ventilador de teto.

**Teste (`p250i`):**

- friso no sentido curto;
- dimmer de 100 a 75 a 50 %, com a luz a 50 % da intensidade de 100 %;
- variador e ventilador;
- cartão com atraso;
- chave, alavanca e touch;
- sensor desligando sem ninguém e ligando com a pessoa no cone;
- sem erros.

## 4. Perseguição policial (*World's Scariest Police Chases*)

- **Onde está:** `js/objetos/od-perseguicao.js` (239ª rodada, pesquisa 52).
- **Como abrir:** no **Ver em 3D**, botão **🚓 Perseguição** no cabeçalho.
- **O que oferece:** 4 missões (perseguição, corrida até a ocorrência, escolta, patrulha), 4 viaturas, dificuldade, noite e chuva.
- **Teclas:** **F** atira, **C** troca a câmera, **H** liga a sirene. No fim, replay.
- **Mapa recomendado:** o melhor é um mapa com ruas, como o `mapa-exemplo-cidade.json`.
