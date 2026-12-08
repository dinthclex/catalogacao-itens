# 200 · [360ª, lote E] Máquina de lavar (o porquê do E e da animação), adaptadores, PABX e telefones IP

## Máquina de lavar
- **Animação "parada"**: a simulação andava em tempo real (1 min do ciclo = 1 min) e o ciclo começa ENCHENDO (≈ 4 min só subindo a água, sem
  o agitador). Agora o padrão é 60× (lembrado nas configurações).
- **O E não fazia nada** (o arquivo de passos: 11 vezes "eletro: iniciar a lavagem (Normal)"): a ação procurava o grupo 3D da máquina só
  entre os filhos DIRETOS da cena e pela mesma referência do objeto. Em mapas grandes os objetos ficam dentro de grupos (setores/lotes) e o
  objeto da tela pode ser outra cópia do mesmo id — não achava, e o "executar" saía sem fazer nada (só aparecia o nome da ação). Agora a
  busca desce a árvore e compara pelo id; se o grupo for refeito, o estado da lavagem continua.
- **A "roda" perto da tampa** (carga superior 13 kg): é o aro de plástico da boca do cesto; estava 2 cm acima do tampo e a tampa fechada o
  atravessava — ficou rente.
- **Peças internas** (carga superior): tanque (cuba fixa), cesto inox, agitador, motor de indução com polia e correia até a polia do cesto,
  bomba de drenagem, mangueiras de entrada e saída, placa de controle atrás do painel e varões de suspensão. **Frontal**: tambor, motor
  embaixo, polia grande e correia atrás, amortecedores, contrapeso de concreto em cima e a placa atrás do painel.

## Adaptadores (formatos e medidas de mercado)
- **Informática**: placa de rede USB (USB 3.0/USB-C → RJ-45 Gigabit), hub USB-C (2 × USB-A, HDMI 4K, RJ-45, PD), USB-C → HDMI (DP Alt
  Mode), conversor HDMI → VGA (ativo, com áudio P2), DisplayPort → HDMI, OTG. No app eles têm as portas do simulador de cabos; o
  USB → RJ-45 e o hub ligam o PC à rede no grafo (como uma placa de rede).
- **Elétrica (NBR 14136)**: adaptador T (benjamim — atenção à corrente total), do padrão antigo (pinos chatos) para o novo, de viagem
  universal, de 10 A (pino 4 mm) para tomada de 20 A (pino 4,8 mm). No app repassam a energia como as réguas.
- **Hidráulica (PVC soldável água fria e roscável)**: luva de redução 32 × 25, bucha de redução 25 × 20, adaptador soldável curto com bolsa e
  rosca 25 mm × 3/4", joelho 90°, tê, niple 3/4", engate rápido de torneira → mangueira 1/2", transição PVC → cobre. O painel mostra entrada,
  saída e se está encaixado em outra peça de mesma bitola.

## PABX e telefones IP
- **PABX**: troncos (linhas externas) × ramais; capacidade aumenta com **placas de ramais**. Ramal disca ramal com 3 dígitos. **IP-PBX**:
  servidor SIP (ramais IP; PoE nos telefones).
- **Telefone IP**: contas SIP, codecs G.711 (64 kbit/s), G.722 (HD) e Opus; DHCP ou IP fixo; o fone encaixa num berço (sulco) com o gancho.
- **DTMF** (tons de teclado): cada tecla soma uma frequência da linha (697, 770, 852, 941 Hz) e uma da coluna (1209, 1336, 1477 Hz).

## Fontes
- DTMF (frequências): https://en.wikipedia.com/wiki/DTMF · https://www.zytrax.com/tech/telephony/dtmf_tones.htm
- Intelbras — manual de operações com ramais: https://backend.intelbras.com/sites/default/files/download/manuais/manual-unniti-2000-3000/pt-BR/manualOpeRamal_pt-BR.html
- Placa de 16 ramais para central (exemplo de expansão): https://www.kabum.com.br/produto/619168/placa-de-16-ramais-digitais-para-central-impacta-94-140-e-220-intelbras
- Telefone IP PoE (exemplo de especificação): https://backend.intelbras.com/sites/default/files/2020-05/Datasheet_TIP_425_01-20.pdf
- Adaptador soldável curto com bolsa e rosca 25 mm × 3/4": https://www.telhanorte.com.br/adaptador-soldavel-curto-com-bolsa-e-rosca-25mmx-34-tigre-23361/p
- Luva de redução soldável 32 × 25: https://www.telhanorte.com.br/luva-de-reducao-soldavel-32x25mm-tigre-22225/p
- Wavin — ficha técnica soldável água fria: https://blog.wavin.com/hubfs/FTC000066%20-%20FT%20Sold%C3%A1vel%20Agua%20Fria%20PL.pdf
