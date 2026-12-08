# Pesquisa — dispositivos do sistema elétrico predial/residencial (out/2026)

Base usada nas rodadas 153–155 do app (`js/eletrica/el-dispositivos.js`). Fontes consultadas: catálogos e fichas técnicas de linhas de tomadas e interruptores do mercado brasileiro (Schneider Orion, Tramontina Liz/Lux², Pial Plus+, WEG Refinatto), ficha do conector WAGO 221 e as normas ABNT NBR 14136 (plugues e tomadas), NBR 5410 (instalações de baixa tensão) e NBR 5444 (símbolos gráficos de planta).

## Formatos e medidas

| Peça | Medida usada no app | Observação |
|---|---|---|
| Placa 4×2 (vertical) | 120 × 82,5 × 8 mm | até 3 módulos |
| Placa 4×4 | 120 × 127,5 mm | até 6 módulos (2 colunas × 3) |
| Módulo | 45 × 22,5 mm (deitado) | padrão modular das linhas atuais |
| Suporte (placa de fixação) | 113 × 71 mm | parafusos a 83,5 mm entre furos |
| Caixa de embutir 4×2 (PVC amarela) | interna ≈ 100 × 55 × 47 mm | furos de fixação a 83,5 mm |

## Tomada 2P+T (NBR 14136)

- Poço (rebaixo) hexagonal achatado ≈ 36,5 × 18 mm, com cerca de 10 mm de fundo.
- Furos de fase e neutro a 19 mm entre centros: Ø 4,5 mm (10 A) ou Ø 5,3 mm (20 A).
- Terra no meio, cerca de 3 mm acima da linha fase–neutro.
- A tomada de 20 A é vermelha (diferencia o pino mais grosso).
- Atrás ficam 3 bornes de parafuso (F, T, N), cada um com o condutor desencapado preso sob o parafuso.

## Interruptores

- Tecla basculante ≈ 44 × 21 mm, com curso de cerca de ±7°.
- **Simples:** 2 bornes, L (fase) e R (retorno).
- **Paralelo (three-way):** 3 bornes, C (comum), R1 e R2.
- **Intermediário (four-way):** 4 bornes, E1/E2 (entradas) e S1/S2 (saídas).
- **Pulsador (campainha/minuteria):** 2 bornes; a tecla volta sozinha por mola.

## Emendas e cores dos condutores

- **Emenda dentro da caixa:** conector de alavanca WAGO 221-413 (3 vias, 18,7 × 8,4 × 18,8 mm, alavancas laranja, desencapar 11 mm). Aceita fio rígido e flexível de 0,2 a 4 mm².
- **Cores (NBR 5410):** neutro azul-claro; terra verde ou verde-amarelo; fase preta (ou outra cor que não seja das anteriores); retorno branco. No app, o segundo retorno do paralelo é amarelo.

## Alturas (planta / NBR 5444)

| Ponto | Altura do centro |
|---|---|
| Tomada baixa | 0,30 m (padrão do app) |
| Tomada média (bancada) | 1,10–1,30 m |
| Tomada alta | 2,00 m |
| Interruptor | 1,20 m (faixa usual 1,10–1,30 m) |
| Quadro de distribuição | ≈ 1,50 m (centro) |

## Simbologia de planta (NBR 5444) usada no 2D

- **Tomada:** triângulo. Vazio = baixa, meio cheio = média, cheio = alta, com a potência (VA) e o número do circuito.
- **Interruptor:** círculo cheio com a letra do comando; 3W para o paralelo, 4W para o intermediário.
- **Ponto de luz:** círculo dividido, com a potência, o circuito e o comando.
- **Quadro de distribuição:** retângulo meio cheio.
- **TUE (tomada de uso específico):** triângulo cheio com a potência.
- **Onde escolher:** Configurações 2D › Simbologia elétrica, com as opções Ícone + símbolo (padrão), Só símbolo e Só ícone.

## Como isso aparece no app

- **Vista normal:** placa, módulos com o poço e os furos reais e a tecla animada.
- **Vista "por dentro":** botão "Ver por dentro" ou `abrir()` no script. Mostra a placa puxada, o suporte, a caixa 4×2, os bornes de latão com parafuso, os condutores nas cores da norma, um WAGO por condutor e o eletroduto chegando na caixa.
- **Duplo clique por script:** em Ver em 3D › Modo Navegação, o interruptor liga e desliga e a tomada liga o aparelho genérico. O quadro abre e fecha a porta.
- **Funções do script:** ligar, desligar, comandar(lâmpada), circuito() etc.
