/* ============================================================================================================================================
 * js/estudo-dependencias-374.js — [374ª rodada, lote D] QUAIS SCRIPTS UM MODO ESTUDO EXPORTADO PRECISA (window.EstudoDeps374)
 *
 * Pedido (verbatim): "No modo estudo, exportei ele. [...] Acabou dando ~44MB. Faça uma depuração na exportação tanto do modo estudo dos objetos
 * quanto do app ou partes dele, verifique a real necessidade de cada dependência, testando e verificando o que realmente é necessário que seja
 * exportado junto."
 *
 * Como esta lista foi obtida (bancada da 374ª, Chrome headless): a página exportada do estudo da Bíblia foi montada com os 995 scripts do
 * index.html e, em lotes cada vez menores (64 → 1), scripts foram tirados e a página testada de novo (o estudo abre em até 12 s, todas as abas
 * trocam, o desenho do palco tem ≥ 60 % das cores do original, nenhum erro depois de abrir, nada do app aparece fora do estudo). Ao fim, só 17
 * scripts eram necessários; 978 (34,6 MB) podiam sair. Desses 17, 14 servem a QUALQUER estudo (o NÚCLEO abaixo) e 3 são do próprio livro.
 *
 * Para os demais estudos, resolver(tipo) parte do NÚCLEO e acrescenta:
 *   1. todo script que cita o tipo do objeto entre aspas ('farol', "tv-crt"…): é quem o registra, desenha, estuda ou corrige;
 *   2. por fechamento, o script que DEFINE cada nome global (window.Nome = …, ou const/function Nome no topo do arquivo) citado pelos scripts
 *      escolhidos no passo 1 e seguintes — menos os nomes do "casco" do app (View3D, MapView…), que os objetos só usam protegidos
 *      (window.View3D && …) e que puxariam o app inteiro junto. Os nomes citados pelo NÚCLEO não são seguidos: ele se basta (provado).
 * O teste do lote D validou o resultado em estudos de todas as famílias de janela (.e320, .eL357, .radE, .pcbE, .dirE, .cineE, .crtE, .dosE).
 * Se um estudo exportado faltar alguma coisa, EstudoExportar348.completo = true exporta todos os scripts do app.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function (raiz) {
  'use strict';
  const NUCLEO = [
    'js/persistence-state.js', 'js/db.js', 'js/utils.js', 'js/mapping.js', 'js/engine3d-profiles.js', 'js/objecttypes/object-type-registry.js',
    'js/engine3d.js', 'js/engine3d-rede-mesh.js', 'js/objetos/ObjetosDetalhados.js', 'js/objetos/estudo-base.js', 'js/mapconfig.js',
    'js/lowpoly.js', 'js/objdocs-dados.js', 'js/objdocs.js',
  ];
  /* nomes globais do casco do app: citados pelos objetos só de forma protegida; seguir estes puxaria o app inteiro (medido na bancada) */
  const CASCO = new Set(['View3D', 'MapView', 'App', 'SettingsView', 'LayerPanelManager', 'MenuAjuda', 'Notificacoes361', 'ClassicShell', 'Router',
    'AudioManager', 'AudioSynthesizer', 'Inventario', 'Assador', 'DesempenhoAuto352', 'Leve353',
    'Cobertura369', 'DesenhoDireto369', 'App369', 'Config3D370', 'SegundoPlano349', 'EnvironmentTimeSystem', 'ExportarApp', 'EstudoExportar348',
    'GaleriaModelos', 'ApresentacaoModelos', 'Map2DRenderer', 'LayerManager', 'CameraController', 'PlayerController', 'Physics3D', 'Fisica3D',
    'WeatherSystem', 'TempoClima', 'Minimap3D', 'HudPerf', 'OtimizadorFps', 'MapStorage', 'DataStore', 'Sync', 'PC', 'PCSim', 'OSSim']);
  /* [378ª] "teste tudo, seu modo estudo em todo o lugar que aparece" — módulos que o estudo usa só se existirem (window.Nome && …): a regra dos nomes
     protegidos os deixava de fora, e a página exportada da Bíblia saía com outra letra na página infinita e sem parte dos apócrifos */
  const EXTRAS = { biblia: ['js/objetos/fonte-leitura-376.js', 'js/objetos/apocrifos-textos-376.js', 'js/modos-378.js'] };
  /* [378ª, lote 7] as abas do estudo do cinema ficam em arquivos que não criam nome global (só preenchem CineEstudo378.abas): ninguém os "cita" */
  { const p = 'js/objetos/', C = ['cinematografo-376', 'od-cinematografo', 'cinema-375', 'cinema-filmes-378', 'cinema-nucleo-378', 'cinema-salas-378', 'cinema-salas2-378', 'cinema-sessao-378', 'cinema-pecas-378', 'estudo-impressao-376', 'cinema-estudo-378', 'cinema-estudo2-378', 'cinema-estudo3-378', 'cinema-estudo4-378', 'cinema-estudo5-378', 'cinema-estudo6-378'].map((f) => p + f + '.js').concat('js/roteiro-pausavel-375.js');
    ['cinematografo', 'rolo-filme', 'sala-cinema', 'predio-cinema', 'poltrona-cinema', 'projetor-cinema', 'cinema-movel'].forEach((t) => { EXTRAS[t] = C; }); }
  const RE_ESC = /[.*+?^${}()|[\]\\]/g;
  /* nome → 'forte' (quem cria de fato) ou 'fraco' (window.X = window.X || {} — só garante que existe; vários scripts fazem isso) */
  function definidos(src) {
    const out = new Map(); let m;
    const pôr = (n, f) => { if (out.get(n) !== 'forte') out.set(n, f); };
    const a = /\b(?:window|globalThis|self|raiz|root|global|win)\.([A-Za-z_$][\w$]*)\s*=(?!=)\s*([^;\n]{0,60})/g;   /* raiz/root: o "window" passado ao (function (raiz) {…})(window) */
    while ((m = a.exec(src))) pôr(m[1], new RegExp('^(?:window\\.|globalThis\\.|self\\.)?' + m[1] + '\\s*\\|\\|').test(m[2]) ? 'fraco' : 'forte');
    /* declarações na coluna 0 só são globais quando o arquivo NÃO é um (function () { … })() sem recuo */
    let i = 0; for (;;) { while (i < src.length && /\s/.test(src[i])) i++; if (src.startsWith('/*', i)) { const f = src.indexOf('*/', i + 2); i = f < 0 ? src.length : f + 2; } else if (src.startsWith('//', i)) { const f = src.indexOf('\n', i); i = f < 0 ? src.length : f + 1; } else break; }
    const iife = /^[;!]?\s*\(\s*(?:function|\(|async)/.test(src.slice(i, i + 40));
    if (!iife) { const b = /^(?:const|let|var|function|class|async function)\s+([A-Za-z_$][\w$]*)/gm; while ((m = b.exec(src))) pôr(m[1], 'forte'); }
    return out;
  }
  /* nomes citados SEM proteção: quem testa antes (window.Nome && …, window.Nome ? …, typeof Nome) trata a falta do módulo (é opcional para ele).
     "if (!window.Nome) return" NÃO é proteção: o módulo desiste sem o outro (ou fica esperando por ele) — é dependência de verdade. */
  /* código sem comentários e sem textos entre aspas (um 'Scene' dentro de uma comparação de texto não é o módulo Scene) */
  function soCodigo(src) {
    return src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1 ').replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, '""');
  }
  function citados(src, todos) {
    const out = new Set(), cod = soCodigo(src); const r = /\b([A-Z][A-Za-z0-9_$]{2,})\b/g; let m; while ((m = r.exec(cod))) out.add(m[1]);
    /* nomes que o próprio arquivo declara (const API = …, function Kit …) são dele, não de outro módulo */
    const dl = /\b(?:const|let|var|function|class)\s+([A-Z][A-Za-z0-9_$]*)/g; while ((m = dl.exec(cod))) out.delete(m[1]);
    const dd = /\b(?:const|let|var)\s*\{([^}]{0,400})\}\s*=/g; while ((m = dd.exec(cod))) m[1].split(',').forEach((x) => { const k = x.split(':').pop().trim(); if (k) out.delete(k); });
    if (!todos) out.forEach((n) => { if (new RegExp('!\\s*window\\.' + n + '\\b').test(cod)) return; if (new RegExp('window\\.' + n + '\\s*(?:&&|\\?(?!\\.)|\\|\\||\\)\\s*(?:&&|\\?|\\{|return|;))|typeof\\s+' + n + '\\b').test(cod)) out.delete(n); });
    return out;
  }

  /** tipo: o tipo do objeto do estudo; textos: Map/obj caminho → código; ordem: caminhos dos scripts do index.html, na ordem.
   *  Devolve { precisa: Set, fora: Set, motivo: Map caminho → por quê } */
  function resolver(tipo, textos, ordem, opc) {
    opc = opc || {};
    const get = (p) => (textos instanceof Map ? textos.get(p) : textos[p]) || '';
    const precisa = new Set(), motivo = new Map(), fila = [];
    const pôr = (p, por) => { if (precisa.has(p)) return; precisa.add(p); motivo.set(p, por); fila.push(p); };
    NUCLEO.forEach((p) => { if (ordem.indexOf(p) >= 0) pôr(p, 'núcleo de todo estudo'); });
    const tipoRe = new RegExp('[\'"`]' + String(tipo).replace(RE_ESC, '\\$&') + '[\'"`]');
    ordem.forEach((p) => { if (tipoRe.test(get(p))) pôr(p, 'cita o tipo ' + tipo); });
    (EXTRAS[tipo] || []).forEach((p) => { if (ordem.indexOf(p) >= 0) pôr(p, 'usado se existir'); });
    /* quem define cada nome (o primeiro na ordem do index.html) */
    const donos = new Map();   /* nome → [{ p, f }] na ordem do index.html */
    ordem.forEach((p) => definidos(get(p)).forEach((f, n) => { if (!donos.has(n)) donos.set(n, []); donos.get(n).push({ p, f }); }));
    const nucleo = new Set(NUCLEO);
    while (fila.length) {
      const p = fila.shift(); if (nucleo.has(p)) continue;   /* o núcleo se basta (provado na bancada); seguir os nomes dele puxaria o app */
      citados(get(p), !!opc.todos).forEach((n) => {
        if (CASCO.has(n)) return; const ds = donos.get(n); if (!ds) return;
        if (ds.some((d) => precisa.has(d.p))) return;        /* algum script já escolhido cria o nome (ex.: ObjDocsEstudos no objdocs.js) */
        const d = ds.find((x) => x.f === 'forte') || ds[0]; if (d.p !== p) pôr(d.p, 'define ' + n + ' (usado por ' + p + ')');
      });
    }
    const fora = new Set(ordem.filter((p) => !precisa.has(p)));
    return { precisa, fora, motivo };
  }
  const API = { versao: 'v1323', NUCLEO, CASCO, EXTRAS, resolver, definidos, citados };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  raiz.EstudoDeps374 = API;
})(typeof window !== 'undefined' ? window : globalThis);
