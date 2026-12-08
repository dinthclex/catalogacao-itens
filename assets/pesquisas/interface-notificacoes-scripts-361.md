# 203 · [361ª, lote A] Cabeçalho/rodapé ocultáveis, histórico de notificações, preventDefault nos scripts, bancos IndexedDB, miniaturas e hit test pelo formato

## Ocultar cabeçalho e rodapé (js/shell-ocultar-361.js)
- Padrão "auto-ocultar" (barra de tarefas do Windows, Dock do macOS): a barra fica fora da tela e desliza para dentro quando o ponteiro encosta na
  borda; um botão fixo num canto garante o acesso no toque (sem mouse). No Workspace a divisão some e a vizinha ocupa o espaço.
## Histórico de notificações (js/notificacoes-361.js)
- Como o "Histórico de notificações" do Android e a Central de Ações do Windows: guarda o que apareceu, na ordem, com o mesmo visual. Aqui só
  em memória (zera ao recarregar, como pedido). Um observador vê cada `.toast` que entra; a cópia da lista recebe uma marca para não contar de novo.
## evitarAcaoPadrao (js/scripts-padrao-361.js)
- Mesmo modelo do DOM: o evento é entregue primeiro aos ouvintes; `preventDefault()` marca `defaultPrevented` e quem disparou decide não fazer a
  ação padrão. Gatilho novo "Ao interagir (tecla E)" (onInteract) antes da ação padrão do E.
## Bancos IndexedDB (js/bancos-indexeddb-354.js)
- `indexedDB.databases()` pode demorar (navegador ocupado) e um `open` fica pendente sem `onblocked` quando outra aba segura uma atualização de
  versão; o laço esperava cada banco. Agora: tempo-limite de 4 s, conexão tardia fechada, nomes lembrados (localStorage) para quando a listagem falhar.
## Miniaturas da Galeria (js/galeria-modelos.js)
- Chave do cache = tipo | modelo | chão | versão da galeria | impressão digital (texto do construtor + opções do modelo + arquivo que registrou o
  tipo e o tamanho dele nesta versão + MODELOS_REFEITOS). É a ideia do "cache busting" por conteúdo (hash do recurso no nome).
## Hit test pelo formato (js/hit-formato-361.js)
- Fase larga (caixa) + fase estreita (perfil da parede / malhas do objeto), como os motores físicos (broad phase × narrow phase).

## Fontes
- MDN — Event.preventDefault(): https://developer.mozilla.org/en-US/docs/Web/API/Event/preventDefault
- MDN — IDBFactory.databases(): https://developer.mozilla.org/en-US/docs/Web/API/IDBFactory/databases
- Android Open Source Project — Notification history: https://source.android.com/docs/core/display/notification-history
- Google — Control notifications on Android: https://support.google.com/android/answer/9079661
- three.js — Raycaster: https://threejs.org/docs/#api/en/core/Raycaster
