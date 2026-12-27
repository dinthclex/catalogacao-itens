// nucleo/util.mjs: caminhos, filtros de arquivos, tamanhos e o .zip.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';

export const barra = (p) => p.split(path.sep).join('/');
export const resumo = (dado, n = 8) => createHash('sha256').update(dado).digest('hex').slice(0, n);
export const existe = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
export const ehPasta = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
export function tamanho(b) {
  if (b < 1024) return b + ' B';
  if (b < 1048576) return (b / 1024).toFixed(b < 10240 ? 1 : 0).replace('.', ',') + ' KB';
  return (b / 1048576).toFixed(b < 104857600 ? 1 : 0).replace('.', ',') + ' MB';
}
/** está dentro da pasta (ou é ela)? */
export function dentro(pasta, alvo) { const r = path.relative(pasta, alvo); return r === '' || (!r.startsWith('..' + path.sep) && r !== '..' && !path.isAbsolute(r)); }

/** "js/*.js", "tools/", "**\/x/" → função(caminho com /) */
export function filtro(padroes) {
  const testes = padroes.map((p) => {
    p = p.trim().replace(/\\/g, '/').replace(/^\.\//, '');
    const pasta = p.endsWith('/'); if (pasta) p = p.slice(0, -1);
    let re = '';
    for (let i = 0; i < p.length; i++) {
      if (p.startsWith('**/', i)) { re += '(?:.*/)?'; i += 2; } else if (p.startsWith('**', i)) { re += '.*'; i++; } else if (p[i] === '*') re += '[^/]*'; else if (p[i] === '?') re += '[^/]'; else re += p[i].replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
    return new RegExp('^' + re + (pasta ? '(?:/.*)$' : '(?:/.*)?$'), 'i');
  });
  return (c) => testes.some((t) => t.test(c));
}
/* nunca vão para uma pasta que será publicada */
export const SEGREDOS = filtro(['**/.env', '**/.env.*', '**/*.pem', '**/*.key', '**/*.pfx', '**/*.p12', '**/id_rsa*', '**/id_ed25519*', '**/.npmrc', '**/.htpasswd', '**/config.php', '**/credentials.json', '**/.git/']);

/** todos os arquivos da pasta, com / e em ordem; não segue atalhos de pasta */
export function listar(raiz, fora = () => false) {
  const r = [];
  (function andar(d, pre) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const rel = pre + e.name;
      if (e.isDirectory()) { if (!fora(rel + '/x') && !SEGREDOS(rel + '/x')) andar(path.join(d, e.name), rel + '/'); } else if (e.isFile() && !fora(rel) && !SEGREDOS(rel)) r.push(rel);
    }
  })(raiz, '');
  return r.sort();
}

/** .zip comum (deflate), escrito aos poucos; até 4 GB */
const JA = /\.(png|jpe?g|webp|avif|gif|mp3|mp4|webm|ogg|flac|zip|gz|br|woff2?|glb)$/i;
export async function zipar(raiz, arquivos, destino, prefixo) {
  const f = fs.createWriteStream(destino), centro = []; let pos = 0, falha = null; f.on('error', (e) => { falha = e; });
  const poe = async (b) => { if (falha) throw falha; pos += b.length; if (!f.write(b)) await new Promise((ok, ko) => { f.once('drain', ok); f.once('error', ko); }); };
  const agora = new Date(), dt = ((agora.getFullYear() - 1980) << 25 | (agora.getMonth() + 1) << 21 | agora.getDate() << 16 | agora.getHours() << 11 | agora.getMinutes() << 5 | agora.getSeconds() >> 1) >>> 0;
  for (const a of arquivos) {
    const cru = await fs.promises.readFile(path.join(raiz, a)), nome = Buffer.from(prefixo + a, 'utf8');
    const cheio = JA.test(a) ? cru : await new Promise((ok, ko) => zlib.deflateRaw(cru, { level: 6 }, (e, d) => (e ? ko(e) : ok(d))));
    const met = cheio.length < cru.length ? 8 : 0, dado = met ? cheio : cru, h = Buffer.alloc(30), c = Buffer.alloc(46), crc = zlib.crc32(cru);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(met, 8); h.writeUInt32LE(dt, 10); h.writeUInt32LE(crc, 14); h.writeUInt32LE(dado.length, 18); h.writeUInt32LE(cru.length, 22); h.writeUInt16LE(nome.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); h.copy(c, 8, 6, 28); c.writeUInt32LE(pos, 42); centro.push(c, nome);
    await poe(h); await poe(nome); await poe(dado);
    if (pos > 0xf0000000) throw new Error('o .zip passaria de 4 GB; desligue essa opção');
  }
  const ini = pos, dir = Buffer.concat(centro), fim = Buffer.alloc(22), n = Math.min(arquivos.length, 65535);
  if (arquivos.length > 65535) throw new Error('arquivos demais para um .zip comum');
  fim.writeUInt32LE(0x06054b50, 0); fim.writeUInt16LE(n, 8); fim.writeUInt16LE(n, 10); fim.writeUInt32LE(dir.length, 12); fim.writeUInt32LE(ini, 16);
  await poe(dir); await poe(fim); await new Promise((ok, ko) => { f.on('error', ko); f.end(ok); }); return pos;
}
