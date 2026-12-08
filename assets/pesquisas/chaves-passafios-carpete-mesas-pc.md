# Pesquisa 278 — caixa de chaves trancada, chaves e tampas de passa-fios como objetos, carpete, granilite de tamanho fixo, mesas 4/14/23 e PC

**Rodada:** 278ª (22/10/2026)

**Fotos de referência:** 5 fotos do passa-fios da Mesa 28 (anel com aba no tampo, tampa com recorte, saia e pino; furo aberto visto de cima).

## 1. Caixa de chaves

**Trancada não abre.**

- **Causa:** a tampa já declarava `trava: 'trancada'` no `movel`, mas nenhum código lia esse campo: o E e o duplo clique abriam a tampa trancada.
- **Correção (js/interacao.js, `alternarMovel`):** se a parte tem `trava` e o objeto tem esse campo verdadeiro, a parte fechada não abre e aparece o aviso "🔒 Trancada — destranque primeiro (E na fechadura)". Fechar continua possível. O rótulo da dica no 3D ganha "(🔒 trancada)". No painel, marcar "Tampa aberta" com a caixa trancada é recusado.

**Chaves como objetos do catálogo.**

- Tipo novo `chave` (ObjDet, modelos yale e tetra), com `obj.chave = { e, c, n }` (etiqueta, cor do porta-chaves, número).
- A malha é a mesma da chave pendurada (`CaixaChaves.chave`), deitada (a argola deita junto).
- E numa chave pendurada: ela sai do gancho e vai para a mão (módulo novo `js/objetos/mao-itens.js`).

## 2. Mesa 28 — tampas dos passa-fios

**Furo de verdade.**

- **Antes:** o tampo era uma única extrusão do perfil frente–fundo (sem furos), e um disco escuro fingia o fundo do furo.
- **Agora:**
  - miolo plano extrudado na vertical, com os 2 furos (Ø 5,8 cm);
  - as duas meias-canas da frente e do fundo, com o mesmo perfil de antes;
  - o disco escuro saiu.

**Estrutura encaixada** (vista sem a tampa, pelas fotos):

- aba Ø 7 cm × 2 mm sobre o tampo;
- luva com parede de 1,6 mm descendo pelo furo até a face de baixo;
- ressalto fino por dentro, embaixo;
- a tampa assenta na aba e a saia dela entra na luva.

**Tampas como objetos.**

- Tipo novo `tampa-passa-fios`, que usa as mesmas geometrias da tampa no tampo (`MobiliarioReal7.geoTampaPF`): disco com recorte, saia aberta no recorte e o pino pequeno visto nas fotos.

## 3. A mão para itens pequenos (`window.MaoItens`)

Segue o modelo das peças do PC (`PCSim3D.segurar`):

- **Fantasma na mira:** a malha do objeto é montada pelo próprio construtor do ObjDet, com os materiais clonados e semitransparentes, e sai das listas de clique.
- **Encaixes:**
  - os ganchos vazios das caixas de chaves abertas, achados pela parte `gancho:id` no grupo do objeto (`userData.objRef`);
  - os furos sem tampa das mesas 28 (`userData.pf28`).
- **Encaixe ativo:** a ≤ 4 cm do raio aparece o marcador verde, e o fantasma assume a pose do encaixe (chave pendurada pela argola; tampa sobre a aba).
- **E fora de um encaixe:** solta o item na superfície mirada (normal para cima) como objeto do mapa (`Mapping.addObject` mais a montagem incremental).
- **E num item do cenário:** pega de novo (Interacao, prioridade 28).
- **Esc ou botão direito:** devolve o item ao gancho, ao furo ou ao lugar no cenário de onde saiu.

## 4. Carpete

- **Piso:** desenho "Carpete (cor configurável)", com laçadas em módulos de 50 cm, cor e mescla.
- **Pilar e viga:**
  - `obj.revestimento = 'carpete'`, mais `revestCor` e `revestMescla`;
  - depois da montagem do motor (`_buildOneObjectMesh` embrulhado), os materiais da malha são trocados por um material triplanar em metros: a textura não estica em nenhuma face, qualquer que seja a forma;
  - os campos entram na assinatura de reconstrução do motor.

## 5. Granilite de tamanho fixo

- Placa clara de 125 × 203 cm e escura de 250 × 203 cm, editáveis nas propriedades.
- Por padrão o tamanho é **fixo**: a fileira termina com o recorte da placa seguinte.
- A opção "Placas se adaptam ao piso" faz as placas esticarem para caber, como antes.

## 6. Mesas

- **Mesa 4:** a tábua passa pelo vão das pernas duplas e avança 1,5 cm além da face de fora delas, dos dois lados.
- **Mesa 14:**
  - **Causa:** o tampo tem bisel de 3 mm, então a face de baixo fica 3 mm abaixo de `yT`; o prato (3 mm) ficava entre `yT − 3 mm` e `yT`, isto é, dentro do tampo.
  - **Correção:** o prato agora encosta na face de baixo e o recorte das tábuas em L acompanha a nova faixa.
- **Mesa 23:**
  - as tábuas deitadas vão até 3,5 mm além do vão do U, e a barra achatada fica com a face rente à lateral da abertura;
  - a barra passa de 3 para 2 cm (2/3);
  - a abertura do painel acompanha a largura nova das tábuas, com 1 cm de folga.

## 7. PC

- **Pás do cooler:** cada pá é uma superfície contínua de 12,5 a 39 mm de raio. A corda alarga para fora, a pá tem varredura para trás, a inclinação vai de 0,32 a 0,62 rad (torção) e há um leve abaulado; a malha é de dupla face.
- **Slot aberto:** ao retirar a placa de rede (ou a de vídeo), o índice do slot entra em `obj.pc.semTampaSlot`, e a traseira fica vazada (o suporte saiu com a placa).
- **Fonte da Mid Tower ATX:**
  - **Causa:** mirando pela traseira, a parte atingida era `traseira` (a chapa de trás da fonte), que caía no painel do PC.
  - **Correção:** essa parte, ou a fonte atingida perto da traseira, tira a fonte com E, com ou sem a tampa lateral.

## 8. Observações

- A opção da chapa no "T curvo" e a faixa 0 do cesteiro já estavam na 277ª e foram conferidas de novo nos testes.
- Se não aparecerem, o navegador está com a versão antiga em cache: recarregue com Ctrl+F5.
