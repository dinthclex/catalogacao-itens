# 265 — [374ª, lote H] Interações configuráveis por modelo e por objeto

## Onde ficam
- **Objeto**: painel de propriedades de QUALQUER objeto (2D e Ver em 3D) › "🎛️ Interações" › "✏️ Deste objeto…". Guardado no próprio objeto
  (obj.interacoes374 = { regras, doModelo }).
- **Modelo**: o mesmo painel › "🧩 Do modelo (todos)…". Guardado no mapa (map.interacoesModelo374['tipo|modelo']) — vale para todos os
  objetos daquele modelo no mapa e vai junto quando o mapa é exportado. O painel de propriedades foi escolhido porque é onde já se escolhe o
  Modelo e se mexe no objeto, nos dois modos; a janela em tela cheia tem as duas abas e passa de uma para a outra.
- **Convivência**: "somar" (padrão) — aparecem as do modelo e as do objeto; uma do objeto com o mesmo id de uma do modelo a substitui só ali
  ("personalizar aqui"); "usar só as deste objeto"; "ignorar as do modelo". As interações próprias dos objetos (portas, gavetas, torneiras…)
  continuam e todas entram no mesmo menu do E.

## Sem scripts rodando
- Interação = dados (gatilho, alcance, liga/desliga, lista de ações prontas). O E consulta as regras do objeto mirado; a aproximação olha só
  os objetos que têm regra de aproximação (índice refeito quando as regras mudam), a cada 0,3 s; animações (mover, girar, escala) correm em
  tempo real num gancho do laço do 3D que retorna na hora quando não há nenhuma em curso.
- Medido (Chrome headless): 1.000 cadeiras com a regra do modelo — 16.000 consultas do E (2.000 alvos × 8 posições do menu) em 45–87 ms
  (~3–5 µs cada); gancho das animações parado: 10.000 quadros em 7,7 ms (< 1 µs por quadro).

## Ações prontas
mensagem, som (bip, clique, campainha, sino, porta, erro), mover, girar, escala, cor, brilho, esconder, mostrar, campo do objeto (ligado,
aberta… — usa o comportamento que o objeto já tem), teleporte (para coordenadas ou para outro objeto), acionar a interação de outro objeto
(interruptor → lâmpada) e esperar. "Liga/desliga": a 2ª vez desfaz (ou executa as ações "ao desligar").
