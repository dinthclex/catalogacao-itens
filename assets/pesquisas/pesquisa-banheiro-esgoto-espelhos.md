# Pesquisa — banheiro coletivo, esgoto enterrado e espelhos (rodadas 175–177)

Data: 06/10/2026. Usada como base dos módulos `BathroomSanitarySystem`, `UndergroundSewageSystem` e `CustomMirrorSystem`. Também vale como referência para o mapa de exemplo (banheiro masculino) feito a partir das 10 fotos que o usuário enviou.

Os valores marcados com "≈" são típicos de catálogo e variam de fabricante para fabricante. Os valores de norma estão citados pela norma.

## 1. Peças sanitárias (catálogo do app)

| Peça | Mercado (BR) | Medidas usadas no app | Ligações |
|---|---|---|---|
| Vaso com caixa acoplada (doméstico) | louça; caixa de 3/6 L (duplo acionamento) | bacia 0,37 × 0,65 × 0,40 m; caixa até ≈0,78 m | esgoto DN 100; água ½" (engate flexível) |
| Vaso convencional com válvula (comercial) | louça + válvula de descarga 1½" (DN 40, baixa pressão), tipo Hydra Max; botão na parede ≈1,00 m | bacia 0,36 × 0,52 × 0,40 m; botão de 12 × 12 cm na parede | esgoto DN 100; água 50 mm soldável (1½") |
| Mictório individual de louça | louça com sifão integrado | 0,33 × 0,30 × 0,55 m; borda a ≈0,60–0,65 m | esgoto DN 40/50; válvula de mictório ½" ou sensor |
| Mictório coletivo de inox (calha) | inox AISI 304; comprimentos ≈1,0 / 1,5 / 2,0 m; tubo de lavagem perfurado ou engate flexível; saída 1½" | profundidade ≈0,35 m; altura da calha ≈0,30 m; borda a ≈0,65 m | NR‑24: cada 0,60 m de calha equivale a 1 mictório individual |
| Lavatório suspenso (PCD) | louça sem coluna | 0,46 × 0,40 m; borda a 0,78–0,80 m; barras de apoio em volta | esgoto DN 40 (sifão); água ½" |
| Bancada de granito com cubas | granito cinza 2 cm; cubas ovais de embutir (≈0,49 × 0,36 m); torneira de mesa | bancada a 0,85–0,90 m; frontão de ≈10 cm | uma saída DN 40 por cuba |
| Torneira com sensor infravermelho | 6 V (pilha) ou 220 V; fecha sozinha em ≈5 s | — | — |
| Ralo sifonado / caixa sifonada | PVC; grelha quadrada de 100 × 100 ou 150 × 150 mm | grelha 15 × 15 cm (igual à da foto) | saída DN 50 ou DN 75 |
| Barras de apoio | inox, Ø 3–4,5 cm; retas de 0,80 m; em "U" para o lavatório | — | — |
| Dispenser de papel higiênico rolão | rolos de 300–600 m; caixa redonda de Ø ≈27–30 cm | Ø 0,30 × 0,13 m | — |
| Dispenser de papel toalha interfolha | ≈0,27 × 0,33 × 0,13 m | — | — |
| Saboneteira (sabonete líquido / espuma) | reservatório de ≈800 ml | 0,12 × 0,26 × 0,11 m | — |
| Secador de mãos elétrico | ≈0,25 × 0,35 × 0,20 m; ar quente, 1 200–2 000 W | tomada à mesma altura | — |
| Lixeira com pedal, cesto | 12–30 L | — | — |

**Divisórias.**
- Nas fotos, os boxes são de alvenaria revestida com azulejo branco de 30 × 60 cm. As portas são de metal azul, com puxador em barra.
- No mercado também existem divisórias de laminado estrutural (TS) de 10 mm e de granito de 2–3 cm, com pés de inox a 15–20 cm do piso.
- Box comum: o mínimo usual nos códigos de obra é 0,80 × 1,20 m. O app usa 0,90 × 1,50 m.
- Box PCD (NBR 9050): 1,50 × 1,70 m.

