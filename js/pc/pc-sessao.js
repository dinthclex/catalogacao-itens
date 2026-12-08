/* js/pc/pc-sessao.js — [166ª rodada, 05/10/2026] Sessão viva de cada computador, tela do monitor = tela do sistema, boot nítido e
 * gerenciamento dos sistemas instalados (window.PCSessao).
 *
 * Pedidos (05/10):
 *  - "No 'Ver em 3D' › 'Modo Navegação', estando no 'Acessar o PC', ao reiniciar, deve ser possível selecionar o sistema. De algum jeito, deve ser
 *    possível trocar os nomes dos sistemas, desinstalá-los e reinstalá-los."
 *    → Gerenciador de inicialização em HTML na própria tela (setas/clique/Enter, contagem pausa ao mexer) com "⚙ Gerenciar sistemas": renomear,
 *      definir padrão, desinstalar e reinstalar (instalação com barra de progresso). obj.pc.sistemas = { win|unix|mac: { nome, instalado } } e
 *      obj.pc.soPadrao. Sem nenhum sistema instalado o boot para no gerenciador ("Nenhum sistema operacional") até reinstalar.
 *  - "A imagem que fica na tela de um pc que foi acessado, deve ser a mesma em que foi deixada ao sair dele."
 *    → o sistema simulado NÃO é mais destruído ao sair do acesso: fica "estacionado" (fora da tela, vivo) e volta igual; e as janelas abertas
 *      ficam salvas no PC (obj.pc.sessao) — recarregar a página com o PC ligado reabre a mesma tela. Reiniciar/desligar volta à tela padrão.
 *  - "Ao acessar o pc, o que é exibido no monitor deve ser o mesmo. Atualmente fica uma tela genérica, deve ser a própria tela daquele pc."
 *    → a textura do monitor no 3D é uma FOTO da tela do sistema daquele PC: o DOM do sistema (Shadow DOM, CSS embutido) é serializado num SVG
 *      <foreignObject>, desenhado num canvas (sem "sujar" o canvas: tudo inline) e enviado como textura — só quando a tela muda (MutationObserver),
 *      no máximo ~1 foto/s por PC e só para monitores a ≤ 14 m da câmera.
 *  - "No modo 'Acessar o PC', ao reiniciar a máquina, a imagem não está muito nítida." → POST, logo, gerenciador de inicialização e carregamento
 *    agora são desenhados em HTML na resolução da tela do usuário (antes aparecia a textura do 3D, de 640 px, ampliada); a textura do 3D também
 *    subiu para 1024 px.
 */
