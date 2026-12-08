# Pesquisa 70 — 257ª rodada (20/10/2026)

Ônibus por dentro (modelos, medidas e sistemática), suspensão (molejo) em todos os veículos, interior dos carros, porta do carro sem a "porta parada" e opção de desempenho para esconder o interior dos veículos.

## 1. Modelos de ônibus (fabricantes e ABNT NBR 15570)
No Brasil, as carrocerias vêm das encarroçadoras sobre chassis de outras marcas:
- **Encarroçadoras:** Marcopolo (Torino, Viale, Paradiso G8, Viaggio), Caio (Apache Vip, Millennium), Busscar e Comil.
- **Chassis:** Mercedes-Benz (OF/O 500), Volvo, Scania e VW.

A NBR 15570 define as categorias, com comprimento máximo e capacidade mínima:

| Categoria | Comprimento máx. | Capacidade mínima |
|---|---|---|
| Micro | 7,4 m | 10–20 sentados |
| Mini | 9,6 m | 30 |
| Midi | 11,5 m | 40 |
| Básico | 14 m | 70 |
| Padron | 14 m (15 m com 3º eixo) | 80 |
| Articulado | 18,6 m | 100 |
| Biarticulado | 30 m | 160 |

- Largura máxima de 2,60 m e altura externa até 3,80 m (4,40 m no piso duplo).
- Editais de concessão pedem 1 porta no micro, 2 no mini e no midi, e 3 no básico, padron e articulado.

Modelos no app (campo Modelo do objeto Ônibus):

| Modelo | Medidas | Piso | Motor | Portas |
|---|---|---|---|---|
| Padron | 13,2 m | 0,88 m | traseiro | 3 |
| Super padron (3º eixo) | 15 m | 0,88 m | traseiro | 3 |
| Articulado | 18,6 m | 0,88 m | traseiro | 2 + 1 no reboque |
| Básico | 12,4 m | alto, 1,05 m | dianteiro (tipo OF) | 3 |
| Piso baixo | 12,9 m | 0,37 m, sem degraus | — | 3 |
| Micro-ônibus | 8,4 m | 0,80 m | dianteiro | 1 porta de 0,80 m; bancos 2 + 1 |
| Rodoviário | 14 m × 2,60 × 3,75 m | salão a 1,40 m | traseiro | 1 |

O rodoviário (Paradiso G8: 12 a 15 m, 2,6 m de largura) tem:
- bagageiros inferiores e superiores;
- poltronas reclináveis 2 + 2 com cabeceira e apoio de braço;
- sanitário na traseira;
- divisória do motorista e monitor;
- cortinas.

## 2. Medidas internas (NBR 15570 e anexos de editais)
- **Piso e altura interna:**
  - piso alto de no máximo 0,92 m (padron e articulado) ou 1,05 m (midi e básico); piso rebaixado de no máximo 0,37 m;
  - inclinação de no máximo 5 %;
  - altura interna de pelo menos 2,0 m (micro 1,8 m e mini/midi 1,9 m).
- **Degraus:** espelho de 12 a 27,5 cm (suspensão pneumática) e piso de pelo menos 30 cm, com borda amarela de pelo menos 10 mm.
  - No app, o 1º degrau fica a 0,36 m do solo e os degraus internos são iguais até o piso.
- **Portas:**
  - vão livre de pelo menos 0,95 m na porta de acesso em nível;
  - altura de pelo menos 1,90 m;
  - folhas tipo plug, que saem 5 cm e deslizam;
  - corrimãos dos dois lados.
- **Bancos:**
  - assento de 45 cm (duplo 86 cm), 38–43 cm de profundidade e 38–50 cm de altura; encosto de pelo menos 45 cm;
  - espaço de pelo menos 12 cm entre o assento e o encosto da frente; passo de fileira de cerca de 72 cm (rodoviário 88 cm);
  - assentos preferenciais com encosto amarelo;
  - assentos sobre as caixas de roda elevados.
- **Corredor:** pelo menos 55 cm entre assentos (micro 30 cm, mini/midi 40 cm).
- **Balaústres e corrimãos:**
  - balaústres de Ø 30 a 40 mm, a cada 2 m no máximo, alternados entre os lados;
  - dois corrimãos superiores paralelos a até 1,85 m do piso;
  - alças de mão a 1,65–1,75 m;
  - amarelo de segurança Munsell 5Y 8/12.
- **Janelas:**
  - peitoril de 0,70 a 1,00 m, altura de pelo menos 0,80 m e largura de 1,10 a 1,60 m;
  - bandeira (vidro superior) corrediça;
  - escotilhas de 60 × 60 cm no teto.
- **Catraca e validador:**
  - catraca de 4 braços com vão de pelo menos 40 cm e braço a 0,90–1,05 m;
  - área livre de 0,5 m² antes da catraca;
  - validador eletrônico com alimentação própria;
  - posto do cobrador com anteparo de vidro.
  - No app, a catraca gira 90° a cada embarque.
- **Área da cadeira de rodas:**
  - box com encosto, cinto de retenção e banco basculante;
  - passagem de pelo menos 0,70 m;
  - símbolo no piso.
- **Outros itens:**
  - botões de parada nos balaústres e painel "PARADA SOLICITADA", que acende quando alguém vai descer no próximo ponto;
  - câmeras (domos);
  - extintor e martelos de emergência;
  - dutos do ar-condicionado com luminárias de LED.