## 2. Ergonomia (NBR 9050 / códigos de obra)

**Bacia**
- Eixo da bacia a 0,40 m da parede lateral, com barras.
- Área livre na frente: ≥ 0,60 m em box comum (código de obra). No PCD, o giro de 1,50 m.
- Altura do assento: 0,43–0,45 m; no máximo 0,46 m com assento.

**Barras e mictório**
- Barras de apoio horizontais a 0,75 m do piso, com comprimento mínimo de 0,80 m.
- Mictório PCD:
  - borda frontal a 0,60–0,65 m;
  - barras verticais a 0,75 m, afastadas 0,30 m do eixo.

**Lavatório**
- Borda a 0,78–0,80 m.
- Vão livre por baixo de 0,73 m.
- Torneira de alavanca ou sensor.

**Espelho**
- Borda inferior até 0,90 m.
- Borda superior ≥ 1,80 m (NBR 9050).

**Regra do app** (pedido do usuário, `validateSanitaryPlacement()`): eixo a ≥ 40 cm da parede lateral e ≥ 60 cm livres na frente.

## 3. Esgoto enterrado (NBR 8160 e afins)

**Declividade mínima dos ramais e subcoletores (NBR 8160)**
- DN ≤ 75: 2 %.
- DN ≥ 100: 1 %.
- Manilhas de concreto (DN 300+): o app usa 1 % (rede externa).

**Tubos de PVC esgoto**
- Série Normal (NBR 5688): DN 40 / 50 / 75 / 100 / 150, em barras de 6 m.
- Série Reforçada: para a parte enterrada sob carga.

**Tubos de concreto (manilhas, NBR 8890)**
- DN 300 / 400 / 600, ponta e bolsa, em peças de 1,0 m.
- Classes: simples (PS) e armada (PA).

**Caixas**
- Caixa de inspeção: interna ≥ 0,60 × 0,60 m; profundidade ≤ 1,00 m.
- Distância máxima entre dispositivos de inspeção: 25 m.
  - O pedido do usuário usa 15 m. O app segue os 15 m e cita a norma no aviso.
- Caixa de gordura simples Ø 0,40 m, ou dupla, para cozinha.

**Conexões**
- Junção simples 45°, junção dupla, tê sanitário, curva longa 90° e luva.
- Mudança de direção > 45° ou de declividade → caixa de inspeção.

**Tratamento**
- Fossa séptica (NBR 7229):
  - cilíndrica, Ø 1,10–1,50 m em polietileno;
  - prismática em concreto;
  - tampa de inspeção.
- Filtro anaeróbio (NBR 13969): depois da fossa, com leito de brita/anéis.
- Biodigestor (polietileno, compacto, ex. Fortlev 700 L / 1 500 L):
  - cilindro com fundo cônico;
  - ≈Ø 0,9 × 1,6 m e Ø 1,2 × 2,0 m.

**Profundidade**
- Recobrimento usual de 0,30 m (sob piso) a 0,60 m (área de tráfego).
- O plano de desenho do app vai de −0,60 a −1,50 m.

**Água fria e cabos enterrados**
- Água fria enterrada: PVC marrom soldável.
- Cabos enterrados: eletroduto PEAD corrugado preto, enterrado a ≈0,60 m.
- O app detecta cruzamento com os tubos/eletrodutos (`ehTuboFam`) do projeto.

## 4. Espelhos

**Espelho de banheiro coletivo**
- Cristal de 4 mm, com bisotê ou moldura.
- Na foto: moldura de madeira marrom de ≈6 cm, ≈1,60 × 0,60 m, sobre a bancada.

**Fixação**
- Botões/parafusos com canopla ou cola neutra.
- Na moldura, o espelho fica afastado da parede ≈2 cm.

**Renderização**
- `Reflector` planar do Three.js: câmera virtual espelhada em relação ao plano, mais `WebGLRenderTarget`.
- Cubemaps renderizam a cena 6 vezes, por isso foram evitados.
- O projeto não usa módulos ES, então o reflector foi reescrito em JavaScript global com o mesmo algoritmo:
  - matriz de textura;
  - plano de corte oblíquo, que recorta o que está atrás do espelho.

