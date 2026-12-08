# 195 · [359ª, lote E] Pisos industriais, tetos (tipos + ação do tempo), meio-fio e granilite

## Pisos industriais — `js/pisos-industriais-359.js` (texturas) e `js/objetos/piso-industrial-meio-fio-359.js` (objeto)

| Tipo | Como é na obra | No app |
|---|---|---|
| Chapa xadrez (chapa piso) | aço com relevo em lentilhas alternadas ("pé de galinha"); superfície fechada | textura com relevo (bumpMap), passo 30 mm; objeto de 1/4" |
| Grade eletrofundida | barras portantes (25 × 3 mm) a cada 30 mm e travessas torcidas a cada 100 mm, soldadas por pressão/eletrofusão | textura **vazada** (o vão é transparente) e, no objeto, as barras de verdade (uma malha por material) |
| Chapa perfurada | furos Ø 5 mm, passo 8 mm em 60° | textura vazada |
| Chapa expandida | cortada e repuxada; losango 50 × 25 mm | textura vazada |
| Prancha metálica | pranchas de ~24 cm com furos repuxados (antiderrapantes) e abas | textura e objeto (abas de 50 mm) |
| Piso wall | painel com miolo de madeira e faces cimentícias, 40 mm, 1,20 × 2,50 m — mezanino, porta-paletes | textura (juntas e parafusos) e objeto |

As texturas vazadas não usam mipmap: a média do furo com o metal deixa o alfa em ~0,4 e, com o corte em 0,5, a chapa sumia de longe.

## Tetos — "🏠 Tipo de teto" e "🍂 Ação do tempo"
- Tipos (no painel do Teto de gesso e do Teto modular): gesso liso (rodelas), gesso acartonado (drywall), fibra mineral 62,5 × 62,5 com perfil T,
  modular 60 (como era), PVC em réguas de 20 cm, lambri de madeira, metálico linear (lâminas de 84 mm) e laje aparente. Cada um ajusta o
  desenho de referência, a cor e a espessura.
- Ação do tempo (`tempo359`, %): escurecimento (encardido, mais forte nas bordas), mofo/bolor, manchas de infiltração (auréolas), musgo
  (bordas — teto externo) e folhas (só na face de cima). É uma camada no shader com duas texturas pequenas compartilhadas por configuração;
  o Teto de gesso liso passa a usar a malha do teto editável quando tem ação do tempo.

## Meio-fio
Guia padrão de concreto: peça de 1 m, seção 30 × 12/15 cm (altura × topo/base), 15 cm aparentes; guia com sarjeta de 30 cm; meio-fio de
jardim (o da foto: separa o canteiro da calçada) e guia rebaixada. Peças em fila com junta de argamassa; ação do tempo (limo).

## Granilite — por que as juntas sumiam de longe e o "Junta (mm)" não fazia nada
- As juntas eram riscos no canvas do piso com **no mínimo 1,4 px**; a resolução vai até 220 px/m, então 1,4 px ≈ 6,4 mm: qualquer junta até
  6 mm saía igual — por isso o campo parecia não funcionar.
- De longe, o mipmap tira a média de cada risco fino com a placa em volta e ele some (na vista rasante, pior). A que continuava aparecendo
  é a da borda, rente à beirada do piso (o contraste com a lateral ajuda). Trocar para "225C 220C 225C" não muda isso; só mudou o que se via de perto.
- Agora as juntas retas são desenhadas no shader: largura exata em mm, cobertura pela derivada da tela (`fwidth`) e um mínimo de destaque
  de longe. Juntas inclinadas (Inclinar) ou mais de 64 linhas continuam no canvas.
- "Ordem das placas": só a letra (C C C, C E 225C) usa a medida padrão dos campos da placa (documentado no campo e na documentação do Piso).
- "Girar": qualquer ângulo nas texturas repetidas (é só a conta das coordenadas da textura — custa nada a mais). No granilite, que é desenhado
  placa por placa no tamanho do piso, o giro não se aplica (use Inclinar).

## Limitações
- As chapas vazadas no Piso comum: a lateral da laje também fica vazada (o desenho vale em todas as faces); no objeto Piso industrial, não.
- Sem mipmap, as chapas vazadas podem cintilar (moiré) bem de longe.
- Os forros novos são desenhos (textura) — o relevo das réguas e lâminas não é geometria.

## Correção (v1173)
Na v1171 o gancho do motor dos pisos industriais marcava a instalação com `Engine3D.prototype._p359`, o mesmo marcador de `js/portas-359.js`:
conforme a ordem de carga, as portas achavam que já estavam instaladas e a posição entre as faces, as trancas da Porta 16 e o prendedor de
piso não funcionavam no 3D. O marcador dos pisos passou a ser `_pind359` (teste tst/b359b.js de novo 11/11).

## Fontes
- Guias e sarjetas (SINAPI, caderno técnico): https://www.caixa.gov.br/Downloads/sinapi-cadernos-tecnicos/SINAPI-CT-GUIAS-E-SARJETAS.pdf
- Meio-fio pré-moldado 1 m, 30 × 12/15 cm: https://orcamentor.com/insumo/4059/
- Grade de piso (eletrofundida): https://www.aecweb.com.br/produto/grade-para-piso/802
- Painel wall 40 mm (mezanino): https://www.aecweb.com.br/produto/painel-wall-40-mm/115257
