# 163 — [348ª] Celular (layout, pinça, botões recolhíveis), quadrilátero articulado da janela, portas como portal, servidor local

Pesquisa usada na 348ª rodada (v1136). Marcas fictícias; medidas reais (as da janela vieram das fotos e medidas do usuário).

## 1. Layout de app de planta/cenário no celular

- Apps de planta no celular (magicplan, RoomSketcher, Floorplanner, Magical Floor Planner) deixam **poucas ferramentas grandes numa barra
  inferior** (zona do polegar), um **"+" para inserir** objetos, **barra/folha contextual** para o item selecionado e o restante num **"⋯ Mais"**.
  Desenhar a planta com o dedo pede botões de 44–58 px e nada cobrindo a área de desenho.
- Ao levar um app de computador (tela deitada, barras com muitos botões) para o celular (tela em pé): agrupar por frequência de uso, recolher
  o secundário em menu/folha, manter visível só o que é usado o tempo todo; títulos longos são cortados com "…" para não empurrar os botões.
- Jogos no celular: o joystick e os botões de ação ficam livres nos cantos de baixo; o resto vai num botão que se recolhe — no app, o 🧰 no meio
  de baixo (entre o joystick e E/Pular) e o ℹ️ no lugar do F8.

Fontes: screensdesign — magicplan (https://screensdesign.com/showcase/magicplan); magicplan — Sketch with mobile devices
(https://magicplan.app/mobile-sketching-solution); RoomSketcher — floor plan apps for iPad/tablet (https://www.roomsketcher.com/?p=21813);
Magical Floor Planner (https://apps.apple.com/app/id1045117641); web.dev — UI patterns (https://web.dev/learn/design/ui-patterns);
UXPin — Mobile navigation (https://www.uxpin.com/studio/blog/mobile-navigation-examples/); DEV — adapting desktop layouts to mobile
(https://dev.to/prateekshaweb/how-to-adapt-desktop-layouts-into-clean-mobile-ui-without-losing-content-3fc7).

## 2. Pinça no modo de desenho

- O 1º dedo é segurado ~120 ms antes de ir para a ferramenta; se o 2º dedo chega, é pinça (zoom ancorado no ponto médio + arrastar com os dois
  dedos) e a ferramenta não recebe nada. Um botão de **trava** desliga a pinça para telas com toque "fantasma".
- Pointer Events: cada dedo tem um pointerId; `touch-action: none` impede o navegador de rolar/ampliar a página por conta própria.

Fonte: MDN — Pointer events / multi-touch (https://developer.mozilla.org/docs/Web/API/Pointer_events/Multi-touch_interaction).

## 3. Haste e alavanca da basculante = quadrilátero articulado

Desenho do usuário: eixo de giro da janela e eixo alavanca-parede **fixos**; eixos haste-janela e haste-alavanca **móveis** (nas pontas da haste).
É um mecanismo de 4 barras: dado o ângulo θ da folha, o eixo haste-janela A(θ) gira com a folha; o eixo haste-alavanca B é a interseção do
círculo de raio L (haste) em volta de A com o círculo de raio r (alavanca) em volta do eixo fixo da alavanca — escolhe-se a solução contínua.
Fonte: Wikipédia — Four-bar linkage (https://en.wikipedia.org/wiki/Four-bar_linkage).

## 4. Janela 10 (madeira) com partes; alumínio frisado

Medidas do usuário: marco/peça do meio 3,5 cm; vidro 122,5 cm e alumínio frisado 95,5 cm de dentro; altura de dentro 51 cm (58 cm total);
chapa de 5,3 cm entre frisos de 1,3 cm; contorno com dobras do lado da sala e liso do lado do corredor; peça do meio em T embaixo e T invertido
em cima; referência: do chão até a viga 2,18 m.

## 5. Porta como portal (oclusão)

A grade de setores trata o vão da porta como aberto enquanto o **ângulo animado** não chega a fechado (não o valor gravado), para o que está
atrás só sumir depois da animação de fechar — o mesmo princípio de portal/PVS dos motores (o vão só fecha quando a geometria fecha).

## 6. Servidor local no Windows/Linux

- PHP embutido: `php -S 0.0.0.0:8000 -t pasta` (XAMPP: C:\xampp\php; Laragon: C:\laragon\bin\php\php-x.y\; WAMP: C:\wamp64\bin\php\phpX).
- Caddy + PHP-FPM: `php_fastcgi 127.0.0.1:9000` no Caddyfile; no Windows o PHP-FPM equivale ao `php-cgi -b`.
- Abrir o navegador só depois de o servidor responder (laço de espera com uma requisição curta), senão aparece "não foi possível conectar".

Fontes: PHP — Built-in web server (https://www.php.net/manual/en/features.commandline.webserver.php); Caddy — php_fastcgi
(https://caddyserver.com/docs/caddyfile/directives/php_fastcgi); Laragon (https://laragon.org/docs/).

## 7. IndexedDB é separado por endereço

O IndexedDB pertence à origem (file:/// é uma; http://localhost:8000 é outra): o que foi guardado abrindo por file:/// não aparece pelo
servidor. Por isso a janela de mapas mostra o selo de onde cada mapa está e copia nos dois sentidos pela pasta storage do servidor.
Fonte: MDN — IndexedDB, same-origin policy (https://developer.mozilla.org/docs/Web/API/IndexedDB_API/Basic_Terminology).
