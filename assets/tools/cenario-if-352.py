#!/usr/bin/env python3
"""[352ª — lote E] Gera o CENÁRIO DE TESTE do IF a partir de uma CÓPIA do IF-mapa.json (o arquivo do usuário não é alterado).
Uso: python3 assets/tools/cenario-if-352.py <IF-mapa.json> <saida.json>   (não altera o arquivo de entrada; é só uma ferramenta de geração)
[353ª] "Sobre as limitações, implemente soluções para elas": as salas com divisões próprias do usuário passam a ser mobiliadas (cortadas
pelas paredes dele: pedaço pequeno fica vazio, < 20 m² vira sala de professor, maior vira sala de aula/projetos); os vãos novos copiam só a
estrutura (sem as divisões internas daquele vão); as marcas de "assado" só saem dos prédios que esticam; biblioteca do O com 72 lugares;
aterro de terra ao norte e a leste da Administração (nível da entrada); o mapa sai como "IF-mapa — cenário 353".
O que faz (pedido do usuário, lote E):
  • pisos do 2º andar "voando" → elevação 3,53 m (pedido: "os pisos do 2º andar tem altura de 353cm");
  • 7 prédios do norte (43 121–127) 15 m mais compridos: a fachada norte (o 1º vão) vai 15 m para o norte e 2 vãos novos (cópias do 2º vão,
    pilares a cada 7,5 m) preenchem o espaço; paredes que atravessam o 1º vão esticam; portas presas às paredes acompanham;
  • salas e mobília por prédio (cada aba = um prédio): 43 121–127 salas de aula (10 a oeste, 8 a leste, cadeiras universitárias até 60,
    mesa do professor com PC, quadro branco, ventiladores de parede e, em parte das salas, tela retrátil com controle + projetor);
    43 136 espaços abertos cheios de cadeiras; O (térreo: biblioteca com divisórias de fibra/vidro, mesas, cadeiras e PCs ao norte, arquivo
    ao sul; piso 2: 6 salas por lado, laboratórios de 6–20 PCs e salas com 30 cadeiras, projetor, quadro e PC do professor);
    43 134/133/131 salas de professores e de projetos; L (piso 2: a sala de informática ganha PCs nas mesas e muitos PCs, monitores e
    impressoras no chão e empilhados para manutenção; o resto, salas de professores; térreo: salas de projetos);
  • prédio da Administração (novo, entre o O e o 43 134, ao sul): base larga a oeste (nível de baixo com o salão alto das máquinas e a
    saída tipo garagem), bloco de 3 andares com a torre mais alta a leste, entrada com escadas (4 + 9 degraus para baixo, 8 para cima),
    rampa, corredor oeste–leste nos andares, salas, banheiros, salas de reunião e a sala de videoconferência (auditório em degraus).
"""
import json, sys, math, random, copy, uuid, datetime
random.seed(352)
SRC, DST = sys.argv[1], sys.argv[2]
D = json.load(open(SRC, encoding='utf-8'))
M = D['maps'][0]
AGORA = datetime.datetime(2026, 11, 19, 12, 0, 0).isoformat() + 'Z'
M['id'] = str(uuid.UUID(int=random.getrandbits(128)))
M['nome'] = 'IF-mapa — cenário 353 (teste de fps)'
M['criadoEm'] = M['atualizadoEm'] = AGORA
_n = [0]   # [353ª] os assados (peças fundidas/instanciadas) ficam: só perdem a marca as peças dos prédios mexidos (ver abaixo)
def uid(p):
    _n[0] += 1
    return p + '_352' + format(random.getrandbits(32), '08x')
NOS = {n['id']: n for n in M['camadasNos']}
LAY = {l['id']: l for l in M['layers']}
def caminho(lid):
    pid = LAY.get(lid, {}).get('grupoPai'); r = []
    while pid and pid in NOS:
        r.append(NOS[pid]['nome']); pid = NOS[pid].get('pai')
    return '/'.join(reversed(r))
def predio(e): return caminho(e.get('layerId')).split('/')[0]
def no_de(caminho_nomes):
    """id do nó (aba/grupo) pelo caminho de nomes ('43 124/piso 2'); cria o que faltar"""
    pai = None
    for nome in caminho_nomes.split('/'):
        achado = [n for n in M['camadasNos'] if n['nome'] == nome and n.get('pai') == pai]
        if achado: pai = achado[0]['id']; continue
        n = {'id': uid('no'), 'tipo': 'aba' if pai is None else 'grupo', 'nome': nome, 'pai': pai, 'visivel': True, 'formato': 'arvore' if pai is None else 'pasta',
             'estilo': 'grade', 'alternar': 'segurar', 'expandido': False, 'criadoEm': 1795000000000}
        M['camadasNos'].append(n); NOS[n['id']] = n; pai = n['id']
    return pai
_camadas = {}
def camada(caminho_nomes, nome):
    k = caminho_nomes + '|' + nome
    if k in _camadas: return _camadas[k]
    l = {'id': uid('layer'), 'nome': nome, 'visivel': True, 'bloqueada': False, 'opacidade': 255, 'criadoEm': AGORA, 'grupoPai': no_de(caminho_nomes), 'visivelPropria': True}
    M['layers'].append(l); LAY[l['id']] = l; _camadas[k] = l['id']; return l['id']

for col in ('walls', 'objects', 'portas', 'janelas'):   # [353ª] só os prédios do norte (que esticam) perdem a marca de assado
    for e in M.get(col, []):
        if predio(e) in ('43 121', '43 122', '43 123', '43 124', '43 125', '43 126', '43 127'): e.pop('assado', None)

# ───────────── 0) pisos do 2º andar a 3,53 m ─────────────
pisos_ajustados = 0
for o in M['objects']:
    if o.get('tipo') == 'piso' and isinstance(o.get('elevacao'), (int, float)) and 3.2 < o['elevacao'] < 4.2 and abs(o['elevacao'] - 3.53) > 0.005:
        o['elevacao'] = 3.53; o['semY0'] = True; pisos_ajustados += 1

# ───────────── 1) prédios do norte +15 m ─────────────
NORTE = ['43 121', '43 122', '43 123', '43 124', '43 125', '43 126', '43 127']
Y1, Y2, DY = -96.39, -88.89, -15.0
EPS = 0.03
def ext_y(o):
    a = o.get('angulo', 0) or 0; L = o.get('largura') or 0; P = o.get('profundidade') or 0
    ey = abs(math.sin(a)) * L / 2 + abs(math.cos(a)) * P / 2
    return o['y'] - ey, o['y'] + ey
