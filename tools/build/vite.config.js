// vite.config.js: para quem prefere chamar o Vite direto:  npx vite build --config vite.config.js
// O perfil e as opções vêm das variáveis de ambiente COMPOR_PERFIL e COMPOR_OPCOES (um JSON). Sem elas, vale o perfil catalogacao-itens.
import './comum/opcoes.js';
import { configuracao } from './nucleo/plugin.mjs';
import { lerPerfil, AQUI } from './nucleo/compor.mjs';

export default async () => {
  const extra = process.env.COMPOR_OPCOES ? JSON.parse(process.env.COMPOR_OPCOES) : {};
  const { vite } = await configuracao(globalThis.COMPOR.juntar(lerPerfil(process.env.COMPOR_PERFIL || 'catalogacao-itens'), extra), AQUI, (t, v) => { if (t === 'passo' || t === 'aviso') console.log((t === 'aviso' ? 'aviso: ' : '') + v); });
  delete vite.configFile; return vite;
};
