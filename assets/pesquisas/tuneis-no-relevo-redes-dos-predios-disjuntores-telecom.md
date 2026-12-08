# 61. Túneis recortando o relevo, prédios ligados às redes da cidade, salas de disjuntores e de telecom por andar (248ª rodada, 15/10/2026)

Pedido: recortar a encosta nas entradas dos túneis das estradas/ferrovias (aberturas e túnel interno com tamanho configurável no objeto do relevo); ligar o esgoto dos prédios novos à rede urbana (vazaoDe/CONTRIB), assim como água, elétrica e rede; sala dos disjuntores por andar com painéis que abrem (iluminação, ar-condicionado, escritórios/demais regiões, com um geral por subsistema) e sala com rack de rede por andar com poço de calha.

## 248ª — Bocas dos túneis recortadas no relevo (estradas e ferrovias de traçado livre)

**Pedido:** "a superfície do terreno deve ser recortada nas entradas dos túneis para essas vias (estradas/ferrovias)… deve ser adicionado ao objeto 'montanha' um túnel interno ou aberturas com tamanho configurável de acordo com o túnel feito."

**Arquivo:** `js/objetos/od-terreno.js` (seção `[248ª]`). `od-tracado.js`, `od-estradas.js` e `od-ferrovia.js` não mudaram: o terreno lê os túneis por `Tracado.amostrar(via, 1).tuneis` e a frente da obra por `Tracado.obraDe`.

### Como funciona
- **Detecção:** para cada estrada ou ferrovia de traçado livre perto do terreno, as amostras do eixo (com greide) vão para coordenadas locais do terreno. Os túneis são as faixas `A.tuneis` do traçado (relevo mais de 1,5 m acima do greide, ou subsolo).
- **Abertura padrão = anel da tuneladora** (o mesmo do `Tracado.tunel3D`): R = √(meia² + c²). Rodovia: meia = largura/2 + 0,6 e c = 2. Ferrovia: meia = 2,6 e c = 2,6 (Ø 7,4 m). Meia largura da abertura a = R + extra/2, altura hT = c + R + extra.
- **Recorte da grade (CPU, só quando algo muda):** cada vértice pega o ponto mais próximo do eixo (s, d, greide y).
  - *Trincheira:* fora do túnel, até onde a obra chegou e 40 m antes ou depois de cada boca aberta, h ≤ y − 0,15 + máx(0, d − w)·1,5. A largura w é a meia plataforma + 0,8 m e alarga até a + 0,3 m perto da boca.
  - *Aterro sobre o falso túnel:* da testa até a frente da escavação, h ≥ y + hT + 1 − máx(0, d − a − 0,8). Nos trechos rasos o anel nunca fura a encosta, e o interior do túnel fica sem relevo. Além da frente da tuneladora o aterro morre a 1:1.
  - *Túneis vizinhos* com um vale curto entre eles viram um furo só: aterro contínuo e uma galeria (abóbada do tamanho do anel) no vão. As bocas são a primeira e a última.
- **Malha:** some cada triângulo que atravessa o plano da testa (s = s0 − 1,05 − emboque) dentro de |d| < a + 0,6. Era essa rampa que tampava a boca.
- **Testa de concreto:** espessura de 2 × a diagonal da célula da grade, para cobrir a borda do recorte. O furo tem o contorno da abertura, o topo acompanha o aterro e as abas morrem no chão. Tem um friso sobre o arco.
- **Abertura maior que o anel:** entram um emboque (abóbada curta, 3 m) e um anel de fechamento até o anel da tuneladora.
- **Obra (tuneladora):** a boca de entrada abre quando a escavação começa. A de saída só abre quando a tuneladora chega ao fim (frente = máx(terraplenagem ou trilho, túnel)). Até lá a encosta da saída continua fechada.
- **Re-corte:** um vigia a cada 1,5 s compara uma assinatura barata (≈ 3 ms). Ela junta pontos do traçado, faixas de túnel, bocas abertas, frente da obra quantizada em 4 m e configuração. Se mudou, o terreno é refeito com `InfraTipos.refazer` (no máximo a cada 3 s; recorte completo ≈ 90 ms). Não há custo por quadro.
- **Piso e colisão:** dentro do furo (meia largura útil, abaixo do teto), `Mapping.alturaDoPiso` devolve o piso da via: greide + 0,03 na estrada, + 0,38 na ferrovia. Na trincheira vale a grade já rebaixada. O túnel antigo da `via-urbana` (202ª) continua igual.

