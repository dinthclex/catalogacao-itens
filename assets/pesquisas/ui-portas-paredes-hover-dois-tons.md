# Animação de portas refeitas, vértice no meio da parede, acréscimos de UI no mesmo quadro e hover em dois tons — [332ª]

Notas de pesquisa da 332ª rodada (08/11/2026).

## 1. Portas que paravam de animar depois de mudar as medidas

- O motor refaz a porta inteira quando a largura ou a altura mudam. A folha é montada no ângulo gravado (`anguloAbertura`).
- Nas portas genéricas e nas metálicas, porém, o estado da animação (`anguloAtualAnim`) começava em 0°.
- O próximo duplo clique lia esse estado, achava que a porta estava fechada e mandava abrir. Como ela já estava aberta, nada se mexia.
- **Correção:** o estado nasce no mesmo ângulo em que a folha foi montada.
- **Teste:** abrir e fechar antes e depois de mudar a largura em 10 tipos de porta (amostras do ângulo a cada 120 ms).

## 2. Vértice no meio da parede

- Em editores de planta, inserir um vértice numa parede tem dois usos:
  - **articulação:** as duas partes continuam ligadas e o vértice novo dobra a parede;
  - **divisão:** as duas paredes ficam independentes, com vértices no mesmo ponto mas sem ligação.
- No app:
  - a divisão usa a marca de ponta desconectada (`desligada288`) que já existia para a função "Desconectar ponta";
  - as portas e janelas presas passam para o trecho onde estão, com a posição recalculada.

## 3. Acréscimos de UI no mesmo quadro

- Uma checagem periódica (`setInterval`) só encontra a janela nova na próxima volta, até 0,5 s depois.
- O `MutationObserver` avisa logo depois da mudança no DOM, numa microtarefa, antes de o navegador pintar a tela.
- Os acréscimos entram junto com a janela.

## 4. Hover legível em qualquer fundo

- Um tracejado de uma cor só some quando o fundo tem o mesmo tom.
- O padrão das ferramentas gráficas é o tracejado de duas cores (as "formigas marchando"): uma faixa escura contínua por baixo e os traços claros por cima. O contraste fica garantido em fundo claro e escuro.

## Fontes

- [MDN — MutationObserver](https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver)
- [MDN — queueMicrotask](https://developer.mozilla.org/en-US/docs/Web/API/queueMicrotask)
- [MDN — CanvasRenderingContext2D.setLineDash](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/setLineDash)
- [Marching ants (Wikipedia)](https://en.wikipedia.org/wiki/Marching_ants)
