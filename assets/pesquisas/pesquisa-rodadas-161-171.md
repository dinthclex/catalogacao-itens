# Pesquisa — rodadas 161ª a 171ª (05/10/2026)

Base técnica e de mercado usada para implementar os prompts 9 a 17 (CFTV, cancela, as 5 verticais do prompt 11, tempo/clima, bandeira/etiquetas, rede de proteção e insetos). Valores de preço são **referências editáveis** no app (o mercado muda); onde a fonte não confirmou um número, está marcado como estimativa.

---

## 1. Tempo, sol e clima (rodada 161)

**Posição do Sol — equações da NOAA (Global Monitoring Laboratory):**
- Ano fracionário: γ = 2π/365 · (dia_do_ano − 1 + (hora − 12)/24)
- Equação do tempo (min): eqtime = 229,18·(0,000075 + 0,001868 cos γ − 0,032077 sen γ − 0,014615 cos 2γ − 0,040849 sen 2γ)
- Declinação (rad): decl = 0,006918 − 0,399912 cos γ + 0,070257 sen γ − 0,006758 cos 2γ + 0,000907 sen 2γ − 0,002697 cos 3γ + 0,00148 sen 3γ
- Deslocamento: time_offset = eqtime + 4·longitude − 60·fuso; tempo solar verdadeiro tst = h·60 + min + s/60 + time_offset
- Ângulo horário: ha = tst/4 − 180 (graus); zênite: cos z = sen(lat)·sen(decl) + cos(lat)·cos(decl)·cos(ha)
- Azimute: cos(180° − θ) = −[sen(lat)·cos z − sen(decl)] / [cos(lat)·sen z]
- Padrão do app: São Paulo (lat −23,55°, long −46,63°, fuso −3).

**Temperaturas de referência (INMET, Mirante de Santana, normal climatológica):** janeiro máx. 28,6 °C / mín. 19,4 °C (chuva 292,1 mm). O app usa curva diária senoidal entre a mínima (~6h) e a máxima (~15h), com a estação variando pelo dia do ano (inverno ≈ 12–23 °C).

**Three.js (documentação oficial):**
- `FogExp2(cor, densidade)` — neblina exponencial ao quadrado (densidade padrão 0,00025): visibilidade boa perto e cai rápido longe.
- `InstancedMesh(geom, mat, count)` — várias instâncias numa única chamada de desenho; depois de `setMatrixAt` é obrigatório `instanceMatrix.needsUpdate = true`; `dispose()` libera a GPU.
- Céu: a classe `Sky` (modelo de Preetham) é um addon que não está no `three.global.js` do app; o prompt aceita "ShaderMaterial de gradiente customizado" — foi o caminho usado (sem textura, cor calculada no fragment shader pela direção do Sol).

