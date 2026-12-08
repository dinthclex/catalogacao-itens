# 190. Mascote que não trava nem fica girando no lugar, colisão na escada e os bancos IndexedDB do endereço — [358ª, lote D]

Pedidos (verbatim): "Teve um momento em que a ovelha ficou em um canto e fica girando de um lado para o outro (em arcos de alguns graus, não
volta completa) e depois, parava. Além de mexer as patas e não sair do lugar." · "Verifique a colisão do mascote, para evitar que fique
voando ou, quando subir uma escada, acabe por subir mais do que deve." · "há outros bancos, como 'bibliotecas-acervo' [...] O que são esses
bancos, eles pertencem ao projeto? Pois acabam por não aparecer, na janela do banco de dados".

## Causa principal (mascote travado)
js/mascote-banheiro-357.js marcava a instalação com `C.prototype._banho357 = true` — o mesmo nome da ida ao banheiro em andamento
(`n._banho357`). Todo mascote herdava `true`; o vigia "ida ao banheiro sem fila" chamava arrumar() a cada quadro, que dava erro: o quadro do
mascote parava antes de decidir/andar. Agora a marca é `_banhoInst358` e o vigia só aceita a sessão de verdade (objeto próprio com o vaso).

## Lógica de decisão (js/mascote-358.js)
- Perto do alvo (< 45 cm) e desalinhado (> 0,5 rad): para e gira no lugar; < 18 cm = chegou (antes andava a 5 cm/s girando e orbitava).
- Vigia de progresso a cada 2 s de caminhada: se não chegou 8 cm mais perto, ou se o giro trocou de sentido 3+ vezes andando < 15 cm
  (vaivém), a caminhada termina, fica parado 1–2 s e as próximas decisões evitam 3 m em volta daquele alvo por 30 s; numa rotina do banheiro,
  a rotina é cancelada (e arrumada) com uma fala.

## Colisão na escada (js/mascote-superficies-ia.js)
Na escada valia max(chão, reta pé→topo até piso × pé-direito): voava acima dos degraus e subia até o pé-direito mesmo com a escada mais baixa.
Agora vale o degrau real debaixo do pé (Mapping.alturaDoPiso, até 60 cm da reta); só sem apoio nenhum segue a reta.

## Bancos IndexedDB (js/bancos-indexeddb-354.js › "🧩 Outros bancos deste endereço")
| banco | o que é | tipo |
|---|---|---|
| catalogacao_itens_db (e _<data>) | mapas, patrimônios, fotos, configurações (o principal; os com data ficaram das "Configurações de fábrica") | dados |
| catalogacao_config_354 | espelho das configurações | preferência |
| catalogacao-itens-db | tamanho do painel rápido da Trena 3D | preferência |
| catalogo-chunks | pedaços dos mapas grandes | dados |
| catalogo-eventlog | registro de eventos | dados |
| catalogo-restauracao | pontos de restauração (até 8 por mapa) | dados |
| biblioteca-acervo | acervo da Biblioteca | dados |
| catalogo-audios | áudios dos objetos de cena | dados |
| catalogo-mascote | mascote (tipo, cor, falas, posição por mapa) | preferência |
| buscador-historico | histórico do 🔎 Buscar | preferência |
| od-modular | estado do óculos espião (Modo Debug) | preferência |
| catalogo-galeria, catalogo-previas-objetos, catalogo-previas-tipos, catalogo-folha-objetos | imagens/prévias geradas | cache |
| od-bake | manifesto das peças "assadas" do 3D | cache |
| od-predios | plantas dos andares dos prédios gerados | cache (as editadas à mão ficam aqui) |
| compilador354 | cena compilada (⚡ Compilar) | cache |
| *__previa | cópias abertas pela prévia do "Exportar app" (zeradas a cada prévia) | cache |
| keyval-store, bibliotecas-acervo e outros | não são do código atual: de outra página no mesmo endereço (file:/// é um endereço só; no servidor, o mesmo localhost:porta) ou de versão antiga. "keyval-store" é o nome padrão da biblioteca idb-keyval. | — |
