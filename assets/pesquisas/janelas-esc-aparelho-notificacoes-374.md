# 262 — Janelas temporárias × painéis persistentes, Esc, PC × celular ao vivo, carimbo do arraste, notificações e exportação enxuta (374ª, lote D)

## Esc e janelas
- W3C WAI-ARIA APG, padrão "Dialog (Modal)": **"Escape: Closes the dialog."**; "Windows under a modal dialog are inert" — o que está fora do
  diálogo não recebe interação. Painéis "dockados" (Ferramentas, Camadas) não são diálogos: ficam abertos enquanto se trabalha.
  → js/janelas-esc-374.js: um Esc fecha UMA janela temporária (a de cima); painéis persistentes não fecham; se outro módulo já tratou o Esc
  (cancelou um arraste/desenho, fechou a própria janela), nada mais fecha. Cada janela recebe data-janela374="persistente|temporaria".
  Fonte: https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/

## PC × celular ao vivo (modo de aparelho do F12)
- MDN @media (pointer): "coarse — The primary input mechanism includes a pointing device of limited accuracy, such as a finger on a
  touchscreen"; "fine — … such as a mouse". Descreve o dispositivo PRIMÁRIO e muda ao vivo quando a emulação do Chrome liga o toque.
- Reproduzido com a emulação do Chrome (CDP Emulation.setTouchEmulationEnabled + setDeviceMetricsOverride): (pointer: coarse) passa a valer,
  mas 'ontouchstart' NÃO aparece na página já aberta → os controles do 3D (que conferiam 'ontouchstart' uma vez, ao abrir) não surgiam; ao
  voltar para o PC, ℹ️ e 🧰 do 3D ficavam. → js/aparelho-374.js observa as media queries e o tamanho e liga/desliga ao vivo.
  Fonte: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/pointer

## Carimbo do arraste e celular sem teclado
- Teclas durante o arraste: Esc (cancela, volta para onde estava), O (origem de FÁBRICA: esquece ordem/lugar personalizados), Ctrl+Z.
- Sem teclado: áreas de soltar no próprio carimbo ("↩️ Origem de fábrica", "✕ Cancelar") — um dedo só; tocar com outro dedo também vale.

## Notificações
- Saída por Web Animations API numa cópia fixa (nada por quadro em JS), lida em lote num único quadro, no máximo 3 voos juntos (medido: 30
  saindo juntas davam ~0,5 s de quadros longos); balanço único do sino 12° → −10° → 6° → 0° em 0,6 s; contador zera ao abrir a lista.

## Janelas leves (medido no Chrome headless, desenho por software)
- Arrastar as Configurações 3D com o 3D atrás: 880 ms de quadros longos em ~1,6 s (cada quadro do cenário ~200 ms) → 0 com o cenário parado
  atrás das janelas quando não há placa de vídeo (padrão novo; com placa continua desenhando).

## Exportação do modo estudo
- A página interativa levava ~990 scripts (38 MB) do index.html. Ferramenta da bancada (b374/reduz-deps.js): monta a página exportada,
  tira scripts em lotes e testa (o estudo abre, todas as abas trocam, o palco desenha, sem erros depois de aberto); lote que falha é dividido
  ao meio até achar o script necessário. No estudo da Bíblia sobraram 17 de 995 scripts (34,6 MB podiam sair).
- Uma lista fixa só valeria para a Bíblia; para todos os estudos o resultado virou uma REGRA (js/estudo-dependencias-374.js, EstudoDeps374.
  resolver): núcleo de 14 scripts (o que a Bíblia provou ser comum a todo estudo) + todo script que cita o tipo do objeto entre aspas + por
  fechamento, o script que define cada nome global usado SEM proteção (window.X = …, raiz.X = … do padrão UMD, const/function X no topo de
  arquivo que não é IIFE). Não seguem: nomes testados antes (window.X && …, typeof X), os declarados no próprio arquivo, textos entre aspas e
  comentários, e o "casco" do app (View3D, MapView…). "if (!window.X) return" conta como dependência (o módulo desiste sem o outro). Achados
  no caminho: um script com window.History testava o History do navegador (a interface DOM) quando o history.js do app ficava de fora; o
  ct-types.js lia window.CTKernel definido como raiz.CTKernel.
- Validação (Chrome headless, página exportada com só os scripts escolhidos × com todos): 15 estudos de todas as famílias de janela (.e320,
  .eL357, .radE, .pcbE, .dirE, .cineE, .crtE, .dosE) — abrem, todas as abas trocam, as cores do palco por aba ficam iguais (captura da área),
  nenhum erro novo. Scripts: Bíblia 6,9 MB, TV de tubo 7,0 MB, farol 7,3 MB, carro 15,4 MB, janela 19,4 MB (antes: 35,7 MB em todos).
- Os arquivos carregados durante a sessão (mapa aberto, modelos, imagens) só vão junto se algum script do estudo cita o nome deles.
