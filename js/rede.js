'use strict';
/* OLHA A ÁGUA! · rede.js — duas pessoas em aparelhos diferentes.
   Um aparelho é o anfitrião: roda a rua de verdade e manda o retrato dela 15 vezes por segundo.
   O outro mostra esse retrato (RuaRemota) e manda só os comandos.
   Transporte: a sala da página no claude.ai; sem ela, BroadcastChannel (duas abas do mesmo navegador).
   No programa de Windows a sala é a da Steam: js/steam.js entrega a SalaSteam, com os mesmos métodos de SalaLocal. */

/* ---------- transporte de reserva: abas do mesmo navegador ---------- */
class SalaLocal {
  constructor(nome) {
    this.nome = nome; this.id = SalaLocal.id; this.pr = {}; this.outros = new Map(); this.fn = []; this.c = new BroadcastChannel('agua-' + nome);
    this.c.onmessage = e => { const m = e.data; if (!m || m.de === this.id) return; if (m.tchau) { if (this.outros.delete(m.de)) this.avisa(); return; } const novo = !this.outros.has(m.de); this.outros.set(m.de, { peer: m.de, presence: m.pr, sameTab: false, kind: 'viewer', vi: Date.now() }); if (novo) this.manda(); this.avisa(); };
    this.bat = setInterval(() => { this.manda(); const t = Date.now(); let mudou = false; for (const [k, o] of this.outros) if (t - o.vi > 4000) { this.outros.delete(k); mudou = true; } if (mudou) this.avisa(); }, 1000); addEventListener('pagehide', () => this.leave()); this.manda();
  }
  manda() { try { this.c.postMessage({ de: this.id, pr: this.pr }); } catch (e) {} }
  avisa() { const p = this.peers(); for (const f of this.fn) f({ peers: p }); }
  peers() { return [{ peer: this.id, presence: this.pr, sameTab: true, kind: 'viewer' }, ...this.outros.values()]; }
  async presence(x) { for (const k in x) if (x[k] === null) delete this.pr[k]; else this.pr[k] = x[k]; clearTimeout(this.ag); if (Date.now() - (this.ult || 0) > 30) { this.ult = Date.now(); this.manda(); } else this.ag = setTimeout(() => { this.ult = Date.now(); this.manda(); }, 30); }
  onPeers(f) { this.fn.push(f); setTimeout(() => f({ peers: this.peers() }), 0); return () => { this.fn = this.fn.filter(x => x !== f); }; }
  async join(n) { return new SalaLocal(n); }
  async leave() { clearInterval(this.bat); try { this.c.postMessage({ de: this.id, tchau: 1 }); this.c.close(); } catch (e) {} }
}
SalaLocal.id = 'a' + Math.random().toString(36).slice(2, 12);

const Rede = {
  tipo: null, lobby: null, sala: null, eu: null, papel: null, outro: null, fechou: null,
  async abrir() {
    if (this.lobby) return this.tipo; let r = null;
    try { if (window.claude && window.claude.use) r = await Promise.race([window.claude.use('room'), new Promise(ok => setTimeout(() => ok(null), 9000))]); } catch (e) {}
    if (r) { this.tipo = 'online'; this.lobby = r; } else if (typeof BroadcastChannel !== 'undefined') { this.tipo = 'abas'; this.lobby = new SalaLocal('saguao'); } else return this.tipo = null; return this.tipo;
  },
  meu(s = this.lobby) { const p = s.peers().find(q => q.sameTab); return p ? p.peer : null; },
  /* quem está no saguão querendo jogar */
  escutar(fn) { return this.lobby.onPeers(({ peers }) => { const eu = this.meu(), l = []; for (const p of peers) { if (p.sameTab || p.kind === 'agent') continue; const a = p.presence && p.presence.agua; if (a && a.on) l.push({ peer: p.peer, nome: String(a.n || 'Alguém').slice(0, 16), quem: ELENCO_JOGO[a.p] ? a.p : 'dinho', modo: a.m === 'dupla' ? 'dupla' : 'duelo', chama: a.ch === eu, aceitou: a.ok === eu, ocupado: !!a.oc }); } fn(l, eu); }, () => fn([], null)); },
  anunciar(x) { return this.lobby.presence({ agua: x }).catch(() => {}); },
  sumir() { if (this.lobby) this.lobby.presence({ agua: null }).catch(() => {}); },
  async entrar(anfitriao, outro) { // cria a sala dos dois
    const nome = 'agua-' + String(anfitriao).toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40); this.papel = anfitriao === this.meu() ? 'anfitriao' : 'visita'; this.outro = outro; this.sala = await this.lobby.join(nome); this.vistoOutro = false; this.dados = {};
    this.desliga = this.sala.onPeers(({ peers }) => { const o = peers.find(p => !p.sameTab && p.kind !== 'agent'); if (o) { this.vistoOutro = true; this.sumiu = 0; if (this.dados !== o.presence) { this.dados = o.presence || {}; this.aoReceber && this.aoReceber(this.dados); } } else if (this.vistoOutro && !this.sumiu) { this.sumiu = Date.now(); setTimeout(() => { if (this.sala && this.sumiu && Date.now() - this.sumiu > 3500) this.aoCair && this.aoCair(); }, 4000); } }, () => this.aoCair && this.aoCair());
  },
  manda(x) { if (this.sala) this.sala.presence(x).catch(() => {}); },
  sair() { if (this.desliga) this.desliga(); if (this.sala) this.sala.leave().catch(() => {}); this.sala = null; this.papel = null; this.aoReceber = this.aoCair = null; this.sumiu = 0; },
};

