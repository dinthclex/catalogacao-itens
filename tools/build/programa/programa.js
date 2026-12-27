/* programa/programa.js: a janela do programa */
(async function () {
  'use strict';
  const { h, api, trabalho, manterVivo, formulario, andamento, resultado, ligado, num, tam } = window.TELA, C = window.COMPOR, $ = (id) => document.getElementById(id);
  const F = formulario(() => { $('compor').disabled = F.invalidos.size > 0 && !rodando; document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('falta', [...F.invalidos].some((i) => C.POR_ID[i].grupo === b.dataset.g))); }); let rodando = false;
  const secoes = {}; C.GRUPOS.forEach((g) => { const s = h('section', { hidden: true }, h('h2', {}, g.rotulo), h('p', {}, g.texto)); F.grupo(g.id, s); secoes[g.id] = s; $('campos').append(s); $('grupos').append(h('button', { type: 'button', 'data-g': g.id, onclick: () => ir(g.id) }, g.rotulo)); });
  function ir(g) { for (const k in secoes) secoes[k].hidden = k !== g; document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.g === g)); $('campos').scrollTop = 0; }
  ir('projeto');
  if (!ligado) { $('vazio').replaceChildren(h('h3', {}, 'O programa precisa ser aberto pelo atalho'), h('p', { class: 'nota' }, 'Use abrir-programa.bat no Windows ou abrir-programa.sh no Linux e no macOS. Este arquivo sozinho só mostra as opções.')); ['compor', 'analisar', 'salvar', 'perfil'].forEach((i) => { $(i).disabled = true; }); F.usar({}); return; }
  manterVivo();
  async function perfis(qual) { const e = await api('estado'); $('perfil').replaceChildren(...e.perfis.map((p) => h('option', { value: p.id, title: p.descricao }, p.nome)), h('option', { value: 'nenhum' }, 'Começar do zero')); $('perfil').value = qual || (e.perfis.some((p) => p.id === 'catalogacao-itens') ? 'catalogacao-itens' : e.perfis[0] ? e.perfis[0].id : 'nenhum'); }
  const usar = async () => { try { F.usar(await api('perfil', { id: $('perfil').value })); } catch (e) { mostrarErro(e); } };
  const mostrarErro = (e) => { $('vazio').hidden = true; $('res').replaceChildren(h('h3', {}, 'Não deu para continuar'), h('div', { class: 'caixa-erro', role: 'alert' }, e.message)); };
  $('perfil').onchange = usar; await perfis(); await usar();
  async function rodar(nome, fim) {
    if (rodando) { await api('cancelar'); return; } rodando = true; $('vazio').hidden = true; $('res').replaceChildren(); const A = andamento($('anda')); $('compor').textContent = 'Cancelar'; $('compor').disabled = false; $('compor').classList.remove('forte'); $('analisar').disabled = true;
    try { const r = await trabalho(nome, F.cfg, A.ouvir); A.fim(); fim(r); } catch (e) { $('anda').replaceChildren(); mostrarErro(e); } finally { rodando = false; $('compor').textContent = 'Compor'; $('compor').classList.add('forte'); $('analisar').disabled = false; $('compor').disabled = F.invalidos.size > 0; }
  }
  $('compor').onclick = () => rodar('compor', (r) => resultado(r, $('res')));
  $('analisar').onclick = () => rodar('analisar', (a) => { $('anda').replaceChildren();
    const L = (t, v) => h('tr', {}, h('th', { scope: 'row' }, t), h('td', {}, v));
    $('res').replaceChildren(h('h3', {}, 'O que tem no projeto'), h('table', { class: 'medidas' }, h('tbody', {}, L('Arquivos', num(a.arquivos) + ' (' + tam(a.bytes) + ')'), L('Scripts em ' + a.pagina, num(a.scripts) + ' (' + tam(a.bytesScripts) + ')'), L('Folhas de estilo', num(a.estilos)), L('Módulos ES', num(a.modulos)), Object.entries(a.pesos).filter(([k]) => /imagens|som/.test(k)).map(([k, v]) => L(k[0].toUpperCase() + k.slice(1), num(v.n) + ' (' + tam(v.bytes) + ')')))),
      ...a.sugestoes.map((s) => h('div', { class: 'bloco' }, h('p', {}, s.texto), h('button', { class: 'bt', type: 'button', onclick: (e) => { F.usar({ ...F.cfg, ...s.opcoes }); e.target.disabled = true; e.target.textContent = 'Aplicado'; } }, 'Aplicar'))),
      a.soltos.length ? h('details', { class: 'mais' }, h('summary', {}, num(a.soltos.length) + ' ficam fora dos pacotes'), h('ul', {}, a.soltos.map((s) => h('li', {}, h('code', {}, s.arquivo), ': ' + s.motivo)))) : '', a.avisos.length ? h('ul', {}, a.avisos.map((s) => h('li', {}, s))) : ''); });
  $('guia').onclick = () => window.open('/pagina/', '_blank');
  $('salvar').onclick = () => { $('fsalvar').textContent = ''; $('oksalvar').textContent = 'Salvar'; $('nomeperfil').value = $('perfil').value === 'nenhum' ? '' : $('perfil').selectedOptions[0].textContent; $('dsalvar').showModal(); };
  $('nomeperfil').oninput = () => { $('oksalvar').textContent = 'Salvar'; }; $('nomeperfil').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('oksalvar').click(); } };
  $('oksalvar').onclick = async () => { try { const r = await api('salvar', { id: $('nomeperfil').value, cfg: F.cfg, trocar: $('oksalvar').textContent === 'Trocar' }); if (r.existe) { $('fsalvar').textContent = 'Já existe um perfil com esse nome.'; $('oksalvar').textContent = 'Trocar'; return; } $('dsalvar').close(); await perfis(r.id); } catch (e) { $('fsalvar').textContent = e.message; } };
})();
