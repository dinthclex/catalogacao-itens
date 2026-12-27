// nucleo/trabalho.mjs: roda uma composição (ou análise) num processo à parte, para a tela continuar respondendo e poder cancelar.
import { compor, analisar } from './compor.mjs';
const manda = (m) => new Promise((ok) => process.send(m, ok));
process.once('message', async ({ tipo, cfg }) => {
  try { const r = tipo === 'analisar' ? analisar(cfg) : await compor(cfg, (t, v) => { process.send({ t, v }); }); await manda({ t: 'fim', v: r }); } catch (e) { await manda({ t: 'erro', v: String(e?.message || e).replace(/\x1b\[[0-9;]*m/g, '') }); }
  process.exit(0);
});
process.on('disconnect', () => process.exit(1));