wall_by_id = {w['id']: w for w in M['walls']}
novos_w, novos_o, novos_p, novos_j = [], [], [], []
copia_wall = {}   # (id antigo, dy) -> id novo
estat = {'esticadas': 0, 'movidas': 0, 'copias': 0}
for w in M['walls']:
    if predio(w) not in NORTE: continue
    ya, yb = min(w['y1'], w['y2']), max(w['y1'], w['y2'])
    if yb <= Y1 + EPS:
        w['y1'] += DY; w['y2'] += DY; estat['movidas'] += 1; w['_mov352'] = 'tudo'
    elif ya < Y1 - EPS:
        if w['y1'] < Y1: w['y1'] += DY; w['_mov352'] = 'p1'
        if w['y2'] < Y1: w['y2'] += DY; w['_mov352'] = 'p2'
        estat['esticadas'] += 1
    # [353ª] os vãos novos copiam só a ESTRUTURA do 2º vão: fachadas (as paredes longas nas bordas), linhas do corredor e pilares — as
    # divisões internas transversais (salas que o usuário desenhou naquele vão) não são repetidas
    transversal = abs(w['y1'] - w['y2']) < 0.05 and abs(w['x1'] - w['x2']) > 0.3
    estrutural = ('pilar' in LAY[w['layerId']]['nome']) or not transversal
    if ya >= Y1 - EPS and yb <= Y2 + EPS and estrutural:
        for d in (-7.5, -15.0):
            c = copy.deepcopy(w); c['id'] = uid('wall'); c['y1'] += d; c['y2'] += d; c['nome'] = (w.get('nome') or 'Parede') + ' (352)'; c.pop('_mov352', None)
            novos_w.append(c); copia_wall[(w['id'], d)] = c['id']; estat['copias'] += 1
for o in M['objects']:
    if predio(o) not in NORTE: continue
    ya, yb = ext_y(o)
    if yb <= Y1 + EPS: o['y'] += DY
    elif ya < Y1 - EPS:
        a = o.get('angulo', 0) or 0
        if abs(math.sin(a)) > 0.7: o['largura'] = (o.get('largura') or 0) - DY
        else: o['profundidade'] = (o.get('profundidade') or 0) - DY
        o['y'] += DY / 2
    if ya >= Y1 - EPS and yb <= Y2 + EPS:
        for d in (-7.5, -15.0):
            c = copy.deepcopy(o); c['id'] = uid('obj'); c['y'] += d; c['nome'] = (o.get('nome') or o['tipo']) + ' (352)'; c.pop('fusaoId', None); novos_o.append(c)
def ajusta_abertura(p, lst_novos):
    if predio(p) not in NORTE: return
    w = wall_by_id.get(p.get('parentWallId'))
    y = p['y']
    if y <= Y1 + EPS: p['y'] += DY
    if w is not None and p.get('posAoLongoDaParede') is not None:
        p['posAoLongoDaParede'] = math.hypot(p['x'] - w['x1'], p['y'] - w['y1'])
    if Y1 - EPS <= y <= Y2 + EPS:
        for d in (-7.5, -15.0):
            c = copy.deepcopy(p); c['id'] = uid('porta' if 'porta' in p['id'] else 'janela'); c['y'] += d; c['components'] = []
            if p.get('parentWallId'):
                c['parentWallId'] = copia_wall.get((p['parentWallId'], d))
                if not c['parentWallId']: continue   # [353ª] a parede dela não foi copiada (divisão interna): a porta também não
            lst_novos.append(c)
for p in M['portas']: ajusta_abertura(p, novos_p)
for j in M['janelas']: ajusta_abertura(j, novos_j)
for w in M['walls']: w.pop('_mov352', None)
M['walls'] += novos_w; M['objects'] += novos_o; M['portas'] += novos_p; M['janelas'] += novos_j
for w in novos_w: wall_by_id[w['id']] = w

# ───────────── utilidades de construção ─────────────
def parede(x1, y1, x2, y2, h, eb, lid, mat='tijolo_laminado', esp=0.19, div=None, nome='Parede 352'):
    w = {'id': uid('wall'), 'x1': x1, 'y1': y1, 'x2': x2, 'y2': y2, 'height': h, 'espessura': esp, 'colorRGB': None, 'tipo': 'padrao', 'piso': 0,
         'nome': nome, 'layerId': lid, 'components': [], 'material': mat}
    if eb: w['elevacaoBase'] = eb
    if div: w['divisoria'] = div; w['espessura'] = 0.04 if div.get('tipo') != 'vidro' else 0.09
    M['walls'].append(w); wall_by_id[w['id']] = w; return w
def porta_em(w, pos, larg, alt, base, lid, tipo='azul_visor_oval'):
    dx, dy = w['x2'] - w['x1'], w['y2'] - w['y1']; L = math.hypot(dx, dy) or 1
    x, y = w['x1'] + dx / L * pos, w['y1'] + dy / L * pos
    p = {'id': uid('porta'), 'parentWallId': w['id'], 'posAoLongoDaParede': pos, 'anguloExtra': 0, 'piso': 0, 'elevacaoBase': 0, 'x': x, 'y': y,
         'angulo': math.atan2(dy, dx), 'alturaPeitoril': base, 'largura': larg, 'altura': alt, 'tipo': tipo, 'abertura': 'direita', 'aberta': False,
         'comManeneta': True, 'nome': 'Porta 352', 'colorRGB': None, 'layerId': lid, 'criadoEm': AGORA, 'components': []}
    M['portas'].append(p); return p
def janela_em(w, pos, larg, alt, peit, lid, tipo='aluminio_correr3'):
    dx, dy = w['x2'] - w['x1'], w['y2'] - w['y1']; L = math.hypot(dx, dy) or 1
    j = {'id': uid('janela'), 'parentWallId': w['id'], 'posAoLongoDaParede': pos, 'anguloExtra': 0, 'piso': 0, 'elevacaoBase': 0, 'x': w['x1'] + dx / L * pos,
         'y': w['y1'] + dy / L * pos, 'angulo': math.atan2(dy, dx), 'alturaPeitoril': peit, 'largura': larg, 'altura': alt, 'tipo': tipo, 'grade': False,
         'bandeira': False, 'aberta': False, 'nome': 'Janela 352', 'colorRGB': None, 'layerId': lid, 'criadoEm': AGORA, 'components': []}
    M['janelas'].append(j); return j
CONT = {}
def obj(tipo, x, y, a, elev, lid, modelo=None, dims=None, **ex):
    CONT[tipo] = CONT.get(tipo, 0) + 1
    o = {'id': uid('obj'), 'x': x, 'y': y, 'tipo': tipo, 'piso': 0, 'angulo': a, 'criadoEm': AGORA, 'nome': '%s.352_%04d' % (tipo, CONT[tipo]),
         'layerId': lid, 'classes': [tipo], 'elevacao': round(elev, 4), 'semY0': True, '_elevAuto': False, 'itemIds': []}
    if modelo: o['modelo'] = modelo
    if dims: o['largura'], o['profundidade'], o['altura'] = dims
    o.update(ex); M['objects'].append(o); return o
DIM = {'univ': (0.59, 0.70, 0.83), 'mesa120': (1.2, 0.6, 0.74), 'mesa160': (1.6, 0.7, 0.74), 'quadro': (2.0, 0.08, 1.2), 'vent': (0.56, 0.38, 0.6),
       'pc': (0.18, 0.39, 0.37), 'mon': (0.54, 0.2, 0.42), 'tec': (0.44, 0.15, 0.03), 'mou': (0.07, 0.11, 0.04), 'sec': (0.6, 0.6, 0.92),
       'estante': (0.92, 0.3, 1.98), 'armario': (0.9, 0.4, 2.007), 'imp': (0.45, 0.4, 0.3), 'reuniao': (2.4, 1.1, 0.75), 'm37q': (1.8, 1.322, 0.73)}
