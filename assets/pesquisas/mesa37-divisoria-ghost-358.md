# 188. Mesa 37 (desmontar/unir, guias, divisória que se leva, peças do catálogo), ghost pelo modelo e Selecionar na Apresentação — [358ª, lote B]

Pedido (trechos verbatim): "a clicar no botão 'Demontar', está gerando tantas mesas quanto as vezes que se clica no botão [...] o botão deve
desaparecer ou ficar inativo, pois já foi desmontado." · "Deve aparecer linhas guia [...] quando não se encontra a mesa para unir. A linha deve
indicar a distancia de atuação que considera para capturar uma mesa ou conjunto de mesas próximas." · "Sobre a divisória, deve ter duas
sistemáticas [...] A divisória deve ser um objeto à parte no catálogo [...] As tábuas que unem as duas mesas e a calha embaixo também" ·
"O ghost dos objetos sempre deve ser como vão ficar ao serem inseridos" · "Deve haver um botão 'Selecionar este objeto' na janela [...] 'Apresentação'".

## Causa da duplicação
A troca (js/objetos/objetos-354.js › trocar) só mexia no mapa do 2D e o botão usava a cópia do objeto do painel quando não o achava (`|| obj`):
num painel que continuava aberto (ou o do Ver em 3D, com outro mapa), cada clique criava mesas novas sem tirar nenhuma. Agora a troca vale
em todos os mapas abertos que têm a mesa (2D, 3D, motor 3D), o 3D refaz só as peças trocadas, e sem a mesa em nenhum mapa nada é criado
(o botão nasce/fica inativo, com o aviso).

## Linhas guia
Unir com a da frente: a outra Mesa 37 sozinha é procurada a 60 + 12,2 = 72,2 cm de centro a centro, pela profundidade, dos dois lados; unir
conjuntos: a 90 cm pela largura. Tolerância: 25 cm e mesmo ângulo (±3,4°). As guias (2D e 3D) mostram a linha até cada lugar, o círculo
de captura e a distância; aparecem ao passar o mouse no botão (4 s) e quando não acha (8 s).

## Divisória, tábuas e calha
- Tipos `divisoria-mesa37` (a mesma peça do conjunto: Pilhas352.desenharDivisoria37; origem nos pinos, 37,7 cm de altura), `tabua-juncao-mesa37`
  (10 × 1,5 × 33 cm) e `calha-mesa37` (U de 68,8 cm, fundo 15,5, abas 5,5, dobras 1,5, chapa 1,5 mm); todos `mao: true`.
- No conjunto: `obj.divSem358[junção]` (0/1 no de 4, 2 no de 2) tira só aquela divisória; `obj.modoDiv358 = 'pegar'` faz o E pegar primeiro
  (as duas ações ficam na lista do E). Com a divisória na mão, o vão livre de qualquer conjunto é um encaixe (MaoItens.registrarAlvos).

## Ghost
O ghost do 2D leva o modelo escolhido (`_objectStampModelo`) e `Mapping.objectFootprintFor` usa as medidas do modelo (ObjDet.medidaModelo).

## Apresentação
Botão "✅ Selecionar este objeto" na linha do 🕹️ Interagir (GaleriaSelecionar334.selecionar com o tipo e a variação mostrada).
