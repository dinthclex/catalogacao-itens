# 314ª rodada (entrega parcial 3) — cinematógrafo e os Lumière, xadrez, rádio 3 em 1, grua de torre e veículos

Pesquisa de apoio aos arquivos `js/objetos/od-cinematografo.js`, `od-xadrez.js`, `radio-estudo-3em1.js`, `od-grua-torre.js` e `od-veiculos-novos.js` (31/10/2026). Marcas e nomes de modelos no app são fictícios; os filmes de fábrica são cenas genéricas desenhadas por código (nenhuma imagem de terceiros).

## 1. Cinematógrafo e os irmãos Lumière

- **Auguste (1862–1954) e Louis (1864–1948) Lumière**, filhos do fotógrafo Antoine Lumière, dirigiam em Lyon uma grande fábrica de chapas fotográficas. Patentearam o **Cinématographe** em 13/02/1895: caixa de madeira de cerca de 5 kg, movida a manivela, que era **câmera, copiadora e projetor**. Para projetar, ficava diante de uma lanterna (lâmpada de arco ou oxi-hídrica + condensador); o filme descia do carretel de cima para um saco de pano, sem bobina de recolhimento.
- Filme de **35 mm** com **uma perfuração redonda de cada lado por quadro** (o padrão de Edison, que prevaleceu, tem 4 perfurações retangulares). Passo de ~19 mm por quadro; manivela a 2 voltas/s = **16 quadros/s**; rolos de ~**17 m** (≈ 900 quadros ≈ 50 s).
- **"A saída da fábrica Lumière em Lyon"** (La Sortie de l'usine Lumière à Lyon) é considerado o primeiro filme do Cinematógrafo: operários deixando a fábrica, filmado em março de 1895 (três versões conhecidas, ~46–50 s), mostrado pela primeira vez em **22/03/1895** em Paris (Sociedade de Fomento à Indústria Nacional).
- **28/12/1895**: primeira sessão de cinema paga, no **Salon Indien do Grand Café** (Boulevard des Capucines, Paris): 10 filmes curtos, ~20 minutos, 33 espectadores. Entre os primeiros filmes: "O regador regado" (primeira comédia) e "A chegada do trem à estação de La Ciotat" (1896).
- **Metros × segundos**: 1 quadro = 19 mm. A 16 q/s → 0,30 m de filme por segundo (17 m ≈ 56 s). A 24 q/s (cinema sonoro, 1927) → 0,456 m/s = 27,4 m/min; bobina de 300 m ≈ 11 min; um longa de 2 h ≈ 3,3 km.
- Mecanismo: lâmpada → condensador → janela; **garra intermitente** (Lumière: excêntrico com dentes; depois a cruz de malta) puxa um quadro e o filme fica parado enquanto é projetado; **obturador** tapa a luz no puxão e pisca 2–3 vezes por quadro contra a cintilação; objetiva; tela.

No app: projeção de verdade (plano com o quadro atual no ponto onde o raio da lente bate; largura = distância ÷ razão de projeção), cone de luz, cintilação, poeira e riscos; trocar rolos pela mão; o 🎬 Diretor faz rolos (até 12 s a 16 q/s, quadros em JPEG); modo estudo com câmera lenta, contador de metros/quadros/segundos e roteiro com voz.

Fontes:
- Workers Leaving the Lumière Factory: https://en.wikipedia.org/wiki/Workers_Leaving_the_Lumi%C3%A8re_Factory
- Salon Indien du Grand Café: https://en.wikipedia.org/wiki/Salon_Indien_du_Grand_Caf%C3%A9
- Auguste and Louis Lumière: https://en.wikipedia.org/wiki/Auguste_and_Louis_Lumi%C3%A8re
- Queensland Museum — the Lumière Cinématographe: https://blog.qm.qld.gov.au/2011/11/01/queensland-government-and-the-lumiere-cinematographe
- History of Information — The first public commercial screening of films: https://www.historyofinformation.com/detail.php?id=2032
- Institut Lumière: https://www.institut-lumiere.org

## 2. Xadrez

- Leis do Xadrez da FIDE: movimentos, roque (rei e torre sem ter movido, casas livres e não atacadas, rei fora de xeque), en passant, promoção, xeque-mate, afogamento, empate por material insuficiente, regra dos 50 lances, tríplice repetição.
- Material (diretrizes da FIDE): casa de 5 a 6 cm; rei de 8,5 a 10,5 cm com base de 40–50 % da altura; peças Staunton; casa clara no canto direito de cada jogador.
- Notação algébrica em português: R rei, D dama, T torre, B bispo, C cavalo (peão sem letra).
- Motor do app conferido por *perft* (contagem de lances): posição inicial 20/400/8902/197281; "Kiwipete" 48/2039/97862; posição 3: 14/191/2812/43238 — todos iguais aos valores de referência.

Fontes: FIDE Laws of Chess — https://handbook.fide.com/chapter/E012023 ; FIDE Standards of Chess Equipment — https://handbook.fide.com/chapter/StandardsOfChessEquipment ; Perft results (Chess Programming Wiki) — https://www.chessprogramming.org/Perft_Results

## 3. Rádio, micro system 3 em 1 e boombox

- Receptor super-heteródino (Armstrong, 1918): antena → sintonizador LC (capacitor variável; f = 1/2π√LC) → misturador + oscilador local → FI fixa (AM 455 kHz; FM 10,7 MHz) → detector (diodo de envelope no AM; discriminador/PLL no FM) → amplificador de áudio → alto-falante; CAG.
- AM (OM) 530–1700 kHz, canais de 10 kHz; FM 88–108 MHz, canais de 200 kHz, desvio ±75 kHz, estéreo com piloto de 19 kHz; migração do AM para a faixa estendida de FM (76–88 MHz).
- CD: laser 780 nm, pits de 0,5 µm, passo 1,6 µm, espiral de ~5,7 km lida de dentro para fora a 1,2–1,4 m/s, 44,1 kHz/16 bits. Fita cassete: 3,81 mm a 4,76 cm/s, cabeçotes de gravação/reprodução e apagamento, cabrestante e rolete, polarização de ~100 kHz.

Fontes: Superheterodyne receiver — https://en.wikipedia.org/wiki/Superheterodyne_receiver ; FM broadcasting — https://en.wikipedia.org/wiki/FM_broadcasting ; IEC 60908 (CD de áudio); IEC 60094 (cassete); Anatel — https://www.gov.br/anatel

## 4. Grua de torre

- Tipos: **martelo** (topo giratório com torre de cabeça e tirantes), **flat-top** (sem torre de cabeça), **lança basculante (luffing)** para canteiros apertados e **automontante** (mastro telescópico, montada sem guindaste auxiliar).
- Estrutura: base de concreto com chumbadores; mastro em seções treliçadas (~3 m, perfil 1,6–2,0 m) com montantes, travessas e diagonais; **escada interna** vertical com plataformas de descanso; coroa de giro; cabine; lança treliçada com carrinho e moitão; contralança com passarela, guincho e contrapesos de concreto; luz de balizamento.
- No app: escada interna escalável (W/S) usando o mesmo sistema das escadas de marinheiro; a plataforma da coroa e a fundação são piso; giro, carrinho e gancho ajustáveis.

Fontes: Maxim Crane — Tower cranes: types, parts — https://www.maximcrane.com/blog/all-about-tower-cranes/ ; Liebherr tower cranes — https://www.liebherr.com/en/int/products/construction-machines/tower-cranes/tower-cranes.html ; Potain — https://www.manitowoc.com/potain ; NR-18 (item 18.11, gruas); EN 14439.

## 5. Veículos

- **Sedã de motor traseiro a ar** (inspirado no Fusca 1300 brasileiro): 4,06 × 1,54 × 1,50 m, entre-eixos 2,40 m, ~780 kg, boxer de 4 cilindros opostos 1285 cm³ arrefecido a ar (46 cv SAE), câmbio de 4 marchas, porta-malas dianteiro, ~125 km/h. Nome fictício no app.
- Furgoneta (frente de carro + baú), caminhonete compacta, van executiva: medidas de mercado.
- Motocicletas (street 160, scooter 125, trail 300), trator 4×2 com ROPS e 4×4 com cabine (NR-31), lancha de 21 pés e barco de alumínio (luzes de navegação do RIPEAM/COLREG: bombordo vermelha, boreste verde, tope branca), canoas, transatlântico de ~270 × 32 m (botes salva-vidas — SOLAS).
- Limpador de para-brisa em todos os carros (J dirigindo; E na palheta).

Fontes: Ficha completa — Fusca 1300 L 1979: https://www.fichacompleta.com.br/carros/volkswagen/fusca-1300-l-1979 ; Abraciclo — https://www.abraciclo.com.br ; NR-31; NORMAM-211/DPC; COLREG/RIPEAM; SOLAS (IMO) — https://www.imo.org