def frente(a): return (-math.sin(a), math.cos(a))
def pc_mesa(x, y, a, piso, lid):
    """PC de laboratório sobre a mesa em (x,y) com o usuário do lado 'frente' de a (monitor no fundo, teclado e mouse na frente)"""
    fx, fy = frente(a); top = piso + 0.74
    obj('pc_monitor', x - fx * 0.12, y - fy * 0.12, a, top, lid, dims=DIM['mon'])
    obj('teclado', x + fx * 0.1, y + fy * 0.1, a, top, lid, dims=DIM['tec'])
    rx, ry = fy, -fx   # direita de quem usa
    obj('mouse', x + fx * 0.1 + rx * 0.3, y + fy * 0.1 + ry * 0.3, a, top, lid, modelo='padrao', dims=DIM['mou'])
    obj('pc_laboratorio', x - fx * 0.1 - rx * 0.42, y - fy * 0.1 - ry * 0.42, a, top, lid, dims=DIM['pc'])
def ocupado(x0, y0, x1, y1, elev):
    """há mobília do usuário (não estrutura) dentro do retângulo, neste andar?"""
    for o in M['objects']:
        if o.get('tipo') in ('viga', 'pilar', 'piso', 'viga-calha', 'emenda-calha', 'viga-parapeito', 'pingadeira', 'forro-modular', 'abobada-berco', 'texto3d') or o['id'].find('_352') > 0: continue
        e = o.get('elevacao') if isinstance(o.get('elevacao'), (int, float)) else 0
        if abs(e - elev) > 1.6 and not (elev < 1 and e < 1.6): continue
        if x0 <= o['x'] <= x1 and y0 <= o['y'] <= y1: return True
    return False

# ───────────── 2) geometria dos prédios (caixa, corredor por andar) ─────────────
def caixa(nome):
    ws = [w for w in M['walls'] if predio(w) == nome]
    xs = [w['x1'] for w in ws] + [w['x2'] for w in ws]; ys = [w['y1'] for w in ws] + [w['y2'] for w in ws]
    return min(xs), min(ys), max(xs), max(ys)
def corredor(nome, andar, x0, x1):
    """x do corredor pelos pilares internos do andar (par de linhas ~2,2 m); sem eles, no meio"""
    xs = set()
    for w in M['walls']:
        if predio(w) != nome or 'pilar' not in LAY[w['layerId']]['nome']: continue
        cam = caminho(w['layerId'])
        if andar not in cam: continue
        if abs(w['x1'] - w['x2']) < 0.01 and x0 + 1 < w['x1'] < x1 - 1: xs.add(round(w['x1'], 2))
    xs = sorted(xs)
    if len(xs) >= 2: return xs[0] - 0.16, xs[-1] + 0.16
    c = (x0 + x1) / 2; return c - 1.27, c + 1.27
def paredes_x(nome, elev, xa, xb, y):
    """existe parede transversal (ao longo de x) cruzando [xa, xb] perto de y neste andar?"""
    for w in M['walls']:
        if predio(w) != nome: continue
        eb = w.get('elevacaoBase') or 0
        if abs(w['y1'] - w['y2']) > 0.05 or abs(w['y1'] - y) > 0.6: continue
        if not (eb - 0.3 <= elev + 0.2 <= eb + w['height']): continue
        if min(w['x1'], w['x2']) < xb - 0.3 and max(w['x1'], w['x2']) > xa + 0.3: return True
    return False
def parede_corredor(nome, elev, x, y):
    """a parede (base) da linha do corredor em x que cobre y, neste andar"""
    melhor = None
    for w in M['walls']:
        if predio(w) != nome or abs(w['x1'] - w['x2']) > 0.02 or abs(w['x1'] - x) > 0.1: continue
        eb = w.get('elevacaoBase') or 0
        if abs(eb - elev) > 0.2: continue
        if min(w['y1'], w['y2']) + 0.6 <= y <= max(w['y1'], w['y2']) - 0.6: melhor = w
    return melhor
def paredes_dentro(nome, xa, ya, xb, yb, elev):
    """há paredes do usuário (divisões próprias: banheiros, salas menores) DENTRO da célula, neste andar?"""
    for w in M['walls']:
        if '_352' in w['id'] or predio(w) != nome or 'pilar' in LAY[w['layerId']]['nome']: continue
        eb = w.get('elevacaoBase') or 0
        if abs(eb - elev) > 0.2: continue
        mx, my = (w['x1'] + w['x2']) / 2, (w['y1'] + w['y2']) / 2
        if xa + 0.4 < mx < xb - 0.4 and ya + 0.4 < my < yb - 0.4: return True
    return False
def portas_na_faixa(nome, x, ya, yb, elev):
    for p in M['portas']:
        if abs(p['x'] - x) < 0.25 and ya <= p['y'] <= yb and abs((p.get('alturaPeitoril') or 0) - elev) < 0.3: return True
    return False
ANDARES = [('térreo', 0.0, 3.53), ('piso 2', 3.66, 2.9)]   # (grupo, piso acabado, pé-direito útil)

def paredes_usuario(nome, xa, ya, xb, yb, elev):
    out = []
    for w in M['walls']:
        if '_352' in w['id'] or predio(w) != nome or 'pilar' in LAY[w['layerId']]['nome']: continue
        if abs((w.get('elevacaoBase') or 0) - elev) > 0.2: continue
        mx, my = (w['x1'] + w['x2']) / 2, (w['y1'] + w['y2']) / 2
        if xa + 0.3 < mx < xb - 0.3 and ya + 0.3 < my < yb - 0.3: out.append(w)
    return out
def subdividir(nome, xa, ya, xb, yb, piso, pe, lid, aula=True, prof=0):
    """[353ª] célula com divisões do próprio usuário (salas menores, banheiros): corta pelas paredes dele e mobília cada pedaço —
    pedaço estreito ou pequeno (< 6 m² ou < 1,6 m de lado: banheiro, depósito) fica vazio; < 20 m², sala de professor; maior, sala de aula
    (prédios de aula) ou de projetos."""
    ws = paredes_usuario(nome, xa, ya, xb, yb, piso)
    if ws and prof < 5:
        w = max(ws, key=lambda w: math.hypot(w['x2'] - w['x1'], w['y2'] - w['y1']))
        if abs(w['y1'] - w['y2']) < 0.05:
            y = w['y1']; return subdividir(nome, xa, ya, xb, y, piso, pe, lid, aula, prof + 1) + subdividir(nome, xa, y, xb, yb, piso, pe, lid, aula, prof + 1)
        if abs(w['x1'] - w['x2']) < 0.05:
            x = w['x1']; return subdividir(nome, xa, ya, x, yb, piso, pe, lid, aula, prof + 1) + subdividir(nome, x, ya, xb, yb, piso, pe, lid, aula, prof + 1)
        return 0
    L, A = xb - xa, yb - ya; area = L * A
    if min(L, A) < 1.6 or area < 6 or ocupado(xa, ya, xb, yb, piso): return 0
    if area < 20: escritorio(xa + 0.1, ya + 0.1, xb - 0.1, yb - 0.1, piso, lid); conta(nome, 'salas menores (divisões próprias) mobiliadas', 1); return 1
    if aula: c = sala_de_aula(xa + 0.1, ya + 0.1, xb - 0.1, yb - 0.1, piso, pe, lid, maximo=int(area / 1.3)); conta(nome, 'cadeiras', c)
    else: escritorio(xa + 0.1, ya + 0.1, xb - 0.1, yb - 0.1, piso, lid, projetos=True)
    conta(nome, 'salas (divisões próprias) mobiliadas', 1); return 1