## 5. O que foi visto nas fotos do usuário (banheiro masculino de referência)

**Box e porta azul**
- Box de alvenaria com azulejo branco de 30 × 60 cm e rejunte marrom.
- Porta de metal azul de ≈0,80 m:
  - batente de chapa dobrada;
  - fechadura de alavanca;
  - puxador em barra do lado de dentro, no box PCD.

**Vaso e acessórios do box**
- Vaso convencional com válvula de descarga: botão quadrado na parede, a ≈1,0 m.
- Barras de apoio inox nas paredes do box.
- Cesto de lixo no canto.
- Suporte de papel higiênico improvisado: barra de metal com cadeado.

**Mictório**
- Mictório coletivo de inox de ≈1,50 m.
- Engate flexível de inox vindo do registro na parede.
- Saída por baixo, com sifão de PVC que vai até um tubo de queda aparente no canto.
- Ralo sifonado quadrado branco no piso, perto do canto.

**Bancada e pias**
- Bancada de granito cinza com 2 cubas ovais e torneiras de mesa cromadas.
- Lavatório PCD de louça com barra de apoio em "U".
- Espelho largo com moldura de madeira.
- Secador de mãos branco com cabo aparente e fixadores.

**Dispensers, lixeira e acabamentos**
- Dispenser redondo de papel rolão (Ø ≈30 cm).
- Dispenser de papel toalha e saboneteira.
- Lixeira de pedal branca.
- Paredes: azulejo bege de 15 × 15 até ≈1,6 m e pintura branca acima.
- Piso cinza de 40 × 40 com rejunte escuro; rodapé cinza.

**Portas de entrada**
- Porta de madeira (marrom-avermelhada) com batente azul.
- Porta azul para a área externa, com corredor de entrada.

## Fontes

