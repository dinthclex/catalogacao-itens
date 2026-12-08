/* js/core/TerminalEngine.js — [155ª rodada, 05/10/2026] Interpretador do terminal dos sistemas simulados (window.TerminalEngine).
 *
 * Prompts 2_pc/3_pc/4_pc: sintaxe conforme o sistema escolhido no dual boot —
 *   system-win  (Prompt de Comando): ipconfig [/all], hostname, ping IP, netsh (IP estático/DHCP), print, cls, help, ver, getmac, tracert
 *   system-unix / system-mac (shell): ip a | ifconfig, hostname [NOVO], ping IP, sudo ip addr add IP/24 dev eth0, dhclient, lp, lsusb, df, clear, help, uname
 * "ping" faz a busca em largura pelos cabos/switches do mapa (NetworkManager.ping) — cabo rompido, switch desligado ou IP errado = tempo esgotado.
 * Atribuições (hostname NOVO, IP estático, dhclient) gravam em obj.pc.rede e valem na hora para o grafo (outro PC já consegue pingar o novo IP).
 * O teclado precisa estar conectado (cabo íntegro) — sem ele o terminal não recebe digitação (verificado no sistema, js/os-simulators/os-comum.js).
 * Saída: { linhas: [string], atraso: ms entre as linhas (ping), limpar: bool }.
 */