## 3. Suspensão (molejo)
- **Ônibus urbanos:** a suspensão pneumática ou mista é obrigatória do básico ao articulado. Ela tem:
  - bolsas de ar (foles), duas por lado em cada eixo, e amortecedores;
  - barra estabilizadora;
  - válvulas de nível.
- **Ajoelhamento (kneeling):** o sistema de movimentação vertical rebaixa e eleva pelo menos 60 mm cada, em até 4 s. No app, parado no ponto, o lado das portas desce cerca de 7 cm.
- **Modelo no app:** mola mais amortecedor em altura, arfagem e rolagem, com cerca de 1 Hz e ζ ≈ 0,45.
  - Arranque levanta a frente; frenagem afunda.
  - Na curva, a carroceria inclina para fora, com a_lat = v·dθ/dt.
  - Há irregularidades do asfalto conforme a velocidade.
- **Carros:** já tinham a suspensão por roda (251ª). Agora também mostram os amortecedores (mola helicoidal + amortecedor, tipo coilover) em cada roda.
- **Máquinas de pneu** (motoniveladora, basculante, rolo, vibroacabadora, guindaste): ganharam o mesmo molejo, calculado pelo próprio deslocamento. A escavadeira de esteira e os veículos de trilho continuam rígidos; os trens já tinham o balanço.

## 4. Porta do carro ("duas portas") e interior
- **Por que havia duas portas:** a lateral da carroceria era uma chapa inteira, com friso e maçaneta desenhados no lugar da porta. A porta móvel abria e a "porta" desenhada continuava lá. O vidro também ficava na estufa (bloco fixo).
- **Correção:**
  - a lateral tem o vão da porta recortado;
  - a estufa tem o vão da janela recortado;
  - a porta leva o próprio vidro, com moldura;
  - nos carros arredondados, a cabine passou a ser oca (recorte no perfil e chapas laterais na parte traseira).
- **Interior dos carros:**
  - bancos com abas, cabeceiras e cintos;
  - banco traseiro com encosto;
  - painel com quadro de instrumentos, central multimídia e saídas de ar;
  - console com câmbio e freio de mão;
  - pedais e volante com raios;
  - forro do teto, retrovisor interno e quebra-sóis;
  - apoio de braço na porta;
  - grade divisória na viatura e maca na ambulância.

## 5. Desempenho
- **Configurações 3D › 🚗 Veículos › "Não exibir o interior dos veículos":**
  - nada é montado dentro dos veículos;
  - os vidros ficam opacos e foscos, sem reflexo e sem transparência;
  - o vão da porta mostra um fundo escuro.
  - Medido numa cena com um ônibus e dois carros: de 244 para 186 chamadas de desenho e de 103 mil para 54 mil triângulos.
- **Com o interior ligado:**
  - ele só é desenhado perto da câmera (35 m nos carros, 40 m nos ônibus);
  - os passageiros sentados usam InstancedMesh, ou seja, 3 chamadas por módulo, quantos o ônibus levar.

Mapa de exemplo: `assets/exemplos/mapa-exemplo-257-onibus-veiculos-interior.json`. Ele tem:
- uma rua com dois pontos;
- um padron em circulação na linha 102;
- os outros 6 modelos de ônibus estacionados;
- 9 carros com o interior novo.

### Fontes
- [ABNT NBR 15570:2009 — Transporte coletivo urbano: veículos de características urbanas (MPRJ)](https://www.mprj.mp.br/documents/20184/74453/nbr_15570_2009_transp_coletivo_urbano.pdf) · [cópia da Prefeitura de São Paulo](https://www.prefeitura.sp.gov.br/cidade/secretarias/upload/pessoa_com_deficiencia/NBR15570.pdf)
- [Juiz de Fora — Anexo I.A, especificações técnicas dos veículos](https://pjf.mg.gov.br/novotransporte/arquivos/ANEXO-I.A-ESPECIFICACOES-TECNICAS-PARA-OS-VEICULOS.pdf) (catraca, ar-condicionado, movimentação vertical da suspensão, portas por categoria)
- [Diário do Transporte — Marcopolo Geração 8 (Paradiso/Viaggio): interior, sanitário, bagageiros, posto do motorista](https://diariodotransporte.com.br/2021/07/20/entrevista-e-mais-de-20-fotos-marcopolo-lanca-geracao-8-com-celula-de-sobrevivencia-ao-motorista-espaco-interno-ampliado-para-passageiros-e-aerodinamica-que-reduz-consumo-de-diesel/)
- [Diário do Transporte — Caio Apache Vip VI, eApache Vip II e Millennium (portas "Flor da Pele")](https://diariodotransporte.com.br/2026/08/12/caio-apache-vip-6-eapache-vip-2-e-novas-geracoes-do-millennium-com-vistas-ao-biometano-saiba-as-informacoes-oficiais-da-fabricante/)
- [Fatec — Uso de suspensão pneumática em veículos comerciais (monografia)](https://ric.cps.sp.gov.br/bitstream/123456789/24619/1/Monografia.FelipeCesar.atu%20USO%20DE%20SUSPENS%c3%83O%20PNEUM%c3%81TICA%20EM%20VE%c3%8dCULOS%20COMERCIAIS.pdf)
- [US 5193849 — Kneeling omnibus (patente)](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/5193849) · [US 4238128 — load-leveling and kneeling air suspension](https://patents.google.com/patent/US4238128)
