# 186. Mascotes no banheiro e o objeto Jornal — [357ª, lote D]

Pedido (verbatim): "Sobre os mascotes, eles devem poder ir ao banheiro. Tendo banheiros no cenário, o mascote vai ao banheiro, fecha a porta,
senta-se no vaso santiário, lê um jornal (o jornal deve ser um objeto do catálogo existente de verdade) e faz as necessidades de verdade e puxa a descarga."

## Jornal (tipo `jornal-357`, categoria Casa, pode ir na mão)
- Formato **standard** dos jornais brasileiros: página de ~32 × 56 cm; dobrado ao meio fica 32 × 28 cm. Modelos: dobrado, aberto (página dupla 64 × 56 cm) e pilha de 6 edições.
- Nome fictício "Diário do Catálogo", manchetes fictícias; impresso nos dois lados (capa, páginas internas, foto e colunas).
- O mascote lê um exemplar montado com o **mesmo construtor do tipo** (js/mascote-banheiro-357.js › montarJornal).

## Rotina (js/mascote-banheiro-357.js, sobre js/core/FriendlyCompanionNPC.js e js/mascote-superficies-ia.js)
1. Vaso: peças `BathroomSanitarySystem.CAT` de classe 'vaso' (sem `semEsgoto`); prefere o do andar atual (outro andar: vai pela escada — NavegacaoAndares).
2. Porta do banheiro: a porta (presa a uma parede) mais perto do vaso, até 5 m, cujo lado de dentro enxerga o vaso sem cruzar parede; pontos a 55 cm (dentro) e 60 cm (fora) da porta, pela normal da parede.
3. Porta: `anguloAbertura` 90° para passar e 0° depois de entrar (o 3D anima a folha); na saída volta ao ângulo de antes.
4. Assento: a 40 cm de altura, no centro da bacia (z = D/2 − 0,243 m, o mesmo do vaso detalhado); o mascote é desenhado sentado ali (a posição "lógica" fica em frente ao vaso, para a IA de superfícies não o ver subindo no vaso).
5. Tampa: `BathroomSanitarySystem.acaoParteVaso(vaso, 'tampa')` se estiver fechada. Papel: `acionar()` gasta o suporte/dispenser mais perto. Descarga: `acionar(id, 'npc')` (som + animação da água do vaso detalhado). Pia: `acionar(pia)`.
6. Necessidades: desenho simples (3 bolotas marrons), na lâmina d'água do vaso, com som; some girando durante a descarga.
7. Jornal do mapa: os grupos 3D do objeto ficam com escala ~0 durante a leitura (o 3D liga/desliga a visibilidade dos objetos pequenos pela distância, por isso não se usa `visible`) e voltam no fim.
8. Interrupção (chamado grave, troca de modo, troca de mapa, desligar o mascote): levanta, devolve o jornal, tira o cocô e a porta volta ao estado anterior.

## Configuração
Painel 🐑 Mascote assistente › 🚻 Banheiro: vai sozinho (padrão: sim, nos modos Autônomo e Explorar), frequência (rara ≥ 12 min, normal ≥ 6 min, frequente ≥ 2,5 min de 3D aberto) e "Ir ao banheiro agora". Script: `MascoteBanheiro357.irAoBanheiro()`.

## Fontes
- Formatos de jornal (standard, berliner, tabloide): https://pt.wikipedia.org/wiki/Formato_de_jornal
