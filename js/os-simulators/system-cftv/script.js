/* js/os-simulators/system-cftv/script.js — [162ª rodada, 05/10/2026] Software de monitoramento "Central CFTV" (window.CFTVApp).
 *
 * Pedido (prompt 9): "interface genérica de monitoramento em js/os-simulators/system-cftv/ [...] mosaico de telas (2×2 ou 3×3) com as imagens dos
 * RenderTargets das câmeras IP do cenário [...] clicar numa câmera do mosaico para expandi-la, girar a câmera física por comandos PTZ (Tween.js) e
 * alterar configurações de gravação". Prompt 10: aba "Controle de Acessos Periféricos" (js/os-simulators/system-cftv/gate-control.js).
 *
 * Abre de dois jeitos (o mesmo programa):
 *   1. clicando no MONITOR DA GUARITA (objeto "Central de monitoramento — NVR + monitor 43″") no 3D → janela flutuante do app;
 *   2. como programa "Central CFTV" nos sistemas simulados dos PCs (Vitral, Raiz e Pomar OS — "Acessar o PC"), registrado em OSComum.registrarApp.
 * O app vê só as câmeras que o PC/NVR ALCANÇA PELA REDE (mesma BFS do ping); as outras aparecem "SEM CONEXÃO". O vídeo é copiado do render target da
 * câmera para um <canvas> (≤ 5 quadros/s por quadro do mosaico) e só enquanto o app está aberto (CameraEngine.assinarCanvas) — fechar o app libera.
 * Abas: 📹 Mosaico · 🚨 Alarme · 🪪 Acesso · 🚧 Controle de Acessos Periféricos · ⚙️ Sistema.
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS = `.cf{font:12.5px system-ui,sans-serif;color:#e5e7eb;background:#0d1117;height:100%;display:flex;flex-direction:column;min-height:0}
  .cf-abas{display:flex;gap:2px;background:#161b22;padding:4px 4px 0;flex-wrap:wrap}.cf-aba{background:#21262d;color:#c9d1d9;border:0;padding:6px 10px;border-radius:6px 6px 0 0;cursor:pointer;font-size:12px}
  .cf-aba.on{background:#0d1117;color:#fff;font-weight:600}.cf-corpo{flex:1;overflow:auto;padding:8px;min-height:0}
  .cf-grade{display:grid;gap:4px}.cf-tile{position:relative;background:#000;aspect-ratio:16/9;border:2px solid #222;cursor:pointer;overflow:hidden}
  .cf-tile canvas{width:100%;height:100%;display:block;image-rendering:auto}.cf-tile.alerta{border-color:#ff3b3b;animation:cfp .5s infinite alternate}
  @keyframes cfp{to{border-color:#5a0000}}.cf-rot{position:absolute;left:4px;top:3px;font:11px monospace;background:rgba(0,0,0,.5);padding:1px 4px;color:#e5e7eb}
  .cf-rec{position:absolute;right:4px;top:3px;font:11px monospace;color:#ef4444}.cf-msg{position:absolute;left:0;right:0;top:45%;text-align:center;font:12px monospace;color:#fbbf24}
  .cf-card{background:#161b22;border:1px solid #30363d;border-radius:8px;padding:8px;margin:0 0 8px}.cf-lin{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 0}
  .cf-mut{color:#8b949e;font-size:11.5px}.cf-chip{background:#21262d;border:1px solid #30363d;border-radius:10px;padding:1px 7px;font-size:11px}
  .cf-bt{background:#21262d;color:#e5e7eb;border:1px solid #30363d;border-radius:6px;padding:4px 9px;cursor:pointer;font-size:12px}.cf-bt:disabled{opacity:.45;cursor:default}
  .cf-p{background:#1f6feb;border-color:#1f6feb}.cf-perigo{background:#b62324;border-color:#b62324}.cf-in{background:#0d1117;color:#e5e7eb;border:1px solid #30363d;border-radius:5px;padding:3px 6px;font-size:12px}
  .cf-alerta{background:#3d0b0b;border:1px solid #ff3b3b;color:#ffb4b4;border-radius:6px;padding:6px 8px;margin:4px 0;font-weight:600}
  .cf-ok{color:#3fb950}.cf-err{color:#f85149}table.cf-t{width:100%;border-collapse:collapse;font-size:11.5px}.cf-t td,.cf-t th{border-bottom:1px solid #30363d;padding:3px;text-align:left}
  .cf-ptz{display:grid;grid-template-columns:repeat(3,34px);gap:3px}.cf-ptz .cf-bt{padding:4px 0}`;

  const CFTVApp = {
    /** Monta o programa em `host`. opc = { origemId (PC ou NVR), titulo } → { destruir() } */
    montar(host, opc = {}) {
      const IT = window.InfraTipos, CE = window.CameraEngine, SM = window.SecurityManager, NM = window.NetworkManager, IR = window.InfraRede;
      const raiz = document.createElement('div'); raiz.className = 'cf'; raiz.innerHTML = `<style>${CSS}</style><div class="cf-abas"></div><div class="cf-corpo"></div>`; host.appendChild(raiz);
      const abas = raiz.querySelector('.cf-abas'), corpo = raiz.querySelector('.cf-corpo');
      const ABAS = [['mosaico', '📹 Mosaico'], ['alarme', '🚨 Alarme'], ['acesso', '🪪 Acesso'], ['cancelas', '🚧 Controle de Acessos Periféricos'], ['sistema', '⚙️ Sistema']];
      let aba = opc.aba || 'mosaico', layout = 4, pagina = 0, foco = null, vivo = true, sigAba = '';
      const map = () => IT.mapaAtivo(), origem = () => opc.origemId && IT.obj(opc.origemId, map());
      const desenharAbas = () => { abas.innerHTML = ABAS.map(([k, r]) => `<button class="cf-aba${k === aba ? ' on' : ''}" data-a="${k}">${r}${k === 'alarme' && SM && SM.estado() === 'TRIGGERED' ? ' 🔴' : ''}</button>`).join(''); abas.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { aba = b.getAttribute('data-a'); sigAba = ''; desenharAbas(); desenhar(); }; }); };
      /** Câmeras visíveis para este PC/NVR: { o, alcanca, online } */
      let cache = null;   // rede/energia reavaliadas no máximo 1×/s (BFS por câmera)
      const cameras = () => { const agora = performance.now(); if (cache && agora - cache.t < 1000) return cache.v; const m = map(), org = origem(); const v = CE.cameras(m).map((o) => { const on = CE.online(m, o); return { o, online: on, alcanca: on && (!org || NM.alcanca(m, org, o)) }; }); cache = { t: agora, v }; return v; };

      // ─────── mosaico ───────
      const tiles = [];
      function mosaico() {
        const cams = cameras(), lista = foco ? cams.filter((x) => x.o.id === foco) : cams.slice(pagina * layout, pagina * layout + layout);
        const sig = JSON.stringify([aba, layout, pagina, foco, cams.map((x) => [x.o.id, x.alcanca, x.o.nome])]); if (sig === sigAba) return; sigAba = sig;
        const n = foco ? 1 : layout, lado = Math.round(Math.sqrt(n)), paginas = Math.max(1, Math.ceil(cams.length / layout));
        tiles.length = 0;
        corpo.innerHTML = `<div class="cf-lin"><b>${cams.length} câmera(s)</b>${foco ? '<button class="cf-bt" id="cf-volta">⬅ Voltar ao mosaico</button>' : `<span class="cf-mut">Layout</span>${[1, 4, 9].map((v) => `<button class="cf-bt${v === layout ? ' cf-p' : ''}" data-l="${v}">${v === 1 ? '1×1' : v === 4 ? '2×2' : '3×3'}</button>`).join('')}${paginas > 1 ? `<span class="cf-mut">Página</span><button class="cf-bt" id="cf-pa">◀</button><span>${pagina + 1}/${paginas}</span><button class="cf-bt" id="cf-pp">▶</button>` : ''}`}<span class="cf-mut" id="cf-av"></span></div>
          <div class="cf-grade" style="grid-template-columns:repeat(${lado},1fr)">${Array.from({ length: n }, (_, i) => { const x = lista[i]; return `<div class="cf-tile" data-t="${i}" ${x ? `data-cam="${x.o.id}" title="Clique para expandir"` : ''}><canvas width="320" height="180"></canvas><span class="cf-rot">${x ? 'CAM ' + String(pagina * layout + i + 1).padStart(2, '0') + ' ' + esc((x.o.nome || '').slice(0, 18)) : '— vazio —'}</span>${x && CE.dados(x.o).gravacao.modo !== 'desligada' ? '<span class="cf-rec">● REC</span>' : ''}<span class="cf-msg"></span></div>`; }).join('')}</div>
          ${foco ? painelCamera(foco) : ''}`;
        corpo.querySelectorAll('.cf-tile').forEach((t, i) => { const x = lista[i]; tiles.push({ el: t, cv: t.querySelector('canvas'), msg: t.querySelector('.cf-msg'), cam: x || null }); if (x) t.onclick = () => { if (!foco) { foco = x.o.id; sigAba = ''; mosaico(); } }; });
        corpo.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => { layout = +b.getAttribute('data-l'); pagina = 0; sigAba = ''; mosaico(); }; });
        const q = (s) => corpo.querySelector(s);
        if (q('#cf-volta')) q('#cf-volta').onclick = () => { foco = null; sigAba = ''; mosaico(); };
        if (q('#cf-pa')) q('#cf-pa').onclick = () => { pagina = Math.max(0, pagina - 1); sigAba = ''; mosaico(); };
        if (q('#cf-pp')) q('#cf-pp').onclick = () => { pagina = Math.min(paginas - 1, pagina + 1); sigAba = ''; mosaico(); };
        if (foco) ligarCamera(foco);
        tiles.forEach((t) => { if (t.cam && t.cam.alcanca) CE.assinarCanvas(t.cam.o.id, t.cv); });
      }
      function painelCamera(id) {
        const o = IT.obj(id, map()); if (!o) return ''; const s = CE.spec(o), d = CE.dados(o), gr = d.gravacao, ip = IR.rede(o).ip;
        const gbDia = gr.modo === 'desligada' ? 0 : (s.ptz ? 4 : 2) * 1e6 / 8 * 86400 / 1e9 * (gr.modo === 'movimento' ? 0.3 : 1);   // H.265: ~2 Mb/s (2 MP) / ~4 Mb/s (4 MP); por movimento ≈ 30 %
        return `<div class="cf-card"><div class="cf-lin"><b>${esc(o.nome || s.rotulo)}</b><span class="cf-chip">${esc(s.rotulo)}</span><span class="cf-chip">IP ${esc(ip)}</span><span class="cf-chip">${esc(s.resolucao)}</span></div>
          <div class="cf-lin"><div class="cf-ptz"><span></span><button class="cf-bt" data-p="0,-5">▲</button><span></span><button class="cf-bt" data-p="-${s.ptz ? 15 : 5},0">◀</button><button class="cf-bt" data-p="home">⌂</button><button class="cf-bt" data-p="${s.ptz ? 15 : 5},0">▶</button><span></span><button class="cf-bt" data-p="0,5">▼</button><span></span></div>
            <div><div class="cf-mut">${s.ptz ? 'PTZ: pan 360°, tilt −15° a 90°, zoom óptico até ' + s.zoomMax + '×' : 'Câmera fixa: ajuste fino da mira (instalação)'}</div>
            <div class="cf-lin"><span class="cf-mut">Pan ${Math.round(d.pan)}° · Tilt ${Math.round(d.tilt)}° · Zoom ${String(Math.round(d.zoom * 10) / 10).replace('.', ',')}×</span>${s.zoomMax > 1 ? '<button class="cf-bt" data-z="0.8">－</button><button class="cf-bt" data-z="1.25">＋</button>' : ''}</div>
            ${s.ptz ? `<div class="cf-lin"><span class="cf-mut">Presets</span>${[[0, 20, 1], [90, 25, 1], [180, 25, 1], [270, 25, 1]].map(([p, t, z], i) => `<button class="cf-bt" data-pre="${p},${t},${z}">${i + 1}</button>`).join('')}</div>` : ''}</div></div>
          <div class="cf-lin"><span class="cf-mut">Gravação</span><select class="cf-in" id="cf-gm">${[['continua', 'Contínua'], ['movimento', 'Por detecção de movimento'], ['desligada', 'Desligada']].map(([v, r]) => `<option value="${v}"${gr.modo === v ? ' selected' : ''}>${r}</option>`).join('')}</select><span class="cf-mut">Retenção</span><select class="cf-in" id="cf-gd">${[7, 15, 30, 60, 90].map((v) => `<option value="${v}"${+gr.dias === v ? ' selected' : ''}>${v} dias</option>`).join('')}</select>
            <span class="cf-mut">≈ ${gbDia.toFixed(1).replace('.', ',')} GB/dia · ${(gbDia * (+gr.dias || 30) / 1000).toFixed(2).replace('.', ',')} TB no NVR (H.265)</span></div></div>`;
      }
      function ligarCamera(id) {
        corpo.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { const v = b.getAttribute('data-p'); if (v === 'home') CE.ptz(id, { preset: { pan: 0, tilt: (CE.spec(IT.obj(id)) || {}).tilt || 20, zoom: 1 } }); else { const [p, t] = v.split(',').map(Number); CE.ptz(id, { dPan: p, dTilt: t }); } setTimeout(() => { sigAba = ''; mosaico(); }, 1200); }; });
        corpo.querySelectorAll('[data-z]').forEach((b) => { b.onclick = () => { CE.ptz(id, { dZoom: +b.getAttribute('data-z') }); setTimeout(() => { sigAba = ''; mosaico(); }, 700); }; });
        corpo.querySelectorAll('[data-pre]').forEach((b) => { b.onclick = () => { const [p, t, z] = b.getAttribute('data-pre').split(',').map(Number); CE.ptz(id, { preset: { pan: p, tilt: t, zoom: z } }); setTimeout(() => { sigAba = ''; mosaico(); }, 2500); }; });
        const gm = corpo.querySelector('#cf-gm'), gd = corpo.querySelector('#cf-gd'), grava = () => { const o = IT.obj(id); CE.gravarConfig(id, { gravacao: Object.assign({}, CE.dados(o).gravacao, { modo: gm.value, dias: +gd.value }) }); sigAba = ''; mosaico(); };
        if (gm) gm.onchange = grava; if (gd) gd.onchange = grava;
      }
      /** Atualização (5×/s): pede as imagens, estática nas câmeras sem sinal, borda vermelha nas do cômodo violado. */
      function tickMosaico() {
        const alertas = SM ? SM.camerasEmAlerta() : new Set(), noite = !!(window.TimeManager && TimeManager.estado.noite), v3d = !!(window.View3D && View3D._running);
        const av = corpo.querySelector('#cf-av'); if (av) av.textContent = v3d ? '' : '(o vídeo ao vivo aparece com o "Ver em 3D" aberto)';
        tiles.forEach((t) => {
          if (!t.cam) return; t.el.classList.toggle('alerta', alertas.has(t.cam.o.id)); t.cv._ir = noite;
          if (t.cam.alcanca && v3d) { CE.solicitar(t.cam.o.id); t.msg.textContent = ''; return; }
          t.msg.textContent = t.cam.online ? 'SEM CONEXÃO' : 'CÂMERA OFFLINE'; const g = t.cv.getContext('2d'), img = g.createImageData(160, 90);
          for (let i = 0; i < img.data.length; i += 4) { const v = 20 + Math.random() * 150; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
          t.cv.width = 160; t.cv.height = 90; g.putImageData(img, 0, 0);
        });
      }

      // ─────── alarme ───────
      function alarme() {
        const m = map(), d = SM.dados(m), al = d.alarme, c = SM.centralOk(m);
        const sensores = (m.objects || []).filter((o) => /^sensor_/.test(o.tipo));
        const sig = JSON.stringify([aba, al.estado, d.eventos.length, sensores.map((s) => [s.id, !!s._detectando]), c.ok, c.bateria]); if (sig === sigAba) return; sigAba = sig;
        corpo.innerHTML = `${al.estado === 'TRIGGERED' ? `<div class="cf-alerta">🚨 ALARME DISPARADO — ${esc((d.eventos.find((e) => e.tipo === 'disparo') || {}).texto || '')}</div>` : ''}
          <div class="cf-card"><div class="cf-lin"><b>Central de alarme</b><span class="cf-chip">${c.ok ? (c.bateria ? '🔋 na bateria' : '🟢 ligada') : '🔴 ' + esc(c.motivo)}</span><span class="cf-chip">Estado: <b>${esc(SM.ROT[al.estado])}</b></span></div>
          <div class="cf-lin"><input class="cf-in" id="cf-senha" type="password" placeholder="senha (padrão 1234)" style="width:150px"><button class="cf-bt cf-p" id="cf-armar" ${al.estado === 'DISARMED' ? '' : 'disabled'}>Armar</button><button class="cf-bt cf-perigo" id="cf-desarmar" ${al.estado === 'DISARMED' ? 'disabled' : ''}>Desarmar</button><label class="cf-mut"><input type="checkbox" id="cf-mudo" ${al.mudo ? 'checked' : ''}> silenciar sirene</label></div>
          <div class="cf-mut">Tempo de saída: ${al.atrasoSaida} s. Sensores de presença (IVP) disparam com movimento no setor de 90° até 12 m (sem parede no caminho); sensores magnéticos, com a porta/janela aberta.</div></div>
          <div class="cf-card"><b>Sensores (${sensores.length})</b><table class="cf-t">${sensores.map((s) => `<tr><td>${s.tipo === 'sensor_ivp' ? '📡' : '🧲'} ${esc(s.nome || s.tipo)}</td><td>${esc(SM.comodoDe(m, s) || '')}</td><td>${s._detectando ? '<b class="cf-err">detectando</b>' : '<span class="cf-ok">normal</span>'}</td></tr>`).join('') || '<tr><td class="cf-mut">Nenhum sensor no mapa.</td></tr>'}</table></div>
          <div class="cf-card"><b>Eventos</b><table class="cf-t">${d.eventos.slice(0, 30).map((e) => `<tr><td style="white-space:nowrap">${esc(e.hora || '')}</td><td>${esc(e.texto)}</td></tr>`).join('') || '<tr><td class="cf-mut">Sem eventos.</td></tr>'}</table></div>`;
        const q = (s) => corpo.querySelector(s), r = (x) => { if (!x.ok && window.InfraUI) InfraUI.toast(x.motivo, 'error'); sigAba = ''; alarme(); desenharAbas(); };
        q('#cf-armar').onclick = () => r(SM.armar(q('#cf-senha').value || d.alarme.senha));
        q('#cf-desarmar').onclick = () => r(SM.desarmar(q('#cf-senha').value));
        q('#cf-mudo').onchange = (e) => { d.alarme.mudo = e.target.checked; SM.salvar(m); };
      }

      // ─────── acesso ───────
      function acesso() {
        const m = map(), d = SM.dados(m), disp = (m.objects || []).filter((o) => o.tipo === 'catraca' || o.tipo === 'leitor_biometrico'), srv = SM.servidor(m);
        const sig = JSON.stringify([aba, d.acessos.length, d.usuarios, disp.map((o) => [o.id, IR.energizado(m, o).ok, (o.acesso || {}).falha]), !!srv]); if (sig === sigAba) return; sigAba = sig;
        corpo.innerHTML = `<div class="cf-card"><div class="cf-lin"><b>Servidor de autenticação</b><span class="cf-chip">${srv ? (IR.energizado(m, srv).ok ? '🟢 ' + esc(IR.rede(srv).ip) : '🔴 sem energia') : 'nenhum — os equipamentos usam a lista local'}</span></div></div>
          <div class="cf-card"><b>Simular passagem</b><div class="cf-lin"><select class="cf-in" id="cf-disp">${disp.map((o) => `<option value="${o.id}">${o.tipo === 'catraca' ? '🚪 ' : '🖐 '}${esc(o.nome || o.tipo)}</option>`).join('') || '<option value="">(nenhuma catraca/leitor)</option>'}</select><select class="cf-in" id="cf-usu">${d.usuarios.map((u) => `<option value="${u.id}">${esc(u.nome)} — ${esc(u.cracha)}</option>`).join('')}<option value="__x">Crachá desconhecido</option></select><select class="cf-in" id="cf-met"><option value="cracha">Crachá RFID</option><option value="biometria">Biometria</option></select><button class="cf-bt cf-p" id="cf-pass">Passar</button></div><div id="cf-res"></div>
          ${disp.filter((o) => o.tipo === 'catraca').map((o) => `<div class="cf-lin cf-mut">${esc(o.nome || 'Catraca')}: na falta de energia <select class="cf-in" data-falha="${o.id}"><option value="fechada"${((o.acesso || {}).falha || 'fechada') === 'fechada' ? ' selected' : ''}>trava (falha fechada)</option><option value="liberada"${(o.acesso || {}).falha === 'liberada' ? ' selected' : ''}>libera o giro</option></select> · energia ${IR.energizado(m, o).ok ? '🟢' : '🔴'}</div>`).join('')}</div>
          <div class="cf-card"><b>Usuários</b><table class="cf-t">${d.usuarios.map((u) => `<tr><td>${esc(u.nome)}</td><td>${esc(u.cracha)}</td><td>${u.digital ? '🖐 digital' : '—'}</td><td>${u.permitido === 'todas' ? 'todos os acessos' : (u.permitido || []).length + ' acesso(s)'}</td><td><label class="cf-mut"><input type="checkbox" data-u-at="${u.id}" ${u.ativo ? 'checked' : ''}> ativo</label></td></tr>`).join('')}</table>
          <div class="cf-lin"><input class="cf-in" id="cf-nnome" placeholder="Nome"><input class="cf-in" id="cf-ncr" placeholder="Crachá" style="width:80px"><label class="cf-mut"><input type="checkbox" id="cf-ndig"> digital</label><label class="cf-mut"><input type="checkbox" id="cf-ntodas" checked> todos os acessos</label><button class="cf-bt" id="cf-nadd">＋ Cadastrar</button></div></div>
          <div class="cf-card"><b>Registro de acessos</b><table class="cf-t">${d.acessos.slice(0, 25).map((a) => `<tr><td>${esc(a.hora)}</td><td>${esc(a.dispositivo)}</td><td>${esc(a.usuario)}</td><td>${a.metodo === 'biometria' ? '🖐' : '🪪'}</td><td class="${a.ok ? 'cf-ok' : 'cf-err'}">${a.ok ? 'LIBERADO' : 'NEGADO'}</td><td class="cf-mut">${esc(a.motivo)}</td></tr>`).join('') || '<tr><td class="cf-mut">Nenhum acesso ainda.</td></tr>'}</table></div>`;
        const q = (s) => corpo.querySelector(s);
        q('#cf-pass').onclick = () => { const id = q('#cf-disp').value; if (!id) return; const uv = q('#cf-usu').value, r = SM.passagem(id, uv === '__x' ? { cracha: '555555', metodo: q('#cf-met').value } : { usuarioId: uv, metodo: q('#cf-met').value }); sigAba = ''; acesso(); corpo.querySelector('#cf-res').innerHTML = `<div class="${r.ok ? 'cf-ok' : 'cf-err'}" style="font-weight:600">${r.ok ? '✅ LIBERADO' : '⛔ NEGADO'} — ${esc(r.motivo || r.via || '')}</div>`; };
        corpo.querySelectorAll('[data-falha]').forEach((s) => { s.onchange = () => { IT.gravar(s.getAttribute('data-falha'), 'acesso', { falha: s.value }, { refazer: false }); sigAba = ''; }; });
        corpo.querySelectorAll('[data-u-at]').forEach((c) => { c.onchange = () => { const u = d.usuarios.find((x) => x.id === c.getAttribute('data-u-at')); if (u) u.ativo = c.checked; SM.salvar(m); }; });
        q('#cf-nadd').onclick = () => { const nome = q('#cf-nnome').value.trim(), cr = q('#cf-ncr').value.trim(); if (!nome || !cr) return; d.usuarios.push({ id: 'u' + Math.random().toString(36).slice(2, 7), nome, cracha: cr, digital: q('#cf-ndig').checked, permitido: q('#cf-ntodas').checked ? 'todas' : [], ativo: true }); SM.salvar(m); sigAba = ''; acesso(); };
      }

      // ─────── sistema ───────
      function sistema() {
        const m = map(), s = SM.serialize(m), sig = JSON.stringify([aba, s.cameras, s.portasOcupadas]); if (sig === sigAba) return; sigAba = sig;
        corpo.innerHTML = `<div class="cf-card"><b>Câmeras (links IP)</b><table class="cf-t">${s.cameras.map((c) => { const o = IT.obj(c.id, m); return `<tr><td>${esc(c.nome || '')}</td><td>${esc(c.ip)}</td><td>${CE.online(m, o) ? '<span class="cf-ok">online</span>' : '<span class="cf-err">offline</span>'}</td><td class="cf-mut">${esc(IR.energizado(m, o).motivo || IR.energizado(m, o).fonte)}</td></tr>`; }).join('') || '<tr><td class="cf-mut">Nenhuma câmera.</td></tr>'}</table></div>
          <div class="cf-card"><b>Portas ocupadas pelos equipamentos de segurança</b><table class="cf-t">${s.portasOcupadas.map((p) => `<tr><td>${esc(p.nome)}</td><td>→ ${esc(p.equipamentoNome)}</td><td>porta ${esc(String(p.porta).replace(/^p/, ''))}</td></tr>`).join('') || '<tr><td class="cf-mut">Nenhum cabo de rede ligado ainda.</td></tr>'}</table></div>`;
      }

      function desenhar() { if (!vivo) return; try { if (aba === 'mosaico') mosaico(); else if (aba === 'alarme') alarme(); else if (aba === 'acesso') acesso(); else if (aba === 'cancelas') { if (sigAba !== 'cancelas') { corpo.innerHTML = ''; sigAba = 'cancelas'; } window.GateControlUI.render(corpo, opc.origemId); } else sistema(); } catch (e) { corpo.innerHTML = '<p class="cf-err">Erro: ' + esc(e.message) + '</p>'; console.error(e); } }
      desenharAbas(); desenhar();
      const h1 = setInterval(() => { if (!raiz.isConnected) { clearInterval(h1); return; } desenhar(); if (aba === 'mosaico') tickMosaico(); }, 200);
      const h2 = setInterval(() => { if (!raiz.isConnected) { clearInterval(h2); return; } desenharAbas(); }, 1500);
      const off = SM ? SM.on((ev) => { if (vivo && ev.tipo === 'disparo') { aba = 'mosaico'; foco = null; sigAba = ''; desenharAbas(); desenhar(); } }) : null;   // disparo: volta ao mosaico (quadros do cômodo violado piscam em vermelho)
      return { raiz, destruir() { vivo = false; clearInterval(h1); clearInterval(h2); if (off) off(); raiz.remove(); } };
    },
    /** Janela flutuante (clique no monitor da guarita no 3D). */
    abrirPainel(monitorId, aba) {
      if (!window.InfraUI) return; const p = InfraUI.painel('cftv-painel', '📹 Central CFTV — ' + ((window.InfraTipos && InfraTipos.obj(monitorId) || {}).nome || 'monitoramento'), { largura: 760, aoFechar: () => { if (this._inst) this._inst.destruir(); this._inst = null; } });
      p.el.style.height = 'min(620px, calc(100vh - 90px))'; p.corpo.style.padding = '0'; p.corpo.style.height = '100%';
      if (this._inst) this._inst.destruir(); p.corpo.innerHTML = '';
      this._inst = this.montar(p.corpo, { origemId: monitorId, aba });
    },
  };
  window.CFTVApp = CFTVApp;

  // programa "Central CFTV" nos sistemas simulados dos PCs (aparece quando há câmeras no mapa)
  function registrarNoSO() {
    if (!window.OSComum || !OSComum.registrarApp || CFTVApp._reg) return; CFTVApp._reg = true;
    OSComum.registrarApp('cftv', { titulo: 'Central CFTV', icone: '📹', w: 820, h: 560, visivel: () => { const m = window.InfraTipos && InfraTipos.mapaAtivo(); return !!(m && (m.objects || []).some((o) => window.CameraEngine && CameraEngine.ehCamera(o.tipo) || o.tipo === 'cancela_auto' || o.tipo === 'alarme_central')); },
      render(c, j, extra, ctx) { c.style.padding = '0'; c.style.height = '100%'; const inst = CFTVApp.montar(c, { origemId: ctx.PC }); const f0 = j.fim; j.fim = () => { inst.destruir(); if (f0) f0(); }; } });
  }
  registrarNoSO(); document.addEventListener('DOMContentLoaded', registrarNoSO);

  // clique no monitor da guarita (3D) abre o programa
  function ganchoMonitor() { const d = window.ObjectTypes && ObjectTypes.get('monitor_cftv'); if (!d || d._cftv) return; d._cftv = true; d.clique3D = (entity) => { CFTVApp.abrirPainel(entity.id); return true; }; }
  ganchoMonitor(); document.addEventListener('DOMContentLoaded', ganchoMonitor);
})();
/* [162ª] botão "📹 CFTV" do 3D e seção nas Configurações 3D */
(function () {
  'use strict';
  const mon = () => { const m = window.InfraTipos && InfraTipos.mapaAtivo(); const o = m && (m.objects || []).find((x) => x.tipo === 'monitor_cftv'); return o ? o.id : null; };
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-cftv'); if (b && window.CFTVApp) { e.stopPropagation(); CFTVApp.abrirPainel(mon()); } }, true);
  if (window.MapConfigExtras) MapConfigExtras.registrar({
    id: 'seguranca', ordem: 20,
    html: () => `<div class="mapconfig-section"><h4>🛡️ Segurança eletrônica e infraestrutura</h4><span class="d" style="display:block;margin-bottom:6px">Câmeras IP, alarme, catracas e cancelas (Objetos › 🛡️ Segurança Eletrônica). O modo debug mostra os cones dos sensores, os laços indutivos das cancelas e as etiquetas de texto. A rede anti-pássaros (tela antipombos) e o passarinheiro ficam em Objetos › 🏗️ Estrutura e Acabamento: no Ver em 3D, clique nas superfícies para colocar os ganchos e a rede de corda cobre a região entre eles.</span>
      <label class="radio-opt"><input type="checkbox" id="mc-infra-dbg" ${window.InfraDebug && InfraDebug.ativo ? 'checked' : ''}><span><span class="t">Modo debug (isDebugMode)</span></span></label>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn secondary sm" id="mc-cftv">📹 Central CFTV</button><button type="button" class="btn secondary sm" id="mc-rede-antipassaros" title="Abre o modo de colocar ganchos no Ver em 3D (precisa estar com o Ver em 3D aberto)">🕊️ Rede anti-pássaros: colocar ganchos</button><button type="button" class="btn secondary sm" id="mc-etq">🏷️ Etiquetas</button></div></div>`,
    wire: (modal) => {
      modal.querySelector('#mc-infra-dbg')?.addEventListener('change', () => window.InfraDebug && InfraDebug.alternar());
      modal.querySelector('#mc-cftv')?.addEventListener('click', () => window.CFTVApp && CFTVApp.abrirPainel(mon()));
      modal.querySelector('#mc-rede-antipassaros')?.addEventListener('click', () => window.ODRedeAntipassaros && ODRedeAntipassaros.iniciar(null));   /* [253ª] substitui as redes de proteção antigas */
      modal.querySelector('#mc-etq')?.addEventListener('click', () => window.LabelUI && LabelUI.abrir());
    },
  });
})();
