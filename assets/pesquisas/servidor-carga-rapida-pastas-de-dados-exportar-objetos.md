# Servidor: abertura rápida, pasta de dados, importar/exportar objetos (322ª rodada)

Pedidos (resumo; verbatim nos comentários `[322ª]` do código): "Teste usando um servidor PHP. Demora demais para aparecer
ao menos a tela inicial do app. [...] Os arquivos devem ir sendo carregados em segundo plano para não travar a abertura
do app." · "Faça uma pesquisa sobre pastas intuitivas para se guardar arquivos como 'saved', 'storage'. Implemente o
melhor método, mantendo a organização e simplicidade da estrutura de pastas e arquivos." · "deve ser possível exportar
objetos do app também: o JSON do próprio app [...] e os formatos de arquivos usados nos programas de edição e modelagem
3D usados no mercado."

## 1. Por que o `php -S` demorava

- O servidor embutido do PHP (`php -S`) é feito para desenvolvimento e atende **uma requisição por vez**; a variável
  `PHP_CLI_SERVER_WORKERS` (vários processos) não existe no Windows. Com ~620 `<script src>` no index.html, cada script
  espera o anterior: com ~15 ms por requisição são ~10 s até a tela inicial (medido: 10,4 s / 620 requisições).
- Quando há `index.php` e `index.html` na mesma pasta, o `php -S` entrega o `index.php` para `/`.
- Solução: `index.php` lê o index.html, junta os `<script>` seguidos em ~15 **pacotes** de até ~2,2 MB
  (`server/pacote.php?g=N&h=HASH`), com gzip, ETag/304 e `Cache-Control: immutable` (o hash muda quando qualquer arquivo
  do pacote muda). Dentro do pacote cada arquivo roda como um `<script>` próprio (mesmo escopo global, um erro não
  derruba os outros, `//# sourceURL` mantém o nome no console). Medido: 2,2 s / 25 requisições; da 2ª vez, 0.
- Por que não `defer`/`async`/import dinâmico: o app depende da ordem e de os scripts rodarem antes do
  `DOMContentLoaded`; trocar isso em ~620 arquivos é arriscado. O pacote mantém exatamente a mesma ordem.
- Service worker: só funciona em **contexto seguro** (https ou `localhost`/`127.0.0.1`). Pelo IP da rede
  (`http://192.168…`) os celulares não têm service worker nem câmera — por isso o pacote também ajuda neles.
  O SW agora usa cache primeiro para arquivos estáticos e guarda o resto para offline **depois** da abertura, aos poucos.

## 2. Onde guardar os dados (storage × saved × data × uploads)

| Convenção | Exemplo | Observação |
|---|---|---|
| `storage/` na raiz | Laravel (`storage/app`, `storage/logs`) | nome mais reconhecido para "arquivos que o app grava" |
| `Saved/` | Unreal Engine (saves, logs, config gerada) | ótimo para jogo; "saved" sugere só "jogos salvos" |
| `data/` | muitos servidores | genérico demais (o app já tem `assets/` com dados de fábrica) |
| `uploads/` | WordPress (`wp-content/uploads`) | só cobre o que chega de fora |

Decisão: **uma pasta `storage/` ao lado do index.html**, separada do código (`js/`, `server/`) e dos dados de fábrica
(`assets/`). Dentro, as 5 pastas por tipo que o app já usava (`3d/`, `images/`, `text/`, `raw/`, `app/`) e subpastas
pelo conteúdo: `text/mapas/`, `images/fotos/<mapa>__<id>/`, `3d/importados/<tipo>/`, `3d/exportados/`, e `lixeira/`
para o que foi apagado no app. Um `LEIA-ME.txt` explica cada uma. A `server/storage` das rodadas anteriores é movida
sozinha (renomeada) na 1ª chamada ao servidor. O `storage/` fica fora da exportação do app e do repositório.

## 3. Vários aparelhos enviando para um PC

- Servidor escuta em `0.0.0.0` (toda a rede) e mostra os endereços IPv4 da máquina; o Windows pode pedir liberação no
  firewall na 1ª vez.
- Para não sobrecarregar nem duplicar: um envio por vez com pausa, só o que mudou desde o último envio (data de
  alteração + hash cyrb53 — `crypto.subtle` não existe em `http://IP`), um arquivo por mapa (o envio substitui, não
  acumula), foto só reenvia a imagem quando a imagem muda, índice `storage/app/indice-servidor.json` com trava (`flock`),
  gravação atômica (arquivo temporário + `rename`), backups completos limitados aos 5 últimos, limite de tamanho
  respeitado (413 → pula até mudar).
- `json_decode`/`json_encode` do PHP transforma `{}` em `[]`: mapas e backups vão como texto JSON dentro do JSON.

## 4. Exportar objetos — formatos de mercado

| Formato | Uso | O que o app grava |
|---|---|---|
| glTF 2.0 / GLB | padrão aberto da Khronos (ISO/IEC 12113:2022) para transmitir 3D; Blender, three.js, Unity, Unreal, Windows | GLB binário (cabeçalho `glTF`, versão 2, blocos JSON e BIN alinhados em 4 bytes) ou .gltf com buffer embutido; materiais PBR (baseColorFactor, metallic/roughness), texturas PNG |
| Wavefront OBJ + MTL | o mais aceito por qualquer programa; texto | v/vt/vn/f, `usemtl`, `Kd`/`d`/`map_Kd`; .zip com as texturas |
| STL | impressão 3D e CAD (fatiadores) | binário, milímetros, Z para cima, sem cor |
| PLY | escaneamento 3D, MeshLab | binário little-endian com cor por vértice |
| COLLADA (.dae) | intercâmbio XML (SketchUp, 3ds Max, Maya importam) | 1.4.1, `<library_geometries>`, materiais Lambert/Phong |
| .json do app | volta para o app pela importação | `formato: "catalogacao-objeto"`, os objetos e as malhas importadas |

FBX ficou de fora: é formato proprietário da Autodesk, sem especificação pública; o glTF/GLB é aceito pelos mesmos programas.

## 5. Arrastar e soltar — como o app decide

Cada alvo trata o que é dele (campo de arquivo, editor de código, janela Importar objeto, planta 2D com imagens); o
resto cai no roteador global, que classifica **pelo conteúdo** (não só pela extensão): JSON com `formato`/`objetos` de
objeto → importar objeto; `catalogacao-foto` → foto; `walls`/`objects` → mapa; `maps`/`items` → backup; .obj/.mtl/.zip
com .obj → importar objeto; .glb/.fbx/.stl… → aviso de formato não suportado na importação. Arrastos internos do app não
carregam `Files`, então não disparam o roteador.

Fontes: [PHP — Built-in web server](https://www.php.net/manual/en/features.commandline.webserver) ·
[Laravel 12 — Directory Structure](https://laravel.com/docs/12.x/structure) ·
[Unreal Engine — Directory Structure](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-directory-structure) ·
[MDN — CycleTracker: Secure connection (service worker exige https/localhost)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Tutorials/CycleTracker/Secure_connection) ·
[Khronos — glTF 2.0 Specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) ·
[IANA — model/gltf-binary](https://www.iana.org/assignments/media-types/model/gltf-binary)
