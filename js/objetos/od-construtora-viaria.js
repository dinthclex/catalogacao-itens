/* =====================================================================================================================
 * js/objetos/od-construtora-viaria.js — [247ª rodada, 15/10/2026] CONSTRUTORA VIÁRIA E MÁQUINAS DE OBRA (tipo 'construtora-viaria', hub
 * ROAD_CONSTRUCTION_COMPANY do UrbanDepartmentHubSystem; tipo 'maquina-obra'; window.ConstrutoraViaria, window.Maquinas).
 *
 * Pedido: "Se ficar como planta de planejamento, a empresa segue passo a passo e vai construindo a pista/linha de trem. Tanto a empresa que
 * vai construir a estrada quanto a que vai construir os trilhos devem usar as máquinas que se usam para isso. Se tiver que passar por
 * dentro de uma montanha, usam uma tuneladora."
 *   • MÁQUINAS (Maquinas.criar / catálogo 'maquina-obra'): escavadeira hidráulica (giro + lança animados), motoniveladora (lâmina),
 *     caminhão basculante (caçamba basculante), rolo compactador (tambor que gira), vibroacabadora de asfalto (silo, roscas e mesa),
 *     caminhão-guindaste (lança telescópica), auto de linha / máquina de assentar trilhos (pórtico que leva os dormentes) e veículo de
 *     catenária (plataforma elevatória e bobina de fio). Eixo local: +X = frente, chão em y = 0.
 *   • CONSTRUTORA VIÁRIA (sede com escritório, garagem, usina de asfalto e pilhas de agregado): com "Atividades habilitadas", pega a
 *     estrada em PLANTA DE PLANEJAMENTO mais próxima (obj.obra.plano, desenhada pelo cabeçalho do 2D — js/tracado-cabecalho.js) e monta a
 *     FILA DE TAREFAS (gravada em estrada.obra.fila / obra.i): trechos de 20 m em esteira —
 *       terraplenagem (motoniveladora + escavadeira + basculante) → base de brita (rolo compactador) → asfalto (vibroacabadora + rolo +
 *       caminhão alimentando o silo), com pontes/viadutos erguidos pelo guindaste (pilares + laje) e TÚNEIS abertos antes pela TUNELADORA
 *       (js/objetos/od-tuneladora.js), 8 m por avanço, anéis aparecendo atrás dela; por fim, sinalização. As máquinas saem do pátio da sede,
 *       andam pelo traçado até a frente de obra e avançam junto com ela; operários humanoides trabalham ao lado da máquina líder.
 *       Ao fim de cada tarefa o trecho é "assado" (InfraTipos.refazer: a malha da estrada é refeita e mesclada por material).
 *     Progresso gravado na estrada (obra.terra/base/progresso/tunel/concluida) — continua de onde parou ao reabrir o mapa.
 *   • TESTES/AUTOMAÇÃO: hub.simular(segundos) roda a obra em passos de 0,1 s; hub.concluirTarefaAtual() pula uma tarefa.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  const agora = () => performance.now() / 1000;
  const angDif = (a, b) => ((a - b + Math.PI * 3) % TAU) - Math.PI;

  /* ═══════════════════════════ MÁQUINAS (peças do ObjDet; +X = frente) ═══════════════════════════ */
  const cores = (K) => ({ amarelo: K.pintado(0xf2b705), laranja: K.pintado(0xea6a12), escuro: K.metal(0x3a3f47, 0.5), aco: K.metal(0x9aa0a6, 0.35), borr: K.borracha(), preto: K.pintado(0x1f2328), vidro: K.vidro ? K.vidro(0x9ec5d8, 0.45) : K.pintado(0x9ec5d8), giro: K.emissor ? K.emissor(0xffa000, 1.6) : K.pintado(0xffa000), terra: K.pintado(0x7a5a3c), asfalto: K.pintado(0x1d1f22), branco: K.pintado(0xe5e7eb) });
  const roda = (P, C, x, y, z, r, larg) => { P.cilDeitado(r, larg, 'z', x, y, z, C.borr, { seg: 16 }); P.cilDeitado(r * 0.55, larg + 0.02, 'z', x, y, z, C.aco, { seg: 12 }); };
  const cabine = (P, C, x, y, z, w, h, d) => { P.caixa(w, h, d, x, y, z, C.amarelo); P.caixa(w + 0.02, h * 0.5, d * 0.9, x, y + h * 0.12, z, C.vidro); P.caixa(w * 0.98, h * 0.48, d + 0.02, x, y + h * 0.12, z, C.vidro); P.caixa(w + 0.1, 0.08, d + 0.1, x, y + h / 2 + 0.04, z, C.preto); P.cil(0.06, 0.06, 0.16, x, y + h / 2 + 0.16, z, C.giro, { seg: 8 }); };
  const esteira = (P, C, comp, larg, z, alt) => { P.caixa(comp - alt, alt, larg, 0, alt / 2, z, C.borr); [-1, 1].forEach((s) => P.cilDeitado(alt / 2, larg, 'z', s * (comp - alt) / 2, alt / 2, z, C.borr, { seg: 14 })); for (let x = -comp / 2 + alt; x < comp / 2 - alt * 0.6; x += 0.32) P.caixa(0.08, 0.04, larg + 0.02, x, alt + 0.01, z, C.escuro); };

  const B = {
    /** Escavadeira hidráulica (~9,5 m com a lança): esteiras, giro (sub 'giro'), lança (sub 'lanca') e braço/caçamba. */
    escavadeira(P, K) {
      const C = cores(K); [-1.25, 1.25].forEach((z) => esteira(P, C, 4.4, 0.7, z, 0.9)); P.caixa(3.0, 0.5, 1.8, 0, 1.0, 0, C.escuro);
      P.sub(0, 1.25, 0, { parte: 'giro' }, (G) => {
        G.caixa(3.4, 1.15, 2.6, -0.55, 0.58, 0, C.amarelo); G.caixa(0.9, 1.05, 2.6, -2.25, 0.53, 0, C.escuro); G.caixa(1.0, 0.3, 0.3, -1.4, 1.3, -0.8, C.preto);
        cabine(G, C, 0.55, 1.95, 0.72, 1.2, 1.6, 1.0);
        G.sub(0.95, 0.9, -0.3, { parte: 'lanca', rz: 0.62 }, (L) => {
          L.caixa(5.0, 0.6, 0.55, 2.5, 0, 0, C.amarelo); L.cil(0.09, 0.09, 2.6, 1.2, -0.45, 0, C.aco, { rz: 1.25 });
          L.sub(5.0, 0, 0, { parte: 'braco', rz: -1.95 }, (Bq) => {
            Bq.caixa(3.0, 0.45, 0.45, 1.5, 0, 0, C.amarelo);
            Bq.sub(3.0, 0, 0, { parte: 'cacamba', rz: -0.6 }, (Q) => { Q.caixa(1.1, 0.12, 1.1, 0.5, -0.4, 0, C.escuro); Q.caixa(0.12, 0.9, 1.1, 1.05, 0, 0, C.escuro); Q.caixa(1.1, 0.9, 0.08, 0.5, 0, 0.55, C.escuro); Q.caixa(1.1, 0.9, 0.08, 0.5, 0, -0.55, C.escuro); for (let k = -2; k <= 2; k++) Q.caixa(0.22, 0.08, 0.1, 1.15, -0.42, k * 0.22, C.aco); Q.caixa(0.8, 0.3, 0.9, 0.5, -0.15, 0, C.terra); });
          });
        });
      });
    },
    /** Motoniveladora (~8,6 m): chassi em arco, 6 rodas, cabine traseira e lâmina central (sub 'lamina'). */
    motoniveladora(P, K) {
      const C = cores(K); P.caixa(5.4, 0.45, 0.55, 1.3, 1.55, 0, C.amarelo); P.caixa(2.5, 1.3, 2.1, -2.8, 1.3, 0, C.amarelo); P.caixa(2.0, 0.25, 2.2, -2.9, 2.0, 0, C.preto);
      cabine(P, C, -0.9, 2.45, 0, 1.5, 1.7, 1.9); P.caixa(0.5, 0.6, 1.9, 3.9, 1.3, 0, C.amarelo);
      [[3.9, 1.05], [-2.2, 1.05], [-3.5, 1.05]].forEach(([x, z]) => [-1, 1].forEach((s) => roda(P, C, x, 0.65, s * z, 0.65, 0.5)));
      P.toro(0.75, 0.07, 0.9, 1.05, 0, C.escuro, { rx: Math.PI / 2 });
      /* [378ª] "partes voando": o círculo e a lâmina não encostavam no chassi — barra de tração em V até o eixo da frente, 2 cilindros de levantar e os braços da lâmina */
      [-1, 1].forEach((s) => { P.tubo([[3.7, 1.15, 0], [1.4, 1.05, s * 0.55]], 0.07, C.amarelo); P.tubo([[0.9, 1.6, s * 0.36], [0.9, 1.08, s * 0.74]], 0.05, C.aco); P.cil(0.075, 0.075, 0.3, 0.9, 1.52, s * 0.42, C.escuro, { rx: s * 0.6, seg: 10 }); });
      P.sub(0.9, 0.5, 0, { parte: 'lamina', ry: 0.45 }, (L) => { [-0.6, 0.6].forEach((z) => L.caixa(0.14, 0.42, 0.14, -0.02, 0.4, z, C.escuro)); L.caixa(0.22, 0.62, 3.7, 0, 0, 0, C.aco); L.caixa(0.08, 0.1, 3.7, 0.14, -0.3, 0, C.escuro); });
    },
    /** Caminhão basculante (~8 m): cabine, chassi, 3 eixos e caçamba (sub 'cacamba', bascula pelo pivô traseiro) com terra. */
    basculante(P, K) {
      const C = cores(K); P.caixa(7.4, 0.35, 1.0, -0.4, 0.95, 0, C.escuro); P.caixa(1.9, 2.1, 2.45, 2.85, 1.85, 0, C.laranja); P.caixa(0.06, 0.95, 2.1, 3.81, 2.25, 0, C.vidro); P.caixa(0.5, 0.9, 2.45, 3.75, 1.1, 0, C.preto);
      P.cil(0.08, 0.08, 0.2, 2.6, 3.0, 0, C.giro, { seg: 8 });
      [[2.9], [-1.4], [-2.75]].forEach(([x]) => [-1, 1].forEach((s) => roda(P, C, x, 0.55, s * 1.05, 0.55, 0.5)));
      P.sub(-3.3, 1.3, 0, { parte: 'cacamba' }, (Q) => { Q.caixa(5.0, 0.15, 2.45, 2.5, 0, 0, C.amarelo); [-1, 1].forEach((s) => Q.caixa(5.0, 1.2, 0.1, 2.5, 0.6, s * 1.2, C.amarelo)); Q.caixa(0.12, 1.4, 2.45, 5.0, 0.7, 0, C.amarelo); Q.caixa(0.1, 1.2, 2.4, 0.02, 0.6, 0, C.amarelo); Q.caixa(4.86, 1.15, 2.3, 2.5, 0.65, 0, C.terra, { r: 0 }); });
      P.caixa(4.8, 0.13, 0.8, -0.8, 1.175, 0, C.escuro);   /* [378ª] sobrechassi: a caçamba pairava 10 cm acima das longarinas (e a terra, no meio dela) */
    },
    /** Rolo compactador (~6 m): tambor liso dianteiro (sub 'tambor', gira), pneus traseiros e cabine com capota. */
    rolo(P, K) {
      const C = cores(K); P.sub(1.85, 0.78, 0, { parte: 'tambor' }, (T) => { T.cilDeitado(0.78, 2.1, 'z', 0, 0, 0, C.aco, { seg: 24 }); T.cilDeitado(0.5, 2.14, 'z', 0, 0, 0, C.escuro, { seg: 16 }); for (let k = 0; k < 4; k++) T.caixa(0.06, 1.5, 2.12, 0, 0, 0, C.escuro, { rz: k * Math.PI / 4 }); });
      [-1, 1].forEach((s) => P.caixa(0.9, 1.0, 0.18, 1.85, 1.15, s * 1.15, C.amarelo)); P.caixa(1.1, 0.4, 2.4, 1.85, 1.75, 0, C.amarelo);
      P.caixa(2.7, 1.3, 2.0, -0.9, 1.35, 0, C.amarelo); [-1, 1].forEach((s) => roda(P, C, -1.25, 0.78, s * 0.85, 0.78, 0.6));
      [-1.6, 0.2].forEach((x) => [-1, 1].forEach((s) => P.caixa(0.08, 1.2, 0.08, x, 2.6, s * 0.75, C.preto))); P.caixa(2.0, 0.1, 1.7, -0.7, 3.22, 0, C.amarelo); P.caixa(0.5, 0.7, 0.6, -0.5, 2.35, 0, C.preto);
      P.cil(0.07, 0.07, 0.18, -0.7, 3.36, 0, C.giro, { seg: 8 });
    },
    /** Vibroacabadora de asfalto (~6,5 m): esteiras, silo dianteiro com massa, roscas distribuidoras e mesa vibratória traseira. */
    vibroacabadora(P, K) {
      const C = cores(K); [-1.05, 1.05].forEach((z) => esteira(P, C, 3.0, 0.45, z, 0.6)); P.caixa(3.2, 1.2, 2.5, -0.1, 1.2, 0, C.amarelo);
      P.caixa(1.75, 0.12, 2.6, 2.33, 0.95, 0, C.amarelo); [-1, 1].forEach((s) => P.caixa(1.6, 0.9, 0.1, 2.4, 1.4, s * 1.45, C.amarelo, { rx: s * 0.35 })); P.caixa(0.1, 0.8, 2.6, 3.2, 1.35, 0, C.amarelo); P.caixa(1.4, 0.4, 2.3, 2.4, 1.15, 0, C.asfalto);
      P.cilDeitado(0.24, 3.6, 'z', -1.75, 0.35, 0, C.aco, { seg: 10 }); P.caixa(0.9, 0.55, 3.8, -2.35, 0.32, 0, C.escuro); P.caixa(0.6, 0.12, 3.9, -2.75, 0.64, 0, C.amarelo);
      P.caixa(1.2, 0.08, 2.4, -1.4, 1.85, 0, C.escuro); P.caixa(0.6, 0.9, 0.5, -1.2, 2.3, -0.5, C.preto); P.caixa(0.6, 0.9, 0.5, -1.2, 2.3, 0.5, C.preto);
      [-2.0, -0.4].forEach((x) => [-1, 1].forEach((s) => P.caixa(0.07, 1.3, 0.07, x, 2.5, s * 1.1, C.preto))); P.caixa(2.0, 0.1, 2.5, -1.2, 3.18, 0, C.amarelo); P.cil(0.07, 0.07, 0.18, -1.2, 3.32, 0, C.giro, { seg: 8 });
      P.cil(0.1, 0.1, 0.9, 0.8, 2.2, -0.9, C.preto, { seg: 12 });   /* escapamento em pé ([378ª] estava deitado no ar) */
    },
    /** Caminhão-guindaste (~10 m): chassi, patolas, superestrutura (sub 'giro') e lança telescópica (sub 'lanca') com moitão. */
    guindaste(P, K) {
      const C = cores(K); P.caixa(9.0, 0.5, 2.5, 0, 1.15, 0, C.escuro); P.caixa(1.8, 1.8, 2.5, 3.9, 2.1, 0, C.amarelo); P.caixa(0.06, 0.8, 2.1, 4.81, 2.4, 0, C.vidro);
      [3.6, 1.8, -1.6, -3.2].forEach((x) => [-1, 1].forEach((s) => roda(P, C, x, 0.6, s * 1.1, 0.6, 0.5)));
      [3.0, -3.6].forEach((x) => [-1, 1].forEach((s) => { P.caixa(0.3, 0.25, 1.4, x, 1.0, s * 1.9, C.amarelo); P.caixa(0.3, 0.9, 0.3, x, 0.45, s * 2.5, C.escuro); P.caixa(0.7, 0.1, 0.7, x, 0.05, s * 2.5, C.escuro); }));
      P.sub(-1.0, 1.4, 0, { parte: 'giro' }, (G) => {
        G.caixa(3.2, 1.1, 2.3, -0.4, 0.55, 0, C.amarelo); G.caixa(1.0, 1.0, 2.3, -2.2, 0.5, 0, C.escuro); cabine(G, C, 0.9, 1.3, 0.85, 1.0, 1.4, 0.7);
        G.sub(0.4, 1.3, -0.2, { parte: 'lanca', rz: 0.62 }, (L) => {
          L.caixa(8.0, 0.7, 0.7, 4.0, 0, 0, C.amarelo); L.caixa(7.0, 0.5, 0.5, 9.0, 0.02, 0, C.amarelo); L.caixa(5.5, 0.36, 0.36, 13.2, 0.02, 0, C.amarelo);
          /* [378ª] o cabo sai da ponta da lança e desce a prumo até o moitão (ficava 1,5 m ao lado dela) */
          L.cilDeitado(0.2, 0.3, 'z', 15.85, -0.08, 0, C.escuro, { seg: 12 });
          L.sub(15.95, -0.12, 0, { parte: 'cabo378', rz: -0.62 }, (Q) => { [-0.06, 0.06].forEach((z) => Q.cil(0.02, 0.02, 6, 0, -3, z, C.preto, { seg: 6 })); Q.caixa(0.5, 0.6, 0.4, 0, -6.2, 0, C.laranja); Q.toro(0.14, 0.035, 0, -6.62, 0, C.aco, { arco: Math.PI * 1.5, rz: Math.PI * 0.75, seg: 14 }); });
        });
      });
    },
    /** Auto de linha / máquina de assentar trilhos (~18 m, sobre os trilhos, bitola 1,60 m): truques, cabines nas pontas, dormentes e
     *  trilhos em feixe no convés e o pórtico rolante (sub 'portico') que leva o próximo lote de dormentes para a frente. */
    autoLinha(P, K) {
      const C = cores(K), dorm = K.pintado(0x5b5048);
      P.caixa(18, 0.55, 2.9, 0, 1.35, 0, C.amarelo); P.caixa(18.2, 0.2, 3.0, 0, 1.0, 0, C.escuro);
      [-6.2, 6.2].forEach((xb) => { P.caixa(2.6, 0.5, 2.2, xb, 0.75, 0, C.escuro); [-0.85, 0.85].forEach((xa) => [-0.8, 0.8].forEach((z) => P.cilDeitado(0.45, 0.14, 'z', xb + xa, 0.45, z, C.aco, { seg: 14 }))); });
      [-1, 1].forEach((s) => { cabine(P, C, s * 8.0, 2.55, 0, 2.0, 1.9, 2.8); P.caixa(0.3, 0.3, 2.6, s * 9.05, 1.25, 0, C.preto); });
      for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) P.caixa(0.24, 0.16, 2.6, -4.6 + j * 0.42 + k * 3.0, 1.704, 0, dorm);   /* [378ª] no convés (metade pairava a 18 cm) */
      [-0.9, -0.6, 0.6, 0.9].forEach((z) => P.caixa(12, 0.12, 0.08, 0, 1.844, z, C.aco));   /* trilhos em cima dos dormentes */
      [-1, 1].forEach((s) => { P.caixa(13, 0.12, 0.12, 0, 4.2, s * 1.5, C.escuro); [-6.4, 0, 6.4].forEach((x) => { if (x) P.caixa(0.14, 2.62, 0.14, x, 2.9, s * 1.42, C.escuro); }); });   /* caminho do pórtico, com pés */
      P.sub(0, 0, 0, { parte: 'portico' }, (G) => { [-1, 1].forEach((s) => { G.caixa(0.25, 2.6, 0.25, -0.8, 3.0, s * 1.5, C.laranja); G.caixa(0.25, 2.6, 0.25, 0.8, 3.0, s * 1.5, C.laranja); }); G.caixa(1.9, 0.3, 3.2, 0, 4.4, 0, C.laranja); G.cil(0.02, 0.02, 1.4, 0, 3.6, 0, C.preto); G.caixa(1.5, 0.06, 0.3, 0.05, 2.91, 0, C.laranja);   /* balancim */ for (let j = 0; j < 4; j++) G.caixa(0.24, 0.16, 2.6, -0.5 + j * 0.34, 2.8, 0, dorm); });
    },
    /** Veículo de catenária (~14 m, sobre trilhos): plataforma elevatória (sub 'plataforma'), bobina do fio de contato e pantógrafo. */
    catenaria(P, K) {
      const C = cores(K), lar = K.pintado(0xe8590c);
      P.caixa(14, 0.5, 2.8, 0, 1.3, 0, lar); P.caixa(14.2, 0.2, 2.9, 0, 0.98, 0, C.escuro);
      [-4.6, 4.6].forEach((xb) => { P.caixa(2.4, 0.5, 2.2, xb, 0.75, 0, C.escuro); [-0.8, 0.8].forEach((xa) => [-0.8, 0.8].forEach((z) => P.cilDeitado(0.45, 0.14, 'z', xb + xa, 0.45, z, C.aco, { seg: 14 }))); });
      cabine(P, C, 5.6, 2.5, 0, 2.6, 1.9, 2.7); P.caixa(2.0, 1.4, 2.6, -5.8, 2.25, 0, lar);
      P.cilDeitado(0.3, 1.4, 'z', -2.5, 2.5, 0, C.escuro, { seg: 12 }); P.cilDeitado(0.95, 0.06, 'z', -2.5, 2.5, 0.72, C.aco, { seg: 20 }); P.cilDeitado(0.95, 0.06, 'z', -2.5, 2.5, -0.72, C.aco, { seg: 20 }); P.cilDeitado(0.8, 1.38, 'z', -2.5, 2.5, 0, K.metal(0xb87333, 0.35), { seg: 20 });   /* [378ª] o cobre enrolado estava escondido dentro de um cilindro maior */
      P.caixa(0.5, 0.5, 0.5, -2.5, 1.65, 0.8, C.escuro);
      P.sub(1.0, 1.55, 0, { parte: 'plataforma' }, (G) => { G.caixa(0.5, 2.4, 0.5, 0, 1.2, 0, C.escuro); G.sub(0, 2.4, 0, { parte: 'cesto' }, (Q) => { Q.caixa(3.2, 0.12, 2.0, 0, 0, 0, C.amarelo); [-1, 1].forEach((s) => Q.caixa(3.2, 0.06, 0.06, 0, 1.0, s * 1.0, C.amarelo)); [-1, 1].forEach((s) => Q.caixa(0.06, 1.0, 2.0, s * 1.6, 0.5, 0, C.amarelo)); }); });
      P.caixa(0.1, 2.02, 0.1, 4.0, 2.54, 0, C.preto); P.caixa(0.1, 0.06, 1.6, 4.0, 3.55, 0, C.aco);   /* [378ª] mastro de medir o fio, desde o convés */
    },
  };
  const NOMES = { escavadeira: 'Escavadeira hidráulica Tamanduá EX-210', motoniveladora: 'Motoniveladora Tamanduá MN-140', basculante: 'Caminhão basculante Tamanduá T-260 B', rolo: 'Rolo compactador Tatu RC-11', vibroacabadora: 'Vibroacabadora de asfalto Tatu VA-9', guindaste: 'Caminhão-guindaste Capivara G-40', autoLinha: 'Auto de linha Trilhama AL-18 (assentar trilhos)', catenaria: 'Veículo de catenária Trilhama VC-14' };   /* [258ª] marcas e modelos fictícios */
  /** Cria uma máquina solta na cena: { g, partes: { giro, lanca, braco, cacamba, tambor, lamina, portico, plataforma, cesto }, dispose }. */
  function criarMaquina(eng, nome) {
    if (!eng || !eng.THREE || !B[nome]) return null;
    const T = eng.THREE, K = OD.kit(eng, false), P = new OD.Pecas(T, K); B[nome](P, K);
    const g = new T.Group(); P.finalizar(g); g.name = 'maquina_' + nome; const partes = {};
    g.traverse((x) => { if (x.userData && x.userData.parte) partes[x.userData.parte] = x; });
    eng.scene.add(g);
    return { g, partes, nome, dispose() { if (g.parent) g.parent.remove(g); g.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); } };
  }
  /** Anima as partes conforme a atividade (t = tempo, ativo = trabalhando). */
  /** [257ª] "Todos os veículos devem ter amortecedores": molejo das máquinas de pneu (mola + amortecedor na arfagem, rolagem e altura).
   *  A velocidade e a curva vêm do próprio deslocamento do grupo entre quadros; parada, a carroceria assenta. Esteiras/trilhos ficam rígidos. */
  const SEM_MOLA = { escavadeira: 1, autoLinha: 1, catenaria: 1 };
  function molejo(M, dt) {
    const g = M.g; if (!g || SEM_MOLA[M.nome] || !(dt > 0)) return; dt = Math.min(dt, 0.05);
    const S = M.mol || (M.mol = { p: 0, r: 0, y: 0, vp: 0, vr: 0, vy: 0, px: g.position.x, pz: g.position.z, a: g.rotation.y, v: 0, acc: 0, lat: 0 });
    const vx = (g.position.x - S.px) / dt, vz = (g.position.z - S.pz) / dt, v = Math.hypot(vx, vz), da = ((g.rotation.y - S.a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    S.acc += ((v - S.v) / dt - S.acc) * Math.min(1, dt * 4); S.lat += (v * da / dt - S.lat) * Math.min(1, dt * 4); S.v = v; S.px = g.position.x; S.pz = g.position.z; S.a = g.rotation.y;
    const fis = !window.ODFisica || ODFisica.ligada; if (!fis) { g.rotation.x = 0; g.rotation.z = 0; return; }
    if (v > 0.5 && Math.random() < dt * 2) S.vy += (Math.random() - 0.5) * 0.06 * Math.min(1, v / 6);   /* terreno irregular da obra */
    const alvo = { p: Math.max(-0.03, Math.min(0.03, S.acc * 0.01)), r: Math.max(-0.035, Math.min(0.035, S.lat * 0.01)), y: 0 }, k = 60, c = 7;
    ['p', 'r', 'y'].forEach((q) => { const a = k * (alvo[q] - S[q]) - c * S['v' + q]; S['v' + q] += a * dt; S[q] += S['v' + q] * dt; });
    if (g.rotation.order !== 'YXZ') g.rotation.order = 'YXZ';
    g.rotation.z = S.p; g.rotation.x = S.r; g.position.y += S.y;
  }
  function animarMaquina(M, t, ativo, dt, v) {
    molejo(M, dt);
    const p = M.partes; if (!p) return;
    if (p.giro && M.nome === 'escavadeira') { p.giro.rotation.y = ativo ? Math.sin(t * 0.7) * 1.1 : 0; if (p.lanca) p.lanca.rotation.z = 0.62 + (ativo ? Math.sin(t * 1.4) * 0.18 : 0); if (p.cacamba) p.cacamba.rotation.z = -0.6 + (ativo ? Math.sin(t * 1.4 + 1) * 0.5 : 0); }
    if (p.giro && M.nome === 'guindaste') { p.giro.rotation.y = ativo ? Math.sin(t * 0.35) * 0.9 : 0; if (p.lanca) p.lanca.rotation.z = 0.62 + (ativo ? Math.sin(t * 0.5) * 0.1 : -0.45); if (p.cabo378 && p.lanca) p.cabo378.rotation.z = -p.lanca.rotation.z; }
    if (p.tambor) p.tambor.rotation.z -= (v || 0) * dt / 0.78;
    if (p.cacamba && M.nome === 'basculante') p.cacamba.rotation.z = ativo ? Math.max(0, Math.sin(t * 0.4)) * 0.75 : 0;
    if (p.portico) p.portico.position.x = ativo ? Math.sin(t * 0.6) * 4.5 : 0;
    if (p.plataforma && p.cesto) { p.plataforma.position.y = 1.55 + (ativo ? 0.4 + Math.sin(t * 0.3) * 0.25 : 0); }
  }

  /* ═══════════════════════════ CONSTRUTORA VIÁRIA (hub) ═══════════════════════════ */
  const UD = window.UrbanDepartmentHubSystem, TR = () => window.Tracado;
  const HUB = 'ROAD_CONSTRUCTION_COMPANY', TIPO = 'construtora-viaria', CH = 20, PASSO_TBM = 8;
  const DUR = { terra: 4, ponte: 6, base: 3, asfalto: 4, tunel: 6, sinalizacao: 3 };
  const ROTULO = { terra: 'terraplenagem', ponte: 'ponte/viaduto (pilares e laje)', base: 'base de brita compactada', asfalto: 'asfalto', tunel: 'escavação do túnel (tuneladora)', sinalizacao: 'sinalização' };
  /** Fila de tarefas da estrada (esteira de 20 m: terraplenagem k, base k−1, asfalto k−2; túneis antes da terraplenagem que os alcança). */
  function filaEstrada(e) {
    const A = TR().amostrar(e, 2), L = A.L, fila = [], ends = [], tun = A.tuneis || [], pon = A.pontes || [], feitos = new Set();
    for (let s = CH; s < L + CH - 0.01; s += CH) ends.push(+Math.min(L, s).toFixed(2));
    ends.forEach((e1, k) => {
      const e0 = k ? ends[k - 1] : 0;
      tun.forEach((f, j) => { if (feitos.has(j) || f.s0 >= e1) return; feitos.add(j); let de = f.s0; for (let s = f.s0 + PASSO_TBM; s < f.s1 + PASSO_TBM - 0.01; s += PASSO_TBM) { const ate = +Math.min(f.s1, s).toFixed(2); fila.push({ tipo: 'tunel', de: +de.toFixed(2), ate, f: j }); de = ate; } });
      fila.push({ tipo: pon.some((f) => f.s0 < e1 && f.s1 > e0) ? 'ponte' : 'terra', ate: e1 });
      if (k >= 1) fila.push({ tipo: 'base', ate: ends[k - 1] });
      if (k >= 2) fila.push({ tipo: 'asfalto', ate: ends[k - 2] });
    });
    const n = ends.length; if (n) { fila.push({ tipo: 'base', ate: ends[n - 1] }); if (n >= 2) fila.push({ tipo: 'asfalto', ate: ends[n - 2] }); fila.push({ tipo: 'asfalto', ate: ends[n - 1] }); }
    fila.push({ tipo: 'sinalizacao', ate: +L.toFixed(2) });
    return fila;
  }
  const larguraEstrada = (e) => (window.Estradas && Estradas.larguraDe ? Estradas.larguraDe(e) : 13);

  class RoadCompany extends (UD ? UD.DepartmentHub : class {}) {
    constructor(obj, eng) {
      super(obj, HUB, eng);
      const g0 = this.geo, est = (obj.departamento && obj.departamento.estado) || {}, n = cl(Math.round(+UD.cfg(obj).robos || 4), 1, 8);
      this.maq = {}; this.tTarefa = 0; this.emTrabalho = false; this._tBusca = 0; this.tbm = null; this.t = 0;
      const frota = [['grader', 'motoniveladora'], ['escav', 'escavadeira'], ['cacamba', 'basculante'], ['rolo', 'rolo'], ['paver', 'vibroacabadora'], ['rolo2', 'rolo'], ['guind', 'guindaste']];
      frota.forEach(([k, nome], i) => {
        const M = criarMaquina(eng, nome); if (!M) return; const p = this.mundo(-g0.W / 2 + 6 + i * 6.5, g0.D / 2 + 9), sv = est.maq && est.maq[k];
        this.maq[k] = { M, k, x: sv && Number.isFinite(sv.x) ? sv.x : p.x, z: sv && Number.isFinite(sv.z) ? sv.z : p.z, y: 0, ang: g0.a + Math.PI / 2, casa: p, s: sv && Number.isFinite(sv.s) ? sv.s : null, lado: 0, v: 0 };
      });
      if (window.Humanoide) for (let i = 0; i < n; i++) { const H = Humanoide.criar(eng.THREE, { papel: 'operario' }); eng.scene.add(H.g); const p = this.mundo(-4 + i * 1.4, g0.D / 2 + 3); this.robotFleet.push({ id: 'V-' + String(i + 1).padStart(2, '0'), H, g: H.g, x: p.x, z: p.z, ang: 0, dispose: () => H.dispose() }); }
      this.posicionar(0, true);
      if (!est.em) this.log('🏗️ Construtora viária em operação — ' + Object.keys(this.maq).length + ' máquinas e ' + this.robotFleet.length + ' operário(s)');
    }
    get cfgC() { return Object.assign({ velocidade: 1 }, this.obj.construtora || {}); }
    estrada() { const id = this.cfgC.obraId, m = mapa(); return id && m ? (m.objects || []).find((o) => o.id === id && o.tipo === 'estrada') || null : null; }
    obra() { const e = this.estrada(); return e && e.obra && !e.obra.concluida ? e.obra : null; }
    gravarC(patch) { const IT = window.InfraTipos, f = (o) => { o.construtora = Object.assign({}, o.construtora || {}, patch); }; let feito = false; if (IT && IT.paraTodos) IT.paraTodos(this.obj.id, (o) => { f(o); if (o === this.obj) feito = true; }); if (!feito) f(this.obj); }   /* this.obj pode ser uma cópia antiga até a próxima reconciliação */
    gravarObra(e, patch) { const IT = window.InfraTipos, f = (o) => { o.obra = Object.assign({}, o.obra || {}, patch); }; let feito = false; if (IT && IT.paraTodos) IT.paraTodos(e.id, (o) => { f(o); if (o === e) feito = true; }); if (!feito) f(e); }
    /** Escolhe a estrada em planta de planejamento mais próxima da sede (ainda sem construtora ou já desta) e monta a fila. */
    pegarObra() {
      const m = mapa(); if (!m || !TR()) return null; const g0 = this.geo;
      const cands = (m.objects || []).filter((o) => o.tipo === 'estrada' && o.obra && o.obra.plano && !o.obra.concluida && (!o.obra.empresa || o.obra.empresa === this.obj.id || !(m.objects || []).some((q) => q.id === o.obra.empresa)));
      if (!cands.length) return null;
      cands.sort((a, b) => Math.hypot(a.x - g0.x, a.y - g0.y) - Math.hypot(b.x - g0.x, b.y - g0.y));
      const e = cands[0], ob = e.obra, patch = { empresa: this.obj.id };
      if (!Array.isArray(ob.fila) || !ob.fila.length) { patch.fila = filaEstrada(e); patch.i = 0; patch.inicio = ob.inicio || Date.now(); }
      this.gravarObra(e, patch); this.gravarC({ obraId: e.id }); this.tTarefa = 0; this.emTrabalho = false;
      const A = TR().amostrar(e, 2); this.log('📐 Nova obra: ' + (e.nome || 'estrada') + ' — ' + A.L.toFixed(0) + ' m, ' + e.obra.fila.length + ' tarefas' + ((A.tuneis || []).length ? ', ' + A.tuneis.length + ' túnel(is) com tuneladora' : '') + ((A.pontes || []).length ? ', ' + A.pontes.length + ' ponte(s)' : ''));
      toast('🏗️ Construtora viária: obra iniciada em "' + (e.nome || 'estrada') + '" (' + A.L.toFixed(0) + ' m)');
      return e;
    }
    tarefa() { const ob = this.obra(); return ob && Array.isArray(ob.fila) ? ob.fila[ob.i || 0] || null : null; }
    duracao(t) { return (DUR[t.tipo] || 4) / Math.max(0.1, +this.cfgC.velocidade || 1); }
    /** Ponto do MUNDO da estrada na distância s com deslocamento lateral `lado`: { x, z, y, ang, tunel }. */
    /** Amostras do traçado cacheadas por passo de atualização (a assinatura do Tracado percorre o mapa inteiro). */
    amostra(e) { const c = this._am; if (c && c.e === e && c.t === this.t) return c.A; const A = TR().amostrar(e, 1); this._am = { e, t: this.t, A }; return A; }
    ponto(e, s, lado) {
      const A = this.amostra(e), p = TR().noS(A, s), w = TR().paraMundo(e, p.x - p.tz * (lado || 0), p.z + p.tx * (lado || 0)), a = e.angulo || 0;
      const tx = p.tx * Math.cos(a) - p.tz * Math.sin(a), tz = p.tx * Math.sin(a) + p.tz * Math.cos(a);
      return { x: w.x, z: w.z, y: p.y + (+e.elevacao || 0) + (p.alt > 0.5 || p.tunel ? 0 : Math.max(0, p.hTer || 0) - Math.max(0, p.y)) + 0.03, ang: Math.atan2(tz, tx), tunel: p.tunel, L: A.L };
    }
    /** Alvos das máquinas para a tarefa t com a fração f (0…1) concluída. Devolve { lider, alvos: { k: { s, lado, re } } }. */
    alvos(e, ob, t, f) {
      const W = larguraEstrada(e), L = this.amostra(e).L, a = (k) => cl(k, 0, L), al = {}, terra = +ob.terra || 0, base = +ob.base || 0, asf = +ob.progresso || 0;
      const mov = (de, ate) => a(de + (ate - de) * f);
      al.grader = { s: a(terra - 6), lado: -W * 0.15 }; al.escav = { s: a(terra + 6), lado: W / 2 + 2.5 }; al.cacamba = { s: a(terra - 14), lado: -(W / 2 + 3) };
      al.rolo = { s: a(base - 3 + Math.sin(this.t * 0.8) * 3), lado: W * 0.2 }; al.paver = { s: a(asf - 1), lado: 0 }; al.rolo2 = { s: a(asf - 10), lado: -W * 0.2 }; al.guind = { s: a(Math.max(0, terra - 30)), lado: W / 2 + 6 };
      let lider = null;
      if (t.tipo === 'terra') { al.grader = { s: mov(terra, t.ate), lado: -W * 0.15 }; al.escav = { s: a(t.ate + 5), lado: W / 2 + 2.5 }; al.cacamba = { s: a(t.ate + 2), lado: -(W / 2 + 3.5) }; lider = 'grader'; }
      else if (t.tipo === 'ponte') { al.guind = { s: a(t.ate - 4), lado: W / 2 + 5.5 }; lider = 'guind'; }
      else if (t.tipo === 'base') { al.rolo = { s: mov(base, t.ate), lado: W * 0.2 }; al.cacamba = { s: a(t.ate + 4), lado: -(W / 2 + 3.5) }; lider = 'rolo'; }
      else if (t.tipo === 'asfalto') { const s = mov(asf, t.ate); al.paver = { s, lado: 0 }; al.rolo2 = { s: a(s - 10), lado: -W * 0.2 }; al.cacamba = { s: a(s + 8.2), lado: 0, re: true }; lider = 'paver'; }
      else if (t.tipo === 'sinalizacao') { al.rolo2 = { s: mov(asf - 30, L), lado: -W * 0.2 }; lider = null; }
      return { lider, alvos: al };
    }
    /** Passo da obra e da animação. dt em s; cp = câmera {x,z} (null = só lógica). */
    atualizar(dt, cp) {
      this.t += dt; const ativo = this.ativo;
      let e = this.estrada(), ob = e && e.obra && !e.obra.concluida ? e.obra : null;
      if (!ob && ativo) { this._tBusca -= dt; if (this._tBusca <= 0) { this._tBusca = 2; if (e && e.obra && e.obra.concluida && this.cfgC.obraId) { this.gravarC({ obraId: null }); } e = this.pegarObra(); ob = e && e.obra; } }
      const t = ativo && ob ? (ob.fila || [])[ob.i || 0] : null;
      const f = t ? cl(this.tTarefa / this.duracao(t), 0, 1) : 0;
      const plano = t && e ? this.alvos(e, ob, t, f) : null;
      /* máquinas: vão para o alvo no traçado (de longe, em linha reta a 9 m/s; perto, seguem o traçado) */
      Object.keys(this.maq).forEach((k) => {
        const m = this.maq[k], al = plano && plano.alvos[k];
        let alvo = null;
        if (al && e) { const p = this.ponto(e, al.s, al.lado); alvo = { x: p.x, z: p.z, y: p.y, ang: p.ang + (al.re ? Math.PI : 0) }; m.s = al.s; }
        else if (e && ob && m.s != null) { const p = this.ponto(e, m.s, m.lado || 0); alvo = { x: p.x, z: p.z, y: p.y, ang: p.ang }; }
        else alvo = { x: m.casa.x, z: m.casa.z, y: 0, ang: this.geo.a + Math.PI / 2 };
        const dx = alvo.x - m.x, dz = alvo.z - m.z, d = Math.hypot(dx, dz);
        if (d > 2.5) { const v = Math.min(d, 9 * dt); m.x += dx / d * v; m.z += dz / d * v; m.v = v / Math.max(dt, 1e-3); const aM = Math.atan2(dz, dx); m.ang += angDif(aM, m.ang) * Math.min(1, dt * 3); m.y += (alvo.y - m.y) * Math.min(1, dt * 2); m.chegou = false; }
        else { m.v = d / Math.max(dt, 1e-3); m.x = alvo.x; m.z = alvo.z; m.y = alvo.y; m.ang += angDif(alvo.ang, m.ang) * Math.min(1, dt * 4); m.chegou = true; }
      });
      /* tuneladora: aparece na boca do túnel e avança com a frente de escavação */
      if (t && t.tipo === 'tunel' && e) {
        const W = larguraEstrada(e), meia = W / 2 + 0.6, R = TR().raioTunel(meia, 2);
        if (!this.tbm && window.Tuneladora) { this.tbm = Tuneladora.criar(this.eng, { D: Math.min(2 * R + 0.3, 20), cc: 2, Lg: Math.max(26, R * 3) }); if (this.tbm) this.log('🐛 Tuneladora montada na boca do túnel'); }
        if (this.tbm) { const sC = (t.de || 0) + (t.ate - (t.de || 0)) * f + this.tbm.info.Ls * 0.95, p = this.ponto(e, sC, 0), A = this.amostra(e), q = TR().noS(A, sC);   /* os anéis são montados dentro da cauda: a face da cabeça vai um escudo à frente do revestimento */ this.tbm.colocar(p.x, q.y + (+e.elevacao || 0), p.z, p.ang); this.tbm.girar(dt, 0.7); this.tbm.g.visible = true; }
      } else if (this.tbm && !(t && t.tipo === 'tunel')) { const restam = ob && (ob.fila || []).slice(ob.i || 0).some((x) => x.tipo === 'tunel'); if (!restam) { this.tbm.dispose(); this.tbm = null; this.log('🐛 Tuneladora desmontada (túnel concluído)'); } else this.tbm.g.visible = false; }
      /* trabalho: começa quando a máquina líder chega à frente */
      if (t) {
        const lid = plano.lider && this.maq[plano.lider];
        if (!this.emTrabalho) { if (!lid || lid.chegou || t.tipo === 'tunel') { this.emTrabalho = true; this.tTarefa = 0; } }
        if (this.emTrabalho) { this.tTarefa += dt; if (this.tTarefa >= this.duracao(t)) { this.tTarefa = 0; this.emTrabalho = false; this.concluirTarefa(e, t); } }
      } else { this.emTrabalho = false; this.tTarefa = 0; }
      /* malhas */
      const longe = !cp || Math.hypot(((this.maq.paver || this.maq.grader || {}).x || 0) - cp.x, ((this.maq.paver || this.maq.grader || {}).z || 0) - cp.z) > 500;
      if (!longe) this.posicionar(dt, false, t, plano, e);
      else { Object.values(this.maq).forEach((m) => { m.M.g.visible = false; }); this.robotFleet.forEach((r) => { r.g.visible = false; }); if (this.tbm) this.tbm.g.visible = false; }
      this.salvar();
    }
    posicionar(dt, ja, t, plano, e) {
      const tt = this.t;
      Object.values(this.maq).forEach((m) => { m.M.g.visible = true; m.M.g.position.set(m.x, m.y, m.z); m.M.g.rotation.y = -m.ang; const ativo = !!(t && plano && (plano.lider === m.k || (t.tipo === 'terra' && (m.k === 'escav' || m.k === 'cacamba')) || (t.tipo === 'asfalto' && m.k === 'rolo2') || (t.tipo === 'base' && m.k === 'cacamba'))) && this.emTrabalho; animarMaquina(m.M, tt, ativo, dt, m.v); });
      /* operários: ao lado da máquina líder (ou da tuneladora / do pátio) */
      const lid = t && plano && plano.lider ? this.maq[plano.lider] : null, base = lid || (this.tbm && this.tbm.g.visible ? { x: this.tbm.g.position.x, z: this.tbm.g.position.z, ang: -this.tbm.g.rotation.y, y: this.tbm.g.position.y + this.tbm.R - this.tbm.cc } : null) || { x: this.porta().x, z: this.porta().z, ang: this.geo.a + Math.PI / 2, y: 0 };
      this.robotFleet.forEach((r, i) => {
        const off = (i % 2 ? 1 : -1) * (2.8 + Math.floor(i / 2) * 0.6), atras = -3.5 - Math.floor(i / 2) * 2.4, ax = base.x + Math.cos(base.ang) * atras - Math.sin(base.ang) * off, az = base.z + Math.sin(base.ang) * atras + Math.cos(base.ang) * off;
        if (ja) { r.x = ax; r.z = az; } else { const dx = ax - r.x, dz = az - r.z, d = Math.hypot(dx, dz), v = Math.min(d, (d > 25 ? 8 : 3.2) * dt); if (d > 0.05) { r.x += dx / d * v; r.z += dz / d * v; r.ang = Math.atan2(dz, dx); r.andando = d > 0.4; } else r.andando = false; }
        r.y = (r.y || 0) + (((base.y || 0)) - (r.y || 0)) * Math.min(1, (dt || 0.1) * 3);
        r.g.visible = true; r.g.position.set(r.x, r.y || 0, r.z); r.g.rotation.y = -(r.andando ? r.ang : base.ang + (i % 2 ? -1 : 1) * Math.PI / 2);
        if (!ja) { r.H.tocar(r.andando ? 'andar' : (t && this.emTrabalho) ? 'trabalhar' : 'parado'); r.H.mixer.update(dt); }
      });
    }
    concluirTarefa(e, t) {
      e = e || this.estrada(); t = t || this.tarefa(); if (!e || !t || !e.obra) return;
      const ob = e.obra, patch = { i: (ob.i || 0) + 1 };
      if (t.tipo === 'terra' || t.tipo === 'ponte') patch.terra = Math.max(+ob.terra || 0, t.ate);
      else if (t.tipo === 'base') patch.base = Math.max(+ob.base || 0, t.ate);
      else if (t.tipo === 'asfalto') patch.progresso = Math.max(+ob.progresso || 0, t.ate);
      else if (t.tipo === 'tunel') patch.tunel = Math.max(+ob.tunel || 0, t.ate);
      if (patch.i >= (ob.fila || []).length) { Object.assign(patch, { concluida: true, fim: Date.now(), progresso: TR().amostrar(e, 2).L }); }
      this.gravarObra(e, patch);
      const pct = Math.round(patch.i / Math.max(1, (ob.fila || []).length) * 100);
      if (patch.concluida) { this.log('✅ Estrada concluída: ' + (e.nome || 'estrada')); toast('🛣️ Estrada concluída: "' + (e.nome || 'estrada') + '"'); this.gravarC({ obraId: null }); }
      else if (pct % 10 === 0 && pct !== this._ultPct) { this._ultPct = pct; this.log('🏗️ ' + (e.nome || 'Estrada') + ': ' + pct + ' % (' + (ROTULO[t.tipo] || t.tipo) + ')'); }
      this.bakeFloorGeometry(e.id);
      try { if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(mapa(), { simulacao: true }); } catch (err) { /* ignora */ }
    }
    /** Pula a tarefa atual (testes / "acelerar"). */
    concluirTarefaAtual() { const e = this.estrada() || (this.ativo ? this.pegarObra() : null), t = this.tarefa(); if (e && t) { this.concluirTarefa(e, t); this.tTarefa = 0; this.emTrabalho = false; return t; } return null; }
    /** Roda a obra por `seg` segundos de jogo em passos de dt (padrão 0,1 s) — sem desenhar (só a lógica e as posições). */
    simular(seg, dt) { dt = dt || 0.1; const n = Math.ceil(seg / dt); for (let i = 0; i < n; i++) this.atualizar(dt, null); }
    bakeFloorGeometry(id) { try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(id); } catch (e) { /* ignora */ } if (window.MapView) MapView._redrawDirty = true; }
    descartar() { super.descartar(); Object.values(this.maq).forEach((m) => m.M.dispose()); this.maq = {}; if (this.tbm) { this.tbm.dispose(); this.tbm = null; } }
    estadoParaGravar() { const maq = {}; Object.keys(this.maq).forEach((k) => { const m = this.maq[k]; maq[k] = { x: +m.x.toFixed(1), z: +m.z.toFixed(1), s: m.s == null ? null : +(+m.s).toFixed(1) }; }); return { maq }; }
    resumoHtml() {
      const e = this.estrada(), ob = e && e.obra && !e.obra.concluida ? e.obra : null, t = this.tarefa();
      return (ob ? '🏗️ Obra: ' + esc(e.nome || 'estrada') + ' — tarefa ' + ((ob.i || 0) + 1) + ' de ' + (ob.fila || []).length + (t ? ' (' + (ROTULO[t.tipo] || t.tipo) + ')' : '') : 'Sem obra no momento — desenhe uma estrada como 📐 planta de planejamento (cabeçalho do 2D).')
        + '<br>Frota: ' + Object.values(this.maq).map((m) => NOMES[m.M.nome] || m.M.nome).join(', ') + (this.tbm ? ', tuneladora' : '') + ' · ' + this.robotFleet.length + ' operário(s)';
    }
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ─────────────────────────── sede (objeto 'construtora-viaria') ─────────────────────────── */
  function sede(P, c) {
    const { K, W, D } = c, laranja = K.pintado(0xf59e0b), cinza = K.pintado(0x64748b), vidro = K.vidro ? K.vidro(0x9ec5d8, 0.55) : K.pintado(0x9ec5d8), aco = K.metal(0x9aa0a6, 0.35);
    P.caixa(W, 0.12, D, 0, 0.06, 0, K.pintado(0x6b7280));
    P.caixa(W * 0.34, 7, D * 0.4, -W * 0.31, 3.5, -D * 0.28, K.pintado(0xe5e7eb)); P.caixa(W * 0.34 + 0.3, 0.4, D * 0.4 + 0.3, -W * 0.31, 7.2, -D * 0.28, laranja);
    [1.8, 5.1].forEach((y) => P.caixa(W * 0.32, 1.6, 0.05, -W * 0.31, y, -D * 0.28 + D * 0.2 + 0.03, vidro));
    if (!K.wf && window.ODCidade && ODCidade.placa) P.caixa(W * 0.3, 0.9, 0.06, -W * 0.31, 6.4, -D * 0.28 + D * 0.2 + 0.06, ODCidade.placa(c, 'construtoraPlaca', 'VIAPAV CONSTRUTORA', '#f59e0b', '#111827'));
    /* garagem das máquinas (3 portas) */
    P.caixa(W * 0.4, 7, D * 0.42, W * 0.08, 3.5, -D * 0.27, cinza); P.caixa(W * 0.4 + 0.4, 0.4, D * 0.42 + 0.4, W * 0.08, 7.2, -D * 0.27, laranja);
    [-1, 0, 1].forEach((k) => P.caixa(W * 0.1, 5.2, 0.05, W * 0.08 + k * W * 0.13, 2.6, -D * 0.27 + D * 0.21 + 0.03, K.pintado(0x1f2937)));
    /* usina de asfalto: silos, tambor secador e chaminé */
    [0, 1, 2].forEach((k) => { P.cil(1.6, 1.6, 7, W * 0.38, 4.5, -D * 0.34 + k * 3.6, aco, { seg: 20 }); P.cil(0.1, 1.6, 1.2, W * 0.38, 0.4, -D * 0.34 + k * 3.6, aco, { seg: 20 }); });
    P.cilDeitado(1.2, 9, 'x', W * 0.3, 2.2, D * 0.05, K.pintado(0x334155), { seg: 18 }); [-3, 3].forEach((dx) => P.caixa(0.5, 1.5, 2.0, W * 0.3 + dx, 0.75, D * 0.05, cinza));   /* [378ª] berços do tambor */ P.cil(0.5, 0.6, 14, W * 0.44, 7, D * 0.05, cinza, { seg: 14 });
    /* pilhas de agregado (brita, areia) e tubos de concreto */
    [[W * 0.22, D * 0.3, 0x8b8680], [W * 0.36, D * 0.32, 0xcdb98a]].forEach(([x, z, cor]) => P.cil(0, 4.2, 3.2, x, 1.6, z, K.pintado(cor), { seg: 16 }));
    for (let i = 0; i < 4; i++) P.cilDeitado(0.7, 2.0, 'z', -W * 0.1 + i * 1.6, 0.7, D * 0.32, K.pintado(0xa8a29e), { seg: 16 });
    /* cones e placa de obra na entrada */
    for (let i = 0; i < 6; i++) P.cil(0.03, 0.18, 0.7, -W * 0.45 + i * 1.2, 0.35, D * 0.46, K.pintado(0xf97316), { seg: 10 });
  }
  function painel(obj) {
    const c = Object.assign({ velocidade: 1 }, obj.construtora || {}), m = mapa(), ests = ((m && m.objects) || []).filter((o) => o.tipo === 'estrada' && o.obra && o.obra.plano);
    const linha = (e) => { const ob = TR() ? TR().obraDe(e) : null; return '<div style="display:flex;justify-content:space-between;gap:6px"><span>' + esc(e.nome || 'Estrada') + '</span><span style="opacity:.8">' + (e.obra.concluida ? '✅ pronta' : ob ? (ob.pct > 0 ? '🏗️ ' + Math.round(ob.pct * 100) + ' %' : '📐 planta') : '—') + (e.obra.empresa === obj.id && !e.obra.concluida ? ' · nesta' : '') + '</span></div>'; };
    return '<div class="map-panel-section"><div class="map-panel-section-title">🛣️ Obras de estradas</div>'
      + '<label class="map-panel-field"><span>Velocidade da obra</span><select id="cv-vel">' + [0.5, 1, 2, 5, 10].map((v) => '<option value="' + v + '"' + (+c.velocidade === v ? ' selected' : '') + '>' + v + '×</option>').join('') + '</select></label>'
      + '<div style="font-size:11px;margin:4px 0">' + (ests.length ? ests.map(linha).join('') : 'Nenhuma estrada em planta de planejamento. No 2D, escolha Objetos › Estrada, modo ✎ Livre e marque 📐 Planta de planejamento no cabeçalho.') + '</div>'
      + '<div style="font-size:11px;opacity:.75">Terraplenagem (motoniveladora, escavadeira, basculante) → base (rolo) → asfalto (vibroacabadora + rolo); pontes com guindaste; túneis com a tuneladora. Abra o "Ver em 3D" para a frota trabalhar.</div></div>';
  }
  function wire(panel, obj, ctx, salvar) { const s = panel.querySelector('#cv-vel'); if (s) s.addEventListener('change', () => { salvar({ construtora: Object.assign({}, obj.construtora || {}, { velocidade: +s.value || 1 }) }); const H = UD && UD.hubs.get(obj.id); if (H) H.obj.construtora = Object.assign({}, H.obj.construtora || {}, { velocidade: +s.value || 1 }); }); }

  /* ─────────────────────────── registro ─────────────────────────── */
  if (window.InfraTipos && InfraTipos.registrar) {
    InfraTipos.registrar(TIPO, { rotulo: 'Construtora viária (constrói estradas, pontes e túneis)', categoria: 'cidade', especial: true, perfil: { w: 50, d: 36, h: 8, y0: 0, color: 0xf59e0b }, icone: '<path d="M3 21h18M5 21V10l7-5 7 5v11"/><path d="M9 21v-5h6v5"/><path d="M2 14l4-2"/>', build: () => true });
    InfraTipos.registrar('maquina-obra', { rotulo: 'Máquina de obra (escavadeira, motoniveladora, rolo, vibroacabadora, auto de linha…)', categoria: 'cidade', especial: true, perfil: { w: 9, d: 3, h: 3.5, y0: 0, color: 0xf2b705 }, icone: '<rect x="3" y="12" width="10" height="5"/><path d="M13 14h4l3 3M6 12V8h4v4M14 9l5-4"/><circle cx="6" cy="19" r="2"/><circle cx="12" cy="19" r="2"/>', build: () => true });
  }
  if (window.ObjCategorias && ObjCategorias.definir) { ObjCategorias.definir(TIPO, 'cidade'); ObjCategorias.definir('maquina-obra', 'cidade'); }
  OD.registrar(TIPO, { rotulo: 'Construtora viária', padrao: 'sede', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: {
    sede: { rotulo: 'Sede 50 × 36 m — escritório, garagem das máquinas, usina de asfalto e pátio de agregados', w: 50, d: 36, h: 8, build: sede, colisores: (W, D) => [[-W * 0.31, -D * 0.28, W * 0.34, D * 0.4, 7], [W * 0.08, -D * 0.27, W * 0.4, D * 0.42, 7]] },
  } });
  const MED = { escavadeira: [9.5, 3.2, 3.4], motoniveladora: [8.8, 2.6, 3.4], basculante: [8.2, 2.5, 3.2], rolo: [5.6, 2.4, 3.4], vibroacabadora: [6.4, 3.9, 3.3], guindaste: [10, 5.4, 3.6], autoLinha: [18.4, 3.0, 4.6], catenaria: [14.4, 2.9, 4.6] };
  const modelos = {}; Object.keys(B).forEach((k) => { modelos[k] = { rotulo: NOMES[k], w: MED[k][0], d: MED[k][1], h: MED[k][2], build: (P, c) => B[k](P, c.K), colisores: (W, D, H) => [[0, 0, W, D, H || 3]] }; });
  OD.registrar('maquina-obra', { rotulo: 'Máquina de obra', padrao: 'escavadeira', naoApoio: true, semEmpilhar: true, modelos });
  /* hub: novo tipo no UrbanDepartmentHubSystem (mesmo ciclo de vida da polícia e da operadora ferroviária) */
  if (UD) {
    UD.HUB_TIPOS[HUB] = { objTipo: TIPO, rotulo: 'Construtora viária (estradas, pontes e túneis)', robos: 4, raio: 3000, baseW: 5000, roboW: 500 };
    const OP = window.ODOperadora;
    if (OP && OP.classeHub && !OP._cv) { const orig = OP.classeHub; OP.classeHub = (k) => (k === HUB ? RoadCompany : orig(k)); OP._cv = true; }
    UD.instalarPainel(TIPO); setTimeout(() => UD.instalarPainel(TIPO), 1600);
  }
  window.Maquinas = { B, NOMES, criar: criarMaquina, animar: animarMaquina };
  window.ConstrutoraViaria = { RoadCompany, filaEstrada, HUB, TIPO, hub: (id) => (UD ? UD.hubs.get(id) : null), hubs: () => (UD ? [...UD.hubs.values()].filter((h) => h instanceof RoadCompany) : []) };
})();