- [NR‑24 — Condições Sanitárias e de Conforto (gov.br, 2022)](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/arquivos/normas-regulamentadoras/nr-24-atualizada-2022.pdf)
- [Projeto de Instalações Sanitárias — TJAC (memorial)](https://www.tjac.jus.br/wp-content/uploads/2023/09/Volume_04___Projeto_de_Instalacoes_Sanitarias.pdf)
- [Memória de cálculo de esgoto — Saúde SP](https://www.saude.sp.gov.br/resources/ses/perfil/cidadao/licitacoes-cga/memoria_de_calculo_esgoto_-_r00.pdf)
- [Composição SINAPI 106776 (mictório)](https://orcamentor.com/composicao/106776/)
- [Mictório com sifão Eco Celite](https://www.madeiramadeira.com.br/mictorio-com-sifao-eco-celite-branco-833915.html?seller=1)
- [Vaso sanitário e pessoas com deficiência — MPRS (NBR 9050)](https://mprs.mp.br/media/areas/infancia/arquivos/vaso_sanitario_e_pessoas_com_deficiencia.pdf)
- [Sanitário acessível — análise (UDESC)](https://www.udesc.br/arquivos/udesc/id_cpmenu/16951/SANIT_RIO_ACESS_VEL___AN_LISE_NA_UNIDADE_B_SICA_DE_SA_DE_ESPERAN_A_16947953518555_16951.pdf)
- [Projeto de acessibilidade — INSS (prancha)](https://www.gov.br/inss/pt-br/centrais-de-conteudo/publicacoes/contratos-e-licitacoes/superintendencia-regional-sudeste-i-sao-paulo/pregao-eletronico-no-16-2023-2013-srse-i/anexo-vii-projeto-acessibilidade-3-4-prancha-03-sei-no-11811874.pdf)
- [NBR 8160 — questões (Gran Cursos)](https://questoes.grancursosonline.com.br/questoes-de-concursos/legislacao-dos-orgaos-nbr-8160-abnt)
- [Memorial de esgoto — HFA](https://www.gov.br/hfa/pt-br/HFA_CR_SAN_R01_01.pdf)
- [Catálogo Biodigestor Fortlev 700 e 1 500 L](https://www.fortlev.com.br/wp-content/uploads/2022/04/Catalogo-Biodigestor-Fortlev-700-e-1.500L-digital.pdf)
- [Manual técnico Fortlev — fossa séptica](https://www.fortlev.com.br/wp-content/uploads/2022/08/Manual_tecnico_fortlev_fossa_septica.pdf)
- [Válvula de descarga 1½" DN40 Hydra Max — Deca (Telhanorte)](https://www.telhanorte.com.br/valvula-de-descarga-112-dn40-hydra-max-cromado-deca-19577/p)
- [Dispenser de papel higiênico rolão institucional](https://www.casasbahia.com.br/dispenser-para-papel-higienico-rolo-institucional/p/1561690808)
- [Termo de referência de materiais de higiene — TRE‑RN](https://www.tre-rn.jus.br/transparencia-e-prestacao-de-contas/governanca-e-gestao-de-orcamento-e-contratacoes/planejamento-e-gestao-das-contratacoes/planejamento-das-contratacoes-dod-ep-tr-valor-estimado/2024/tre-rn_tr_matpoo2416_sei35852024)

## 6. Conexões de esgoto (179ª rodada)

**PVC esgoto série normal (NBR 5688), ponta e bolsa com junta elástica (anel de borracha)**

| Conexão | Uso | Como o app desenha |
|---|---|---|
| Joelho 90° e joelho 45° (raio curto) | Ramais DN 40/50 e pé das descidas verticais | Raio ≈ 0,6 × D |
| Curva 90° longa e curva 45° longa | Mudanças de direção de subcoletores DN ≥ 75 (preferidas pela NBR 8160) | Raio ≈ 2 × D |
| Junção simples 45° (100 × 100, 100 × 50…) | Ramal chegando no coletor | Corpo reto com bolsas + derivação na direção do ramal |
| Junção dupla 45° | Dois ramais no mesmo ponto | Mesmo corpo, com duas derivações |
| Tê sanitário | Derivação a 90° (uso típico em tubo de queda) | — |
| Luva simples / luva de correr | Emendas e reparos | — |
| Redução excêntrica, caixa sifonada, terminal de ventilação | Constam na pesquisa; não modelados no app | — |

- Cada bolsa leva um anel de borracha.
- Barras de 6 m.

**Tubos de concreto (NBR 8890)**
- Ponta e bolsa com junta elástica (anel de borracha), peças de 1 m.
- Não há curvas: toda mudança de direção é feita em caixa de inspeção ou poço de visita.

**Fontes**
- [Curva 90° longa esgoto 100 mm Tigre](https://www.telhanorte.com.br/curva-90-longa-para-esgoto-100mm-tigre-25194/p)
- [Junção simples 100 × 100 Tigre](https://www.telhanorte.com.br/juncao-simples-esgoto-100x100mm-branco-tigre-23035/p)
- [Curva 90° curta esgoto 100 mm](https://www.telhanorte.com.br/curva-90o-curta-para-esgoto-100mm-branco-tigre-25119/p)
- [Joelho 90° esgoto 100 mm Tigre](https://www.telhanorte.com.br/joelho-90-de-esgoto-100mm-tigre-22594/p)
- [Curva 90° longa esgoto 50 mm](https://www.telhanorte.com.br/curva-90-longa-para-esgoto-50mm-tigre-23019/p)
- [Tubo de concreto junta elástica — AECweb](https://www.aecweb.com.br/produto/tubo-de-concreto-junta-elastica/47429)
- [Conexões coletor (ficha técnica)](https://eu-assets.contentstack.com/v3/assets/blt573fdbfcb1106c2a/blta8dcff016bfed255/64661f5ad6f62d054c63d775/FTC000101_-_Conexões_Coletor.pdf)
- [CORSAN — assentamento de redes](https://www.corsan.com.br/upload/arquivos/201801/03162011-09-00-00-00-assentamento-25-04-2013.pdf)
