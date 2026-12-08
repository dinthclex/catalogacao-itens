# 62. Mapas de exemplo de cada implementação, nomes genéricos no lugar do número da rodada, visão do corte de fora e documentação da lavanderia (249ª rodada, 15/10/2026)

**Pedidos:**

1. "Faça mapas (um para cada implementação) de exemplo com as novas mudanças. Se internamente ficou 'Kit247.xxx', deve ficar mais genérico de acordo com a função das coisas, do que ficar restrito ao número de rodada."
2. "As duas imagens que tem em assets/doc são de rodadas anteriores. Parece ser da frustrum e dos setores no 'Ver em 3D', como acessar o recurso que proporciona aquela visualização?"
3. "Em vez de 'Lavanderia247', deve ficar só 'Lavanderia' e assim por diante. Na documentação da lavanderia coloque mais detalhes."

## 1. Mapas de exemplo (`assets/exemplos/mapa-exemplo-249-*.json`)

Os mapas foram montados no próprio app, com `Mapping.addObject`. Cada um foi aberto no 3D e gravado com o estado já calculado. Os de redes partem do `mapa-exemplo-cidade.json`, que tem ruas, ETE e poços de visita, e recebem ETA, usina, subestação e armário de telecom.

| arquivo | o que mostra | rodada |
|---|---|---|
| `mapa-exemplo-249-estradas-ferrovias-tuneis-no-relevo.json` | Serra e montanha com estrada, ferrovia e rodovia de traçado livre atravessando em túnel, com as bocas recortadas na encosta. Inclui uma avenida em curva com viaduto (greide até 8 m) e uma ferrovia em curva passando por baixo. | 247–248 |
| `mapa-exemplo-249-construtora-viaria-operadora-tuneladora.json` | A construtora viária com uma estrada planejada já em obra (terraplenagem, base e asfalto em trechos diferentes, fila de 34 tarefas), a operadora ferroviária com uma linha planejada e a tuneladora dentro da serra. Também há uma vitrine da tuneladora e das 8 máquinas de obra. | 247–248 |
| `mapa-exemplo-249-marginais-asfalto-passagem-de-nivel.json` | Rodovia com marginais instaladas: 18 postes, 8 placas, 139 m de defensa, 50 balizadores e 2 painéis de mensagem. Asfalto realista e passagem de nível com a ferrovia; o trem fecha as cancelas. | 247 |
| `mapa-exemplo-249-estacionamento-redes.json` | Dois prédios de estacionamento (4 pisos e rampa helicoidal) ligados a esgoto, água, energia e internet, com sala dos disjuntores e sala de telecom em cada andar. | 247–248 |
| `mapa-exemplo-249-residencial-redes-disjuntores-telecom.json` | Residencial de 8 andares ligado às redes, com quadro por andar e telecom. | 247–248 |
| `mapa-exemplo-249-lavanderia.json` | Lavanderia 24h (12 máquinas, insumos, alertas, quadro trifásico, água e esgoto com caixa de retenção) e uma lavadora avulsa. | 247–248 |
| `mapa-exemplo-249-calhas-parapeito-piano-trem-interruptor.json` | Viga-calha com chapa de emenda, viga-parapeito, piano de cauda arredondada, torre do relógio com o mecanismo pela hora, trem (portas, rodas e vidros) e interruptor de tecla vertical. | 245–246 |

Para abrir um exemplo: Mapas › Importar e escolha o arquivo. Ele entra como um mapa novo.

![Mapas de exemplo](../doc/mapas-exemplo.jpg)

**Teste automático (`v249m`):** abre cada mapa no 3D e confere o seguinte, sem erros de página:

- túneis e bocas no relevo, mais o viaduto;
- hubs das empresas, obra em andamento e tuneladora no túnel;
- marginais gravadas e passagem de nível;
- esgoto, água, energia e circuitos de cada prédio;
- máquinas da lavanderia, `Lavanderia.esgoto()`, documentação e chamado;
- todos os objetos montados.

## 2. Nomes genéricos no lugar do número da rodada

Os objetos globais foram renomeados pela função. Como o app ainda está em construção e nenhum mapa real usa os nomes antigos, eles foram **eliminados**, sem apelidos de compatibilidade (pedido: "elimine os apontamentos, pois o app não foi divulgado ainda").

| antes | agora |
|---|---|
| `Kit247` | `Kit` (kit de edifícios: andares, painéis, disjuntores, redes) |
| `Maquinas247` | `Maquinas` |
| `Lavanderia247` | `Lavanderia` |
| `Estacionamento247` | `Estacionamento` |
| `Residencial247` | `Residencial` |
| `MarginaisViarias247` | `MarginaisViarias` |
| `FilmeConstrucao246` | `FilmeConstrucao` |
| `SetoresDebug245` | `SetoresDebug` |
| `Outliner244` | `Outliner` |
| `PainelQuadro242` | `PainelQuadro` |
| `Residencia242` | `Residencia` |
| `Desempenho241` | `Desempenho` |

Dentro da lavanderia, os prefixos `lav247` (malhas, texturas, classes) viraram `lavand`, e o tipo de chamado `lavanderia247` virou `lavanderia`.

### Configurações gravadas

Pedido: "Mude o nome das configurações gravadas, também." As configurações do 3D (`MapConfig`), as gravadas com `DB.setSetting` e as do `localStorage` perderam o número:

