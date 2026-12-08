# 208 — [361ª, lote F] Madeiras (espécies, árvores, peças, estudo) e objetos novos: prendedor, bandeja, forma, centrífuga, autoclave, cortina ao vento, motor trifásico com redução, eixo e hélice

## Pedido (verbatim, trechos)
"prendedor de roupas (funcional)"; "bandeja (metal inox/alumínio, madeira, plástico)"; "forma culinária"; "Madeiras: tipos ipê, maçaranduba,
jequitibá-rosa, garapa, angelim, cumaru, roxinho, freijó, peroba mica, cedro, itaúba, madeira nobre, compensado, MDF, MDP, pinus, carvalho,
nogueira, castanheiro-europeu, faia, oliveira, cerejeira, freixo [...] textura na biblioteca de materiais, objetos no catálogo, as árvores
como objetos, modo estudo (coleta, corte, história, reflorestamento, regiões como o Cedro do Líbano), prancha macho-fêmea, sarrafos, caibros,
ripas, terças"; "centrífuga (tipos/tamanhos)"; "autoclave (industrial/hospitalar, pequena a grande, interior, portas, funcionamento real)";
"cortina de pano leve que balança com o vento, otimizada"; "motor trifásico funcional com som real, caixa de engrenagens acoplável
(opaca/transparente mostrando as engrenagens), hélice e eixo, cada um objeto separado".

## Fontes consultadas
- CITES — notificações 2024 sobre a entrada em vigor da listagem de *Handroanthus*, *Tabebuia* e *Roseodendron* (ipês) no Apêndice II:
  https://cites.org/sites/default/files/notifications/E-Notif-2024-116.pdf · proposta CoP19 Prop. 44: https://cites.org/sites/default/files/documents/E-CoP19-Prop-44.pdf
- Ibama — Nota informativa sobre o ipê (out/2024): https://www.gov.br/ibama/pt-br/assuntos/biodiversidade/cites-e-comercio-exterior/arquivos/downloads/20241007_Ipe_SEI_Ibama_20615406_Nota_Informativa.pdf
- UNESCO — Ouadi Qadisha (Vale Santo) e a Floresta dos Cedros de Deus (Horsh Arz el-Rab), Patrimônio Mundial desde 1998: https://whc.unesco.org/en/list/850
- ABNT NBR 7203 (madeira serrada e beneficiada) e NBR 14807 (peças de madeira serrada — dimensões): https://www.normas.com.br/visualizar/abnt-nbr-nm/6475/abnt-nbr7203-madeira-serrada-e-beneficiada · https://www.normas.com.br/visualizar/abnt-nbr-nm/21855/abnt-nbr14807-pecas-de-madeira-serrada-dimensoes
- Tabela de vapor saturado (121 °C ≈ 2,05 bar abs; 134 °C ≈ 3,04 bar abs) — valores clássicos de termodinâmica, usados na curva pressão × temperatura.

## Decisões
- **Densidades e alturas** são médias aproximadas (a 12 % de umidade), arredondadas; o texto do estudo diz que variam com a procedência.
- **"Peroba-mica"** não tem um nome científico único na literatura consultada: o estudo trata como nome comercial regional do grupo das perobas
  (*Aspidosperma* spp.) e avisa.
- **Cedro**: entram os dois — o cedro brasileiro (*Cedrela fissilis*) e o Cedro-do-líbano (*Cedrus libani*), citado no pedido.
- **Madeira nobre** é tratada como categoria de mercado (mogno, jacarandá, imbuia), sem árvore própria; MDF, MDP e compensado são chapas
  (o estudo mostra a fabricação no lugar do desdobro).
- **Biblioteca de materiais**: ganhou `adicionar(lista, desenhos)` para outros módulos acrescentarem materiais sem duplicar ids. As 4 madeiras
  que já existiam (carvalho, nogueira, pinus, compensado) mantêm os ids antigos; as outras 20 entram como `bib:mad361-<id>`.
- **Macho-fêmea**: o perfil é extrudado com a lingueta (macho) num lado e o canal (fêmea) no outro, de 1/3 da espessura — encaixa numa
  peça igual ao lado; o lambri tem chanfro (junta em V).
- **Motor e acoplamento**: cada peça tem uma ponta de entrada e uma de saída no seu eixo x local (altura = fração fixa da altura da peça).
  A cada 0,4 s monta-se a cadeia a partir dos motores: entrada a ≤ 4 cm da saída do anterior, mesma altura (≤ 3 cm) e mesma direção.
  O botão "🔗 Acoplar" prefere saídas que já estão numa cadeia com motor e, se a peça não cabe acima do piso (hélice grande), sobe a cadeia
  (como uma base de motor).
- **Redução**: 2 estágios coaxiais de engrenagens retas (pinhão de 12 dentes; coroa = 12 × √i arredondado) — a relação real (1:3,06,
  1:5,06, 1:10,03) aparece no painel. A animação usa câmera lenta igual para a cadeia toda, para os dentes engrenarem visualmente.
- **Som**: sintetizado com WebAudio — zumbido magnético em 2 × a frequência de alimentação (120 Hz a 60 Hz), tom de passagem das pás
  da ventoinha (rps × 8), ruído filtrado do ar/rolamentos que sobe com a rotação; volume cai com a distância; no máximo 4 vozes (as mais
  perto). Não há gravações de áudio no projeto (offline, sem arquivos de som de terceiros).
- **Autoclave**: programas 134 °C/4 min, 121 °C/20 min, príon 134 °C/18 min, líquidos (sem vácuo, exaustão lenta) e Bowie-Dick; fases
  vácuo pulsado (3 ×), aquecimento, esterilização, exaustão, secagem a vácuo, arejamento; a temperatura no platô vem da curva do vapor
  saturado. Porta travada durante o ciclo (trava da parte móvel + mensagem própria no E).
- **Centrífuga**: rampa de aceleração/desaceleração por modelo, trava da tampa enquanto gira, não parte com a tampa aberta, caçambas
  basculantes no rotor swing-out.
- **Cortina**: malha 24 × 18, atualizada a ≤ 30 Hz, só a ≤ 25 m da câmera e dentro do frustum; cortinas idênticas dividem a geometria
  (protótipos do ObjDet), então o custo não cresce com cópias iguais.

## Limitações
- O som é sintetizado (não é gravação de um motor real).
- Árvores são estilizadas (troncos, galhos e copas por "nuvens" de folhas), sem folhas individuais.
- O mapa de regiões do estudo é esquemático (contornos grosseiros dos continentes e pontos de ocorrência), não um mapa de distribuição.