(function () {
  'use strict';
  const S = () => window.PCSim;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASES = ['win', 'unix', 'mac'];
  const NOME_PADRAO = { win: 'Vitral OS', unix: 'Raiz OS', mac: 'Pomar OS' };
  const DESC = { win: 'área de trabalho com barra de tarefas e menu Iniciar', unix: 'shell e terminal (Raiz)', mac: 'dock e barra de menus no topo' };
  const COR = { win: ['#0b3d91', '#3aa0ff'], unix: ['#2c001e', '#e95420'], mac: ['#5b7cfa', '#f6a5c0'] };
  const MARCA = 'ÓRBITA';

  const PCSessao = {
    BASES, NOME_PADRAO,
    _inst: {},     // pcId → { host, inst, so, boot, obs, sujo, img, ver, tFoto }
    _boot: {},     // pcId → número do boot (muda a cada vez que o PC chega na área de trabalho depois de um boot)
    _fase: {},

    // ─────────────── sistemas instalados ───────────────
    sistemas(pc) {
      const d = (pc && pc.pc && pc.pc.sistemas) || {}, pad = (pc && pc.pc && pc.pc.soPadrao) || 'win';
      return BASES.map((b) => ({ base: b, nome: (d[b] && d[b].nome) || NOME_PADRAO[b], instalado: !(d[b] && d[b].instalado === false), padrao: b === pad, instalando: !!(d[b] && d[b].instalando) }));
    },
    instalados(pc) { return this.sistemas(pc).filter((s) => s.instalado && !s.instalando); },
    nomeSO(pcOuId, so) { const pc = typeof pcOuId === 'string' ? S().obj(pcOuId) : pcOuId; const s = this.sistemas(pc).find((x) => x.base === so); return s ? s.nome : NOME_PADRAO[so] || so; },
    _gravarSis(pcId, base, patch) { const pc = S().obj(pcId); if (!pc) return; const d = Object.assign({}, (pc.pc && pc.pc.sistemas) || {}); d[base] = Object.assign({}, d[base] || {}, patch); S().gravarPC(pcId, { sistemas: d }, { rebuild: false }); },
    renomear(pcId, base, nome) { nome = String(nome || '').trim().slice(0, 32); if (!nome) return { ok: false, motivo: 'Nome vazio.' }; this._gravarSis(pcId, base, { nome }); this._invalidarTela(pcId); return { ok: true }; },
    definirPadrao(pcId, base) { S().gravarPC(pcId, { soPadrao: base }, { rebuild: false }); return { ok: true }; },
    desinstalar(pcId, base) {
      const pc = S().obj(pcId); if (!pc) return { ok: false };
      this._gravarSis(pcId, base, { instalado: false });
      // apaga o que era daquele sistema: janelas salvas, posições de ícones, atalhos, nomes de programas
      const p = pc.pc || {}, limpa = (campo) => { const v = Object.assign({}, p[campo] || {}); delete v[base]; return v; };
      S().gravarPC(pcId, { sessao: limpa('sessao'), icones: limpa('icones'), atalhos: limpa('atalhos'), nomesApps: limpa('nomesApps'), ocultos: limpa('ocultos') }, { rebuild: false });
      const inst = this.instalados(S().obj(pcId)); if ((p.soPadrao || 'win') === base && inst.length) this.definirPadrao(pcId, inst[0].base);
      return { ok: true };
    },
    /** Reinstala (ou instala) o sistema: ~4 s de "instalação" (cb(progresso 0..1) a cada passo). */
    reinstalar(pcId, base, cb) {
      this._gravarSis(pcId, base, { instalado: true, instalando: true, nome: (this.sistemas(S().obj(pcId)).find((s) => s.base === base) || {}).nome || NOME_PADRAO[base] });
      const t0 = performance.now(), dur = 4000;
      const passo = () => { const k = Math.min(1, (performance.now() - t0) / dur); if (cb) try { cb(k); } catch (e) { /* ignora */ } if (k < 1) setTimeout(passo, 120); else { this._gravarSis(pcId, base, { instalando: false }); if (cb) try { cb(1, true); } catch (e) { /* ignora */ } } };
      passo(); return { ok: true };
    },

    // ─────────────── sessão viva do sistema (não destruir ao sair) ───────────────
    _parque() { let p = document.getElementById('pcs-parque'); if (!p) { p = document.createElement('div'); p.id = 'pcs-parque'; p.style.cssText = 'position:fixed;left:-20000px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none;visibility:hidden'; document.body.appendChild(p); } return p; },
    /** Instância do sistema do PC (cria se não existir e o PC estiver na área de trabalho). */
    garantir(pcId) {
      const r = S().rt[pcId]; if (!r || r.fase !== 'desktop' || !window.OSComum) return null;
      const so = r.so || 'win', boot = this._boot[pcId] || 0; let c = this._inst[pcId];
      if (c && (c.so !== so || c.boot !== boot)) { this.destruir(pcId); c = null; }
      if (c) return c;
      const host = document.createElement('div'); host.className = 'pcs-host'; host.style.cssText = 'position:absolute;left:0;top:0;width:1280px;height:720px'; this._parque().appendChild(host);
      const inst = OSComum.montar(host, pcId, so, 16 / 9, { silencioso: true }); inst.ajustar(inst.W, inst.H);
      c = this._inst[pcId] = { host, inst, so, boot, sujo: true, ver: 0, tFoto: 0, img: null };
      // volta à tela deixada (mesmo boot): janelas abertas salvas no PC
      const pc = S().obj(pcId), ses = pc && pc.pc && pc.pc.sessao && pc.pc.sessao[so];
      if (ses && ses.boot === this._bootGravado(pc) && inst.restaurar) try { inst.restaurar(ses); } catch (e) { console.warn('[PC] restaurar sessão', e); }
      try { c.obs = new MutationObserver(() => { c.sujo = true; }); c.obs.observe(host.shadowRoot, { subtree: true, childList: true, attributes: true, characterData: true }); } catch (e) { /* ignora */ }
      host.shadowRoot.addEventListener('input', () => { c.sujo = true; }, true);
      return c;
    },
    _bootGravado(pc) { return (pc && pc.pc && pc.pc.bootId) || 0; },
    /** Coloca a tela viva do PC dentro de `tela` (Acessar o PC). */
    anexar(pcId, tela, w, h) { const c = this.garantir(pcId); if (!c) return null; tela.appendChild(c.host); c.host.style.cssText = 'position:absolute;inset:0'; c.inst.ajustar(w, h); c.anexado = true; return c.inst; },
    /** Sai do acesso: a tela fica viva (estacionada) e as janelas são salvas no PC. */
    estacionar(pcId) {
      const c = this._inst[pcId]; if (!c) return; try { c.inst.fecharMenu && c.inst.fecharMenu(); } catch (e) { /* ignora */ }
      this._parque().appendChild(c.host); c.host.style.cssText = 'position:absolute;left:0;top:0;width:1280px;height:720px'; c.inst.ajustar(c.inst.W, c.inst.H); c.anexado = false; c.sujo = true;
      this.salvarSessao(pcId);
    },
    salvarSessao(pcId) {
      const c = this._inst[pcId], pc = S().obj(pcId); if (!c || !pc || !c.inst.estado) return;
      const est = Object.assign(c.inst.estado(), { boot: this._bootGravado(pc) }), sig = JSON.stringify(est); if (sig === c.ultSes) return; c.ultSes = sig;
      const ses = Object.assign({}, (pc.pc && pc.pc.sessao) || {}); ses[c.so] = est;
      S().gravarPC(pcId, { sessao: ses }, { rebuild: false });
    },
    destruir(pcId) { const c = this._inst[pcId]; if (!c) return; try { if (c.obs) c.obs.disconnect(); c.inst.destruir(); } catch (e) { /* ignora */ } if (c.host.parentNode) c.host.parentNode.removeChild(c.host); delete this._inst[pcId]; },
    _invalidarTela(pcId) { const c = this._inst[pcId]; if (c) c.sujo = true; },

    /** Acompanha as fases: reinício/desligamento descarta a sessão (volta à tela padrão no próximo boot). */
    vigiar() {
      const rt = S() && S().rt; if (!rt) return;
      Object.keys(rt).forEach((id) => {
        const f = rt[id].fase, ant = this._fase[id]; if (f === ant) return; this._fase[id] = f;
        if (f === 'desktop' && ant && ant !== 'desktop') {   // chegou na área de trabalho depois de um boot de verdade
          this._boot[id] = (this._boot[id] || 0) + 1; const pc = S().obj(id);
          if (pc && ant !== undefined) { const novo = this._bootGravado(pc) + 1; S().gravarPC(id, { bootId: novo, sessao: {} }, { rebuild: false }); setTimeout(() => { if (window.PCOS) PCOS.som(id, 'inicio'); }, 300); }
        }
        if (ant === 'desktop' && f !== 'desktop') this.destruir(id);
      });
    },

    // ─────────────── foto da tela para o monitor do 3D ───────────────
    _serializar(c) {
      const SR = c.host.shadowRoot; if (!SR) return null; const raiz = SR.getElementById('raiz'); if (!raiz) return null;
      const W = c.inst.W, H = c.inst.H;
      const clone = raiz.cloneNode(true);
      // valores digitados (não viram atributo sozinhos), canvas → imagem
      const orig = raiz.querySelectorAll('input,textarea,select,canvas'), cop = clone.querySelectorAll('input,textarea,select,canvas');
      orig.forEach((o, i) => { const k = cop[i]; if (!k) return; if (o.tagName === 'CANVAS') { try { const im = document.createElement('img'); im.src = o.toDataURL(); im.style.cssText = o.style.cssText; im.width = o.width; im.height = o.height; im.className = o.className; k.replaceWith(im); } catch (e) { /* canvas sujo: fica vazio */ } } else if (o.tagName === 'TEXTAREA') k.textContent = o.value; else if (o.tagName === 'SELECT') { [...k.options].forEach((op, j) => { if (j === o.selectedIndex) op.setAttribute('selected', 'selected'); else op.removeAttribute('selected'); }); } else { k.setAttribute('value', o.value); if (o.checked) k.setAttribute('checked', 'checked'); else k.removeAttribute('checked'); } });
      clone.style.transform = 'none'; clone.style.left = '0'; clone.style.top = '0'; clone.style.position = 'relative';
      const css = [...SR.querySelectorAll('style')].map((s) => s.textContent).join('\n');
      const html = new XMLSerializer().serializeToString(clone);
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px;position:relative;overflow:hidden"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${html.replace(/^<div xmlns="http:\/\/www.w3.org\/1999\/xhtml"/, '<div')}</div></foreignObject></svg>`;
    },
    /** Tira (assíncrono) uma foto nova da tela do PC se mudou. Devolve a última foto pronta (Image) ou null. */
    foto(pcId) {
      const c = this.garantir(pcId); if (!c) return null;
      const agora = performance.now();
      if (c.sujo && !c.ocupado && agora - c.tFoto > 900) {
        c.sujo = false; c.ocupado = true; c.tFoto = agora;
        let svg = null; try { svg = this._serializar(c); } catch (e) { svg = null; }
        if (svg) { const im = new Image(); im.onload = () => { c.img = im; c.ver++; c.ocupado = false; }; im.onerror = () => { c.ocupado = false; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); } else c.ocupado = false;
      }
      return c.img;
    },
    versaoFoto(pcId) { const c = this._inst[pcId]; return c ? c.ver : 0; },

    // ─────────────── telas de boot em HTML (nítidas no "Acessar o PC") ───────────────
    _cssBoot: `.pb{position:absolute;inset:0;overflow:hidden;font:15px system-ui,sans-serif;color:#e5e7eb;background:#000;user-select:none}
      .pb .mono{font:14px "DejaVu Sans Mono",Consolas,monospace;padding:18px 22px;line-height:1.55;color:#d0d0d0;white-space:pre}
      .pb .cen{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
      .pb .gm{position:absolute;inset:0;background:#10141c;display:flex;flex-direction:column;align-items:center;padding-top:5%}
      .pb .gm h2{font-weight:500;margin:0 0 18px;font-size:22px}
      .pb .op{width:62%;padding:12px 18px;margin:5px 0;border-radius:6px;background:#1f2937;cursor:pointer;display:flex;justify-content:space-between;align-items:center;font-size:17px}
      .pb .op.sel{background:#2563eb} .pb .op small{opacity:.75;font-size:12px} .pb .op.off{opacity:.45;cursor:default}
      .pb .rod{position:absolute;bottom:4%;left:0;right:0;text-align:center;font-size:13px;color:#9ca3af}
      .pb button{font:inherit;font-size:13px;padding:5px 12px;border-radius:6px;border:1px solid #4b5563;background:#374151;color:#fff;cursor:pointer}
      .pb button.p{background:#2563eb;border-color:#2563eb} .pb input{font:inherit;font-size:14px;padding:5px 8px;border-radius:6px;border:1px solid #4b5563;background:#111827;color:#fff;width:220px}
      .pb .tab{width:72%;border-collapse:collapse;font-size:14px} .pb .tab td{padding:8px 6px;border-bottom:1px solid #263041} .pb .bar{height:6px;background:#333;border-radius:3px;overflow:hidden;width:30%} .pb .bar i{display:block;height:100%}
      .pb .spin{width:44px;height:44px;border:4px solid rgba(255,255,255,.2);border-top-color:#fff;border-radius:50%;animation:pbg 1s linear infinite}@keyframes pbg{to{transform:rotate(360deg)}}`,
    /** Desenha (ou atualiza) a tela de boot do PC dentro de `tela`. Devolve true se a tela precisa receber cliques/teclas. */
    telaBoot(tela, pcId, fase) {
      const pc = S().obj(pcId), r = S().rt[pcId] || {}; if (!pc) return false;
      let raiz = tela.querySelector('.pb'); if (!raiz) { tela.innerHTML = `<style>${this._cssBoot}</style><div class="pb" tabindex="0"></div>`; raiz = tela.querySelector('.pb'); raiz._sig = ''; }
      const dt = performance.now() - (r.t0 || 0);
      if (fase === 'post' || fase === 'erroPost' || fase === 'semDisco' || fase === 'superaquecido' || fase === 'semPost') {
        const P3 = window.PCSim3D, linhas = (P3 && P3._posLinhas) ? P3._posLinhas(pc, { fase, motivos: (S().estadoDe(S().mapaAtivo(), pc) || {}).motivos }) : [{ t: 'Verificando hardware…' }];
        const n = fase === 'post' ? Math.min(linhas.length, Math.floor(dt / 260) + 1) : linhas.length, sig = fase + n;
        if (raiz._sig !== sig) { raiz._sig = sig; raiz.innerHTML = `<div class="mono">${esc(MARCA + ' BIOS v2.14 — Copyright (C) 2026 ' + MARCA + ' Sistemas')}\n\n${linhas.slice(0, n).map((l) => `<span style="color:${l.cor || '#d0d0d0'}">${esc(l.t)}</span>`).join('\n')}</div>${fase === 'post' ? '<div class="rod" style="text-align:left;padding-left:22px">Pressione DEL para configurar · F11 menu de boot</div>' : ''}${fase === 'semPost' ? '<div class="cen"><div style="opacity:.5">(sem imagem — ventoinhas girando)</div></div>' : ''}`; }
        return false;
      }
      if (fase === 'logo') { if (raiz._sig !== 'logo') { raiz._sig = 'logo'; raiz.innerHTML = `<div class="cen"><svg width="150" height="90" viewBox="-75 -45 150 90"><defs><linearGradient id="pg" x1="0" x2="1"><stop offset="0" stop-color="#6ad1ff"/><stop offset="1" stop-color="#a86bff"/></linearGradient></defs><circle r="30" fill="none" stroke="url(#pg)" stroke-width="5"/><ellipse rx="56" ry="15" fill="none" stroke="url(#pg)" stroke-width="2.5" transform="rotate(-20)"/></svg><div style="font-size:38px;letter-spacing:4px">${MARCA}</div><div style="color:#777;font-size:12px">marca fictícia do simulador</div><div class="spin" style="margin-top:30px"></div></div>`; } return false; }
      if (fase === 'carregando') { const so = r.so || 'win', k = Math.min(1, dt / (S().DUR.carregando || 2200)), bg = so === 'win' ? '#0b1730' : so === 'unix' ? '#1d0a17' : '#000'; raiz.style.background = bg; if (raiz._sig !== 'car' + so) { raiz._sig = 'car' + so; raiz.innerHTML = `<div class="cen"><div style="font-size:34px">${esc(this.nomeSO(pc, so))}</div><div class="bar"><i style="width:0;background:${COR[so][1]}"></i></div><div class="spin"></div></div>`; } const i = raiz.querySelector('.bar i'); if (i) i.style.width = Math.round(k * 100) + '%'; return false; }
      raiz.style.background = '#000';
      if (fase === 'menu') return this._menu(raiz, pc, r, dt);
      if (fase === 'travado') { const so = r.so || 'win'; if (raiz._sig !== 'trav') { raiz._sig = 'trav'; raiz.innerHTML = so === 'win' ? `<div style="position:absolute;inset:0;background:#0a4fb3;padding:7% 8%"><div style="font-size:90px">:(</div><div style="font-size:22px;margin:10px 0">O computador encontrou um problema e precisa ser reiniciado.</div><div style="opacity:.8">Código de parada: ${esc(r.motivo || 'ERRO')} — ${esc(r.motivoTxt || '')}</div></div>` : `<div class="mono">Kernel panic - not syncing: ${esc(r.motivo || 'ERRO')}\n${esc(r.motivoTxt || '')}\n---[ end Kernel panic ]---</div>`; } return false; }
      return false;
    },
    /** Gerenciador de inicialização (dual boot): escolher, contagem regressiva (pausa ao mexer) e "⚙ Gerenciar sistemas". */
    _menu(raiz, pc, r, dt) {
      const sis = this.sistemas(pc), inst = sis.filter((s) => s.instalado && !s.instalando);
      if (r._sel == null || !inst.some((s) => s.base === r._sel)) r._sel = (inst.find((s) => s.padrao) || inst[0] || {}).base || null;
      if (!inst.length) r.menuPausado = true;
      const rest = r.menuPausado ? null : Math.max(0, Math.ceil(((S().DUR.menu || 5000) - dt) / 1000));
      const modo = r._gerenciar ? 'ger' : 'menu', sig = modo + '|' + JSON.stringify(sis) + '|' + r._sel + '|' + rest + '|' + (r._edit || '') + '|' + (r._prog != null ? Math.round(r._prog * 20) : '');
      if (raiz._sig === sig) return true; const foco = raiz.contains(document.activeElement) && document.activeElement.tagName === 'INPUT'; if (foco && r._edit && raiz._sig && raiz._sig.indexOf('|' + r._edit + '|') >= 0) return true;   /* só segura a tela enquanto o nome está sendo digitado */ raiz._sig = sig;
      if (modo === 'menu') {
        raiz.innerHTML = `<div class="gm"><h2>Gerenciador de inicialização ${MARCA}</h2>${inst.length ? inst.map((s) => `<div class="op${s.base === r._sel ? ' sel' : ''}" data-so="${s.base}"><span>${esc(s.nome)}${s.padrao ? ' <small>(padrão)</small>' : ''}</span><small>${esc(DESC[s.base])}</small></div>`).join('') : '<div style="font-size:18px;color:#fca5a5;margin:20px">Nenhum sistema operacional instalado.</div>'}
          <div class="op" data-ger="1" style="margin-top:18px;background:#111827;border:1px solid #374151"><span>⚙ Gerenciar sistemas (renomear, desinstalar, reinstalar)</span><small>G</small></div>
          <div class="rod">${rest != null ? 'Iniciando ' + esc((inst.find((s) => s.base === r._sel) || {}).nome || '') + ' em ' + rest + ' s · ' : ''}↑ ↓ escolhem · Enter inicia · G gerencia</div></div>`;
      } else {
        raiz.innerHTML = `<div class="gm"><h2>⚙ Gerenciar sistemas</h2><table class="tab">${sis.map((s) => `<tr><td style="width:40%">${r._edit === s.base ? `<input type="text" data-nome="${s.base}" value="${esc(s.nome)}" maxlength="32"> <button class="p" data-ok="${s.base}">OK</button>` : `<b>${esc(s.nome)}</b>${s.padrao ? ' <small style="opacity:.7">(padrão)</small>' : ''}<br><small style="opacity:.6">${esc(NOME_PADRAO[s.base])} — ${esc(DESC[s.base])}</small>`}</td>
          <td>${s.instalando ? `Instalando… ${Math.round((r._prog || 0) * 100)} %` : s.instalado ? '<span style="color:#86efac">instalado</span>' : '<span style="color:#fca5a5">não instalado</span>'}</td>
          <td style="text-align:right;white-space:nowrap">${s.instalado && !s.instalando ? `<button data-ren="${s.base}">✏️ Renomear</button> ${s.padrao ? '' : `<button data-pad="${s.base}">★ Padrão</button> `}<button data-des="${s.base}">🗑 Desinstalar</button> <button data-rei="${s.base}">↻ Reinstalar</button>` : s.instalando ? '' : `<button class="p" data-rei="${s.base}">⬇ Instalar</button>`}</td></tr>`).join('')}</table>
          <div style="margin-top:18px"><button class="p" data-volta="1">← Voltar ao menu de inicialização</button></div><div class="rod">Desinstalar apaga as janelas, atalhos e nomes de programas daquele sistema (os arquivos do disco ficam).</div></div>`;
      }
      const P = S(), pcId = pc.id, rerender = () => { raiz._sig = ''; };
      raiz.querySelectorAll('[data-so]').forEach((d) => { d.onclick = () => { if (r._sel === d.dataset.so) P.escolherSO(pcId, d.dataset.so); else { r._sel = d.dataset.so; r.menuPausado = true; rerender(); } }; d.ondblclick = () => P.escolherSO(pcId, d.dataset.so); });
      raiz.querySelectorAll('[data-ger]').forEach((d) => { d.onclick = () => { r._gerenciar = true; r.menuPausado = true; rerender(); }; });
      raiz.querySelectorAll('[data-volta]').forEach((d) => { d.onclick = () => { r._gerenciar = false; r._edit = null; rerender(); }; });
      raiz.querySelectorAll('[data-ren]').forEach((d) => { d.onclick = () => { r._edit = d.dataset.ren; rerender(); setTimeout(() => { const i = raiz.querySelector('[data-nome]'); if (i) { i.focus(); i.select(); } }, 30); }; });
      const okNome = (b) => { const i = raiz.querySelector('[data-nome="' + b + '"]'); if (i) this.renomear(pcId, b, i.value); r._edit = null; rerender(); };
      raiz.querySelectorAll('[data-ok]').forEach((d) => { d.onclick = () => okNome(d.dataset.ok); });
      raiz.querySelectorAll('[data-nome]').forEach((i) => { i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') { i.blur(); okNome(i.dataset.nome); } }; });
      raiz.querySelectorAll('[data-pad]').forEach((d) => { d.onclick = () => { this.definirPadrao(pcId, d.dataset.pad); rerender(); }; });
      raiz.querySelectorAll('[data-des]').forEach((d) => { d.onclick = () => { if (this.instalados(pc).length <= 1 && !confirm('Desinstalar o último sistema? O computador não terá mais o que iniciar.')) return; this.desinstalar(pcId, d.dataset.des); rerender(); }; });
      raiz.querySelectorAll('[data-rei]').forEach((d) => { d.onclick = () => { r._prog = 0; this.reinstalar(pcId, d.dataset.rei, (k) => { r._prog = k; rerender(); }); rerender(); }; });
      if (!raiz._teclas) { raiz._teclas = true; raiz.addEventListener('keydown', (e) => {
        const r2 = S().rt[pcId] || {}, ins = this.instalados(S().obj(pcId)); if (e.target && e.target.tagName === 'INPUT') return;
        if (r2.fase !== 'menu') return; const i = ins.findIndex((s) => s.base === r2._sel);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); if (ins.length) r2._sel = ins[(i + (e.key === 'ArrowDown' ? 1 : ins.length - 1)) % ins.length].base; r2.menuPausado = true; raiz._sig = ''; }
        else if (e.key === 'Enter' && !r2._gerenciar && r2._sel) { e.preventDefault(); e.stopPropagation(); S().escolherSO(pcId, r2._sel); }
        else if ((e.key === 'g' || e.key === 'G') && !r2._gerenciar) { r2._gerenciar = true; r2.menuPausado = true; raiz._sig = ''; }
      }); }
      setTimeout(() => { if (!raiz.contains(document.activeElement)) try { raiz.focus({ preventScroll: true }); } catch (e) { /* ignora */ } }, 0);
      return true;
    },
  };
  window.PCSessao = PCSessao;

  // ─────────────── ganchos: boot (pausa do menu, sem sistema), escolha só de sistema instalado, PCOS ───────────────
  function ganchos() {
    const P = S(); if (!P || P._ses) return; P._ses = true;
    const av = P._avancar; P._avancar = function (o, r, chk, agora) {
      if (r.fase === 'menu' && r.menuPausado) return;
      const f0 = r.fase; av.apply(this, arguments);
      if (f0 !== 'menu' && r.fase === 'menu') { r.menuPausado = false; r._gerenciar = false; r._sel = null; const inst = PCSessao.instalados(o); if (!inst.length) r.menuPausado = true; }
      if (f0 === 'menu' && r.fase === 'carregando') { const inst = PCSessao.instalados(o); if (r._sel && inst.some((s) => s.base === r._sel)) r.so = r._sel; /* contagem esgotada: inicia o selecionado (o padrão, se ninguém mexeu) */ if (!inst.some((s) => s.base === r.so)) { const pad = inst.find((s) => s.padrao) || inst[0]; if (pad) r.so = pad.base; else { r.fase = 'menu'; r.menuPausado = true; } } }
    };
    const esc0 = P.escolherSO; P.escolherSO = function (pcId, so) { const pc = this.obj(pcId); if (pc && !PCSessao.instalados(pc).some((s) => s.base === so)) return; const r = this.rt[pcId]; if (r) { r.menuPausado = false; r._gerenciar = false; } return esc0.apply(this, arguments); };
    // o PC liga já com o sistema PADRÃO selecionado
    const at = P.atualizar; P.atualizar = function () { const res = at.apply(this, arguments); try { PCSessao.vigiar(); } catch (e) { /* ignora */ } return res; };
  }
  function ganchosPCOS() {
    const O = window.PCOS; if (!O || O._ses) return; O._ses = true;
    O.nomeSO = (pcId, so) => PCSessao.nomeSO(pcId, so);
    O.sistemas = (pcId) => PCSessao.sistemas(S().obj(pcId));
    O.renomearSO = (pcId, so, nome) => PCSessao.renomear(pcId, so, nome);
    O.desinstalarSO = (pcId, so) => PCSessao.desinstalar(pcId, so);
    O.reinstalarSO = (pcId, so, cb) => PCSessao.reinstalar(pcId, so, cb);
    O.padraoSO = (pcId, so) => PCSessao.definirPadrao(pcId, so);
    /** Renomeia o computador: hostname (rede) e, se pedido, o nome do objeto no mapa. */
    O.renomearPC = (pcId, nome, tambemObjeto) => {
      const h = String(nome || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 15); if (!h) return { ok: false, motivo: 'Use letras, números e hífen (até 15).' };
      const r = O.definirRede(pcId, { hostname: h }); if (tambemObjeto) S().paraTodos(pcId, (o) => { o.nome = String(nome).slice(0, 40); });
      if (tambemObjeto) S().salvar(); return Object.assign({ ok: true }, r || {});
    };
  }
  ganchos(); ganchosPCOS(); document.addEventListener('DOMContentLoaded', () => { ganchos(); ganchosPCOS(); });
  // salva a sessão de tempos em tempos (o usuário pode fechar a página com o PC ligado)
  setInterval(() => { Object.keys(PCSessao._inst).forEach((id) => { const c = PCSessao._inst[id]; if (c) try { PCSessao.salvarSessao(id); } catch (e) { /* ignora */ } }); }, 15000);
})();