### Painel do terreno › "🚇 Túneis no relevo (estradas e ferrovias)"
- **Mostrar túneis internos:** liga ou desliga todo o recorte (desligado = relevo intacto).
- **Abertura dos túneis: largura extra (m)** e **altura extra (m)**: folga sobre o anel, para todos os túneis.
- **Lista dos túneis detectados:** via, tipo, comprimento e estado das bocas (✔ aberta / ⏳ aguardando a obra). Cada túnel tem largura e altura próprias (vazio = padrão; o placeholder mostra o padrão). O botão é "Aplicar túneis".
- **Dados:** `obj.terreno.tuneis = { internos, extraL, extraA, por: { 'idDaVia:i': { l, a } } }`.

### API
`ODTerreno.tracadosNoTerreno(o, W, D)`, `sigTun`, `cfgTun`, `secaoTunel`, `hGrade`. Na grade (`runtimes.get(id).grade`): `tun248` (túneis com `portas[{ sh, p, tin, removidos }]`), `bores` (furos para o piso) e `sig248`.

### Teste
`p248a.js`: 25 ✔. Cobre as duas bocas abertas (triângulos removidos e trincheira no nível da pista), raios de fora para dentro sem tocar o relevo, interior livre (folga ≥ 1 m sobre o teto), `alturaDoPiso` = piso da via, obra pela metade (saída fechada) e abertura automática ao concluir, abertura extra e por túnel, painel, via-urbana mantida, desligar o recorte e nenhum erro no console. Fotos em `/tmp/claude-0/cap248a/`.

### Limites
- A testa e a trincheira só são feitas para bocas dentro do terreno. Uma boca de subsolo na cidade plana não é recortada.
- O aterro sobre trechos rasos forma uma lomba visível (falso túnel).
- A grade de 128 divisões deixa a trincheira em degraus de cerca de 2 m em vias oblíquas.
- O tamanho por túnel vale para o grupo inteiro quando dois túneis vizinhos são unidos (chave do primeiro).


## 248ª (b) — Prédios ligados às redes da cidade + salas dos disjuntores e de telecom por andar

**Pedido:** "Os dados de esgoto estão expostos por meio do objeto `.esgoto` de cada edifício e devem estar conectados à rede de esgoto urbana [...] `vazaoDe()` e sua lista `CONTRIB` [...] O esgoto dos prédios deve estar ligado à rede de esgoto da cidade, assim como todas as tubulações de água, sistemas elétricos e de rede. Sala dos disjuntores [...] iluminação, ar condicionado e escritórios (demais regiões), tudo por andar com um geral para cada subsistema. Uma sala com um rack de rede por andar com poço de calha para os cabeamentos estruturados."

### Esgoto (js/objetos/od-esgoto-urbano.js)
- `CONTRIB` agora tem `estacionamento-predio`, `residencial-predio`, `lavanderia` e `lavadora-industrial`. Para esses tipos, `vazaoDe(o)` lê o `.esgoto(obj)` de cada módulo (`Estacionamento247`, `Residencial247`, `Lavanderia247`), campo `vazaoRedeLs`.
- Campos novos em `.esgoto(obj)`: `populacao`, `consumoLpd`, `retorno` (C), `aguaLs` (média), `aguaMaxHoraLs`, `vazaoRedeLs` (= média · C · K1·K2), `dnRamal`, `saida {lx, lz}` (caixa de inspeção do prédio), `hidrometro {lx, lz}` e `caixaRetencao`.
  - Estacionamento: 15 L/vaga·dia + funcionários.
  - Residencial: 3,5 moradores/apto × 200 L/dia.
  - Lavanderia: 30 L/kg de roupa, C = 0,9, ramal DN 150 com caixa de retenção de fiapos.
