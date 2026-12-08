# Pesquisa 75 — 262ª rodada (20/10/2026)

Esta rodada cobre:
- as máquinas de abertura frontal com tambor de verdade (lavanderia e eletrodomésticos);
- o rack da lavanderia e da lan house com os objetos de rede do app;
- o transformador de poste.

## 1. Tambor de verdade (`js/objetos/tambor-frontal.js`, `TamborFrontal`)

### Causa do z-fighting nas "tampas"
- O corpo da lavadora e da secadora frontais era uma caixa maciça.
- Na frente havia um disco preto encostado na face da caixa, no mesmo plano, com o vidro da porta por cima.
- Duas faces no mesmo plano disputam o buffer de profundidade e "piscam". Por isso o tambor, que ficava dentro da caixa, nunca aparecia.

### Correção: gabinete oco
- **Painel frontal:** extrusão de 15 mm com furo redondo (`ExtrudeGeometry` com `holes`). As bordas do furo também são faces.
- **Interior:** fole de borracha e cuba escura vista por dentro (`BackSide`).
- **Porta:** aro e vidro convexo, uma calota esférica que entra no fole, como nas máquinas reais.
- **Separação das camadas:** nenhuma superfície fica no mesmo plano de outra; o painel de comandos fica ≥ 4 mm à frente do painel frontal.