| antes | agora |
|---|---|
| `otimizadorFps227`, `resolucao2D227` | `otimizadorFps`, `resolucao2D` |
| `semCantosArred243` | `semCantosArredondados` |
| `chunksAtivos242`, `raioChunksAtivos242`, `raioObjetoGrande242` | `chunksAtivos`, `raioChunksAtivos`, `raioObjetoGrande` |
| `hlodPortasJanelas242`, `hlodCelula242` | `hlodPortasJanelas`, `hlodCelula` |
| `logicaChunksAtivos242`, `raioLogica242`, `orcamentoLogica242`, `raioCabos242`, `poolLuzes242` | `logicaChunksAtivos`, `raioLogica`, `orcamentoLogica`, `raioCabos`, `poolLuzes` |
| `debugEfeito243`, `debugEfeitoCor243`, `debugEfeitoForca243`, `debugLegenda243` | `debugEfeito`, `debugEfeitoCor`, `debugEfeitoForca`, `debugLegenda` |
| `limiteChamadasAtivo244`, `limiteChamadas244` | `limiteChamadasAtivo`, `limiteChamadas` |
| `modoVisibilidade244`, `chunk3D244`, `chunkAltura244`, `tiposEstrutura244` | `modoVisibilidade`, `chunk3D`, `chunkAltura`, `tiposEstrutura` |
| `cargaPorDistancia244`, `descarregarLonge244` | `cargaPorDistancia`, `descarregarLonge` |
| `camadasTrilhaNomes245`, `assarInstancias245` | `camadasTrilhaNomes`, `assarInstancias` |
| `debugSetores245`, `debugSetoresEditar245` | `debugSetores` (mostrar os setores), `debugSetoresEditar` |
| `debugSetores238` | `debugChunksCaixas` ("Setores e chunks como caixas") |
| `mapasExcluidos243`, `igrejaVersiculos237` (DB) | `mapasExcluidos`, `igrejaVersiculos` |
| `tracadoCabecalho247`, `ensaio224-…`, `console223.historico` (localStorage) | `tracadoCabecalho`, `ensaio-…`, `console.historico` |
| `catalogo.audio.168`, `catalogo.audio.227` (localStorage) | `catalogo.audio` (áudio geral), `catalogo.ambienteMusical` |

Também mudaram as configurações exportadas dentro de `mapa-exemplo-240-if-mapa-assado.json`. Quem já tinha mudado alguma dessas opções volta ao valor de fábrica nelas.

**Ainda com número:** os nomes de campos dentro dos dados dos mapas e dos objetos (por exemplo, `pai227`, `camadasNos227`, `grupo224`, `script227`), os marcadores de migração (`_redesenho2DSobDemandaV217`) e os ids e classes de HTML e CSS (`mc-debug-setores245`, `.vc249`).

## 3. "Ver o corte de fora" (as imagens de `assets/doc`)

As imagens `otim-frustum.jpg` e `otim-chunks.jpg` vinham de um script de teste da 243ª rodada e não havia um botão para chegar a elas. Agora há:

**Configurações 3D › Debug › "Ver o corte de fora (frustum, blocos e setores)"**, com o modo debug ligado (`js/debug-visao-corte.js`, `window.VisaoCorte`).

- Abre uma janela que desenha a cena vista de fora, 4 vezes por segundo:
  - **frustum:** a pirâmide de visão da câmera até o Fim, em laranja;
  - **câmera:** em amarelo;
  - **blocos do corte:** verde = ativo (desenha tudo), azul = no frustum mas longe (só grandes e HLOD), cinza = fora (não é visitado);
  - **setores:** lilás = desenhado, verde-limão = ativo.
- **Controles:** arrastar gira; a roda aproxima; duplo clique reinicia; ⤢ amplia; ✕ fecha e desmarca a opção.
- Uma linha de contagem mostra os blocos ativos, no frustum e fora, e os setores ativos.

![Visão do corte de fora](../doc/visao-corte.jpg)

## 4. Documentação da lavanderia

A janela "Documentação" do objeto ganhou todas as seções:

- **O que é:** fachada, interior e caminho da água e do esgoto até a ETE.
- **Como usar:** catálogo, tecla E nas máquinas, totem e quadro, painel de propriedades.
- **O que faz:** 10 itens.
  - O ciclo da lavadora: ENCHER, LAVAR (2,5 % do tanque de sabão, tambor alternando o sentido a cada 6 s), ENXÁGUE (1,5 % do tanque de amaciante e descarga no ralo), CENTRIFUGAR e FIM.
  - A secadora e os tempos dos programas: Rápido 60 s, Normal 120 s, Pesado 180 s e Secagem 90 s.
  - Os alertas E-01 a E-04, cada um com a sua causa, e os chamados atendidos pelos robôs.
  - As redes da cidade e a persistência do estado.
- **O que pode fazer:** a API completa por script, incluindo o novo `Lavanderia.esgoto(id)` e a numeração das máquinas (1–6 = L1–L6, 7–12 = S1–S6).
- **Teclas.**
- **Medidas:**
  - loja de 14 × 10 m;
  - lavadora 95 × 90 × 142 cm, 10 kg, 9 kW; secadora 6 kW;
  - corrente por fase I = P / (√3 × 380 × 0,92), cerca de 15 A por lavadora e 10 A por secadora;
  - água: 30 L/kg; esgoto: C = 0,9, K1·K2 = 1,8, DN 150.
- **Como foi feito.**

Para essas listas aparecerem nos objetos com documentação curada, `ObjDocs.textos()` passou a repassar também `faz`, `pode` e `teclas`. A lavadora avulsa usa as mesmas listas.