- O ramal sai da caixa de inspeção declarada pelo próprio prédio (e não do ponto da fachada mais próximo da rua) e vai até a manilha da rua; daí segue pela árvore de PVs até a ETE. A caixa de retenção é desenhada no subsolo.
- API: `ODEsgotoUrbano.ligacao(id)` devolve `{ q, dn, retencao, pvJusante, distETE, de, ate }`. `ODEsgotoUrbano.registrarContribuinte(tipo, fn)` liga tipos futuros sem editar a lista.

### Água (mesmo arquivo) — tipo novo `eta`
- A ETA convencional tem calha Parshall, floculadores com agitadores girando, decantadores de placas, filtros, reservatório, elevatória e casa de química. Com ela no mapa, a rede de água é gerada pelo mesmo grafo das ruas: tubos azuis a 1 m de profundidade, 1,6 m ao lado do coletor de esgoto.
  - DN pela velocidade (v ≤ 0,9 m/s, DN 100–500).
  - Pressão por Hazen-Williams (C = 140), com 45 mca na saída; mínimo dinâmico de 10 mca (NBR 12218).
  - Cada consumidor tem ramal DN 25–50 e caixa do hidrômetro na calçada.
- Sem ETA no mapa, o abastecimento é "presumido", como antes.
- API: `AguaUrbana.abastecimento(obj)` devolve `{ ok, pressao, consumo { media, maxHora }, dnRamal, via }`. Também `AguaUrbana.rt` e `consumoAgua(obj)`.

### Energia (js/objetos/od-rede-eletrica.js — gancho mínimo)
- `GlobalPowerGridEngine.registrarConsumidor(tipo, (obj, hora) => watts)`: o tipo entra no balanço de carga, é servido pela subestação, ganha o ramal do poste e apaga com o apagão. `TIPOS_CONSUMO` virou `{ test }` (expressão regular antiga + registro). Comportamento dos tipos antigos inalterado.
- Demanda declarada:
  - Estacionamento: 5 W/m² por piso + ventiladores.
  - Residencial: 1,5 kW por apto × curva noturna.
  - Lavanderia: máquinas em ciclo (lavadora 9 kW, secadora 6 kW) + luz + ar. A demanda não depende da própria energia, para não virar um ciclo.
- `Kit247.energia(obj)` = `GPE.servido(x, z)`. Sem usina ou subestação no mapa, a energia é "infinita".

### Kit 248 (dentro do Kit 247, js/objetos/od-estacionamento.js)
- **Disjuntores** (estado em `obj.inst248`; só os desligados são gravados):
  - `M|*` = geral do prédio;
  - `M|<sub>` = geral do subsistema no QGBT do térreo;
  - `<andar>|<sub>|*` = geral do subsistema no andar;
  - `<andar>|<sub>|<circuito>` = circuito.
  - Subsistemas: `ilum` (Iluminação), `ac` (Ar-condicionado), `esc` (Escritórios/tomadas — demais regiões).
  - Uma carga está energizada só se cidade, geral do prédio, geral do subsistema, geral do andar e circuito estiverem todos ligados.
- **Painéis** (`quadroEl`): caixa de sobrepor, trilho DIN, geral de 2 polos (alavanca azul), circuitos, etiquetas em canvas e indicador por disjuntor:
  - verde = energizado;
  - âmbar = ligado, mas sem energia a montante;
  - apagado = desligado.
  - **Porta articulada animada.** A tecla E abre a porta; com ela aberta, E abre a lista dos disjuntores (HUD). O clique na porta ou na alavanca também funciona.
