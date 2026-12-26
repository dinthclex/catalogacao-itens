# 211 — [361ª, lote I] PCs simulados: páginas .html com pastas (CSS @import/url, SVG, fetch/XHR num disco virtual), janelas redimensionáveis, rede manual com exemplos, terminal com botão direito e menu do sistema, Mídia com músicas locais, Voltar à tela anterior

## Pedido (verbatim, trechos)
"Certifique-se de que arquivos .html são interpretados [...] O próprio interpretador do navegador pode ser usado para renderizar um código
HTML,CSS,JavaScript distribuído em arquivos e em pastas [...] Talvez algum iframe embutido" · "a janela das pastas deve poder ser
redimensionada" · "Configurações de rede, ao se colocar manual, deve ter placeholder os campos" · "Terminal [...] selecionar, copiar e colar
usando o botão direito do mouse, como é de verdade [...] menu com as opções: 'Restaurar', 'Mover', 'Tamanho', 'Minimizar', 'Maximizar', linha
horizontal, 'Fechar' (em negrito), 'Editar', 'Padrões' e 'Propriedades' [...] 'Editar' [...] 'Marcar', 'Copiar', 'Colar', 'Selecionar Tudo',
'Rolar' e 'Localizar' (com atalhos)" · "no ícone Mídia, deve ter músicas de verdade. Faça alguns ritmos para deixar como arquivos locais" ·
"Ao clicar em 'Voltar' [...] deve voltar para a tela em que estava antes [...] mapa 2D".

## Decisões
- **HTML**: continua o iframe com `sandbox="allow-scripts allow-forms"` (sem allow-same-origin — a página não alcança o app). Novo: o CSS
  embutido resolve `@import` e `url(...)` relativos à pasta do próprio .css; `<img>/<source>/<video>/<audio>`, ícone e `style="…url()"` com
  arquivos do disco (SVG em texto vira data: URL); e um **disco virtual** dentro da página: `fetch()` e `XMLHttpRequest` com caminho relativo
  leem os arquivos da mesma unidade (até ~3 MB), com 404 para o que não existe. Arquivos › Novo › "🌐 Site de exemplo" cria um site em pastas
  (css/, js/, img/, dados/, paginas/) para conferir.
- **Terminal**: comportamento do console clássico — botão direito com seleção = copiar; sem seleção = colar. Menu do sistema no ícone do canto
  (só no Vitral OS, o sistema "estilo Windows"), com Mover/Tamanho/Rolar pelas setas, Localizar (Ctrl+F), Padrões (para os próximos) e
  Propriedades (só esta janela). Área de transferência do navegador quando permitida; senão, uma interna do app (file:///).
- **Músicas**: 6 arquivos locais (`js/os-simulators/musicas/*.js`) com o ARRANJO (bateria por passos, baixo, acordes e melodia) — composições do
  próprio app, artistas fictícios, nenhuma obra de terceiros —, tocados em tempo real por instrumentos sintetizados (WebAudio). Formato texto
  pequeno, funciona em file:/// (carregado por `<script>`), sem arquivos de áudio pesados.
- **Voltar**: o App voltava à VIEW do mapa, mas não reabria a planta do ambiente (aparecia a lista "Mapa do ambiente"). Agora a origem
  (view + tela + ambiente) é guardada ao abrir o PC e restaurada.

## Limitações
- Páginas que usam módulos ES (`import` entre arquivos) ou `fetch` de binários grandes não são suportadas (o disco virtual é de texto).
- O som dos instrumentos é sintetizado (não é gravação).
