'use strict';
/* OLHA A ÁGUA! · cerebro.js — o rival. Usa os mesmos comandos do jogador.
   O nível (0 a 1) muda a rapidez, quantas vendas ele planeja à frente, a pontaria, a malícia e se ele sabe fugir de onda e de golpe. */
class Cerebro {
  constructor(rua, v, nivel = .5, op = {}) { this.r = rua; this.v = v; this.n = nivel; this.amigo = !!op.amigo; this.t = .4; this.rv = op.sorte || Math.random; this.tHab = 2.5; this.tP = 1; this.fundo = nivel < .4 ? 1 : nivel < .65 ? 2 : nivel < .85 ? 3 : 4; }
  passo(dt) { if (this.amigo && (this.tP -= dt) <= 0) { this.tP = .5 + (1 - this.n) * .9; this.ajudar(); } if ((this.t -= dt) > 0) return; this.t = Math.max(.1, .85 - .75 * this.n) * (.8 + this.rv() * .4); this.pensar(); }
  tempo(v, p, de) { const r = this.r.planejar(v, { car: p.car, p }, de); return r ? r.custo / v.vel : Infinity; }
  perto(a, b) { const dx = Math.abs(a.x - b.x), dz = Math.abs(a.z - b.z); return (this.r.dia.ladeira ? dz / this.r.rampa(Math.sign(b.z - a.z)) : dz) + dx + (dx > 1.5 ? 1.6 : 0); }
  pensar() {
    const { r, v, n } = this, j = v.j; if (v.caido) return; const g = r.golpe; if (g && g.i === v.i && (g.tipo === 'arrastao' && g.est === 'vai' || g.tipo === 'rasante')) return;
    if (this.fugir(g)) return;
    const anda = r.fase === 'vermelho', soPes = !anda && r.fase !== 'fim' && r.gente.length > 0;
    if (!anda && !soPes) { if (v.naBase()) for (let i = 0; i < 1 + 2 * n; i++) r.encher(v); return; }
    if (soPes && v.naBase() && j.mao.length < j.cap && r.encher(v)) return;
    const outro = r.v.find(o => o !== v), meu = v.acao && v.acao.p;
    const dele = new Map(); if (outro && n > .3) { let de = null, t = 0; for (const a of [outro.acao, ...outro.fila]) { if (!a || !a.p || a.p.est !== 'espera') continue; t += this.tempo(outro, a.p, de) + outro.j.serve; const al = r.alvoDe(a, outro); de = { x: al.x, z: al.z }; dele.set(a.p, t); } }
    // corrida perdida: troca de alvo antes de chegar
    if (meu && v.est === 'anda' && n > .45) { const m = this.tempo(v, meu), d = dele.get(meu); if (d !== undefined && d + .2 < m || meu.t < m || m + j.serve > r.restaDe(meu.car) + .8) r.cancelar(v, meu); }
    if (!v.acao && !v.fila.length || v.est === 'atende' && !v.fila.length && n > .5) this.escolher(dele, soPes);
    if (!v.acao && !v.fila.length && v.naBase()) for (let i = 0; i < 3; i++) r.encher(v);
    const resta = r.resta(), ft = r.dia.pedagio ? r.turnoT : r.ft;
    if (anda && v.gritos > 0 && j.mao.length >= 2 && ft > 3) { const uteis = r.todosPedidos().filter(p => p.est === 'espera' && j.mao.includes(p.item)).length; if (uteis < 1 + 2 * n && resta > 7 || ft > 14 - 4 * n && resta > 6) r.gritar(v); }
    if ((this.tHab -= .4) <= 0) { this.tHab = 1.2 + (1 - n) * 5; this.malicia(outro); }
  }
  /* em dupla: na calçada, manda para o outro o que falta lá */
  ajudar() { const { r, v } = this; if (r.modo !== 'dupla' || !v.naBase() || v.caido) return; const o = r.v.find(q => q !== v), c = r.fase === 'vermelho' ? r.contaAgora() : r.vemAi(); for (const [k, q] of c) { if (!(v.j.estoque[k] > 0) || o.j.estoque[k] > 900) continue; const la = (o.j.estoque[k] || 0) + o.j.mao.filter(i => i === k).length + r.voo.filter(x => x.item === k).length; if (la < Math.max(1, q * (.35 + .35 * this.n))) { r.passar(v, k); return; } } }
  /* sai da frente do que vem: onda, patins, promoção */
  fugir(g) {
    const { r, v, n } = this, m = r.mar;
    const q = !this.amigo && r.v.find(x => x !== v && x.espT > 0); // especial do rival: decide uma vez se foge do círculo; perto do centro, só com sorte
    if (!q) this.viuEsp = 0; else if (v.est !== 'atende' && v.figa <= 0) {
      if (!this.viuEsp) this.viuEsp = this.rv() < .05 + n * .35 ? 1 : 2; const d = Math.hypot(q.x - v.x, q.z - v.z); if (this.viuEsp === 1 && d < ESP.raio + .4) { if (v.acao && v.acao.ponto) return true; const s = v.z >= q.z ? 1 : -1, z = q.z + s * (ESP.raio + .8), z2 = z > 0 || z < -29 ? q.z - s * (ESP.raio + .8) : z; r.irPara(v, v.x, lim(z2, -29, 0)); return true; }
    }
    const pr = r.peri; // rapa: para quando o fiscal chega perto; tomate: sai do círculo. Decide uma vez por aviso
    if (pr && pr.est === 'calmo') this.viuPr = 0; else if (pr && v.est !== 'atende') {
      if (!this.viuPr) this.viuPr = this.rv() < .2 + n * .75 ? 1 : 2; if (this.viuPr === 1) {
        if (r.dia.rapa && v.z < TRAV - .4 && [pr.par, 3 - pr.par].some(c => Math.abs(v.x - CORR[c]) < 1.2) && v.z - pr.z > -1.2 && v.z - pr.z < 5) { r.cancelar(v); return true; }
        if (r.dia.tomate) { const a = pr.al.find(q => Math.hypot(q[0] - v.x, q[1] - v.z) < TOMATE + .5); if (a) { if (v.acao && v.acao.ponto) return true; const s = v.z >= a[1] ? 1 : -1; r.irPara(v, v.x, lim(a[1] + s * (TOMATE + .7), -31, .5)); return true; } } } }
    if (r.atos && v.est !== 'atende' && v.z < 0) { // bloco no corredor: decide uma vez se encosta no carro e espera passar
      const c = CORR.findIndex(q => Math.abs(v.x - q) < .9), b = c >= 0 && r.atos.perto(c, v.z); if (!r.turma.length) this.viuBl = 0; else if (b && b.frente < (b.sobe ? 1 : 4) && b.fundo > (b.sobe ? -4 : -.6)) {
        if (!this.viuBl) this.viuBl = this.rv() < .5 + n * .5 ? 1 : 2; if (this.viuBl === 1) { if (Math.abs(v.x - CORR[c]) < .38 && !(v.acao && v.acao.ponto)) r.irPara(v, CORR[c] + (v.x < CORR[c] ? -.42 : .42), v.z); return true; } } }
    if (r.dia.onda && (m.est === 'vem' || m.est === 'cheia') && Math.abs(v.x) > 5.1 && v.z < -.6 && v.est !== 'atende' && this.rv() < .25 + n * .7) { if (v.acao && v.acao.ponto) return true; r.irPara(v, Math.sign(v.x) * 4.98, v.z); return true; }
    if (r.dia.onda && (m.est === 'vem' || m.est === 'cheia') && Math.abs(v.x) > 4.6 && v.z < -.6 && v.est !== 'atende' && n > .4 && !(v.acao && v.acao.ponto)) return true;
    if (g && g.i !== v.i && g.est !== 'fim' && !this.viu) { this.viu = g; this.reage = this.rv() < .2 + n * .75; } if (!g) this.viu = null; if (!g || g.i === v.i || !this.reage) return false;
    if (g.tipo === 'rasante' && Math.abs(v.x - CORR[g.c]) < .4 && v.est !== 'atende') { if (!(v.acao && v.acao.ponto)) r.irPara(v, CORR[g.c] + (this.rv() < .5 && g.c > 0 || g.c === 3 ? -.42 : .42), v.z); return true; }
    if (g.tipo === 'rasante' && Math.abs(v.x - CORR[g.c]) >= .4 && Math.abs(v.x - CORR[g.c]) < .6 && v.est !== 'atende') return true;
    if (g.tipo === 'promocao' && g.est === 'aviso') { r.gritar(v); return true; }
    if (g.tipo === 'arrastao' && v.est !== 'atende' && !(v.acao && g.al.includes(v.acao.p))) { let b = null, t = 9; for (const p of g.al) if (p.est === 'espera' && (v.j.mao.includes(p.item))) { const q = this.tempo(v, p); if (q < t) { t = q; b = p; } } if (b) { r.cancelar(v); r.tocar(v, b); return true; } }
    return false;
  }
  /* procura a melhor sequência de vendas: valor de cada uma, tempo de corrida, paciência, o que tem na mão e o que o adversário vai pegar */
  escolher(dele, soPes) {
    const { r, v, n } = this, j = v.j, at = v.est === 'atende' && v.acao ? r.alvoDe(v.acao, v) : v, t0 = v.est === 'atende' ? v.t : 0, mao = {}; for (const i of j.mao) mao[i] = (mao[i] || 0) + 1; if (v.est === 'atende') mao[v.acao.p.item]--;
    const o = r.v.find(q => q !== v), C = [], mar = r.dia.onda ? r.mar : null; for (const p of r.todosPedidos()) { if (p.est !== 'espera' || r.atos && r.atos.escondido(v, p) || p.preso !== undefined && p.preso !== v.i || soPes && !p.car.pe || p.car.moto && p.car.v > 1 || !(mao[p.item] > 0) && !(j.estoque[p.item] > 0)) continue; if (p.ouro && r.golpe && r.golpe.i === v.i && r.golpe.est === 'aviso') continue; const al = r.alvoDe({ car: p.car, p }, v), d = dele.get(p); if (this.amigo && d !== undefined) continue; if (mar && n > .4 && Math.abs(al.x) > 4.6 && al.z < -.6 && (mar.est === 'vem' || mar.est === 'cheia' || mar.est === 'calmo' && mar.t < .6)) continue; if (mar && n > .4 && Math.abs(al.x) > 5.3 && mar.est === 'calmo' && mar.t < 1.4) continue;
      const it = p.muda && p.muda.t < 2.4 && p.muda.t < this.perto(at, al) / v.vel ? p.muda.item : p.item, un = Math.min(p.x || 1, mao[it] > 0 ? mao[it] : 3), enc = r.atos && r.atos.cartaz(), pr = enc && enc.est === 'vale' && enc.qual === it ? enc.premio / enc.meta * (n > .4 ? .8 : .4) : 0;
      C.push({ p, it, un, x: al.x, z: al.z, ini: this.perto(at, al), s: j.serve + (p.car.tipo === 'suv' ? .75 : 0), resta: r.restaDe(p.car), dele: d, v: ((it === p.item ? p.paga : p.muda.paga) * un * j.mult + pr * un + (p.par ? p.par.est === 'feito' ? CASAL_PAGA : j.mao.includes(p.par.item) ? CASAL_PAGA / 2 : 0 : 0)) * (1 + (this.rv() - .5) * (1 - n) * 1.6) * (o && n > .5 && !this.amigo && d === undefined && this.perto(o, al) < this.perto(v, al) ? .85 : 1) }); }
    if (!C.length) { if (!soPes) this.procurar(at); return; } C.sort((a, b) => b.v / (b.ini + 5) - a.v / (a.ini + 5)); const L = C.slice(0, 5 + Math.round(4 * n)); for (const c of L) c.ini = this.tempo(v, c.p, at === v ? undefined : at) * v.vel;
    let melhor = 0, prim = null; const usa = new Array(L.length).fill(false), base = v.base, arr = n > .7 ? .5 : -.5, resta = r.resta();
    const vai = (de, t, m, soma, k, um) => {
      if (soma > melhor) { melhor = soma; prim = um; } if (k >= this.fundo) return;
      for (let i = 0; i < L.length; i++) { if (usa[i]) continue; const c = L[i], tem = m[c.it] > 0; let d = tem ? (de ? this.perto(de, c) : c.ini) : this.perto(de || at, base) + this.perto(base, c) + 1.5; const cheg = t + d / v.vel, fim = cheg + c.s; if (cheg > c.p.t - .2 || fim > c.resta + arr) continue;
        let g = c.v * Math.exp(-fim / 13); if (c.dele !== undefined) g *= c.dele < cheg - .1 ? .06 : 1.25; const q = m[c.it]; m[c.it] = tem ? Math.max(0, q - c.un) : 1; usa[i] = true; vai(c, fim, m, soma + g, k + 1, um || c.p); usa[i] = false; m[c.it] = q; }
    };
    vai(null, t0, mao, 0, 0, null); if (prim) r.tocar(v, prim); else if (this.procurar(at)) return; else if (v.est !== 'atende' && !v.naBase() && resta > 7) { const k = Object.keys(r.sugestao(v))[0]; if (k && (j.estoque[k] || 0) > 0 && !j.mao.some(i => L.some(c => c.p.item === i))) v.fila.push({ base: 1, item: k, n: 3 }); }
  }
  /* neblina: sem ninguém à vista, vai até a buzina mais perto ou grita para todo mundo responder. Ele enxerga o mesmo que você */
  procurar(at) {
    const { r, v, n } = this; if (!r.atos || r.fase !== 'vermelho' || r.resta() < 6 || v.est === 'atende' || v.acao && v.acao.ver) return false; const L = r.todosPedidos().filter(p => p.est === 'espera' && r.atos.escondido(v, p) && !(p.preso !== undefined && p.preso !== v.i)); if (!L.length) return false;
    if (L.length > 2 && v.gritos > 0 && v.j.mao.length && this.rv() < .1 + n * .5) return r.gritar(v); let b = null, m = 1e9; for (const p of L) { const d = this.perto(at, r.alvoDe({ car: p.car, p }, v)); if (d < m) { m = d; b = p; } } r.tocar(v, b); return true;
  }
  malicia(o) {
    const { r, v, n } = this, u = v.usos;
    if (v.esp >= 1 && r.fase === 'vermelho') { // especial: espera o rival entrar no círculo; se não aparece, usa pelo bônus antes de abrir
      const q = o && !this.amigo ? Math.hypot(o.x - v.x, o.z - v.z) : 99; if (q < ESP.raio * .8 && o.imune <= 0 && !o.caido && !(o.raca > 0) && this.rv() < .35 + .65 * n || (q === 99 ? r.resta() > 4 : r.resta() < 9 && r.resta() > 3) && v.j.mao.length) { r.especial(v); return; }
    }
    if (o && !this.amigo && o.espT > 0 && u.figa > 0 && v.figa <= 0 && this.rv() < n) { r.usar(v, 'figa'); return; }
    if (u.pique > 0 && v.acao && v.acao.car && v.est === 'anda' && this.tempo(v, v.acao.p) > 1.3) { r.usar(v, 'pique'); return; }
    if (u.mao > 0 && v.leve <= 0 && r.fase === 'vermelho' && r.todosPedidos().filter(p => p.est === 'espera' && v.j.mao.includes(p.item)).length >= 3) { r.usar(v, 'mao'); return; }
    if (u.simpatia > 0) { const l = r.todosPedidos().filter(p => p.est === 'espera'); if (l.length >= 3 && l.filter(p => p.t < 7).length >= 2) { r.usar(v, 'simpatia'); return; } }
    if (!o || this.amigo) { if (u.figa > 0 && (r.motos.length || r.turma.length) && v.anda) r.usar(v, 'figa'); return; } if (this.rv() > .3 + .7 * n || r.fase !== 'vermelho') return; const d = Math.hypot(o.x - v.x, o.z - v.z);
    if (u.figa > 0 && v.figa <= 0 && (d < 9 || r.motos.length || r.turma.length)) { r.usar(v, 'figa'); return; }
    if (o.raca > 0) return;
    if (u.buzina > 0 && d < 8 && (o.est === 'atende' || o.acao) && o.imune <= 0) { r.usar(v, 'buzina'); return; }
    if (u.chiclete > 0 && d < 16 && o.anda && o.lento <= 0) { r.usar(v, 'chiclete'); return; }
    if (u.banana > 0 && d < 14 && d > 1.5 && v.x > -6 && v.x < 6) { r.usar(v, 'banana'); return; }
  }
}
if (typeof module !== 'undefined') module.exports = { Cerebro };
