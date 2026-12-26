# 248 — Bancada de eletrônica: relés, terminais, barras de pinos e simulação de milhares de relés (368ª rodada, lote 5)

## Relés (dados de catálogo usados no simulador)
| Modelo | Bobina | Resistência | Corrente | Contatos | Operação / soltura |
|---|---|---|---|---|---|
| SRD-05VDC-SL-C (Songle) | 5 V | 70 Ω | ~71 mA | SPDT 10 A | ≤ 10 ms / ≤ 5 ms |
| SRD-12VDC-SL-C | 12 V | 400 Ω | 30 mA | SPDT 10 A | ≤ 10 ms / ≤ 5 ms |
| SRD-24VDC-SL-C | 24 V | 1600 Ω | 15 mA | SPDT 10 A | ≤ 10 ms / ≤ 5 ms |
| Relé de sinal DPDT (HK19F, 5 V) | 5 V | 125 Ω | 40 mA | 2 × SPDT 1 A | ~6 ms / ~3 ms |
| Automotivo ISO (85/86 bobina, 30 comum, 87 NA, 87a NF) | 12 V | ~85 Ω | ~140 mA | SPDT 30–40 A | ~7 ms / ~3 ms |
| Estado sólido SSR-25DA | 3–32 V ⎓ | entrada com limitador (~7 mA) | — | saída CA 25 A (triac) | ~1 ms / ~10 ms (meio ciclo) |
- Tensão de operação ("must operate") ≤ 75 % da nominal e de soltura ("must release") ≥ 10 % — no simulador: liga com ≥ 75 %, solta abaixo de 30 % (histerese).
- Diodo de roda-livre (1N4007) em antiparalelo com a bobina: no exemplo, cada relé tem o seu.

## Terminais e conectores (os mais usados em bancada e painel)
- **Borne de parafuso para PCI (KF301, passo 5,08 mm)** e **borne de mola push-in (passo 5,0 mm)**.
- **Conector de alavanca (tipo 221)**: emenda sem ferramenta, 2–5 polos.
- **Pré-isolados para crimpar**: olhal (anel), forquilha/garfo, pino, faston 6,3 mm (fêmea), com a cor pela bitola (vermelho 0,5–1,5 mm², azul 1,5–2,5 mm², amarelo 4–6 mm²).
- **Ponteira tubular (ilhós)**: para fio flexível em borne de parafuso ou mola.
- **Borne banana 4 mm** e **garra jacaré**: instrumentos e fontes de bancada.
- **Dupont (2,54 mm)**: carcaça + terminal crimpado, usado nos jumpers macho/fêmea.
- **Barras de pinos (passo 2,54 mm)**: macho reta/90°, fêmea reta/90°, macho-macho de pino longo e macho-fêmea empilhável (o "shield" do Arduino). A fêmea encaixa na macho e liga pino a pino.

## Como simular milhares de relés sem travar
- Simulação **por eventos**: só reavalia quando algo muda (botão, fonte, um relé que terminou o tempo de operação). Sem eventos pendentes, nada roda.
- Modo **lógico** (padrão): redes por union-find (fios, contatos fechados, botões apertados, encaixes) e propagação de "+" e "−" por resistores e diodos — O(n) por avaliação. Medido: cadeia de 2000 relés em cascata, ~0,4–0,7 ms por avaliação.
- Modo **elétrico**: análise nodal modificada (como o SPICE) com eliminação de Gauss, diodos/LEDs por conjunto ativo (Vf + Rs), fontes em equivalente de Norton; fica limitado a ~400 nós (acima, volta à lógica e avisa).
- **3D**: geometria estática juntada por material; LEDs numa única InstancedMesh (só a cor por instância muda quando o estado muda).
- **Som**: um clique sintetizado por quadro (no máximo a cada 25 ms), volume pelo logaritmo do número de relés que bateram e até 3 vozes — milhares de relés não viram milhares de sons.
