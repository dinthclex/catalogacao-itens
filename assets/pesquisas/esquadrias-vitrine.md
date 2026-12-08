# Pesquisa 78 — 265ª rodada (20/10/2026)

Esta rodada cobre:
- portas 4 e 5;
- esquadria de alumínio com vidro;
- vitrine de exposição;
- ajustes da longarina, da arquibancada e das mesas com tomadas.

Arquivos novos: `js/objetos/od-esquadrias-aluminio.js` (`EsquadriasAluminio`) e `js/objetos/od-vitrine-exposicao.js` (`VitrineExposicao`).

## 1. Como se constrói uma esquadria de alumínio (referência dos fabricantes)
Catálogos de linhas de esquadria brasileiras, como a [Nova Linha Gold (Kawneer/Alcoa)](https://www.aecweb.com.br/produto/nova-linha-gold/34832) — bitola de 30 mm, guarnição de EPDM preta, porta de giro, maxim-ar e janela de correr, NBR 10821 / 15575 — e a [Linha Suprema](https://www.aecweb.com.br/produto/linha-suprema-ma-esquadrias/11572), descrevem o mesmo conjunto:
- **Marco:** perfil tubular fixado no vão.
- **Caixilho (folha):** perfil mais largo onde fica o vidro.
- **Vidro:** apoiado entre a guarnição de EPDM de um lado e o baguete do outro (um perfil de encaixe que trava o vidro).
- **Travessas e montantes:** dividem os vãos.
- **Maxim-ar:** a folha é articulada em cima e a parte de baixo abre para fora, apoiada em dois braços de articulação laterais, com um fecho de alavanca.

### Como as suas medidas foram usadas
- **Perfil de contorno (marco):** 2,5 cm de face × 3,7 cm de profundidade, rente à face de fora da parede.
- **Segundo contorno (caixilho):** 8 cm, com o vidro de 6 mm no meio.
- **Do lado de dentro do prédio:** perfil de 1 cm, o vão de 1,9 cm (desenhado como o sulco escuro na face) e o baguete até o vidro.
- **Bandeira maxim-ar:**
  - moldura de 2,4 cm com as quinas a 45° (quatro trapézios extrudados, como um quadro);
  - moldura interna de 1,4 cm, 2 mm mais funda;
  - borracha de 0,5 cm;
  - 50,7 cm entre os perfis;
  - "Aberta" deixa a folha a 30°, com os braços.
- **Esquadria:**
  - 176,5 × 274,5 cm, a 1 cm do chão (Altura do peitoril = 0,01);
  - 220 cm do pé do perfil de baixo ao topo do perfil abaixo da bandeira;
  - haste do meio de 10 cm.

  Se a Altura mudar, as alturas internas acompanham proporcionalmente.
- **Porta 4:**
  - mesma estrutura;
  - folha de 115 × 213 cm, com o encaixe no perfil somado à Largura do vão (121 cm com os marcos);
  - haste de 10 cm;
  - bandeira fixa até 271 cm;
  - maçaneta de alavanca e 3 dobradiças.

## 2. Porta 5 (aço, 2 folhas, X em relevo)
- **Vão:** 213 × 272,3 cm, com marco de 3 cm nas laterais e em cima.
- **Folhas:** quadro de 5 cm e três chapas estampadas em "X" (pirâmide rasa de 4 triângulos). As alturas, de baixo para cima, são:
  - painel de baixo: 103,7 cm de altura × 92,8 cm de largura, por dentro do contorno de 5 cm;
  - painel do meio: 104 cm;
  - painel de cima: 40 cm.
- **Conferência das alturas:** 5 + 103,7 + 5 + 104 + 5 + 40 + 5 = 267,7 cm de folha. Com o marco de cima (3 cm) e a folga do chão (1 cm), o total fica perto dos 272,3 cm do recorte; o painel de cima absorve a diferença.
- **Dobradiças:** 3 por folha, com 8,2 cm de altura em duas partes de 4,1 cm (macho e fêmea) e o pino.
- **Ferragens:** a folha ativa tem a maçaneta, o cilindro e a testa da fechadura; a passiva tem os ferrolhos e a mata-junta.
- **Abertura:** as duas folhas abrem juntas por padrão ("Abrir as duas folhas" no painel).

## 3. Vitrine de exposição
- **Medidas do usuário:**

| Parte | Medida |
|---|---|
| Rodapé | 9,5 cm (preto, recuado 3 cm, como na foto) |
| Caixa de baixo | 24,7 cm de altura × 46 cm de profundidade, tábuas de 1,9 cm |
| Vidro entre as caixas | 180 cm |
| Caixa de cima | 58,7 cm: tábua de 6,4 cm em cima, tábua de 16 cm embaixo e placas plásticas brancas de 1 m no meio |
| Perfil das placas | 6 × 6 mm, por fora, com parafusos |
| Canaletado ao fundo | tábuas brancas de 14 cm com 1 cm entre elas |

- **Altura total:** 9,5 + 24,7 + 180 + 58,7 = 272,9 cm.
- **Larguras:** dois modelos, de 423,7 e 224 cm.
- **Estimado pelas fotos:**
  - portas de vidro de correr de cerca de 75 cm em dois trilhos, com os puxadores redondos pretos em cima e embaixo de cada junta; elas correm com E ou duplo clique;
  - prateleiras de vidro em mãos-francesas no canaletado;
  - lateral de madeira (lado da parede) ou de vidro, escolhida no painel.
- **Referências de vitrines comerciais de vidro temperado com base de MDF:** [ArchiExpo — vitrinas comerciais](https://www.archiexpo.com/pt/fabricante-arquitetura-design/vitrina-linha-comercial-54438-_2.html) e [Sklum — vitrine em MDF e vidro temperado](https://www.sklum.com/pt/comprar-vitrines/226093-vitrine-em-mdf-e-vidro-temperado-walia.html).

## 4. Ajustes
- **Cadeira longarina individual:** viga de ponta a ponta do assento e 2 pés em "T" (antes era 1).
- **Arquibancada:** select "Patamares" com "Patamar único em toda a largura" (padrão: um nível por degrau, sem o 2º desnível) ou "Com corredor de degraus intermediários".
- **Mesas 25/26 com as tomadas do app** (simples 10 A, 20 A, dupla, tripla, 4×4):
  - a mesa cria e mantém os objetos na aba (`kitDono`/`kitPapel 'tomadaMesa'`), em instalação aparente, sem procurar parede (`semParede`, novo em `el-dispositivos.js`);
  - a fiação continua por baixo do tampo;
  - a energia das tomadas vem do cabo de força da mesa (gancho em `PCSim.tomadaEnergizada`).

## 5. Testes (t70)
- Portas 4 e 5 e a esquadria numa parede, abertas e fechadas.
- A 2ª folha da Porta 5 acompanha a principal.
- Vitrines, Mesa 25 com 4 tomadas duplas do app (3 na frente e 1 na lateral), longarina individual com 2 pés e arquibancada de patamar único.
- Sem erros no console.