Fontes: [NOAA — Solar Calculation Details](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) · [INMET — balanço jan/2024 São Paulo](https://portal.inmet.gov.br/noticias/balan%C3%A7o-s%C3%A3o-paulo-sp-teve-chuva-dentro-da-normalidade-e-temperaturas-acima-da-m%C3%A9dia-em-janeiro-2024) · [three.js FogExp2](https://threejs.org/docs/pages/FogExp2.html) · [three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) · [three.js Sky](https://threejs.org/docs/pages/SkyMesh.html)

---

## 2. Bandeira e etiquetas (rodada 162)

**Bandeira Nacional (Lei 5.700/1971):** largura dividida em 14 módulos (M) e comprimento de 20 M (proporção 0,7). Tamanhos oficiais em "panos" de 45 cm de largura (tipos 1 a 7). Losango a 1,7 M da borda, círculo de raio 3,5 M, faixa branca de 0,5 M. À noite a bandeira deve estar iluminada (art. 15 §3). O app usa a proporção 14×20 e tamanhos de 1 a 7 panos (desenho genérico da bandeira por padrão; cores/estampa configuráveis).

**Etiqueta patrimonial (termo de referência TRF2):** 45–50 × 18–20 mm, alumínio anodizado ou poliéster, adesivo 3M, código de barras + numeração sequencial de 10 dígitos. O app gera a etiqueta em canvas com um codificador Code 128 próprio (o leitor de código de barras que o app já tem, QuaggaJS, é usado nos testes para confirmar que a etiqueta é legível) e a projeta na superfície.

**Three.js:** `DecalGeometry(mesh, posição, orientação, tamanho)` recorta os triângulos da malha dentro de uma caixa projetora; material recomendado com `polygonOffset`, `depthWrite:false`, `transparent:true`. Como o addon não está no `three.global.js`, o app tem um recorte próprio (mesma ideia: caixa projetora → recorte de triângulos por planos → UV pela projeção). `CSS2DRenderer` = rótulos HTML presos a pontos 3D; o app já projeta fichas HTML sobre o 3D e usa o mesmo método.

Fontes: [Lei 5.700/1971 — Planalto](https://planalto.gov.br/ccivil_03/LEIS/L5700.htm) · [TRF2 — especificação da etiqueta patrimonial](https://trf2.jus.br/system/files/2026/08/modelo_e_especificacao_da_etiqueta_patrimonial.pdf) · [three.js DecalGeometry](https://threejs.org/docs/pages/DecalGeometry.html)

---

## 3. Insetos e luz (rodada 163)

Universidade de Bristol (18 locais, > 4.000 insetos): lâmpadas de filamento (incandescentes) atraíram ~80 % dos mosquitos/maruins capturados, fluorescentes ~15 % e LED 2–3 %; LED atrai cerca de 4× menos que a incandescente (hipótese: calor do filamento e emissão UV). O pedido do prompt (LED = −75 %) está de acordo com essa ordem de grandeza. Insetos noturnos são mais ativos em noites quentes e sem chuva.

Fonte: [R&D World — Study: LED light best for fewer insects](https://www.rdworldonline.com/study-led-light-best-for-fewer-insects/)

---

## 4. Rede de proteção (rodada 164)

- **NBR 16046 (partes 1–3):** requisitos de redes de proteção para edificações; testes de resistência à carga, UV, tenacidade, alongamento e tração. Fabricadas em polietileno com estabilizantes anti-UV; resistem a cerca de 500 kg/m².
- **Validade:** garantia mínima de 3 anos; vida útil recomendada de 5 anos (troca depois disso).
- **Ganchos:** a orientação da NBR 16046-3 citada pelo setor é de 35–40 cm entre ganchos, em inox ou galvanizado. O prompt pede 30 cm (mais conservador) — o app usa 30 cm como padrão e deixa o espaçamento ajustável (30–40 cm).
- **Malhas:** 5×5 cm (padrão em janelas e sacadas) e 3×3 cm (crianças pequenas e gatos).
- **Material:** o náilon (poliamida) absorve umidade e perde resistência com UV; o polietileno é o material das redes certificadas. Coerente com o prompt: poliamida envelhece mais rápido exposta à chuva.
- **Preço (2026):** janela de ~2 m² R$ 160–320 instalada; sacada R$ 80–180/m². O app usa R$ 50/m² só do material (faixa do prompt R$ 40–60) + ganchos e corda separados.

Fontes: [Jornal dos Condomínios — Janelas seguras (NBR 16046-3)](https://condominiosc.com.br/jornal-dos-condominios/seguranca/2684-janelas-seguras) · [Monitor do Mercado — custo em 2026](https://monitordomercado.com.br/economia-2/417127-quanto-custa-colocar-rede-de-protecao-em-5-janelas-e-uma-varanda-em-2026) · [ABNT/Target — NBR 16046](https://www.normas.com.br/visualizar/artigo-tecnico/1481/nbr-16046-os-requisitos-para-as-redes-de-protecao-para-edificacoes)

---

## 5. CFTV, alarme e controle de acesso (rodada 165)

| Equipamento | Dados de fabricante |
|---|---|
| Câmera IP bullet Intelbras VIPC 1230 B G2 | 2 MP 1080p, lente 2,8 mm, **FOV horizontal 99°**, IR 30 m, **12 Vcc ou PoE 802.3af**, **2,8 W (12 V) / 4,0 W (PoE)**, IP67, H.265, 30 fps, 199×80×76 mm |
| Câmera IP dome VIPC 1230 D G2 | mesmos dados, 103×110 mm |
| PTZ Hikvision DS-2DE4425IW-DE | 4 MP, **zoom óptico 25×** (4,8–120 mm), pan 360°, tilt de 105° de amplitude, **18 W máx.** |
| Câmera LPR Intelbras VIP 7208 LPR G2 | FOV 101°→36°, **10.000 placas cadastradas** (lista branca/negra), **1 saída de alarme para cancela**, < 12 W, PoE |
| Catraca pedestal Henry Lumen | 1076 × 232 × 719 mm, fonte 90–265 Vca, **8,7 W médio**, biometria óptica (até 40.960 digitais), RFID 13,56 MHz/125 kHz, código de barras, facial; TCP/IP 10/100 |
| Torniquete Intelbras série 5000 | **na falta de energia, configurável: bloqueada ou liberada**; giro 0,2 s; 30 W |
| Fechadura eletroímã Intelbras FE 20150 | 150 kgf, 12 Vcc, 400 mA (4,8 W), 145×47×28 mm; **fail-safe: sem energia a porta destrava** (exige fonte com bateria) |
| Sensor IVP Intelbras IVP 5001 Pet | **12 m, 90°**, instalação a 1,8–2,2 m, 9–16 Vcc, 11 mA, estabilização até 2 min, imune a pets até 20 kg |
| Central de alarme Intelbras AMT 2018 E | até 24 zonas, saída de sirene 12 Vcc (1 A com bateria 7 Ah), Ethernet com 2 destinos |

Conclusões para a implementação:
- **Fail-safe × fail-secure:** eletroímã é fail-safe por natureza (rota de fuga). Catraca é configurável; o prompt pede "falha fechada" e esse é o padrão do app, com opção "liberar na falta de energia".
- **Câmeras PoE** recebem energia do switch: se o switch (ou o disjuntor dele) cair, a câmera apaga. Câmeras 12 V dependem da tomada/circuito.
- Estados da central: DESARMADO, ARMADO e DISPARADO. Disparo = sirene + LEDs, mais notificação na central.
- **Three.js — render target:** `WebGLRenderTarget(w,h)` → `renderer.setRenderTarget(rt)` → `render(cena, câmera)` → `setRenderTarget(null)` → `rt.texture` vira `map` do material da tela. Desligar o buffer de stencil economiza memória e `dispose()` libera.

Fontes: [Intelbras VIPC 1230 B/D G2 — datasheet](https://backend.intelbras.com/sites/default/files/2026-02/Datasheet%20UNIFICADO%20-%20VIPC%201230%20BD%20G2%20v7.pdf) · [Hikvision DS-2DE4425IW-DE — JVSG](https://www.jvsg.com/cameras/hikvision/DS-2DE4425IW-DE/) · [Intelbras VIP 7208 LPR — datasheet](https://backend.intelbras.com/sites/default/files/2022-03/datasheet_vip_7208_lpr_2.pdf) · [Henry Lumen — prospecto](https://henry.com.br/wp-content/uploads/2025/05/Henry-Catraca-Lumem-Prospecto.pdf) · [Intelbras torniquete série 5000](https://backend.intelbras.com/sites/default/files/2022-07/Datasheet%20CAT%205000.pdf) · [Intelbras FE 20150 — guia](https://backend.intelbras.com/sites/default/files/2026-01/Guia_FE%2020150_portugues_01-25_site.pdf) · [Intelbras IVP 5001 Pet — manual](https://backend.intelbras.com/sites/default/files/2024-09/Manual_IVP_5001_Pet-02-24_site.pdf) · [Intelbras AMT 2018 E — datasheet](https://backend.intelbras.com/sites/default/files/2023-08/Datasheet-AMT-2018-E_01-23.pdf) · [three.js — Render Targets](https://threejs.org/manual/en/rendertargets.html)

---

## 6. Cancela, laço indutivo e LPR (rodada 166)

- **Cancela Intelbras AF 3000:** **abertura/fechamento ajustável de 3 a 6 s**, braço telescópico de 2–4 m ou articulado de 3 m, 110/220 Vca → 24 V, **motor brushless de 150 W**, anticolisão e protetor de surto.
- O prompt pede 1,5–3 s. Cancelas rápidas de braço curto (≈ 3 m) chegam a 1,5–2 s; braços de 4–6 m levam 3–6 s. No app, o tempo cresce com o comprimento do braço: 1,5 s (3 m) → 6 s (6 m), ajustável.
- **Laço indutivo:** espira de cabo sob o piso, alimentada por um detector em alta frequência. A massa metálica do veículo reduz a indutância e muda a frequência, e o detector fecha um contato de "presença". Dois laços são usados: um **antes** da cancela (chegada e LPR) e um **sob o braço** (segurança/anti-esmagamento: enquanto ocupado, o braço não fecha).
- Na falta de energia, cancelas com motor DC costumam ter destravamento manual (chave) para levantar o braço à mão. No app: "modo de liberação manual".
- **LPR:** câmera com lista branca/negra (10.000 placas) e saída de relé para a cancela (VIP 7208 LPR). Placa Mercosul: 3 letras, 1 número, 1 letra e 2 números (ex.: ABC1D23).

Fontes: [Intelbras AF 3000 — datasheet](https://backend.intelbras.com/sites/default/files/2025-02/Datasheet%20Cancela%20AF%203000_0.pdf) · [Intelbras VIP 7208 LPR](https://backend.intelbras.com/sites/default/files/2022-03/datasheet_vip_7208_lpr_2.pdf) · [Patente US7324014 — detector de laço indutivo](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7324014)

---

## 7. Climatização — HVAC (rodada 167)

- **Chiller Carrier AquaSnap 30RB** (condensação a ar): **210 a 1.055 kW (60–300 TR)**, R-410A, compressores scroll, **EER até 10,3 (Btu/Wh) ≈ 3,0 W/W**, IPLV até 13,4. Carga trifásica de motores (FP ≈ 0,85).
- **Água gelada:** padrão 7 °C de ida / 12 °C de retorno nos fan coils. Torre de resfriamento (chillers a água): água de condensação ≈ 29,5 °C de ida / 35 °C de retorno.
- **Carga térmica interna (ASHRAE Fundamentals; NBR 16401 usa o mesmo método CLTD/CLF):** pessoa em escritório 75 W sensível + 65 W latente (140 W); iluminação de escritório 10–15 W/m²; equipamentos de escritório 15–25 W/m² (PCs ≈ 100–150 W cada, já que quase toda a potência elétrica vira calor).
- Fórmulas usadas: qp = N·SHG·CLF (pessoas); qap = P·EF·CLF (equipamentos). No app, um modelo de 1 nó por cômodo: C·dT/dt = Q_internos + UA·(T_ext − T) − Q_fancoil, com C = capacidade térmica do ar + massa (≈ 50 kJ/K por m² de piso).

Fontes: [Carrier 30RB](https://www.carrier.com/commercial/en/sa/products/commercial/chillers/30rb) · [H2X — Internal Heat Gain (ASHRAE)](https://www.h2xengineering.com/blogs/internal-heat-gain/) · [UNIPAM — cálculo de carga térmica pela NBR 16401](https://anais.unipam.edu.br/index.php/cenar/article/download/2956/278/10422)

---

## 8. Alta disponibilidade e fator de potência (rodada 168)

- **UPS APC Smart-UPS SRT 3000 VA rack 2U:** **2.700 W / 3.000 VA**, dupla conversão on-line (transferência zero), autonomia **≈ 4 min em carga total e ≈ 37 min a 500 W**, baterias hot-swap, recarga em até 2,5 h.
- No app, a autonomia segue a lei de Peukert simplificada t ≈ t_cheia · (P_nom / P)^1,2, calibrada nos dois pontos acima.
- **Fator de potência:** ANEEL REN 1000/2021, art. 302: **fator de potência de referência mínimo 0,92** (indutivo ou capacitivo) para o Grupo A. Abaixo disso há cobrança de energia/demanda reativa excedente (art. 304).
- **Banco de capacitores:** Q_c = P · (tan φ₁ − tan φ₂). Exemplo: corrigir de 0,80 para 0,95 → Q = P·(0,750 − 0,329) = 0,421·P kvar. Controladores automáticos ligam estágios conforme a necessidade.

Fontes: [B&H — APC SRT3000 specs](https://www.bhphotovideo.com/c/product/1493833-REG/apc_srt3000rmxlw_iec_smart_ups_srt_3000va_rm.html/specs) · [O Setor Elétrico — Resolução 1000 da ANEEL](https://www.osetoreletrico.com.br/?p=42765) · [VIOX — dimensionamento de banco de capacitores](https://viox.com/pt/power-factor-correction-capacitor-bank-sizing/)

---

## 9. DNS, NAS e firewall (rodada 169)

- **DNS local (dnsmasq):** nomes mapeados por `address=/nome/IP` ou arquivo hosts (`IP nome apelidos`); os clientes usam o servidor como resolvedor (`nslookup`, `dig @servidor nome`).
- **NAS/SMB:** Windows `net use Z: \\servidor\compartilhamento`; Linux `mount -t cifs //servidor/compartilhamento /mnt/ponto`.
- **Firewall (Palo Alto, política de segurança):** regras avaliadas de cima para baixo e **a primeira que casa vale** (as específicas vêm antes). As regras padrão no fim permitem tráfego **dentro** da zona e bloqueiam **entre zonas**. No app as zonas são os cômodos/áreas, e as regras são "Bloquear/Permitir de Área A para Área B".

Fontes: [dnsmasq — guia de servidor DNS local](https://oneuptime.com/blog/post/2026-01-15-setup-dnsmasq-local-dns-ubuntu/markdown) · [Mapear unidade SMB no Windows](https://www.simplified.guide/_export/xhtml/smb-cifs/windows-map-network-drive) · [Palo Alto — Security Policy Overview](https://docs.paloaltonetworks.com/ngfw/help/11-2/policies/policies-security/security-policy-overview)

---

## 10. Orçamento e conta de luz (rodada 170)

- **Horário de ponta:** 3 horas consecutivas em dias úteis definidas pela distribuidora, em geral **18h–21h**, sem sábados, domingos e feriados. Na modalidade verde, a energia de ponta chega a ~3× a de fora de ponta.
- **Enel SP (REH 2025, vigência 04/07/2025 a 03/07/2026):** A4 verde, TE de ponta R$ 837,07/MWh × fora de ponta R$ 125,05/MWh. O app usa uma tarifa total editável: **R$ 0,55/kWh fora de ponta e R$ 1,65/kWh na ponta (3×)**.
- **Preços de referência de materiais (varejo, out/2026, editáveis):** cabo Cat6 Furukawa, caixa de 305 m ≈ R$ 1.150–1.555 (≈ R$ 4,50/m). As demais linhas do catálogo de preços do app (eletrodutos, eletrocalhas, disjuntores, tomadas, switches etc.) são estimativas de varejo, revisáveis na tela do orçamento.

Fontes: [Esfera Energia — horário de ponta e fora de ponta](https://blog.esferaenergia.com.br/blog/horario-ponta-e-fora-ponta?amp=1) · [Enel SP — reajuste 2025](https://static.poder360.com.br/2025/07/reajuste-2025-enelSP.pdf) · [KaBuM — cabo Cat6 Furukawa 305 m](https://www.kabum.com.br/produto/92088/cabo-de-rede-cat-6-furukawa-305-metros-azul-62154)

---

## 11. Chamados técnicos (rodada 171)

Os cenários de falha reproduzem limites reais já pesquisados: canal de cobre acima de 100 m (90 m permanente + 10 m de cordões, TIA-568) = perda de pacotes e queda do link acima de ~110 m; disjuntor desarmando por sobrecarga (NBR 5410, já no motor elétrico); desequilíbrio de fases > 20 %; atolamento de papel (motor de impressoras). Não foi preciso nada além das pesquisas anteriores.
