# Monitor de tubo pelas fotos, "Mover tudo junto" com clique e arraste, excluir aba/pasta inteira e corrimão (zoom e perímetro) — 307ª rodada

## 1. Monitor de tubo (CRT) a partir das 12 fotos de referência

Fotos de um monitor de 17" de tela plana (16" visíveis), cinza claro, fabricado em 2006, com base giratória redonda e cabo de vídeo embutido. Dados de catálogo do modelo das fotos: 401 × 323 × 410 mm (caixa, sem a base) e ~14,3 kg; tubo com máscara de sombra e deflexão de 90°.

O que as fotos mostram e como entrou no modelo (marcas fictícias no app):

| Foto | Detalhe | No 3D |
|---|---|---|
| frente | moldura larga embaixo (marca), estreita em cima e dos lados; tela plana escura num rebaixo; adesivos no canto de cima; coluna de botões/LED à direita; friso curvo no canto de baixo à direita | bloco da frente de 7,5 cm; rebaixo escuro; tela plana (raio grande) no modelo de tela plana e abaulada nos antigos; marca embaixo, modelo no canto de cima; botões ligar, brilho −/+ e degauss na coluna da direita; friso curvo |
| lado, perspectivas | "corcunda": topo reto atrás da moldura que desce numa curva côncava até ~2/3 da altura; laterais que afinam para trás; costura entre a moldura e a casca | casca de trás feita por **perfis** (seções de retângulo arredondado ao longo da profundidade, cantos de cima cada vez mais redondos) |
| lado | duas faixas de furos redondos: a de cima acompanha a curva, a de baixo corre rente ao fundo | decalques de furos (textura transparente) nos dois lados, inclinados como a lateral; furos redondos (a textura tem a proporção da peça) |
| traseira | tampa traseira com a marca em relevo, um furo e um selo; embaixo, um bloco recuado com os conectores | lóbulo de cima com a marca em relevo (sombra/realce), furo e selo; bloco dos conectores recuado 2,2 cm |
| traseira (detalhes) | entrada de energia **IEC 60320 C14** (3 pinos, ~10 A/250 V), saída do cabo de vídeo embutido (VGA), etiqueta com modelo/tensão/código de barras, aviso "CAUTION / ATTENTION" em relevo | C14 com os 3 pinos, saída do cabo, etiqueta e o aviso |
| embaixo / prato | disco giratório com nervuras preso no fundo, grade de fendas no fundo | disco do giro + pescoço + prato com borda chanfrada; grade de fendas no fundo |
| traseira, mesa | cabos de energia e de vídeo saindo e deitando na mesa | dois cabos (tubos) saindo da traseira e deitando na mesa |

O modelo novo vale para os três modelos que já existiam (15" e 17" bege, 17" grafite — com tela abaulada) e entra o **17" de tela plana cinza claro**, o das fotos. A tampa de trás continua sendo a parte "tampaTras" (E tira e mostra o interior).

## 2. Camadas: "Mover tudo junto" com clique e arraste

- Antes: o arraste de tudo só começava ao clicar num elemento de uma camada da aba/pasta; no vazio começava um retângulo de seleção; numa ponta de parede, só a ponta se mexia; um clique solto trocava a seleção por um elemento só.
- Agora (com a camada ativa — ou a camada/pasta em foco na janela Camadas — dentro da aba/pasta com "Mover tudo junto"): **qualquer** clique e arraste da ferramenta Selecionar move todos os elementos de todas as camadas dela. Não começa retângulo de seleção, não edita uma ponta/poste/gizmo, e o clique já marca tudo (o clique solto não troca por um elemento só). Elementos de camadas fora dela não se mexem.

## 3. Excluir uma aba/pasta inteira

- Botão **🗑️ Excluir aba/pasta inteira** nas configurações (⚙️) da aba/pasta e o botão de remover da janela Camadas com a aba/pasta selecionada: apaga as sub-pastas, as camadas e tudo o que há nelas (as mesmas coleções que "remover camada" apaga), com confirmação e **Ctrl+Z** para desfazer. Se não sobrar nenhuma camada no mapa, nasce uma "Camada 1" vazia. "📤 Desfazer" continua sendo o jeito de tirar só a pasta e manter o conteúdo.

## 4. Corrimão

- **Zoom afastado no desenho livre:** a escala do trajeto vinha da caixa do ícone, que tem no mínimo 6 px — com o zoom afastado a caixa parava de encolher e o trajeto ficava do mesmo tamanho. Agora é a escala do mapa (px por metro).
- **Perímetro fechado sem poste repetido:** o trajeto fechado tem o 1º ponto repetido no fim; o poste do fim era contado de novo. Agora há um só (na lista, no 2D e no 3D: `CustomRailing.postes` e `RailingModels.distribuir`), e o desenho livre que vem de um perímetro continua **fechado** (`guardaCorpo.fechado`): manual, excluir e mover o 1º/último ponto mantêm o anel.

## Fontes

- CRT Database — Samsung SyncMaster 794V (dimensões, peso, tamanho visível, máscara de sombra, deflexão): https://crtdatabase.com/crts/samsung/samsung-sync-master-794-v
- Icecat — Samsung CRT 794V (ficha do produto): https://icecat.co.uk/en/prefere/gb/p/samsung/kv17arlpk-xax/monitors+crt-794v-1985104.html
- SCHURTER — 6048 IEC Appliance Inlet C14 (dimensões do conector de energia): https://it.schurter.com/en/datasheet/6048
- Distrelec — IEC Appliance Inlet C14, 250 V (SCHURTER 3-108-463): https://www.distrelec.ch/en/iec-appliance-inlet-c14-250v-schurter-108-463/p/30193210
- Fotos de referência do usuário (pasta "monitor de tubo", 12 fotos).
