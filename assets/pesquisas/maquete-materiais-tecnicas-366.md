# 243 — Maquetes: materiais, ferramentas e técnicas (366ª rodada, lote 7)

Base para os objetos de maquete do catálogo (`js/objetos/maquete-materiais-366.js`), para a geometria das peças
(`js/maquete/maquete-geo-366.js`) e para a bancada (`js/maquete/maquete-bancada-366.js`).

## Materiais (medidas usadas no app)
| Material | Espessura | Como se trabalha | No app |
|---|---|---|---|
| Papel cartaz (~150 g/m²) | 0,2–0,3 mm | tesoura; dobra em vinco; curva | cortar, dobrar, curvar, colar |
| Papelão ondulado onda B | ~3 mm | estilete; vinco; encaixe em ranhura | miolo senoidal entre duas capas (bordas mostram as ondas) |
| Papelão onda E (micro) | ~1,5 mm | estilete; dobra bem | idem, onda mais curta |
| Parede dupla BC | ~7 mm | estilete | idem, 7 mm |
| Papel paraná (cinza) | 1–3 mm (2 mm) | estilete, régua de aço | bases e paredes rígidas; vinco profundo |
| Papel pluma (foam board) | 3–10 mm (5 mm) | estilete com lâmina nova, corte a 90° ou 45° | não dobra |
| Isopor (EPS) | 10–50 mm | estilete ou fio quente (Ni-Cr ~200 °C) | não dobra nem curva; cola própria (a cola de contato comum dissolve o EPS) |
| Madeira balsa | 1–3 mm, varetas 3 × 3 | estilete no sentido da fibra | não dobra (curva pouco com água) |

Medidas comerciais: cartaz 48 × 66 cm; papelão em chapas ~50 × 70 cm; paraná 80 × 100 cm; isopor 50 × 100 cm; balsa 10 × 91 cm.

## Ferramentas e sequência de trabalho
1. **Medir e riscar**: régua de aço (não corta junto com a lâmina) e lápis; esquadro para 90°/45°; compasso para círculos.
2. **Cortar** sobre a **base de corte** autocicatrizante (quadriculada em cm): estilete apoiado na régua, várias passadas leves
   em vez de uma forte; tesoura só para papel fino.
3. **Vincar** antes de dobrar (o lado de fora da dobra é o lado vincado) — cartaz e papelão; o papelão dobra melhor no sentido
   das ondas.
4. **Curvar**: enrolar o papel num tubo/cilindro (o app usa uma faixa de largura L que vira um arco de cilindro com raio
   L/ângulo; o resto da aba continua plano).
5. **Colar**: cola branca (PVA) no papel/papelão/balsa (seca em ~20 min); cola bastão para papel fino; cola de isopor
   (sem solvente) para EPS; cola quente para fixar rápido. Passar um filete fino e pressionar.
6. **Encaixar**: ranhura com a largura da espessura da outra peça (encaixe "meia-madeira"), ou topo contra face.
7. **Acabamento**: grama sintética, árvores de esponja sobre arame, bonecos em escala 1:100/1:50, guache, fita crepe para
   segurar enquanto seca, alfinetes para prender isopor, lixa para acertar bordas.

## Como o app simula
- Cada peça é um **polígono plano** (u, v) com espessura e **riscos** (corte, vinco com ângulo, faixa de curva com largura);
  a malha é gerada dobrando as regiões além de cada vinco (rotação em torno da reta) e enrolando as faixas de curva.
- **Cortar** divide o polígono pela reta do risco (ou por uma polilinha no recorte livre); os riscos e as áreas de cola vão
  para a parte onde estão.
- **Encaixar/colar** liga a peça à outra (hierarquia): mover a de baixo leva as coladas junto.
- **Concluir** junta as malhas por material (poucas chamadas de desenho), apoia a base em y = 0 e grava as peças no objeto, para
  reabrir na bancada depois.

Referências: guias de maquete de cursos de Arquitetura (FAU, técnicas de maquete de estudo), fichas técnicas de chapas de
papelão ondulado (ondas A/B/C/E e parede dupla), fabricantes de isopor e de papel pluma, e os quatro prompts
"maquete" enviados pelo Alexandre (bancada, peças com miolo ondulado, máquina de estados das ferramentas, compilador).