(function () {
  'use strict';
  const S = () => window.PCSim, NM = () => window.NetworkManager;
  const masc2pref = (m) => String(m).split('.').reduce((a, x) => a + ((+x >>> 0).toString(2).match(/1/g) || []).length, 0);
  const pref2masc = (p) => { const n = p === 0 ? 0 : (~0 << (32 - p)) >>> 0; return [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.'); };

  function gravarRede(o, patch) { const r = Object.assign({}, (o.pc && o.pc.rede) || {}, patch); S().gravarPC(o.id, { rede: r }, { rebuild: false }); }

  const TerminalEngine = {
    executar(pcId, linha, so) {
      const map = S().mapaAtivo(), o = S().obj(pcId, map); if (!o) return { linhas: ['(computador não encontrado)'] };
      const win = so === 'win', ln = String(linha || '').trim(), partes = ln.split(/\s+/), cmd = (partes[0] || '').toLowerCase(), args = partes.slice(1);
      const est = () => NM().estado(map, o), rede = () => S().redeDe(o);
      if (!ln) return { linhas: [] };
      if (cmd === 'cls' || cmd === 'clear') return { linhas: [], limpar: true };
      if (cmd === 'help' || cmd === 'ajuda' || cmd === '?') return { linhas: win
        ? ['Comandos: ipconfig [/all], hostname, ping <IP>, tracert <IP>, getmac, netsh interface ip set address "Ethernet" static <IP> <MÁSCARA> <GATEWAY>', '          netsh interface ip set address "Ethernet" dhcp, hostname <NOVO>, print <texto>, ver, cls, exit']
        : ['Comandos: ip a | ifconfig, hostname [NOVO], ping <IP>, traceroute <IP>, sudo ip addr add <IP>/<prefixo> dev eth0, sudo ip route add default via <GW>', '          dhclient (volta ao DHCP), lp <texto> (imprime na impressora padrão), lsusb, df -h, uname -a, clear, exit'] };
      if (cmd === 'exit' || cmd === 'sair') return { linhas: [], sair: true };
      if (cmd === 'ver' || (cmd === 'uname')) return { linhas: [win ? 'Vitral OS [versão 11.0.2610] — sistema simulado' : (so === 'mac' ? 'Pomar OS 15.1 Darwin-sim x86_64' : 'RaizOS raiz 6.10.0-sim #1 SMP x86_64')] };
      if (cmd === 'hostname') {
        if (args[0]) { const novo = args[0].replace(/[^A-Za-z0-9-]/g, '').slice(0, 15); if (!novo) return { linhas: ['Nome inválido.'] }; gravarRede(o, { hostname: novo }); return { linhas: [win ? 'O nome do computador foi alterado para ' + novo + '.' : ''] }; }
        return { linhas: [rede().hostname] };
      }
      if (cmd === 'getmac') return { linhas: [rede().mac.replace(/:/g, '-')] };
      if (win && cmd === 'ipconfig') {
        const e = est(), all = /\/all/i.test(args.join(' ')), out = ['', 'Configuração de IP do Vitral OS', ''];
        if (all) out.push('   Nome do host . . . . . . . . . . : ' + e.hostname, '');
        out.push('Adaptador Ethernet Ethernet:', '');
        if (!e.link) out.push('   Estado da mídia. . . . . . . . . : mídia desconectada');
        else {
          if (all) out.push('   Endereço físico . . . . . . . . . : ' + e.mac.replace(/:/g, '-'), '   DHCP habilitado . . . . . . . . . : ' + (e.modo === 'dhcp' ? 'Sim' : 'Não'));
          out.push('   Endereço IPv4. . . . . . . . . . : ' + e.ip, '   Máscara de Sub-rede . . . . . . . : ' + e.mascara, '   Gateway Padrão. . . . . . . . . . : ' + (e.gateway || ''));
          if (e.dhcpServidor) out.push('   Servidor DHCP . . . . . . . . . . : ' + e.dhcpServidor);
          out.push('   Velocidade do link. . . . . . . . : ' + NM().velTexto(e.mbps) + (e.canalM ? '  (canal de ' + String(e.canalM).replace('.', ',') + ' m' + (e.canalM > 100 ? ' — ACIMA DE 100 m' : e.canalM > 90 ? ' — perto do limite' : '') + ')' : ''));
          out.push('   Estado. . . . . . . . . . . . . . : ' + e.status);
        }
        return { linhas: out };
      }
      if (!win && (cmd === 'ifconfig' || (cmd === 'ip' && /^(a|addr|address)$/.test(args[0] || '')))) {
        const e = est(), pref = e.mascara ? masc2pref(e.mascara) : 0;
        if (cmd === 'ifconfig') return { linhas: [(e.link ? 'eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500' : 'eth0: flags=4099<UP,BROADCAST,MULTICAST>  mtu 1500'), (e.link ? '        inet ' + e.ip + '  netmask ' + e.mascara + '  broadcast 192.168.1.255' : '        (sem portadora — cabo desconectado)'), '        ether ' + e.mac.toLowerCase() + '  txqueuelen 1000  (Ethernet)', '        velocidade: ' + NM().velTexto(e.mbps) + (e.canalM ? ' · canal ' + String(e.canalM).replace('.', ',') + ' m' : '') + (e.perda ? ' · perda ' + e.perda + '%' : ''), '', 'lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536', '        inet 127.0.0.1  netmask 255.0.0.0'] };
        return { linhas: ['1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN', '    inet 127.0.0.1/8 scope host lo', '2: eth0: <BROADCAST,MULTICAST' + (e.link ? ',UP,LOWER_UP> mtu 1500 state UP' : '> mtu 1500 state DOWN'), '    link/ether ' + e.mac.toLowerCase() + ' brd ff:ff:ff:ff:ff:ff', e.link ? '    inet ' + e.ip + '/' + pref + (e.modo === 'dhcp' ? ' brd 192.168.1.255 scope global dynamic eth0 (DHCP ' + (e.dhcpServidor || '-') + ')' : ' scope global eth0') : '', '    velocidade ' + NM().velTexto(e.mbps)].filter((x) => x !== '') };
      }
      if (cmd === 'ping') {
        const ip = args.filter((a) => !/^-/.test(a)).pop(); if (!ip) return { linhas: [win ? 'Uso: ping <IP>' : 'ping: uso: ping <IP>'] };
        const r = NM().ping(map, o, ip), out = [];
        if (win) {
          out.push('', 'Disparando ' + ip + ' com 32 bytes de dados:');
          if (!r.ok) { for (let i = 0; i < 4; i++) out.push(r.motivo); out.push('', 'Estatísticas do Ping para ' + ip + ':', '    Pacotes: Enviados = 4, Recebidos = 0, Perdidos = 4 (100% de perda)'); }
          else { let rec = 0; r.tempos.forEach((t) => { if (t == null) out.push('Esgotado o tempo limite do pedido.'); else { rec++; out.push('Resposta de ' + ip + ': bytes=32 tempo=' + (t < 1 ? '<1' : t) + 'ms TTL=128'); } }); out.push('', 'Estatísticas do Ping para ' + ip + ':', '    Pacotes: Enviados = 4, Recebidos = ' + rec + ', Perdidos = ' + (4 - rec) + ' (' + Math.round((4 - rec) * 25) + '% de perda)'); }
        } else {
          out.push('PING ' + ip + ' (' + ip + ') 56(84) bytes of data.');
          if (!r.ok) { out.push('From ' + (est().ip || '0.0.0.0') + ' icmp_seq=1 ' + (/inacess/i.test(r.motivo) ? 'Destination Host Unreachable' : 'Request timeout') + ' — ' + r.motivo); out.push('', '--- ' + ip + ' ping statistics ---', '4 packets transmitted, 0 received, 100% packet loss'); }
          else { let rec = 0; r.tempos.forEach((t, i) => { if (t == null) out.push('Request timeout for icmp_seq ' + (i + 1)); else { rec++; out.push('64 bytes from ' + ip + ': icmp_seq=' + (i + 1) + ' ttl=64 time=' + t + '.0 ms'); } }); out.push('', '--- ' + ip + ' ping statistics ---', '4 packets transmitted, ' + rec + ' received, ' + Math.round((4 - rec) * 25) + '% packet loss'); }
        }
        return { linhas: out, atraso: 350 };
      }
      if (cmd === 'tracert' || cmd === 'traceroute') { const ip = args[0]; const r = NM().ping(map, o, ip || ''); return { linhas: r.ok ? ['Rota para ' + ip + ':', '  1    <1 ms  ' + (ip === NM().lan(map).dhcp ? NM().lan(map).gateway : ip), ip === NM().lan(map).dhcp ? '  2    14 ms  ' + ip : '', 'Rastreamento concluído.'].filter(Boolean) : ['Rota para ' + ip + ':', '  1     *        Esgotado o tempo limite do pedido.'], atraso: 300 }; }
      // atribuições de IP (estático) / DHCP
      if (win && cmd === 'netsh') {
        const t = ln.toLowerCase();
        if (/\bdhcp\b/.test(t)) { gravarRede(o, { modo: 'dhcp' }); return { linhas: ['Ok. Adaptador em DHCP.'] }; }
        const m = ln.match(/static\s+(\S+)\s+(\S+)(?:\s+(\S+))?/i); if (m) { if (!NM().ipValido(m[1]) || !NM().ipValido(m[2])) return { linhas: ['Parâmetro inválido.'] }; gravarRede(o, { modo: 'estatico', ip: m[1], mascara: m[2], gateway: m[3] || '' }); return { linhas: ['Ok.'] }; }
        return { linhas: ['Uso: netsh interface ip set address "Ethernet" static <IP> <MÁSCARA> [GATEWAY] | dhcp'] };
      }
      if (!win && (cmd === 'sudo' || cmd === 'ip' || cmd === 'dhclient' || cmd === 'ifconfig')) {
        const t = cmd === 'sudo' ? args : partes; const c0 = (t[0] || '').toLowerCase();
        if (c0 === 'dhclient') { gravarRede(o, { modo: 'dhcp' }); const e = est(); return { linhas: [e.uplink ? 'DHCPACK de ' + NM().lan(map).dhcp + ' — endereço ' + e.ip : 'Nenhuma oferta DHCP recebida (sem rota até o servidor).'] }; }
        if (c0 === 'hostname' && t[1]) return this.executar(pcId, 'hostname ' + t[1], so);
        if (c0 === 'ip' && /^(addr|a|address)$/.test(t[1] || '') && t[2] === 'add') { const m = String(t[3] || '').match(/^([\d.]+)\/(\d+)$/); if (!m || !NM().ipValido(m[1])) return { linhas: ['Error: argumento inválido.'] }; gravarRede(o, { modo: 'estatico', ip: m[1], mascara: pref2masc(+m[2]) }); return { linhas: [] }; }
        if (c0 === 'ip' && t[1] === 'route' && t[2] === 'add') { const gw = t[t.indexOf('via') + 1]; if (!NM().ipValido(gw)) return { linhas: ['Error: gateway inválido.'] }; gravarRede(o, { gateway: gw }); return { linhas: [] }; }
        if (c0 === 'ifconfig' && t[1] && t[2]) { const m = t.indexOf('netmask'); gravarRede(o, { modo: 'estatico', ip: t[2], mascara: m > 0 ? t[m + 1] : '255.255.255.0' }); return { linhas: [] }; }
        if (cmd === 'sudo') return { linhas: ['sudo: comando não suportado no simulador: ' + args.join(' ')] };
      }
      if (cmd === 'lsusb') { const p = S().perifericosDe(map, o), l = ['Bus 001 Device 001: ID 1d6b:0002 hub raiz USB 2.0']; if (p.teclado && !p.embutidos) l.push('Bus 001 Device 002: ID 046d:c31c Teclado USB ABNT2'); if (p.mouse && !p.embutidos) l.push('Bus 001 Device 003: ID 046d:c077 Mouse óptico USB'); p.pendrives.forEach((x, i) => l.push('Bus 001 Device 00' + (4 + i) + ': ID 0781:5583 Pendrive ' + ((x.pc && x.pc.gb) || 32) + ' GB')); p.impressorasUsb.forEach((x) => l.push('Bus 001 Device 009: ID 03f0:2b17 Impressora USB — ' + (x.nome || x.tipo))); return { linhas: l }; }
      if (cmd === 'df') { const p = S().perifericosDe(map, o), l = ['Sist. Arq.  Tam.  Usado Disp. Uso% Montado em', '/dev/nvme0n1p2 930G  41G  889G   5% /']; p.pendrives.forEach((x, i) => l.push('/dev/sd' + 'bcd'[i] + '1   ' + ((x.pc && x.pc.gb) || 32) + 'G  1G  ' + (((x.pc && x.pc.gb) || 32) - 1) + 'G   3% /media/usb' + (i || ''))); return { linhas: l }; }
      if (cmd === 'print' || cmd === 'lp' || cmd === 'lpr') {
        const texto = args.filter((a) => !/^-/.test(a)).join(' ') || 'Página de teste do terminal';
        if (!window.PCOS) return { linhas: ['Sistema de impressão indisponível.'] };
        const r = window.PCOS.imprimir(pcId, null, 'Terminal', texto);
        return { linhas: [r.ok ? (win ? 'Documento enviado para ' + r.impressora + ' (trabalho ' + r.jobId + ').' : 'request id is ' + r.impressora + '-' + r.jobId + ' (1 file(s))') : (win ? 'Erro: ' : 'lp: ') + r.motivo] };
      }
      if (cmd === 'echo') return { linhas: [args.join(' ')] };
      return { linhas: [win ? "'" + partes[0] + "' não é reconhecido como um comando interno ou externo, um programa operável ou um arquivo em lotes." : partes[0] + ': comando não encontrado'] };
    },
  };
  window.TerminalEngine = TerminalEngine;
})();