/* ---------- retrato compacto da rua ---------- */
const FASES_F = ['verde', 'amarelo', 'vermelho', 'fim'], ESTS = ['parado', 'anda', 'espera', 'atende', 'tonto', 'escorrega', 'pega', 'empurra', 'rasante'], COISAS = ['banana', 'chiclete', 'solto'], ESTG = ['chega', 'fica', 'vai'], HUMS = ['normal', 'feliz', 'bravo'], ESTP = ['calmo', 'aviso', 'vai'], CORTEJO = [1, 'torcida', 'quadrilha', 'procissao'], r1 = x => Math.round(x * 100);
class Transmissor { // no anfitrião
  constructor(rua) { this.r = rua; this.n = 0; this.evs = []; this.t = 0; }
  evento(e) { // guarda só o que o outro precisa ver e ouvir
    const x = { t: e.t }; for (const k of ['f', 'i', 'v', 'seq', 'verde', 'saiu', 'suv', 'item', 'n', 'h', 'ab', 'de']) if (e[k] !== undefined) x[k] = e[k] === true ? 1 : e[k]; if (e.x !== undefined) { x.x = Math.round(e.x * 10) / 10; x.z = Math.round(e.z * 10) / 10; } if (e.p) { x.p = e.p.id; x.x = x.x ?? Math.round(e.p.car.x * 10) / 10; x.cz = Math.round(e.p.car.z * 10) / 10; x.cx = Math.round(e.p.car.x * 10) / 10; x.it = ORDEM.indexOf(e.p.item); if (e.p.car.tipo === 'suv') x.suv = 1; } if (e.m) x.m = e.m.id; if (e.t === 'gol' && e.quem) x.quem = e.quem; if (e.t === 'ato') { x.k = e.k; x.q = e.q; if (e.bus) x.bus = e.bus.map(b => ({ x: Math.round(b.x * 10) / 10, z: Math.round(b.z * 10) / 10 })); } if (e.t === 'torcida') x.tg = [e.g.id, e.g.c, e.g.vem ? 1 : 0]; this.evs.push([++this.n, this.r.t, x]);
  }
  passo(dt) {
    if ((this.t += dt) < 1 / 15) return; this.t = 0; const r = this.r; this.evs = this.evs.filter(e => r.t - e[1] < 1.1).slice(-16); const c = [], p = [], ped = (q, cr) => { if (q.est !== 'espera' && q.est !== 'atende') return; p.push([q.id, cr.id, ORDEM.indexOf(q.item), Math.round(q.t / q.max * 100), q.est === 'espera' ? 0 : 1 + q.por, Math.round(q.dz * 10), (q.grito ? 1 : 0) + (q.ouro ? 2 : 0) + ((q.x || 1) - 1) * 4 + (q.par ? 16 : 0) + (q.fam ? 32 : 0)]); };
    for (const f of r.carros) for (const x of f) { c.push([x.id, TIPOS_V.indexOf(x.tipo) + (x.safra ? 100 : 0), x.f, r1(x.z), Math.round(x.v * 10), x.semente % 9973, HUMS.indexOf(x.humor)]); for (const q of x.ped) ped(q, x); }
    const m = r.motos.map(x => { for (const q of x.ped) ped(q, x); return [x.id, x.c, r1(x.z), Math.round(x.v * 10), x.semente % 9973]; });
    const g = r.gente.map(x => { for (const q of x.ped) ped(q, x); return [x.id, x.c, r1(x.x), r1(x.z), Math.round(x.dir * 100), ESTG.indexOf(x.est) + 3 * (x.tur || 0), x.semente % 997, r1(x.fz)]; }), dup = r.modo === 'dupla';
    const v = r.v.map(o => [r1(o.x), r1(o.z), Math.round(o.dir * 100), Math.round(o.anda * 10), ESTS.indexOf(o.est), Math.round(o.t / (o.max || 1) * 100), o.tot.fat, o.tot.vendas, o.seq, o.gritos, (o.pique > 0 ? 1 : 0) + (o.lento > 0 ? 2 : 0) + (o.figa > 0 ? 4 : 0) + (o.simp > 0 ? 8 : 0) + (o.leve > 0 ? 16 : 0), HABS.map(h => o.usos[h] || 0).join(''), o.j.mao.map(i => ORDEM.indexOf(i).toString(36)).join(''), [o.acao, ...o.fila].filter(a => a && a.p).map(a => a.p.id), o.tot.embalo, o.rota.slice(0, 4).map(q => [Math.round(q.x * 10), Math.round(q.z * 10)]), dup ? Object.entries(o.j.estoque).filter(x => x[1] < 900).map(([k, n]) => [ORDEM.indexOf(k), n]) : 0, o.tot.passes, Math.floor(o.esp * 100), Math.ceil(o.espT * 100), STUNS.indexOf(o.stun) + 1]);
    Rede.manda({ e: { t: Math.round(r.t * 100) / 100, f: FASES_F.indexOf(r.fase), d: Math.round(r.dur * 10) / 10, ft: Math.round(r.ft * 100) / 100, fr: r.farol, b: Math.round(r.buzinaco * 100), mu: r.multas, pd: r.perdidos, pv: r.vemAi().map(([k, n]) => [ORDEM.indexOf(k), n]), c, p, m, v, g, tu: r.turma.map(x => x.bloco ? [x.id, x.c, 0, 0, r1(x.s), x.n, x.semente, CORTEJO.indexOf(x.bloco), Math.round((r.fase !== 'vermelho' ? x.manso ? 3.6 : 6.5 : x.vel ?? 2.9) * 10), (x.para ? 1 : 0) + (x.sobe ? 2 : 0) + (x.manso ? 4 : 0)] : [x.id, x.c, x.lado, x.vem ? 1 : 0, r1(x.s), x.n, x.semente % 997]), at: r.atos ? r.atos.l.map(a => a.est || '') : 0, mk: r.dia.onda ? r1(r.mar.k) : 0, pr: r.dia.rapa ? [ESTP.indexOf(r.peri.est), r.peri.par, r1(r.peri.z)] : r.dia.tomate ? [ESTP.indexOf(r.peri.est), r1(r.peri.t), r.peri.est === 'aviso' ? r.peri.al.map(a => [r1(a[0]), r1(a[1])]) : 0] : 0, cc: r.dia.pedagio ? r.canc.map(x => r1(x.k)) : 0, vo: r.voo.map(x => [x.id, ORDEM.indexOf(x.item), x.de, x.para, r1(x.t), r1(x.x), r1(x.z)]), ch: r.chao.map(x => [x.id, COISAS.indexOf(x.tipo), r1(x.x), r1(x.z), x.dono, x.item ? ORDEM.indexOf(x.item) : 0]), ev: this.evs.map(e => [e[0], e[2]]), fim: r.fim ? 1 : 0 } });
  }
}
/* comandos da visita, repetidos até o anfitrião confirmar pelo número */
class Receptor {
  constructor(rua, v) { this.r = rua; this.v = v; this.ult = 0; }
  ouvir(d) {
    if (!d) return; if (Array.isArray(d.s)) this.r.guiar(this.v, lim(+d.s[0] || 0, -1, 1), lim(+d.s[1] || 0, -1, 1)); this.v.manual = !!d.mn; if (!Array.isArray(d.c)) return;
    for (const c of d.c) { if (!Array.isArray(c) || !(c[0] > this.ult)) continue; this.ult = c[0]; const { r, v } = this, [, k, a] = c; if (k === 't') r.tocar(v, r.pedido(a)); else if (k === 'x') r.cancelar(v); else if (k === 'm') { const m = r.motos.find(q => q.id === a); if (m) r.tocarMoto(v, m); } else if (k === 'p' && ORDEM[a]) r.pegar(v, ORDEM[a]); else if (k === 'd' && ORDEM[a]) r.devolver(v, ORDEM[a]); else if (k === 'e') r.encher(v); else if (k === 'g') r.gritar(v); else if (k === 'h' && HABS[a]) r.usar(v, HABS[a]); else if (k === 'k') r.especial(v); else if (k === 'a') r.apitar(); else if (k === 'j') r.passar(v, ORDEM[a] || undefined); else if (k === 'i' && Array.isArray(a)) r.irPara(v, lim(+a[0] || 0, -9, 9), lim(+a[1] || 0, -34, 4)); }
  }
}
/* o que acontece no meio da rodada, visto pela visita: só o que o desenho precisa saber. As regras rodam no anfitrião */
class AtosDeLonge {
  constructor(l) { this.l = l.map(a => ({ ...a, est: '', i: 0 })); this.lim = 99; this.agua = 0; this.placar = [0, 0]; }
  cartaz() { return null; } recado() { return null; } escondido() { return false; } naAgua() { return false; }
}
/* a rua vista pela visita: mesmos campos de Rua, mas só imita o retrato */
class RuaRemota {
  constructor(dia, jogs, op) { this.dia = dia; this.modo = op.modo; this.remota = true; this.carros = [[], [], []]; this.motos = []; this.chao = []; this.ev = []; this.fase = 'verde'; this.dur = 11; this.ft = 0; this.farol = 0; this.t = 0; this.buzinaco = 0; this.multas = 0; this.perdidos = 0; this.fim = false; this.pv = []; this.ultEv = 0; this.cmd = []; this.nc = 0; this.st = [0, 0]; this.mapa = new Map(); this.peds = new Map(); this.prox = []; this.gente = []; this.turma = []; this.caixotes = []; this.voo = []; this.mar = { k: 0 }; this.peri = { est: 'calmo', t: 0, par: 0, z: -36, al: [] }; this.canc = [{ k: 0 }, { k: 0 }, { k: 0 }]; this.golpe = null; this.atos = dia.atos ? new AtosDeLonge(dia.atos) : null;
    this.v = jogs.map((j, i) => Object.assign(new Vendedor(i, j), { filaIds: [] })); }
  get eu() { return this.v[0]; } get outra() { return this.v[1]; } get controla() { return !!this.dia.apagao; } resta() { return this.fase === 'vermelho' ? Math.max(0, this.dur - this.ft) : 0; } vemAi() { return this.pv; }
  aplicar(e) {
    if (!e || !Array.isArray(e.c) || e.t <= (this.te || -1) && e.t > (this.te || 0) - 5) return; this.te = e.t; this.t = e.t; this.fase = FASES_F[e.f] || 'verde'; this.dur = e.d; this.ft = e.ft; this.farol = e.fr; this.buzinaco = e.b / 100; this.multas = e.mu; this.perdidos = e.pd; this.pv = e.pv.map(([k, n]) => [ORDEM[k], n]).filter(x => x[0]); if (e.fim) this.fimR = true;
    const vivos = new Set(), carro = (id, cria) => { let c = this.mapa.get(id); if (!c) { c = cria(); this.mapa.set(id, c); } vivos.add(id); return c; }; this.carros = [[], [], []];
    for (const [id, tn, f, z, v, sem, h] of e.c) { const tipo = TIPOS_V[tn % 100] || 'hatch', c = carro(id, () => ({ id, tipo, safra: tn >= 100 ? 1 : 0, f, x: FAIXAS[f] || 0, z: z / 100, v: v / 10, len: TAM[tipo][0], w: TAM[tipo][1], semente: sem, jan: 0, mao: 0, ped: [] })); c.zr = z / 100; c.v = v / 10; c.humor = HUMS[h] || 'normal'; c.ped = []; if (this.carros[f]) this.carros[f].push(c); }
    this.motos = e.m.map(([id, c0, z, v, sem]) => { const c = carro(id, () => ({ id, moto: 1, tipo: 'moto', c: c0, x: (CORR[c0] || 0) - .28, z: z / 100, v: v / 10, len: 2.1, w: .75, semente: sem, humor: 'normal', ped: [], jan: 0, mao: 0 })); c.zr = z / 100; c.v = v / 10; c.ped = []; return c; });
    this.gente = (e.g || []).map(([id, c0, x, z, dir, est, sem, fz]) => { const c = carro(id, () => ({ id, pe: 1, tipo: 'pe', c: c0, x: x / 100, z: z / 100, len: .5, w: .5, semente: sem, humor: 'normal', ped: [], jan: 0, mao: 0 })); c.xr = x / 100; c.zr = z / 100; c.v = 0; c.anda = est % 3 === 1 ? 0 : 1; c.dir = dir / 100; c.est = ESTG[est % 3]; c.tur = Math.floor(est / 3); c.fz = fz / 100; c.ped = []; return c; });
    for (const id of [...this.mapa.keys()]) if (!vivos.has(id)) this.mapa.delete(id); const pv = new Set();
    for (const [id, cid, it, k, est, dz, g] of e.p) { const car = this.mapa.get(cid); if (!car || !ORDEM[it]) continue; let p = this.peds.get(id); if (!p) { p = { id, item: ORDEM[it], max: 1 }; this.peds.set(id, p); } Object.assign(p, { car, t: k / 100, est: est ? 'atende' : 'espera', por: est - 1, dz: dz / 10, grito: g & 1, ouro: g & 2, x: (g >> 2 & 3) + 1, par: g & 16, fam: g & 32 }); car.ped.push(p); pv.add(id); } for (const id of [...this.peds.keys()]) if (!pv.has(id)) this.peds.delete(id);
    e.v.forEach((a, i) => { const o = this.v[i]; if (!o) return; o.xr = a[0] / 100; o.zr = a[1] / 100; if (this.inicio === undefined) { o.x = o.xr; o.z = o.zr; } o.dir = a[2] / 100; o.anda = a[3] / 10; o.est = ESTS[a[4]] || 'parado'; o.t = a[5] / 100; o.max = 1; o.tot.fat = a[6]; o.tot.vendas = a[7]; o.seq = a[8]; o.gritos = a[9]; o.pique = a[10] & 1; o.lento = a[10] & 2; o.figa = a[10] & 4; o.simp = a[10] & 8; o.leve = a[10] & 16; HABS.forEach((h, k) => o.usos[h] = +String(a[11])[k] || 0); o.j.mao = [...String(a[12])].map(q => ORDEM[parseInt(q, 36)]).filter(Boolean); for (const [k, n] of a[16] || []) if (ORDEM[k]) o.j.estoque[ORDEM[k]] = n; o.tot.passes = a[17] || 0; o.esp = (a[18] || 0) / 100; o.espT = (a[19] || 0) / 100; o.stun = STUNS[a[20] - 1] || ''; o.ids = a[13] || []; o.fila = o.ids.map(id => this.peds.get(id)).filter(Boolean).map(p => ({ p, car: p.car })); o.acao = o.fila.shift() || null; o.tot.embalo = a[14]; o.rota = (a[15] || []).map(q => ({ x: q[0] / 10, z: q[1] / 10 })); }); this.inicio = 1;
    this.chao = e.ch.map(([id, t, x, z, d, it]) => ({ id, tipo: COISAS[t] || 'banana', x: x / 100, z: z / 100, dono: d, item: ORDEM[it] || 'agua', vz: 2 })); this.turma = (e.tu || []).map(([id, c, lado, vem, s, n, semente, b, vel, m]) => b === undefined ? { id, c, lado, vem, s: s / 100, n, semente } : { id, c, lado, vem, s: s / 100, n, semente, bloco: CORTEJO[b] || 1, vel: vel / 10, para: m & 1, sobe: m & 2, manso: m & 4 }); if (this.atos && Array.isArray(e.at)) this.atos.l.forEach((a, i) => { a.est = String(e.at[i] || ''); a.g = this.turma.filter(g => g.bloco); }); this.mar.kr = (e.mk || 0) / 100; if (Array.isArray(e.pr)) { const p = this.peri, [s, a, b] = e.pr; p.est = ESTP[s] || 'calmo'; if (this.dia.rapa) { p.par = a ? 1 : 0; p.zr = b / 100; if (p.est !== 'vai') p.z = p.zr; } else { p.t = a / 100; if (Array.isArray(b)) p.al = b.map(q => [q[0] / 100, q[1] / 100]); } } if (e.cc) e.cc.forEach((k, i) => this.canc[i].k = k / 100); this.voo = (e.vo || []).map(([id, it, de, para, t, x, z]) => ({ id, item: ORDEM[it] || 'agua', de, para, t: t / 100, T: .8, x: x / 100, z: z / 100 }));
    for (const [n, x] of e.ev) { if (n <= this.ultEv) continue; this.ultEv = n; const q = { ...x }; if (x.t === 'gol' && x.quem === 'casa' && this.atos) this.atos.placar[0]++; if (x.p !== undefined) q.p = this.peds.get(x.p) || { id: x.p, item: ORDEM[x.it] || 'agua', car: { x: x.cx, z: x.cz, tipo: x.suv ? 'suv' : 'hatch' } }; if (x.tg) q.g = { id: x.tg[0], c: x.tg[1], vem: x.tg[2] }; if (x.m !== undefined) { q.m = this.motos.find(m => m.id === x.m); if (!q.m) continue; } this.ev.push(q); }
    if (this.fimR && !this.fim) { this.fim = true; }
  }
  torcedor(g, i) { return Rua.prototype.torcedor.call(this, g, i); }
  passo(dt) { this.ft += dt; { const p = this.peri; if (this.dia.tomate) p.t -= dt; else if (p.est === 'vai') { p.z += dt * 6.4; p.zr += dt * 6.4; p.z += (p.zr - p.z) * Math.min(1, dt * 7); } } for (const g of this.turma) g.s += dt * (g.vel ?? 3.3); for (const o of this.voo) o.t += dt; this.mar.k += ((this.mar.kr || 0) - this.mar.k) * Math.min(1, dt * 8); for (const c of this.mapa.values()) { c.z += c.v * dt; if (c.zr !== undefined) { c.zr += c.v * dt; c.z += (c.zr - c.z) * Math.min(1, dt * 7); } const q = c.ped.length; if (c.pe) { c.x += (c.xr - c.x) * Math.min(1, dt * 9); c.z += (c.zr - c.z) * Math.min(1, dt * 9); c.v = 0; } c.jan += ((q ? 1 : 0) - c.jan) * Math.min(1, dt * 5); c.mao += ((q ? 1 : 0) - c.mao) * Math.min(1, dt * 4); } for (const o of this.v) if (o.xr !== undefined) { const k = Math.min(1, dt * 11); o.x += (o.xr - o.x) * k; o.z += (o.zr - o.z) * k; } }
  todosPedidos() { return [...this.peds.values()]; } pedido(id) { return this.peds.get(id) || null; }
  envia(k, a) { this.cmd.push([++this.nc, k, a]); this.cmd = this.cmd.slice(-12); Rede.manda({ c: this.cmd }); return true; }
  tocar(v, p) { if (!p) return 'nao'; const tinha = v.ids && v.ids.includes(p.id); this.envia('t', p.id); return tinha ? 'tirou' : 'ok'; } cancelar(v, p) { return p ? this.envia('t', p.id) : this.envia('x', 0); } tocarMoto(v, m) { this.envia('m', m.id); return 'ok'; } pegar(v, i) { return this.envia('p', ORDEM.indexOf(i)); } devolver(v, i) { return this.envia('d', ORDEM.indexOf(i)); } encher() { return this.envia('e', 0); } gritar(v) { return v.gritos > 0 && this.envia('g', 0); } usar(v, h) { if (h === 'esp') return v.esp >= 1 && this.envia('k', 0); return v.usos[h] > 0 && this.envia('h', HABS.indexOf(h)); } apitar() { return this.envia('a', 0); } passar(v, i) { return this.modo === 'dupla' && this.envia('j', i ? ORDEM.indexOf(i) : -1); } irPara(v, x, z) { return this.envia('i', [Math.round(x * 10) / 10, Math.round(z * 10) / 10]); }
  guiar(v, x, z) { const a = [Math.round(x * 20) / 20, Math.round(z * 20) / 20]; if (a[0] !== this.st[0] || a[1] !== this.st[1]) { this.st = a; Rede.manda({ s: a }); } }
}
