# Marco das portas, comando à distância de maxim-ar, peças soltas no refazer incremental e corte de visibilidade — [331ª]

Notas de pesquisa da 331ª rodada (07/11/2026). Medidas reais em metros; marcas fictícias.

## 1. Marco (batente) da porta

O marco é o quadro fixo no vão: dois montantes e uma travessa.

- **Largura da face:** de 3 a 5 cm nas portas de madeira; de 2,5 a 4 cm nas de perfil metálico.
- **Profundidade:** a da espessura da parede (o "forro do vão").
- **Folha:** fica por dentro do marco. Pode estar alinhada à face da frente, ao meio ou à face de trás, conforme o batente.
- **Guarnição (moldura):** cobre a junta entre o marco e a parede, nas duas faces.

O que o app passa a guardar em `el.marco331`:

- largura da face;
- profundidade;
- tom (claro ou escuro);
- deslocamento da folha no sentido da espessura (posição da folha).

Nas portas genéricas 1, 2 e 3, o marco é opcional.

## 2. Comando à distância de maxim-ar (janelões)

- Nos janelões com bandeira alta, a bandeira é aberta por um comando manual na altura da mão. O conjunto tem:
  - a alavanca, presa no montante lateral;
  - uma haste que sobe rente ao perfil lateral;
  - no alto, o braço articulado que empurra a folha.
- Os fabricantes de ferragens para alumínio vendem esses kits ("comando a distância" ou *remote operator*). Eles vêm com braços limitadores e compassos laterais, que seguram a folha aberta.
- No app, o conjunto foi para a lateral da esquadria, colado ao montante esquerdo (pode passar para o direito). O braço tem comprimento fixo, e a altura da haste sai da posição da bandeira, como numa biela.

## 3. Peças que ficavam para trás no refazer incremental (3D)

- O refazer de uma porta ou janela tira da cena só os nós marcados com `userData.pick` dessa abertura.
- A mata-junta da Porta 10 entrava sem essa marca. Ao mudar a altura, ela ficava na posição antiga, no chão.
- **Correção geral:**
  - um gancho por fora de todos os construtores marca cada nó novo com `abertura331 = { kind, id }`;
  - o refazer passa a tirar também esses nós.

## 4. Objetos que somem no campo de visão

No three.js, um objeto deixa de ser desenhado:

- fora do frustum, pelo volume de corte (esfera ou caixa);
- com `visible = false`;
- com a camada (layers) desligada.

O app tem ainda os seus próprios cortes:

- distância de renderização;
- chunks ativos (raio de 32 m, objetos com menos de 2 m);
- oclusão pelas paredes do andar (camada);
- HLOD (a malha fundida desenha os distantes);
- peças assadas.

Teste no mapa do usuário:

- 3 vistas, cada uma com as configurações de fábrica, com os chunks ativos desligados e com a oclusão desligada: as imagens ficaram iguais (só a chuva muda).
- 1 914 malhas conferidas: nenhuma tinha a esfera de corte desatualizada.
- As malhas ocultas encontradas estão desenhadas pelas versões fundidas (HLOD ou assados).

## Fontes

- [Giesse — FAC CDM 30 (comando a distância manual)](https://products.tyman-international.com/pub/media/scambio/GIESSE/SCHEDA_TECNICA/PT/FAC_CDM_30.pdf)
- [Giesse — braço limitador tipo L](https://products.tyman-international.com/pub/media/scambio/GIESSE/SCHEDA_TECNICA/PT/FAC_BRACCIO_LIMITATORE_TIPO_L.pdf)
- [Giesse — mecanismos OS Operator](https://products.tyman-international.com/pub/media/scambio/GIESSE/SCHEDA_TECNICA/PT/FAC_MECCANISMI_OS_OPERATOR.pdf)
- [Janela maxim-ar de alumínio (AECweb)](https://www.aecweb.com.br/produto/janela-maxim-ar-de-aluminio/116291)
- [three.js — Frustum](https://threejs.org/docs/#api/en/math/Frustum)
- [three.js — Layers](https://threejs.org/docs/#api/en/core/Layers)
