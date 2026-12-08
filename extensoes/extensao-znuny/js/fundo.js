/* extensao-znuny/js/fundo.js — [346ª rodada] SCRIPT DE FUNDO: injeta o script da extensão nos ENDEREÇOS CONFIGURADOS pela pessoa.
 * Pedido (verbatim): "O reconhecimento da URL pela extensão deve ser configurável (por exemplo
 * https://catalogoservicos.ufrgs.br/atendimento/?Action=AgentDashboard ou outra)."
 * Causa: os endereços estavam fixos no manifest.json (…index.pl… e catalogoservicos.ufrgs.br/atendimento/); outro Znuny exigia editar o arquivo.
 * O que faz: lê a lista "urlsZnuny346" (gravada pela janelinha do ícone, js/popup-mapa.js) e registra os scripts de conteúdo nesses padrões com
 * chrome.scripting.registerContentScripts — só nos que já têm a permissão do site (pedida ao salvar). Refaz ao instalar, ao abrir o navegador,
 * quando a lista muda e quando uma permissão é dada ou tirada. Os padrões do manifest continuam valendo.
 * JavaScript puro; sem dependências. */
'use strict';
var API = typeof browser !== 'undefined' && browser.scripting ? browser : chrome;
var ID = 'urls346';
function origemDe(p) { var m = /^(\*|https?):\/\/([^/]+)/.exec(String(p || '')); return m ? m[1] + '://' + m[2] + '/*' : null; }
async function registrar() {
  var r = await API.storage.local.get('urlsZnuny346'), lista = Array.isArray(r.urlsZnuny346) ? r.urlsZnuny346 : [];
  try { await API.scripting.unregisterContentScripts({ ids: [ID] }); } catch (e) { /* ainda não havia */ }
  var ok = [];
  for (var i = 0; i < lista.length; i++) { var o = origemDe(lista[i]); if (!o) continue; try { if (await API.permissions.contains({ origins: [o] })) ok.push(lista[i]); } catch (e) { /* padrão inválido */ } }
  if (!ok.length) return { registrados: 0 };
  await API.scripting.registerContentScripts([{ id: ID, matches: ok, js: ['js/guarda-dados.js', 'js/inventario-rede.js', 'js/conteudo-znuny.js'], css: ['conteudo-znuny.css'], runAt: 'document_idle', persistAcrossSessions: true }]);
  return { registrados: ok.length };
}
API.runtime.onInstalled.addListener(function () { registrar().catch(function (e) { console.warn('[fundo] registrar', e); }); });
if (API.runtime.onStartup) API.runtime.onStartup.addListener(function () { registrar().catch(function () { /* segue */ }); });
API.runtime.onMessage.addListener(function (m, s, responder) {
  if (!m || m.tipo !== 'urls346') return false;
  registrar().then(function (r) { responder({ ok: true, registrados: r.registrados }); }).catch(function (e) { responder({ ok: false, erro: String(e && e.message || e) }); });
  return true;
});
if (API.permissions && API.permissions.onAdded) { API.permissions.onAdded.addListener(function () { registrar().catch(function () { /* segue */ }); }); API.permissions.onRemoved.addListener(function () { registrar().catch(function () { /* segue */ }); }); }