def sala_de_aula(x0, y0, x1, y1, piso, pe, lid, tela=False, maximo=60, oeste=True):
    """cadeiras viradas para o norte (quadro na parede norte), mesa do professor + PC, ventiladores, tela/projetor opcionais"""
    n = 0
    obj('quadro', (x0 + x1) / 2, y0 + 0.06, 0, piso + 0.85, lid, modelo='branco200', dims=DIM['quadro'])
    mx = x0 + 0.9 if oeste else x1 - 0.9
    obj('mesa', mx, y0 + 1.0, math.pi, piso, lid, modelo='escritorio120', dims=DIM['mesa120'])
    pc_mesa(mx, y0 + 1.0, math.pi, piso, lid)
    obj('cadeira', mx, y0 + 0.45, math.pi, piso, lid, modelo='secretaria', dims=DIM['sec'])
    for yy in (y0 + (y1 - y0) * 0.3, y0 + (y1 - y0) * 0.75):
        obj('ventilador', x0 + 0.2, yy, -math.pi / 2, piso + 1.9, lid, modelo='parede50', dims=DIM['vent'])
        obj('ventilador', x1 - 0.2, yy, math.pi / 2, piso + 1.9, lid, modelo='parede50', dims=DIM['vent'])
    if tela:
        obj('tela-projecao', (x0 + x1) / 2, y0 + 0.12, 0, piso + min(2.75, pe - 0.15), lid, dims=(1.85, 0.1, 1.5), tela350={'aberta': 0.02, 'controle': True, 'velocidade': 0.05, 'ctlLado': 1, 'ctlAlt': 1.2})
        obj('projetor', (x0 + x1) / 2, y0 + 4.2, math.pi, piso + min(2.6, pe - 0.3), lid, dims=(0.32, 0.25, 0.1))
    cx0, cx1, cy0, cy1 = x0 + 0.45, x1 - 0.45, y0 + 2.1, y1 - 0.45
    larg = cx1 - cx0; corr = 0.8 if larg > 4.5 else 0
    cols = []; x = cx0 + 0.3
    while x <= cx1 - 0.3:
        if corr and abs(x - (cx0 + cx1) / 2) < corr / 2 + 0.3: x += 0.75; continue
        cols.append(x); x += 0.75
    y = cy0 + 0.35
    while y <= cy1 - 0.3 and n < maximo:
        for x in cols:
            if n >= maximo: break
            obj('cadeira', x, y, math.pi, piso, lid, modelo='real_universitaria', dims=DIM['univ']); n += 1
        y += 0.88
    return n

