# 187. Construtor de extensões (scroll, mesas, objetos nas salas), cabeçalhos conhecidos e o cabo que acompanha — [358ª, lote A]

Pedidos (verbatim): "ao clicar em um botão da janela [...] acaba dando um salto no scroll [...] deve permanecer no mesmo nível de scroll da janela."
· "no campo 'Juntar numa mesa (m)', mesmo deixando em 0, ainda sim acaba por ficar uma única mesa [...] poder defini-las como separadas."
· "Deve ser possível ocultar objetos nas salas de um jeito mais criterioso [...] Deve ser possível deixar visível só o rack. Se for útil, a
sistemática da janela 'Camadas' pode ser usada e outros controles por objeto." · "se uma configuração de botões já está estabelecida, não há
porque ir surgindo, já deveriam vir todos de uma vez" · "Resolva quanto a limitação do cabo."

## Scroll
A aba era refeita com innerHTML (scrollTop voltava a 0) e a seção ✏️ Nomes (js/extensoes-nomes-354.js) entrava por cima até 0,6 s depois,
empurrando a aba. Agora o scroll do corpo e das listas internas é guardado e devolvido, e a seção de nomes é guardada e recolocada na hora.

## Mesas (postos) no assistente "Requisitar serviços"
- Antes: `distPosto` 0 virava 0,8 m. Agora 0 = não juntar (cada equipamento é um posto).
- `sala.agrupar = 'mesas'`: o mapa gerado leva `mesas` (retângulo girado de cada objeto mesa/bancada/escrivaninha/balcão); cada equipamento vai para a
  mesa em que está (dentro ou a até 35 cm da borda); mesas encostadas continuam separadas; o que não está em mesa segue a distância.

## Objetos nas salas
- Regras em `construtorExt349.objSalas`: '*' (todas as salas) e cada sala ('prédio|andar|sala'): `g` (grupos ocultos: 'd:<tipo de equipamento>'
  ou 'm:<tipo de móvel>') e `o` (objetos com escolha própria). Prioridade: objeto > grupo da sala > grupo geral.
- Objeto na sala: o mesmo teste da extensão (retângulo da sala, altura entre o andar −0,3 e +3,2 m; a menor sala que contém).
- Na geração e na prévia: `MapaSimples342.gerar(mapa, { ocultarIds })` deixa esses objetos de fora (móveis, equipamentos e inventário).

## Cabeçalhos
`localStorage cab358`: botões da fileira nas 2 últimas montagens (estáveis = os que estavam nas duas). Conhecidos → a fileira aparece no instante
em que todos chegaram (conferido a cada quadro e a cada mudança, inclusive de id); 85 % presentes e parada 1,5 s → aparece (botão condicional).

## Cabo de laboratório
A cada 0,25 s (Ver em 3D aberto) cada cabo ligado compara posição/giro/altura dos objetos das pontas; mudou → `rebuildObjectIncremental` só do
cabo. O tipo saiu do protótipo compartilhado (Proto353), que reaproveitava a catenária antiga.
