# 194 · [359ª, lote D] Peitoril: destaque, corte numa janelinha, recorte das pontas — e janelas de alumínio novas

## Peitoril (pingadeira) — `js/peitoril-359.js` e `js/objetos/od-estrutura-concreto.js`

- **Destaque da parte em edição** (como no Pilar): cada campo do painel tem uma "parte" (projeção da frente/de trás, parede, espessura,
  inclinação, chanfro, testeira, ressalto, friso, pontas). Ao entrar no campo, essa região fica **amarela** no desenho do corte e, com o
  Ver em 3D aberto, um volume amarelo translúcido mostra a mesma região na peça (ao longo do comprimento; nas pontas, só a ponta).
- **🔲 Destacar o corte numa janelinha**: cópia do desenho no mesmo tamanho, arrastável pelo título, com ✕; acompanha as mudanças e o destaque.
- **✂️ Pontas** (`pingadeira.corte359 = { ini:{ang, longa}, fim:{ang, longa}, quina:'reta'|'arredondada', raio }`):
  - corte em ângulo em cada ponta. Para duas peças que se encontram com ângulo θ entre elas, cada uma leva **(180° − θ) ÷ 2** — 45° numa quina de 90°;
  - "lado mais longo": **frente** = quina de fora (canto externo do prédio); **trás** = quina de dentro;
  - quina **arredondada**: o canto longo vira um arco de raio R, metade em cada peça — as duas juntas fecham a curva;
  - a peça só ganha anéis extras (40, mais apertados perto das pontas) quando tem recorte; sem recorte continua 1 segmento.
  - Na obra, o encontro de peitoris de pedra em quina é feito assim: corte a 45° (meia-esquadria) na serra de bancada, para não sobrar
    a "ponta" que a foto mostrava por baixo.
- **Friso de baixo separado**: "aba da frente" (`frisoFrente`) e "aba de trás" (`frisoTras`); sem esses campos, vale o antigo `frisoPrincipal`.

## Janelas novas — `js/janelas-359.js`

| Tipo | Medida | Contornos (de fora para dentro) | Vidro / miolo |
|---|---|---|---|
| Só veneziana de alumínio | 86,1 × 88,2 cm | 2,1 cm; 1,5 cm recuado 1 cm | 15 aletas a ≈ 45°, começando 0,8 cm mais para dentro |
| Vidro canelado | 86,1 × 89,2 cm | 2,7 cm; 2,1 cm recuado 1,5 cm | canelado (frisos verticais), borracha escondida |
| Vidro liso fosco | 86,1 × 89,2 cm | 2,7 cm; 1,3 cm recuado 1,5 cm; 2,2 cm coplanar e rente ao de 1,3 | borracha aparente de 4 mm, vidro fosco |
| Alumínio com folhas na vertical | 100 × 160 cm (livre) | marco de 4 cm, travessas de 3 cm | 1, 2 ou 3 folhas; altura, fosco e papel por folha |

### Por que a folha de cima tem uma 2ª armação (mais interna)?

Ela é o **caixilho da folha móvel**. Nessas janelas a folha de cima é uma **maxim-ar**: gira num eixo na parte de cima e a parte de baixo
vai para fora, então ventila mesmo com chuva fraca e sem ocupar espaço dentro de casa. Uma folha que se move precisa de um quadro próprio,
com a borracha de vedação e o fecho (alavanca). As folhas de baixo são **fixas**: o vidro vai direto no marco, só preso pelo baguete. Por isso,
na foto, só a de cima tem o contorno a mais. No app, com "Armação interna na folha de cima" ligada, essa folha abre e fecha (E / duplo clique,
e o controle "Folha de cima (maxim-ar)" na janela de propriedades); desligada, ela vira vidro fixo como as outras.

### Campos (`janela.vert359`)
`{ folhas: 1|2|3, alturas: [f0, f1, f2] (frações, de baixo para cima), fosco: [bool×3], papel: [bool×3], armacao: bool }`.
Na janela de propriedades, a altura de cada folha é em cm; mudar uma redistribui as outras na mesma proporção.

## Limitações
- O canelado é uma textura (frisos desenhados), não relevo de verdade.
- O papel cobrindo é uma folha opaca clara atrás do vidro (lado de dentro); não tem desenho.
- O recorte das pontas do peitoril é no plano (de cima); o perfil (friso, testeira) segue o corte, mas sem acabamento de junta.

## Fontes
- Janela maxim-ar de alumínio (folha móvel, abertura para fora): https://www.aecweb.com.br/produto/janela-maxim-ar-de-aluminio/116291
- Janela maxim-ar de 2 folhas: https://www.aecweb.com.br/produto/janela-maxim-ar-2-folhas/33912
- Peitoril de granito (instalação, peças e custo): https://larpontual.com.br/portal/ferramentas/base-larpontual/peitoril-de-granito