### Medidas
- **Lavadora industrial 11 kg** ([IPSO IY105](https://hosteleria10.com/recursos/pdfs/ipso-ficha-lavadora-industrial-iy105-aries.pdf)):

| Item | Valor |
|---|---|
| Tambor | Ø 620 × 350 mm, 105 L |
| Boca | Ø 410 mm |
| Lavagem | 49 rpm |
| Centrifugação | 1075 rpm (400 G) |
| Máquina | 795 × 795 × 1245 mm |

- **Doméstica:** tambor de ≈ Ø 480–500 mm.

### Tambor
- Inox perfurado com 3 aletas (levantadores), fundo estampado e aro. Gira com a velocidade da fase.
- Lavanderia: alternando na lavagem e rápido na centrifugação.
- Doméstica: pelo programa.
- Secadora: contínuo, com brilho morno.

### Roupas
- **Lavagem e secagem ("tumbling"):** as peças sobem presas às aletas até ~80–100° e caem.
- **Centrifugação:** grudam na parede e giram junto.

### Água
- **Forma:** segmento circular extrudado no fundo do tambor deitado, com a altura certa. A geometria é trocada por faixas de 2,5 %.
- **Superfície:** espuma na lavagem; a água balança e é arrastada no sentido do giro.
- **Nível na lavanderia (fração do diâmetro):**

| Fase | Nível |
|---|---|
| ENCHER | sobe até 0,30 |
| LAVAR | 0,30 |
| ENXÁGUE | 0,27, drena no fim |
| CENTRIFUGAR | 0 |

- **Nível na doméstica:** vem do nível do programa.

### Porta da lavanderia
Abre sozinha quando a máquina está livre ou concluída e fecha no ciclo.

### Teste
O tambor girando, a água com espuma e as roupas aparecem pelo vidro, tanto na lavadora frontal doméstica quanto na industrial. Não há mais disco coplanar.

## 2. Rack com os objetos de rede do app (`js/objetos/kit-rede-real.js`, `KitRedeReal`)
- **Objetos criados:** o edifício cria e mantém objetos companheiros no mapa:
  - `rack` 19" 12U de parede, a 1,0 m do piso;
  - `patchpanel24` Cat6, na U2;
  - `switch24`, na U4, com hostname;
  - `nobreak_1u`, na U11.
  - O encaixe nas Us usa `RedeEquip.instalarNoRack`.
- **Cabos:** patch cords em `map.cabos`, do patch panel para o switch (6 na lavanderia, 16 na lan house).
- **Vínculo:**
  - `kitDono` e `kitPapel` ligam cada objeto ao edifício;
  - mover ou girar o edifício leva o rack junto;
  - apagar o edifício apaga os companheiros;
  - cópias duplicadas são limpas.
- **Rede do edifício:** com o switch real desligado (`rede.ligado = false` ou `ligado = false`), `Kit.redeAndar` devolve "switch desligado". Telas, totem e TV mostram SEM REDE.
- **Teste:** os 4 objetos e os cabos foram criados no 2D e apareceram no 3D, com LEDs, portas e cabos. Desligar o switch derrubou a rede da loja.

## 3. Transformador de poste (`js/objetos/od-transformador-poste.js`, `TransformadorPoste`)

### Medidas (Romagnole, classe 15 kV)
Fonte: [tabela de transformadores de distribuição](https://www.romagnole.com.br/wp-content/uploads/2025/08/11fe53c755b87f90623cd47e1369aa6a.pdf).

| Modelo | Altura | Massa |
|---|---|---|
| Monofásico 15 kVA | 970 mm | 140 kg |
| Monofásico 25 kVA | 970 mm | 200 kg |
| Trifásico 45 kVA | 920 mm | 320 kg |
| Trifásico 75 kVA | 1150 mm | 440 kg |
| Trifásico 112,5 kVA | 1190 mm | 560 kg |

- Radiadores aparecem a partir de 75 kVA.
- O catálogo cita buchas de AT e BT, comutador de derivações, suporte para poste e alças de içamento.

### Estrutura modelada
- **Poste:** concreto duplo T de 11 m.
- **Média tensão:** cruzeta a 10,35 m com 3 isoladores de pino.
- **Proteção:** cruzeta a 9,2 m com 3 chaves fusíveis (porta-fusível com elo) e 3 para-raios.
- **Transformador:** suporte com 2 cintas, tanque a 6,75 m, buchas H1–H3 na tampa e X0–X3 na frente, placa de identificação.
- **Baixa tensão:** armação secundária com 4 roldanas.
- **Aterramento:** descida de cobre e eletroduto.
- **Modo "só o transformador":** encaixa no poste mais perto, a até 3 m (objeto Poste ou postes da rede da cidade). O tanque fica ~2,4 m abaixo do topo.

### Elo fusível
- **Tipos:** H (0,5–5 A) e K/T (6–200 A) ([Celesc E-313.0015](https://celesc.com.br/arquivos/normas-tecnicas/especificacao-tecnica/e3130015.pdf)).
- **Escolha:** pela corrente nominal do primário × 1,4. Exemplo: 45 kVA trifásico → 1,88 A → 3H; 75 kVA → 3,14 A → 5H.
- **Curva simplificada:**

| Carregamento | Tempo até queimar |
|---|---|
| ≥ 3× | ~2 s |
| ≥ 2× | ~20 s |
| ≥ 1,5× | ~2 min |

### Térmica
Modelo da IEC 60076-7 / IEEE C57.91 ([resumo das equações](https://e-space.mmu.ac.uk/626748/1/GTD-2020-0155%20R1.pdf)):
- **Topo do óleo:** Δθóleo,∞ = 55 K × ((1 + R·K²)/(1 + R))^n, com R = 5 e n = 0,8, constante de tempo τ = 180 min (ONAN, ~200 min).
- **Ponto quente:** topo do óleo + 25 K × K^1,6, com τ do enrolamento de 7 min.
- **Relógio:** acelerado, 60× por padrão. Passos de no máximo 5 s simulados, para o elo agir antes do ponto quente subir.
- **Queima do transformador:** ponto quente acima de 150 °C por 30 min. Isso só acontece com sobrecarga longa abaixo da curva do elo (~1,4×).

### Funcionamento na rede
- **Gancho:** em `GlobalPowerGridEngine.servido`, um ponto dentro do raio de algum transformador só tem energia se um deles estiver bom: chaves fechadas, elo inteiro, não queimado e com média tensão chegando.
- **Fora de todos os raios:** a regra antiga (subestação) continua valendo.
- **Carga:** soma da demanda dos consumidores do raio (o transformador mais perto atende), usando `GPE.demandaW`, exportado nesta rodada. Entram também 150 W por poste à noite e a carga extra de teste.

### Teste
- 75 kVA com 140–230 kW: o elo queimou, os cartuchos caíram, a lavanderia do raio ficou sem energia (`Kit.energia` falso) e as telas apagaram.
- Fechar as chaves trocou o elo e religou tudo.
