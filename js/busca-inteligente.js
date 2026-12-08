/* js/busca-inteligente.js — [346ª rodada] BUSCA INTELIGENTE: IP, MAC, máscara, gateway, DNS, nome na rede, VLAN… das ESPECIFICAÇÕES dos
 * objetos, distinguidos pelo rótulo, pelo formato do valor e pelo TIPO do objeto, com ícones próprios (window.BuscaInteligente346).
 *
 * Pedido (verbatim): "Na busca, ao digitar '143.54' deve achar os objetos que tenham o rótulo 'ip' com o valor '143.54.100.12'. Deve ser
 * inteligente para distinguir o que é ip, mac, máscara etc. conforme o tipo de objeto (computadores, impressoras, projetores… diferente de
 * uma mesa). Pesquise. Coloque ícones especiais. Deve ser opcional (padrão ligado) e configurável."
 *
 * Causa: a busca geral (js/busca-geral.js, 340ª) só conhecia a rede dos PCs/impressoras do simulador e o objeto.rede; as linhas de
 * Especificações (label/value) entravam como texto solto com peso baixo e o resultado dizia "value 143.54.100.12" — sem saber que era um IP.
 *
 * O que faz (pesquisa: assets/pesquisas/…-346b — RFC 791/4632 para IPv4 e máscara, IEEE 802 para MAC; os inventários de rede, como o
 * GLPI e o NetBox, guardam IP/máscara/MAC como campos tipados do equipamento):
 *  • CAMPO PELO RÓTULO: "ip", "endereço IP", "IPv4" → 🌐 IP; "máscara", "netmask", "sub-rede" → 🎭 Máscara; "gateway" → 🚪 Gateway;
 *    "dns" → 📖 DNS; "mac", "endereço físico" → 🔗 MAC; "hostname", "nome na rede" → 📛 Nome na rede; "vlan" → 🏷️ VLAN;
 *    "patrimônio" → 📦; "série"/"serial" → 🔢.
 *  • CAMPO PELO VALOR (rótulo desconhecido): 4 números de 0–255 → IP (ou Máscara, se for uma máscara válida: 255.255.255.0, /24…);
 *    6 pares hexadecimais → MAC.
 *  • PELO TIPO DO OBJETO: em aparelhos de rede (computador, notebook, impressora, projetor, switch, roteador, servidor, câmera, telefone,
 *    nobreak, TV/monitor, rack) esses campos pesam como o IP do simulador (alto); numa mesa ou cadeira, contam como texto comum.
 *  • PELA CONSULTA: "143.54" ou "10.0.0." é um pedaço de IP — só casa no começo de um octeto (não acha "43.54" dentro de "143.54") e o
 *    IP vem antes da máscara/gateway; "255.255" procura máscara primeiro; "aa:bb:cc" ou "aabbcc" procura MAC.
 *  • O resultado mostra o campo com o ícone: "🌐 IP 143.54.100.12".
 *  Opção: Configurações 3D › 🔎 Busca › "Busca inteligente de rede" (padrão ligada) e "Ícones dos campos".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligado = () => cfg().buscaInteligente346 !== false;
  const icones = () => cfg().buscaIcones346 !== false;
  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const CAMPOS = [
    ['IPv6', /ipv6/, '🌐'],
    ['Máscara', /mascara|netmask|\bmask\b|sub-?rede|subnet/, '🎭'],
    ['Gateway', /gateway|\bgw\b|rota padrao/, '🚪'],
    ['DNS', /\bdns\b/, '📖'],
    ['IP', /^(ip|ipv4|ip fixo|ip da rede|ip principal|endereco ip|end\.? ?ip|endereco de ip|numero ip|n[ºo°]? ?ip)$|\bip\b/, '🌐'],
    ['MAC', /\bmac\b|endereco fisico|physical|ethernet/, '🔗'],
    ['nome na rede', /hostname|\bhost\b|nome na rede|nome do computador|nome netbios/, '📛'],
    ['VLAN', /vlan/, '🏷️'],
    ['patrimônio', /patrim/, '📦'],
    ['nº de série', /serie|serial|\bs\/n\b/, '🔢'],
  ];
  const ICONE = {}; CAMPOS.forEach((c) => { ICONE[c[0]] = c[2]; });
  const RE_IP = /^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*(\/\d{1,2})?\s*$/;
  const RE_MAC = /^\s*([0-9a-f]{2}([:\-.]?)){5}[0-9a-f]{2}\s*$/i;
  function ehMascara(v) {
    const m = RE_IP.exec(v); if (!m) return /^\s*\/\d{1,2}\s*$/.test(v);
    const n = ((+m[1] << 24) >>> 0) + (+m[2] << 16) + (+m[3] << 8) + (+m[4]); if (+m[1] !== 255) return false;
    const inv = (~n) >>> 0; return (inv & (inv + 1)) === 0;
  }
  const DISP = /computador|desktop|\bpc\b|gabinete|notebook|laptop|impressora|multifuncional|plotter|projetor|datashow|switch|roteador|router|access ?point|\bap\b|wi-?fi|servidor|server|nobreak|ups|telefone|voip|camera|cftv|dvr|nvr|monitor|\btv\b|televis|rack|firewall|modem|nas|storage|catraca|relogio de ponto|tablet|celular/;
  function ehDispositivo(o, cl, tipoRot) { if (cl) return true; if (o && o.rede && typeof o.rede === 'object') return true; return DISP.test(norm((o && o.tipo) || '') + ' ' + norm(tipoRot || '') + ' ' + norm(o && o.nome)); }
  function classificar(rot, val) {
    const r = norm(rot), v = String(val == null ? '' : val).trim();
    for (const [nome, re] of CAMPOS) if (re.test(r)) { if (nome === 'IP' && ehMascara(v) && !/^ip$/.test(r)) return 'Máscara'; return nome; }
    if (RE_IP.test(v)) return ehMascara(v) ? 'Máscara' : 'IP';
    if (RE_MAC.test(v) && /[a-f]/i.test(v.replace(/[^0-9a-f]/gi, '')) || RE_MAC.test(v) && /[:\-]/.test(v)) return 'MAC';
    return null;
  }
  /** campos tipados das Especificações do objeto: [[rótulo, valor, peso]] */
  function camposEsp(o, cl, tipoRot) {
    if (!ligado() || !o || !Array.isArray(o.especificacoes)) return [];
    const disp = ehDispositivo(o, cl, tipoRot), out = [];
    o.especificacoes.forEach((s) => { if (!s) return; const val = s.value != null ? s.value : s.valor; if (val == null || String(val).trim() === '') return;
      const c = classificar(s.label, val); if (!c) return;
      const rede = ['IP', 'IPv6', 'Máscara', 'Gateway', 'DNS', 'MAC', 'nome na rede', 'VLAN'].indexOf(c) >= 0;
      out.push([c, String(val).trim(), rede ? (disp ? 96 : 50) : (disp ? 90 : 60)]);
    });
    return out;
  }
  /** tipo da consulta (um termo) */
  function tipoTermo(t) {
    if (/^\d{1,3}(\.\d{0,3}){1,3}$/.test(t) || /^\d{1,3}\.$/.test(t)) return /^255\./.test(t) ? 'mascara' : 'ip';
    if (/^[0-9a-f]{2}([:\-][0-9a-f]{0,2}){1,5}$/.test(t)) return 'mac';
    return null;
  }
  /** ajuste da pontuação de um campo para o termo: null = não vale (pedaço de IP fora do começo de um octeto) */
  function ajuste(t, campo, tx, p) {
    if (!ligado()) return 0; const tp = tipoTermo(t); if (!tp) return 0; const nome = campo && campo[0];
    const ehRedeNum = nome === 'IP' || nome === 'Máscara' || nome === 'Gateway' || nome === 'DNS';
    const pareceIP = /^\s*\d{1,3}(\.\d{1,3}){3}/.test(tx);
    if ((tp === 'ip' || tp === 'mascara') && (ehRedeNum || pareceIP) && p > 0 && tx[p - 1] !== '.' && tx[p - 1] !== ' ' && tx[p - 1] !== ',') return null;
    if (tp === 'ip') return nome === 'IP' ? 25 : (nome === 'Máscara' ? -30 : nome === 'Gateway' || nome === 'DNS' ? -10 : 0);
    if (tp === 'mascara') return nome === 'Máscara' ? 25 : nome === 'IP' ? -10 : 0;
    if (tp === 'mac') return nome === 'MAC' ? 25 : 0;
    return 0;
  }
  const iconeDe = (nome) => (icones() && ICONE[nome]) || '';
  /* opções nas Configurações 3D (seção própria logo depois do rodapé) */
  setInterval(() => {
    const ref = document.getElementById('mc-layout-rodape'); if (!ref || document.getElementById('mc-busca346')) return;
    const sec = ref.closest('.mapconfig-section'); if (!sec) return;
    const c = cfg(), s = document.createElement('div'); s.className = 'mapconfig-section'; s.id = 'mc-busca346';
    s.innerHTML = '<h4>🔎 Busca</h4><label class="radio-opt"><input type="checkbox" data-k="buscaInteligente346"' + (c.buscaInteligente346 !== false ? ' checked' : '') + '><span><span class="t">Busca inteligente de rede (padrão)</span><br><span class="d">Lê IP, MAC, máscara, gateway, DNS, nome na rede e VLAN das Especificações dos objetos, pelo rótulo e pelo formato do valor. Em aparelhos (computador, impressora, projetor, switch…) esses campos vêm primeiro; numa mesa contam como texto comum. "143.54" só acha IPs que tenham esse pedaço no começo de um número.</span></span></label>'
      + '<label class="radio-opt" style="margin-top:4px"><input type="checkbox" data-k="buscaIcones346"' + (c.buscaIcones346 !== false ? ' checked' : '') + '><span><span class="t">Ícones dos campos no resultado</span><br><span class="d">🌐 IP · 🎭 Máscara · 🚪 Gateway · 📖 DNS · 🔗 MAC · 📛 Nome na rede · 🏷️ VLAN · 📦 Patrimônio · 🔢 Nº de série</span></span></label>';
    sec.parentNode.insertBefore(s, sec.nextSibling);
    s.querySelectorAll('[data-k]').forEach((i) => i.addEventListener('change', () => { try { MapConfig.set({ [i.dataset.k]: i.checked }); window.BuscaGeral340 && BuscaGeral340._limparIndice && BuscaGeral340._limparIndice(); } catch (e) { /* ignora */ } }));
  }, 900);
  window.BuscaInteligente346 = { classificar, camposEsp, tipoTermo, ajuste, iconeDe, ehMascara, ehDispositivo, ligado };
})();