- **Cargas por andar:**
  - luminárias por circuito (material trocado por uma cópia apagada);
  - forro luminoso;
  - splits (aleta e LED);
  - ventiladores de jato (rotor);
  - TVs e monitores: "SEM REDE" quando a rede cai, apagados quando falta energia;
  - câmeras PTZ (param).
  - Tudo é reaplicado só quando muda o estado (versão), a energia ou a internet; não há custo por quadro.
- **Rede estruturada:** rack 24U por andar (patch panel, patch cords, switch com LEDs de link piscando, nobreak), poço de calha (leito vertical, feixes de cabos, selagem corta-fogo) e eletrocalha até o rack.
  - Internet: central telefônica ou armário de rua (OLT) ligado e energizado a até 1,5 km. Sem nenhum dos dois no mapa, a operadora é "presumida".
  - Rack do térreo desligado → o prédio todo fica sem rede. Switch do andar desligado → só aquele andar.

### Onde ficam as salas
- **Estacionamento:** no núcleo (lado leste), em todos os pisos cobertos.
  - Sala dos disjuntores (z 10,2–12,6): 3 painéis na parede leste e QGBT no térreo.
  - Sala de telecom (z 12,6–15,4): rack, poço de calha no canto e monitor do CFTV.
  - A antiga sala técnica virou sala de bombas/RTI.
  - Circuitos — iluminação: corredores, vagas, núcleo; ventilação/ar: ventiladores de jato, splits; tomadas: uso geral, painel de vagas, CFTV, rack.
- **Residencial (andar-tipo):** salas técnicas nas pontas do hall (vão de 1,7 m).
  - Oeste = 3 painéis. Iluminação: hall + 4 aptos; ar: split de cada apto; tomadas: cada apto + rack.
  - Leste = rack e poço de calha.
  - **Térreo:** salas na garagem (x 3–9) com QGBT, painéis, rack e DG da operadora; o poço segue o mesmo prumo.
- **Lavanderia:** um painel trifásico (380 V) com 4 linhas:
  - geral 3Φ (o mesmo disjuntor geral da loja);
  - iluminação (salão, letreiro);
  - ar (2 splits);
  - máquinas/tomadas (lavadoras, secadoras, totem/TV/rack).
  - Cada máquina depende do circuito dela (E-04 quando ele cai).

### API
`Kit247.disjuntor(id, andar|'M', 'ilum'|'ac'|'esc'|'*', circuito|índice|null, ligado?)`, `Kit247.rack(id, andar, ligado?)`, `Kit247.painelPorta(id, andar, índice, aberto?)`, `Kit247.instalacoesDe(id)` (energia, internet, gerais, andares → subsistemas → circuitos, esgoto, água), `Kit247.energia(obj)`, `Kit247.internet(obj)`. O painel de propriedades de cada prédio mostra "Ligações com a cidade" (energia, água, esgoto e internet).

### Testes
- `p248b.js`: 25/25 ✔ — esgoto (CONTRIB, vazões, ramais, caixa de retenção), água (pressão, consumo), energia (consumidores da subestação, corte da cidade apaga as luzes, religar), salas por andar, porta pela tecla E, gerais de iluminação, ar e tomadas por andar, disjuntor individual, QGBT, rack/switch → "SEM REDE", armário de rua desligado, painel da lavanderia, sem erros no console.
- `p247b.js`: 33/33 ✔.


## Testes desta rodada

- Túneis no relevo (p248a): 25 de 25 — aberturas nas duas bocas, interior livre, altura do piso dentro do túnel, boca de saída abrindo só quando a tuneladora termina, tamanhos configuráveis, túnel antigo de via-urbana intacto.
- Redes dos prédios (p248b): 25 de 25 — esgoto com vazão e ramal até a rua, água, energia (luzes apagam sem energia da cidade), disjuntores por andar e por subsistema, porta do painel, rack e poço por andar.
- Regressão: p247a (28/28), p247b (33/33), p247c (22/22), p246f e p245t — tudo OK.