def escritorio(x0, y0, x1, y1, piso, lid, projetos=False):
    """sala de professores (2–4 mesas com PC) ou de projetos (mesa de reunião, cadeiras, quadro)"""
    if projetos:
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        obj('mesa', cx, cy, math.pi / 2, piso, lid, modelo='reuniao_8', dims=DIM['reuniao'])
        for k in (-0.8, 0, 0.8):
            obj('cadeira', cx - 0.95, cy + k, -math.pi / 2, piso, lid, modelo='interlocutor', dims=(0.5, 0.56, 0.86))
            obj('cadeira', cx + 0.95, cy + k, math.pi / 2, piso, lid, modelo='interlocutor', dims=(0.5, 0.56, 0.86))
        obj('quadro', cx, y0 + 0.06, 0, piso + 0.85, lid, modelo='branco200', dims=DIM['quadro'])
        obj('mesa', x1 - 0.5, y1 - 1.2, -math.pi / 2, piso, lid, modelo='escritorio120', dims=DIM['mesa120'])
        pc_mesa(x1 - 0.5, y1 - 1.2, -math.pi / 2, piso, lid)
        return
    n = 2 if (x1 - x0) * (y1 - y0) < 25 else 4
    for i in range(n):
        lado = -1 if i % 2 == 0 else 1
        yy = y0 + 1.2 + (i // 2) * 2.4
        if yy > y1 - 0.8: break
        x = x0 + 0.4 if lado < 0 else x1 - 0.4
        a = -math.pi / 2 if lado < 0 else math.pi / 2   # usuário de costas para a parede lateral? não: de frente para ela
        a = math.pi / 2 if lado < 0 else -math.pi / 2
        obj('mesa', x, yy, a, piso, lid, modelo='escritorio120', dims=DIM['mesa120']); pc_mesa(x, yy, a, piso, lid)
        fx, fy = frente(a); obj('cadeira', x + fx * 0.65, yy + fy * 0.65, a, piso, lid, modelo='secretaria', dims=DIM['sec'])
    obj('armario', (x0 + x1) / 2, y1 - 0.25, math.pi, piso, lid, modelo='aco2p', dims=DIM['armario'])

def lab(x0, y0, x1, y1, piso, lid, npcs):
    """laboratório: bancadas (Mesa 37 conjunto de 4) em fileiras com PCs dos dois lados; quadro e PC do professor"""
    n = 0; obj('quadro', (x0 + x1) / 2, y0 + 0.06, 0, piso + 0.85, lid, modelo='branco200', dims=DIM['quadro'])
    obj('mesa', x0 + 0.9, y0 + 1.0, math.pi, piso, lid, modelo='escritorio120', dims=DIM['mesa120']); pc_mesa(x0 + 0.9, y0 + 1.0, math.pi, piso, lid)
    y = y0 + 2.8
    while y + 0.7 < y1 - 0.4 and n < npcs:
        x = x0 + 1.2
        while x + 0.9 < x1 - 0.3 and n < npcs:
            obj('mesa', x, y, 0, piso, lid, modelo='real_mesa37_quad', dims=DIM['m37q'])
            for dx in (-0.45, 0.45):
                for lado, a in ((1, 0.0), (-1, math.pi)):
                    if n >= npcs: break
                    yy = y + lado * 0.36; pc_mesa(x + dx, yy, a, piso, lid)
                    fx, fy = frente(a); obj('cadeira', x + dx + fx * 0.75, yy + fy * 0.75, a + math.pi, piso, lid, modelo='secretaria', dims=DIM['sec']); n += 1
            x += 2.2
        y += 3.0
    return n

RESUMO = {}
def conta(nome, k, v): RESUMO.setdefault(nome, {}); RESUMO[nome][k] = RESUMO[nome].get(k, 0) + v

# ───────────── 3) prédios de salas de aula (43 121–127, e 43 124 detalhado igual) ─────────────
def salas_de_aula(nome, oeste_n=10, leste_n=8):
    x0, y0, x1, y1 = caixa(nome)
    for grupo, piso, pe in ANDARES:
        lid = camada(nome + '/' + grupo, 'cenário 352 — salas de aula')
        ca, cb = corredor(nome, grupo, x0, x1)
        ya, yb = y0 + 0.15, y1 - 0.15
        # térreo: o corredor só existia na metade norte — completa as duas paredes até a fachada sul (tijolo + bandeira de drywall)
        for xc in (ca, cb):
            y = ya
            while y < yb - 0.5:
                tem = parede_corredor(nome, piso, xc, y + 0.8)
                if not tem:
                    ytop = min(yb, y + 7.5)
                    w = parede(xc, y, xc, ytop, 2.18, piso, lid, 'tijolo_laminado'); parede(xc, y, xc, ytop, round(pe - 2.32, 3), piso + 2.32, lid, 'drywall')
                    y = ytop
                else: y = max(w2 for w2 in (tem['y1'], tem['y2']))
        for lado, n, xa, xb in (('oeste', oeste_n, x0 + 0.1, ca - 0.1), ('leste', leste_n, cb + 0.1, x1 - 0.1)):
            Ls = (yb - ya) / n
            for i in range(n):
                sy0, sy1 = ya + i * Ls, ya + (i + 1) * Ls
                if i > 0 and not paredes_x(nome, piso, xa, xb, sy0):
                    parede(xa, sy0, xb, sy0, 2.18, piso, lid, 'drywall'); parede(xa, sy0, xb, sy0, round(pe - 2.18, 3), piso + 2.18, lid, 'drywall')
                xc = ca if lado == 'oeste' else cb
                if not portas_na_faixa(nome, xc, sy0 + 0.3, sy1 - 0.3, piso):
                    w = parede_corredor(nome, piso, xc, sy0 + 1.2)
                    if w: porta_em(w, abs(sy0 + 1.2 - w['y1']), 0.98, 2.145, piso, lid)
                if ocupado(xa, sy0, xb, sy1, piso): conta(nome, 'salas mantidas (já tinham móveis)', 1); continue
                if paredes_dentro(nome, xa, sy0, xb, sy1, piso): subdividir(nome, xa, sy0, xb, sy1, piso, pe, lid, aula=True); continue
                area = (xb - xa) * (sy1 - sy0)
                cad = sala_de_aula(xa, sy0 + 0.1, xb, sy1 - 0.1, piso, pe, lid, tela=(i % 3 == 1), maximo=60 if area > 45 else 45, oeste=(lado == 'leste'))
                conta(nome, 'salas', 1); conta(nome, 'cadeiras', cad)
for nome in NORTE: salas_de_aula(nome)

# ───────────── 4) 43 136: espaços abertos com muitas cadeiras ─────────────
def aberto(nome):
    x0, y0, x1, y1 = caixa(nome)
    for grupo, piso, pe in ANDARES:
        lid = camada(nome + '/' + grupo, 'cenário 352 — cadeiras')
        n = 0; y = y0 + 2.0
        while y < y1 - 1.5:
            if int((y - y0) / 0.88) % 9 == 8: y += 0.88; continue   # corredor transversal a cada 8 fileiras
            x = x0 + 0.9
            while x < x1 - 0.9:
                if abs(x - (x0 + x1) / 2) < 0.7: x += 0.75; continue   # corredor central
                obj('cadeira', x, y, math.pi, piso, lid, modelo='real_universitaria', dims=DIM['univ']); n += 1; x += 0.75
            y += 0.88
        conta(nome, 'cadeiras', n)
aberto('43 136')

# ───────────── 5) O: biblioteca + arquivo (térreo), salas e laboratórios (piso 2) ─────────────
def predio_O():
    nome = 'O'; x0, y0, x1, y1 = caixa(nome); ym = (y0 + y1) / 2
    lid = camada('O/térreo', 'cenário 352 — biblioteca e arquivo')
    # biblioteca (metade norte): salas abertas com divisórias de fibra/naval e vidro (meio-vidro), mesas, cadeiras e PCs
    div = {'tipo': 'eucatex', 'composicao': 'meio_vidro'}
    for k in range(1, 3):
        yy = y0 + k * (ym - y0) / 3
        parede(x0 + 0.2, yy, (x0 + x1) / 2 - 1.2, yy, 2.4, 0, lid, 'drywall', div=div)
        parede((x0 + x1) / 2 + 1.2, yy, x1 - 0.2, yy, 2.4, 0, lid, 'drywall', div={'tipo': 'vidro', 'composicao': 'vidro'})
    parede(x0 + 0.2, ym, x1 - 0.2, ym, 3.4, 0, lid, 'drywall')   # parede entre a biblioteca e o arquivo
    n = 0
    for k in range(3):
        ry0, ry1 = y0 + 0.4 + k * (ym - y0) / 3, y0 + (k + 1) * (ym - y0) / 3 - 0.4
        # [353ª] biblioteca mais cheia: conjuntos de 2 mesas (0,9 m) em colunas a cada 2,3 m, dos dois lados do corredor central de 2,4 m
        colunas = [x for x in [x0 + 1.4 + i * 2.3 for i in range(20)] if x < x1 - 1.0 and abs(x - (x0 + x1) / 2) > 1.6]
        for xx in colunas:
            yy = ry0 + 1.3
            while yy + 0.8 < ry1:
                obj('mesa', xx, yy, 0, 0, lid, modelo='real_mesa37_par', dims=(0.9, 1.322, 0.73))
                for lado, a in ((1, 0.0), (-1, math.pi)):
                    py = yy + lado * 0.36
                    if n % 2 == 0: pc_mesa(xx, py, a, 0, lid)
                    fx, fy = frente(a); obj('cadeira', xx + fx * 0.0, py + fy * 0.75, a + math.pi, 0, lid, modelo='interlocutor', dims=(0.5, 0.56, 0.86)); n += 1
                yy += 2.6
    conta('O', 'lugares na biblioteca', n)
    # arquivo (metade sul): fileiras de estantes de aço com corredores de 1 m
    e = 0; y = ym + 1.2
    while y < y1 - 1.0:
        x = x0 + 0.8
        while x < x1 - 0.8:
            if abs(x - (x0 + x1) / 2) < 0.9: x += 0.93; continue
            obj('estante', x, y, 0, 0, lid, modelo='aco5', dims=DIM['estante']); obj('estante', x, y + 0.31, math.pi, 0, lid, modelo='aco5', dims=DIM['estante']); e += 2; x += 0.93
        y += 1.65
    conta('O', 'estantes no arquivo', e)
    # piso 2: 6 salas de cada lado do corredor (a sala que já existe fica como está)
    grupo, piso, pe = ANDARES[1]
    lid2 = camada('O/piso 2', 'cenário 352 — salas e laboratórios')
    ca, cb = corredor(nome, grupo, x0, x1)
    ya, yb = y0 + 0.15, y1 - 0.15; Ls = (yb - ya) / 6
    for lado, xa, xb, xc in (('oeste', x0 + 0.1, ca - 0.1, ca), ('leste', cb + 0.1, x1 - 0.1, cb)):
        for i in range(6):
            sy0, sy1 = ya + i * Ls, ya + (i + 1) * Ls
            if i > 0 and not paredes_x(nome, piso, xa, xb, sy0): parede(xa, sy0, xb, sy0, pe, piso, lid2, 'drywall')
            w = parede_corredor(nome, piso, xc, sy0 + 1.2)
            if not w:
                w = parede(xc, sy0, xc, sy1, 2.18, piso, lid2); parede(xc, sy0, xc, sy1, round(pe - 2.32, 3), piso + 2.32, lid2, 'drywall')
            if not portas_na_faixa(nome, xc, sy0 + 0.3, sy1 - 0.3, piso): porta_em(w, abs(sy0 + 1.2 - w['y1']), 0.98, 2.145, piso, lid2)
            if ocupado(xa, sy0, xb, sy1, piso): conta('O', 'salas mantidas (já tinham móveis)', 1); continue
            if paredes_dentro(nome, xa, sy0, xb, sy1, piso): subdividir(nome, xa, sy0, xb, sy1, piso, pe, lid2, aula=True); continue
            if (i + (lado == 'leste')) % 2 == 0:
                npc = [6, 10, 12, 16, 20][(i // 2) % 5]; conta('O', 'laboratórios', 1); conta('O', 'PCs', lab(xa, sy0 + 0.1, xb, sy1 - 0.1, piso, lid2, npc))
            else:
                conta('O', 'salas com projetor', 1); conta('O', 'cadeiras', sala_de_aula(xa, sy0 + 0.1, xb, sy1 - 0.1, piso, pe, lid2, tela=True, maximo=30, oeste=(lado == 'leste')))
predio_O()

# ───────────── 6) 43 134 / 133 / 131: salas de professores e de projetos ─────────────
def professores(nome, so_projetos=False, pular=None):
    x0, y0, x1, y1 = caixa(nome)
    for gi, (grupo, piso, pe) in enumerate(ANDARES):
        if pular and grupo in pular: continue
        lid = camada(nome + '/' + grupo, 'cenário 352 — salas de professores e projetos')
        ca, cb = corredor(nome, grupo, x0, x1)
        ya, yb = y0 + 0.15, y1 - 0.15
        for lado, xa, xb, xc in (('oeste', x0 + 0.1, ca - 0.1, ca), ('leste', cb + 0.1, x1 - 0.1, cb)):
            # salas menores (1 vão de ~3,75 m) e maiores (2 vãos) alternadas
            cortes = [ya]; k = 0
            while cortes[-1] < yb - 3:
                cortes.append(min(yb, cortes[-1] + (3.75 if (k % 3) != 2 else 7.5))); k += 1
            if yb - cortes[-1] > 0.1: cortes[-1] = yb
            for i in range(len(cortes) - 1):
                sy0, sy1 = cortes[i], cortes[i + 1]
                if i > 0 and not paredes_x(nome, piso, xa, xb, sy0): parede(xa, sy0, xb, sy0, pe, piso, lid, 'drywall')
                w = parede_corredor(nome, piso, xc, (sy0 + sy1) / 2)
                if not w:
                    w = parede(xc, sy0, xc, sy1, 2.18, piso, lid); parede(xc, sy0, xc, sy1, round(pe - 2.32, 3), piso + 2.32, lid, 'drywall')
                if not portas_na_faixa(nome, xc, sy0 + 0.2, sy1 - 0.2, piso): porta_em(w, max(0.6, min(abs(w['y2'] - w['y1']) - 0.6, abs(sy0 + 0.9 - w['y1']))), 0.88, 2.14, piso, lid, tipo='padrao')
                if ocupado(xa, sy0, xb, sy1, piso): conta(nome, 'salas mantidas (já tinham móveis)', 1); continue
                if paredes_dentro(nome, xa, sy0, xb, sy1, piso): subdividir(nome, xa, sy0, xb, sy1, piso, pe, lid, aula=False); continue
                proj = so_projetos or (sy1 - sy0 > 5)
                escritorio(xa, sy0 + 0.1, xb, sy1 - 0.1, piso, lid, projetos=proj)
                conta(nome, 'salas de projetos' if proj else 'salas de professores', 1)
for nome in ('43 134', '43 133', '43 131'): professores(nome)

# ───────────── 7) L: informática (piso 2) + professores; térreo: projetos ─────────────
def predio_L():
    nome = 'L'; x0, y0, x1, y1 = caixa(nome)
    lid = camada('L/piso 2', 'cenário 352 — informática (manutenção)')
    mesas = [o for o in M['objects'] if predio(o) == 'L' and o.get('tipo') == 'mesa' and abs((o.get('elevacao') or 0) - 3.66) < 0.2 and '_352' not in o['id']]
    for m in mesas:   # PCs nas mesas da sala de informática (o lado de quem usa = frente da mesa)
        a = m.get('angulo', 0) or 0; L = m.get('largura') or 1.2
        top = 3.66 + (m.get('altura') or 0.74)
        ax, ay = math.cos(-a), math.sin(-a)   # eixo da largura
        k = max(1, int(L / 0.9))
        for i in range(k):
            off = (i - (k - 1) / 2) * 0.9
            fx, fy = frente(a)
            obj('pc_monitor', m['x'] + ax * off - fx * 0.12, m['y'] + ay * off - fy * 0.12, a, top, lid, dims=DIM['mon'])
            obj('teclado', m['x'] + ax * off + fx * 0.1, m['y'] + ay * off + fy * 0.1, a, top, lid, dims=DIM['tec'])
    conta('L', 'PCs nas mesas da informática', sum(max(1, int((m.get('largura') or 1.2) / 0.9)) for m in mesas))
    # sala de informática = o retângulo das mesas; no chão, PCs, monitores e impressoras, e pilhas (empilhados) para manutenção
    if mesas:
        mx0 = min(m['x'] for m in mesas) - 1; mx1 = max(m['x'] for m in mesas) + 1; my0 = min(m['y'] for m in mesas) - 1; my1 = max(m['y'] for m in mesas) + 1
        mx0, mx1 = max(mx0, x0 + 0.4), min(mx1, x1 - 0.4)
        n = 0; y = my0 + 0.3
        while y < my1 and n < 60:
            x = mx0 + 0.3
            # encosta nas paredes: fileira ao longo da parede oeste e leste
            for xx in (mx0 + 0.25, mx1 - 0.25):
                for h in range(3):   # empilhados: gabinete sobre gabinete / monitor sobre monitor / impressora
                    tipo = ('pc_laboratorio', 'pc_monitor', 'impressora')[(n + h) % 3]
                    d = DIM['pc'] if tipo == 'pc_laboratorio' else DIM['mon'] if tipo == 'pc_monitor' else DIM['imp']
                    alt_ant = [0, 0.37, 0.74][h] if tipo == 'pc_laboratorio' else [0, 0.42, 0.84][h] if tipo == 'pc_monitor' else [0, 0.3, 0.6][h]
                    obj(tipo, xx, y, math.pi / 2, 3.66 + alt_ant, lid, dims=d)
                n += 1
            y += 0.55
        conta('L', 'equipamentos no chão/empilhados', n * 3)
    professores('L', pular=['térreo'])
    professores('L', so_projetos=True, pular=['piso 2'])
predio_L()

# ───────────── 8) Administração (novo prédio) ─────────────
def administracao():
    """Entre o O (x −96,2…−78,9) e o 43 134 (x −68,7…−51,4), ao sul (y > −1,35). Pelas fotos: bloco de 3 pavimentos (térreo em tijolo,
    andar de cima com janelas em fita, cobertura menor de manutenção), a parte mais alta (torre da escada/elevador) a LESTE, entrando um
    pouco no barranco; embaixo do térreo uma base bem mais larga para o OESTE (nível de baixo, salão alto das máquinas e saída tipo garagem).
    Níveis (o terreno sobe para o lado da entrada): nível de baixo 0,00; entrada 2,21 (13 degraus de 17 cm acima); térreo 3,57 (8 degraus
    acima da entrada); andar de cima 6,97; cobertura de manutenção 10,37."""
    base = 'Administração'
    NB, NE, NT, NS, NC = 0.0, 2.21, 3.57, 6.97, 10.37
    # bloco principal (térreo/andar de cima): x −86 … −62 (24 m), y 10 … 24 (14 m); base de baixo vai até x −104 (18 m a mais para o oeste)
    bx0, bx1, by0, by1 = -86.0, -62.0, 10.0, 24.0
    lx0 = -104.0
    lb = camada(base + '/nível de baixo', 'paredes e máquinas')
    # nível de baixo: retângulo largo (oeste) + o pedaço sob o bloco
    for (a, b) in (((lx0, by0), (bx1, by0)), ((bx1, by0), (bx1, by1)), ((bx1, by1), (lx0, by1)), ((lx0, by1), (lx0, by0))):
        parede(a[0], a[1], b[0], b[1], NE + 3.0 if a[0] < bx0 or b[0] < bx0 else NT, NB, lb, 'tijolo_laminado', esp=0.25)
    # salão alto das máquinas (oeste) separado do resto por uma parede com porta (abre leste–oeste)
    ws = parede(bx0 - 4, by0, bx0 - 4, by1, NT, NB, lb, 'tijolo_laminado')
    porta_em(ws, 7.0, 1.8, 2.7, NB, lb, tipo='metal_amarela_2f')
    gar = [w for w in M['walls'] if w['layerId'] == lb and abs(w['x1'] - lx0) < 0.01 and abs(w['x2'] - lx0) < 0.01][0]
    porta_em(gar, 7.0, 3.6, 3.2, NB, lb, tipo='metal_amarela_2f')   # saída tipo garagem, a oeste
    obj('piso', (lx0 + bx1) / 2, (by0 + by1) / 2, 0, NE + 3.0 - 0.13, lb, dims=(bx1 - lx0, by1 - by0, 0.13))   # laje do salão (cobertura da base)
    for i in range(4):   # máquinas dos projetos no salão (bancadas e equipamentos grandes)
        obj('mesa', lx0 + 3 + i * 3.2, by0 + 3, 0, NB, lb, modelo='reuniao_8', dims=DIM['reuniao'])
        obj('rack', lx0 + 3 + i * 3.2, by1 - 2, math.pi, NB, lb)
    # entrada (nível 2,21) no lado norte, perto da torre leste; porta abre norte–sul
    le = camada(base + '/entrada', 'entrada, escadas e rampa')
    obj('piso', bx1 - 4, by0 - 2, 0, NE - 0.13, le, dims=(8, 4, 0.13))   # patamar/aterro da entrada (o barranco)
    obj('rampa', bx1 - 4, by0 - 6.5, 0, 0, le, dims=(2.4, 5, NE))
    # [353ª] aterro (a elevação de terra das fotos): o terreno sobe até o nível da entrada ao norte da torre leste e encosta nela a leste
    # — rampas largas de terra (a torre "entra um pouco no chão"); medidas estimadas pelas fotos
    obj('rampa', bx1 - 9.0, by0 - 3.0, math.pi, 0, le, dims=(9.0, 6.0, NE), cor='#6b5a3e', nome='Aterro norte 353')
    obj('rampa', bx1 + 3.0, (by0 + by1) / 2, -math.pi / 2, 0, le, dims=(by1 - by0, 6.0, NE * 0.8), cor='#6b5a3e', nome='Aterro leste 353')
    we = parede(bx1 - 8, by0 + 0.0, bx1 - 0.5, by0 + 0.0, 3.0, NE, le, 'tijolo_laminado')
    porta_em(we, 4.0, 1.8, 2.4, NE, le, tipo='aluminio_vidro_bandeira')
    # logo depois da porta: a leste, porta para o nível de baixo — 4 degraus para o leste, depois 9 para o sul
    wl = parede(bx1 - 3.0, by0 + 0.2, bx1 - 3.0, by0 + 3.0, 3.0, NE, le, 'drywall')
    porta_em(wl, 1.4, 0.9, 2.1, NE, le, tipo='padrao')
    obj('escada', bx1 - 2.0, by0 + 1.5, -math.pi / 2, NE - 4 * 0.17, le, dims=(1.2, 4 * 0.28, 4 * 0.17), degraus=4)
    obj('escada', bx1 - 1.2, by0 + 3.6, math.pi, NB, le, dims=(1.2, 9 * 0.28, 9 * 0.17), degraus=9)
    # direita (oeste) até a rampa que desce para o norte e a porta (leste–oeste) do salão
    obj('rampa', bx1 - 8.0, by0 + 3.5, math.pi, NB, le, dims=(1.5, 6.0, 1.53))
    # ao sul da entrada: 8 degraus para cima até o térreo
    obj('escada', bx1 - 5.5, by0 + 1.6, 0, NE, le, dims=(1.4, 8 * 0.28, 8 * 0.17), degraus=8)
    # térreo, andar de cima e cobertura de manutenção: corredor oeste–leste no meio do bloco
    cy0, cy1 = (by0 + by1) / 2 - 1.0, (by0 + by1) / 2 + 1.0
    andares = [('térreo', NT, NS - NT - 0.13), ('andar de cima', NS, NC - NS - 0.13)]
    for g, piso, pe in andares:
        lid = camada(base + '/' + g, 'paredes, salas e móveis')
        for (a, b) in (((bx0, by0), (bx1, by0)), ((bx1, by0), (bx1, by1)), ((bx1, by1), (bx0, by1)), ((bx0, by1), (bx0, by0))):
            w = parede(a[0], a[1], b[0], b[1], pe, piso, lid, 'tijolo_laminado' if g == 'térreo' else 'padrao', esp=0.25)
            if abs(a[1] - b[1]) < 0.01:   # fachadas norte/sul: janelas (em fita no andar de cima)
                L = abs(b[0] - a[0]); k = 0.0
                while k + 2.2 < L - 3.5:
                    janela_em(w, k + 2.2, 2.0 if g == 'andar de cima' else 1.5, 1.2, piso + 1.0, lid, tipo='aluminio_correr3'); k += 2.6 if g == 'andar de cima' else 3.6
        obj('piso', (bx0 + bx1) / 2, (by0 + by1) / 2, 0, piso - 0.13, lid, dims=(bx1 - bx0, by1 - by0, 0.13))
        wn = parede(bx0 + 0.2, cy0, bx1 - 5.5, cy0, pe, piso, lid, 'drywall'); wsul = parede(bx0 + 0.2, cy1, bx1 - 5.5, cy1, pe, piso, lid, 'drywall')
        parede(bx1 - 5.5, by0, bx1 - 5.5, by1, pe, piso, lid, 'tijolo_laminado')   # torre leste (escada + elevador)
        porta_em([w for w in M['walls'] if w['layerId'] == lid][-1], 7.0, 1.2, 2.1, piso, lid, tipo='padrao')
        salas = []
        xr0, xr1 = bx0 + 0.2, bx1 - 5.5; xs = [xr0 + i * (xr1 - xr0) / 5 for i in range(6)]
        for i in range(len(xs) - 1):
            for (wy, ya_, yb_) in ((wn, by0 + 0.15, cy0), (wsul, cy1, by1 - 0.15)):
                vc = (g == 'andar de cima' and wy is wsul and i >= 3)
                if i > 0 and not (vc and i == 4): parede(xs[i], ya_, xs[i], yb_, pe, piso, lid, 'drywall')
                porta_em(wy, xs[i] - (bx0 + 0.2) + 1.0, 0.88, 2.14, piso, lid, tipo='padrao')
                salas.append((xs[i], ya_, xs[i + 1], yb_, vc))
        for k, (sx0, sy0, sx1, sy1, vc) in enumerate(salas):
            if g == 'térreo':
                if k in (0, 1): obj('vaso-sanitario', sx0 + 0.6, sy0 + 0.6, 0, piso, lid); obj('vaso-sanitario', sx0 + 1.6, sy0 + 0.6, 0, piso, lid); conta(base, 'banheiros', 1)
                elif k in (2, 3): escritorio(sx0, sy0, sx1, sy1, piso, lid, projetos=True); conta(base, 'salas de reunião', 1)
                else: escritorio(sx0, sy0, sx1, sy1, piso, lid); conta(base, 'salas da direção/gerência', 1)
            else:
                if k in (0, 1): obj('vaso-sanitario', sx0 + 0.6, sy0 + 0.6, 0, piso, lid); conta(base, 'banheiros (F/M)', 1)
                elif vc:   # logo depois da escada: sala de apresentação / VIDEOCONFERÊNCIA (as duas salas juntas, auditório em degraus)
                    pass
                else: escritorio(sx0, sy0, sx1, sy1, piso, lid); conta(base, 'escritórios', 1)
        obj('escada', bx1 - 2.8, (by0 + by1) / 2 - 2, 0, piso - (NT - NE if g == 'térreo' else NS - NT), lid, dims=(1.3, 5.0, (NT - NE) if g == 'térreo' else (NS - NT)))
        obj('elevador', bx1 - 2.8, by1 - 2.0, math.pi, piso, lid) if False else None
    # videoconferência (andar de cima, logo depois da escada, ao leste): auditório com 3 degraus acarpetados, cadeiras estofadas azuis com
    # prancheta, cortinas, tela grande e projetor no teto, tribuna de madeira, ar-condicionado (fotos da pasta 'videoconferência')
    lv = camada(base + '/andar de cima', 'sala de videoconferência')
    xr0, xr1 = bx0 + 0.2, bx1 - 5.5; vx0, vx1, vy0, vy1 = xr0 + 3 * (xr1 - xr0) / 5, xr1, cy1, by1 - 0.15
    for t in range(3):   # degraus (plataformas) de 15 cm, mais altos no fundo (sul)
        obj('piso', (vx0 + vx1) / 2, vy0 + 3.2 + t * 1.2 + 0.6 + (vy1 - vy0 - 3.2 - 3.6) * 0, 0, NS + t * 0.15, lv, dims=(vx1 - vx0 - 0.3, 1.2 + (2 - t) * 0, 0.15), cor='#2c4f86')
    n = 0
    for t in range(4):
        yy = vy0 + 2.8 + t * 1.2
        if yy > vy1 - 0.5: break
        x = vx0 + 0.8
        while x < vx1 - 0.6:
            obj('cadeira', x, yy, math.pi, NS + max(0, t - 1) * 0.15 + (0.15 if t else 0), lv, modelo='real_universitaria', dims=DIM['univ'], cor='#1f4fb5'); n += 1; x += 0.75
    obj('tela-projecao', (vx0 + vx1) / 2, vy0 + 0.15, 0, NS + 2.75, lv, dims=(2.4, 0.1, 1.8), tela350={'aberta': 1, 'controle': True, 'velocidade': 0.05})
    obj('projetor', (vx0 + vx1) / 2, vy0 + 4.5, math.pi, NS + 2.7, lv, dims=(0.32, 0.25, 0.1))
    obj('mesa', vx1 - 1.0, vy0 + 1.2, math.pi, NS, lv, modelo='escritorio120', dims=(0.6, 0.5, 1.1))   # tribuna
    obj('cadeira', vx1 - 1.0, vy0 + 1.9, math.pi, NS, lv, modelo='presidente', dims=(0.7, 0.7, 1.23))
    obj('ar-condicionado', vx0 + 0.2, (vy0 + vy1) / 2, -math.pi / 2, NS + 2.3, lv, dims=(0.8, 0.2, 0.3))
    conta(base, 'videoconferência: cadeiras', n)
    # cobertura de manutenção (menor, sobre a parte leste)
    lc = camada(base + '/cobertura de manutenção', 'casa de máquinas')
    for (a, b) in (((bx1 - 9, by0 + 2), (bx1, by0 + 2)), ((bx1, by0 + 2), (bx1, by1 - 2)), ((bx1, by1 - 2), (bx1 - 9, by1 - 2)), ((bx1 - 9, by1 - 2), (bx1 - 9, by0 + 2))):
        parede(a[0], a[1], b[0], b[1], 2.8, NC, lc, 'padrao', esp=0.2)
    obj('piso', (bx0 + bx1) / 2, (by0 + by1) / 2, 0, NC - 0.13, lc, dims=(bx1 - bx0, by1 - by0, 0.13))
    obj('piso', bx1 - 4.5, (by0 + by1) / 2, 0, NC + 2.8, lc, dims=(9, by1 - by0 - 4, 0.13))
administracao()

M['_cenario352'] = {'geradoEm': AGORA, 'pisosAjustados': pisos_ajustados, 'extensao': estat, 'resumo': RESUMO}
json.dump(D, open(DST, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
tot = {k: v for k, v in CONT.items()}
print(json.dumps({'pisosAjustados': pisos_ajustados, 'extensao': estat, 'objetosNovos': tot, 'total': {k: len(M[k]) for k in ('walls', 'objects', 'portas', 'janelas', 'layers')}, 'resumo': RESUMO}, ensure_ascii=False, indent=1))
