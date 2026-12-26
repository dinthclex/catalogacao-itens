# 212 — [361ª, lote J] Submodo "Roteiro" da Apresentação dos objetos: passos gerados por varredura, títulos, janela de configurações em destaque (opcional), explosão/implosão, peça a peça, roteiro acessível e ditado, voltar ao que era

## Pedido (verbatim, trechos)
"deve ter um submodo de apresentação para ir mostrando tudo que é possível fazer com aquele objeto [...] (podendo mostrar a janela de
configurações sendo ativada com destaques também, de forma opcional, por padrão desativado) [...] Dimensões (aumentando e diminuindo [...]),
rotações [...], presença ou não de partes/peças, variação de texturas [...] Cada coisa a seu tempo [...] Os títulos devem ir aparecendo [...]
vista de explosão [...] e implosão [...] E, também, uma peça por vez. [...] faça um 'crawler' [...] O script de apresentação deve poder ser
acessado e ditado. Tendo um botão para voltar ao que era"

## Como esse tipo de sistemática costuma ser feita (referências gerais)
- **Vista explodida** em visualizadores 3D e CAD: cada peça se desloca do centro do conjunto na direção do próprio centro, proporcional ao
  tamanho do conjunto; a implosão é o mesmo caminho ao contrário (técnica comum em ferramentas de montagem e manuais interativos).
- **Tour guiado / "attract mode"** de produtos: uma sequência de passos com título, legenda falada e duração, um aspecto por vez, com
  pausa, pular e repetir — e um estado inicial guardado para restaurar ao sair.
- **Geração automática do roteiro**: em vez de escrever um roteiro à mão para cada um dos milhares de modelos, o roteiro é DERIVADO do que o
  objeto tem (introspecção): medidas, variações, partes móveis, partes giratórias, peças e materiais. Configurações específicas de um tipo
  entram por cadastro (`Roteiro361.registrar(tipo, [{ rot, campos }])`), e a varredura geral aponta os tipos que têm opções próprias sem
  passo cadastrado ("incompletos") e os tipos novos desde a última varredura.

## Decisões
- O roteiro roda no MESMO estúdio da Apresentação (nenhum renderizador novo) e força o redesenho só enquanto anima (PC sem placa de vídeo).
- As medidas são mostradas com escala animada (visual, rápido); configurações próprias e variações remontam o objeto de verdade.
- "Destacar configurações" (desligado por padrão) mostra uma janela de propriedades com o campo do passo em amarelo e o valor mudando.
- "↩ Voltar ao que era" para o roteiro e devolve modelo, medidas, cores, peças e pose; o roteiro pode ser copiado em texto ou JSON,
  ter passos ligados/desligados e ser ditado pela voz do sistema.

## Limitações
- Passos de configurações próprias só existem para os tipos cadastrados (lotes F–H, pilar); os demais aparecem como "incompletos" na
  varredura, com roteiro automático (medidas, rotação, variações, partes, materiais, explosão, peças).
- "Peça a peça" usa os subconjuntos/malhas do modelo; objetos fundidos numa malha só têm poucas peças.
