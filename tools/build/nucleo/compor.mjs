// nucleo/compor.mjs: uma composição inteira, usada pelo terminal, pela página e pelo programa.
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import '../comum/opcoes.js';
import { configuracao, caminhos } from './plugin.mjs';
import { conferirArquivos, conferirNavegador } from './conferir.mjs';
import { preparar } from '../preparar-entrada.mjs';
import { filtro, listar, barra } from './util.mjs';

export const AQUI = path.resolve(import.meta.dirname, '..');
export const PERFIS = path.join(AQUI, 'projetos');
export const listarPerfis = () => fs.readdirSync(PERFIS).filter((n) => n.endsWith('.json')).sort().map((n) => { const id = n.slice(0, -5); try { const p = JSON.parse(fs.readFileSync(path.join(PERFIS, n), 'utf8')); return { id, nome: p.nome || id, descricao: p.descricao || '' }; } catch { return { id, nome: id, descricao: 'arquivo com erro de escrita' }; } });
export function lerPerfil(id) {
  if (!id || id === 'nenhum') return {}; const f = /\.json$/i.test(id) ? path.resolve(id) : path.join(PERFIS, id + '.json');
  if (!/\.json$/i.test(id) && !/^[\w.-]+$/.test(id)) throw new Error('Nome de perfil inválido: ' + id);
  let t; try { t = fs.readFileSync(f, 'utf8'); } catch { throw new Error('Perfil não encontrado: ' + f); } try { return JSON.parse(t.replace(/^\ufeff/, '')); } catch (e) { throw new Error('O perfil ' + f + ' tem erro de escrita: ' + e.message); }
}

export async function compor(cfg, diz = () => {}, { espera } = {}) {
  const c = await configuracao(cfg, AQUI, diz); diz('inicio', { raiz: c.onde.raiz, saida: c.onde.saida });
  await build(c.vite); const r = c.relatorio, pgs = cfg.entrada.map((x) => barra(path.normalize(x))); r.falhas = [];
  if (cfg.conferir !== 'nao') { diz('passo', 'conferindo os arquivos'); const a = conferirArquivos(c.onde.saida, pgs); r.conferidos = a.vistos; r.falhas.push(...a.falhas); }
  if (cfg.conferir === 'navegador') try { r.navegador = await conferirNavegador(c.onde.raiz, c.onde.saida, pgs[0], { fileUrl: cfg.fileUrl, diz, espera }); r.falhas.push(...r.navegador.falhas); } catch (e) { r.avisos.push('não deu para conferir no navegador: ' + e.message); diz('aviso', r.avisos.at(-1)); }
  r.segundosTotal = Math.round((Date.now() - Date.parse(r.em)) / 100) / 10; return { ...r, raiz: c.onde.raiz, saida: c.onde.saida };
}

/** olha o projeto sem gravar nada e sugere as opções que combinam com ele */
export function analisar(cfg) {
  const { raiz } = caminhos(cfg, AQUI), fora = filtro([...cfg.excluir, cfg.saida.replace(/\/*$/, '/'), 'tools/build/']), arqs = listar(raiz, fora), pesos = {}; let bytes = 0;
  for (const a of arqs) { const n = fs.statSync(path.join(raiz, a)).size, t = /\.(m?js)$/i.test(a) ? 'js' : /\.css$/i.test(a) ? 'css' : /\.html?$/i.test(a) ? 'html' : /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp)$/i.test(a) ? 'imagens' : /\.(mp3|wav|ogg|flac|mp4|webm)$/i.test(a) ? 'som e vídeo' : 'outros'; pesos[t] = pesos[t] || { n: 0, bytes: 0 }; pesos[t].n++; pesos[t].bytes += n; bytes += n; }
  const pg = barra(path.normalize(cfg.entrada[0])), p = preparar(raiz, pg), S = p.grupos.flatMap((g) => g.itens), sug = [], temVite = fs.readdirSync(raiz).some((n) => /^vite\.config\.[cm]?[jt]s$/.test(n));
  if (temVite && !cfg.configDoProjeto) sug.push({ opcoes: { configDoProjeto: true, copiar: 'nada' }, texto: 'O projeto já tem um vite.config. Usar o dele, e não copiar o código-fonte junto.' });
  if (!cfg.originais && S.length > 50 && S.filter((x) => /\bfetch\(|XMLHttpRequest/.test(x.codigo) && /['"`]index\.html['"`]/.test(x.codigo)).length) sug.push({ opcoes: { originais: true }, texto: 'O projeto parece ler o próprio código (algum script pede o index.html). Levar também os originais.' });
  return { raiz, pagina: pg, arquivos: arqs.length, bytes, pesos, scripts: S.length, bytesScripts: S.reduce((n, x) => n + x.bytes, 0), tamanhos: S.map((x) => x.bytes), estilos: p.estilos.length, modulos: p.modulos.length, soltos: S.filter((x) => x.solto).map((x) => ({ arquivo: x.arquivo, motivo: x.solto })), leTexto: S.filter((x) => x.leTexto).length, avisos: p.avisos, sugestoes: sug, temVite, temSw: fs.existsSync(path.join(raiz, cfg.arquivoSw)) };
}
