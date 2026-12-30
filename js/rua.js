'use strict';
/* OLHA A ÁGUA! · rua.js — simulação da rua: trânsito, farol, pedidos e dois vendedores com as mesmas regras.
   Não desenha nada. Roda igual no navegador, nos testes (node testes/robo.js) e no aparelho anfitrião do online. */
const FAIXAS = [-3.6, 0, 3.6], CORR = [-5.4, -1.8, 1.8, 5.4], TRAV = 1.7, FIM_RUA = -33.5; // FIM_RUA: até onde se anda na rua
const BASES = [{ x: 6.7, z: TRAV }, { x: -6.7, z: TRAV }];
const TAM = { hatch: [4, 1.95], sedan: [4.6, 1.95], suv: [4.7, 2.1], taxi: [4.5, 1.95], fusquinha: [3.8, 1.85], van: [5, 2.15], onibus: [9.6, 2.45], caminhao: [8.4, 2.35], picape: [5, 2], moto: [2.1, .75], bonde: [14.5, 2.4], barraca: [4, 2.6], pe: [.5, .5], bote: [3, 1.9] };
const DZ = { onibus: [1.6, 4.4, 7], van: [1.3, 3.3], bonde: [2.2, 5.4, 8.6, 11.8], bote: [.85, 2.1] }, CABE = { onibus: 3, van: 2, bonde: 4, bote: 2 };
const BARRACAS = [[-1.2, -5.2], [-7, -11], [-12.8, -16.8], [-18.6, -22.6], [-24.4, -28.4]], VAO_FEIRA = [-6.1, -11.9, -17.7, -23.5];
const TURNO = 33; // no pedágio não há sinal: gritos e habilidades voltam a cada 33 segundos
const TIPOS_V = Object.keys(TAM);
const JANELA = { hatch: 1.85, sedan: 2.05, suv: 2, taxi: 2, fusquinha: 1.7, van: 1.3, onibus: 1.6, caminhao: 1.2, picape: 1.9, moto: 1 };
const PASSO = 1 / 60, TOMATE = 1.15; // raio do círculo do tomate
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
const sorteia = (r, pesos) => { let s = 0; for (const k in pesos) s += pesos[k]; let x = r() * s; for (const k in pesos) if ((x -= pesos[k]) <= 0) return k; return Object.keys(pesos)[0]; };
function sorte(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

class Vendedor {
  constructor(i, j) {
    Object.assign(this, { i, quem: j.quem, j, base: BASES[i], x: BASES[i].x, z: BASES[i].z, fila: [], acao: null, rota: [], est: 'parado', t: 0, max: 1, dir: 0, anda: 0, buz: 0, espera: 0, seq: 0, seqT: 0, gritos: j.gritos, usos: {}, pique: 0, lento: 0, figa: 0, simp: 0, imune: 0, leve: 0, raca: 0, arr: 0, livreT: 0, passaT: 0, esp: 0, espT: 0, stun: '', conta: 0,
      stick: { x: 0, z: 0 }, manual: false, mexeu: 9, perto: 0, tot: { vendas: 0, fat: 0, gorj: 0, embalo: 0, por: {}, verde: 0, roubos: 0, tombos: 0, passes: 0, esc: 0, tipo: {}, gol: 0, ouro: 0, casal: 0, gritou: 0 } }); this.recarrega();
  }
  recarrega() { this.gritos = this.j.gritos; for (const h in this.j.hab) this.usos[h] = this.j.hab[h]; }
  naBase() { return Math.abs(this.x - this.base.x) < .9 && Math.abs(this.z - this.base.z) < .9; }
  get vel() { return this.j.vel * (this.turbo || 1) * (this.pique > 0 ? 1.55 : 1) * (this.lento > 0 ? .42 : 1) * (this.arr ? 1.35 : 1) * (this.raca > 0 ? 1.18 : 1); }
  get caido() { return this.est === 'tonto' || this.est === 'escorrega' || this.est === 'empurra' || this.est === 'rasante'; }
}

class Rua {
  /* jogs: um ou dois jogadores (de montarJogador). op.modo: 'solo' | 'duelo' | 'dupla' */
  constructor(dia, jogs, semente = 1, op = {}) {
    this.dia = dia; this.modo = op.modo || (jogs.length > 1 ? 'duelo' : 'solo'); this.v = jogs.map((j, i) => new Vendedor(i, j)); for (const v of this.v) v.turbo = dia.turbo; this.r = sorte(semente * 7919 + 13); this.t = 0; this.id = 1;
    this.carros = [[], [], []]; this.motos = []; this.chao = []; this.ev = []; this.extra = Math.max(...jogs.map(j => j.extra)); this.clientes = jogs.reduce((a, j) => a + j.clientes, 0);
    this.gente = []; this.turma = []; this.caixotes = []; this.voo = []; this.mar = { est: 'calmo', t: 9, k: 0 }; this.peri = { est: 'calmo', t: 7 + this.r() * 3, par: 0, z: -36, al: [] }; this.peN = this.r() < .5 ? 0 : 1; this.canc = [0, 1, 2].map(f => ({ k: 0, ab: false, t: 6 + f * 5 + this.r() * 3 })); this.turnoT = 0; this.golpe = null; this.gn = 0; this.gq = 6; if (op.golpe) { this.gt = op.golpe; this.gi = op.donoGolpe ?? 1; }
    this.clima = dia.clima; this.ondaT = dia.ondaT; this.ens = op.ensaio; this.farol = 0; this.presa = dia.emperra ? 1 : -1; this.atos = dia.atos ? new Atos(this) : null; // o que acontece no meio da fase, só na campanha
    this.abertas = [0, 1, 2].filter(f => !(f === 0 && dia.feira) && !(f === 1 && dia.quebrado)); if (dia.feira) for (const [a, b] of BARRACAS) this.fixar(0, 'barraca', a, a - b); if (dia.quebrado) this.fixar(1, 'caminhao', -7.4, TAM.caminhao[0]);
    this.fase = 'verde'; this.dur = 11; this.ft = 0; this.levaN = 0; this.liberada = -1; this.perdidos = 0; this.multas = 0; this.buzinaco = 0; this.fim = false;
    this.agenda = []; if (dia.pedagio) { this.filaP = [[], [], []]; this.reporP(); } else { this.prox = this.gerarLeva(0); this.figurantes(); }
  }
  get eu() { return this.v[0]; } get outra() { return this.v[1]; }
  get controla() { return !!this.dia.apagao; }
  /* o que a rua quer no sinal s; sem dizer qual, no de agora ou no que vem depois do verde */
  quer(s = this.fase === 'vermelho' ? this.farol : this.farol + 1) { return this.atos ? this.atos.quer(s) : this.dia.quer; }
  tempoVerm() { const d = this.dia, n = this.atos && this.atos.dura(this.farol); if (n) return n + this.extra; return d.maluco ? d.maluco[0] + this.r() * (d.maluco[1] - d.maluco[0]) + this.extra : d.verm + this.extra; }
  resta() { return this.fase === 'vermelho' ? Math.max(0, this.dur - this.ft) : 0; }
  rivais(v) { return this.modo === 'dupla' ? [] : this.v.filter(o => o !== v); }
  diz(t, o) { this.ev.push({ t, ...o }); }

  fixar(f, tipo, z, len) { const c = { id: this.id++, f, x: FAIXAS[f], z, v: 0, len, w: TAM[tipo][1], tipo, ped: [], leva: 0, semente: 7, jan: 0, mao: 0, humor: 'normal', lat: 0, quieto: 0, fixo: 1 }; this.carros[f].push(c); return c; }
  rampa(uz) { return this.dia.ladeira ? uz < 0 ? 1 + .2 * uz : 1 + .28 * uz : 1; } // na ladeira, para o fundo é subida
  /* quanto tempo ainda dá para vender para este carro */
  restaDe(c) { if (!this.dia.pedagio || c.f === undefined) return c.pe ? 40 : this.controla ? 40 : this.resta(); const k = this.canc[c.f], n = this.carros[c.f].indexOf(c); return Math.min(this.resta(), k.ab ? (c.z > -19 ? .4 : 24) : n < 4 ? k.t + .7 : k.t + 20); }

  /* ---------- quem vem no próximo vermelho ---------- */
  gerarLeva(k) {
    const { r, dia, atos } = this, abertas = atos ? atos.vias(k + 1) : this.abertas, l = [], fundo = abertas.length < 2 ? 27 : abertas.length < 3 ? 24 : 20, bonde = dia.bonde && (atos && atos.bonde() || (k + (dia.n || 0)) % 2 === 0);
    for (const f of abertas) { let q = 0; if (f === 1 && bonde) { l.push({ f, tipo: 'bonde', ped: [], q }); q += TAM.bonde[0] + 1.9; } while (q < fundo) { let tipo = sorteia(r, dia.carros); if ((tipo === 'onibus' || tipo === 'caminhao') && (q > 12 || f === 0 && tipo === 'onibus' && r() < .5)) tipo = 'hatch'; l.push({ f, tipo, ped: [], q }); q += TAM[tipo][0] + 1.9; } }
    let n = dia.pedidos + this.clientes + Math.round((r() - .5) * 2) + (dia.infinito ? Math.min(8, k >> 1) : 0), guarda = 0; if (!Object.keys(dia.quer).length) n = 0; if (atos) n -= atos.leva(k + 1, l);
    while (n > 0 && guarda++ < 300) { const c = guarda < 5 && bonde ? l.find(c => c.tipo === 'bonde') : l[Math.floor(r() * l.length)], cab = CABE[c.tipo] || (guarda > 120 ? 2 : 1); if (c.ped.length >= cab) continue; c.ped.push(this.encomenda(c, this.quer(k + 1))); n--; }
    if (atos) atos.marca(k + 1, l); if (dia.quebrado && k) { const c = this.carros[1][0]; if (c && c.fixo) c.ped = c.ped.filter(p => p.est === 'atende'), c.ped.length || (c.ped.push(Object.assign(this.encomenda({ tipo: 'caminhao', ped: [], q: 6 }), { id: this.id++, car: c })), c.ped[0].t = c.ped[0].max); }
    return l;
  }
  /* o que alguém deste carro vai querer, quanto paga e quando chama */
  encomenda(c, quer = this.quer()) {
    const { r, dia } = this, ja = c.ped.length, junto = CABE[c.tipo]; let item = sorteia(r, quer); if (c.tipo === 'van' && quer.bala > 4 && r() < .6) item = 'bala';
    const base = ITENS[item].preco * (.95 + r() * .3) * (c.tipo === 'suv' ? 1.35 : 1);
    if (dia.ouro && c.tipo !== 'pe' && r() < dia.ouro) return { item, paga: Math.round(base * 3), ouro: 1, max: 9 + r() * 4, est: 'nasce', em: 1 + r() * 11, dz: junto ? DZ[c.tipo][ja] : JANELA[c.tipo] };
    return { item, paga: Math.max(2, Math.round(base)), max: (15 + r() * 8) * (1 + c.q * .011), est: 'nasce', em: ja && !junto ? 9 + r() * 6 : r() < .55 ? r() * 1.2 : 2 + r() * 10, dz: junto ? DZ[c.tipo][ja] : JANELA[c.tipo] };
  }
  previa(s = this.levaN + 1) { const c = this.atos ? this.atos.vem(s) : {}; for (const x of this.dia.pedagio ? this.filaP.flatMap(l => l.slice(0, 5)) : this.prox) for (const p of x.ped) c[p.item] = (c[p.item] || 0) + (p.x || 1); return Object.entries(c).sort((a, b) => b[1] - a[1]); }
  vemAi() { return this.soltou && !this.dia.pedagio ? this.atual : this.previa(); }
  novo(f, tipo, ped, leva) {
    const [len, w] = TAM[tipo], fila = this.carros[f], u = fila[fila.length - 1]; const z = Math.min(-54, u ? u.z - u.len - 3 : -54);
    const c = { id: this.id++, f, x: FAIXAS[f], z, v: 10, len, w, tipo, ped, leva, semente: Math.floor(this.r() * 1e6), jan: 0, mao: 0, humor: 'normal', lat: .25 + this.r() * .35, quieto: 0 };
    for (const p of ped) { p.id = this.id++; p.t = p.max; p.car = c; } fila.push(c); return c;
  }
  figurantes() { const v = this.atos ? this.atos.vias(this.farol + 1).filter(f => this.abertas.includes(f)) : this.abertas; for (let i = 0; i < 6; i++) this.agenda.push({ t: this.t + .2 + this.r() * 3.4, fn: () => this.novo(v[Math.floor(this.r() * v.length)], sorteia(this.r, { hatch: 5, sedan: 4, taxi: 2, fusquinha: 1, picape: 1 }), [], this.liberada) }); }
  soltarLeva() { const k = ++this.levaN; const l = this.prox; this.atual = this.previa(k); this.prox = this.gerarLeva(k); this.chamarPes(); for (const f of [0, 1, 2]) l.filter(c => c.f === f).forEach((c, i) => this.agenda.push({ t: this.t + i * .85 + f * .18, fn: () => { const n = this.novo(f, c.tipo, c.ped, k); if (c.exc) n.exc = 1; } })); }

  /* pedágio: carro não para de chegar; cada faixa tem a sua fila e a sua cancela */
  reporP() { const d = this.dia, por = 3 * 4.2 * TURNO / 21; for (const f of this.abertas) while (this.filaP[f].length < 7) { let tipo = sorteia(this.r, d.carros); const c = { f, tipo, ped: [], q: 4 + this.r() * 12 }; for (let i = 0; i < (CABE[tipo] || 1); i++) if (Object.keys(d.quer).length && this.r() < (d.pedidos + this.clientes) / por / (i ? 2.2 : 1)) { const p = this.encomenda({ ...c, ped: i ? Array(i) : [] }); p.em = i ? 4 + this.r() * 6 : this.r() * 3.5; c.ped.push(p); } if (this.atos) this.atos.fila(c); this.filaP[f].push(c); } }
  passoPedagio(dt) {
    for (const f of this.abertas) {
      const k = this.canc[f], fila = this.carros[f], u = fila[fila.length - 1]; if (this.fase !== 'fim' && (!u || u.z - u.len > -47) && !(this.t < 1 + f * .7)) { const c = this.filaP[f].shift(), n = this.novo(f, c.tipo, c.ped, 0); if (c.safra) n.safra = 1; this.reporP(); }
      if (this.fase === 'vermelho' && (k.t -= dt) <= 0) { k.ab = !k.ab; const presa = f === this.presa; k.t = k.ab ? presa ? 8 : 4.6 + this.r() * 1.4 : (15 + this.r() * 8) * (presa ? 2.3 : 1) * (this.dia.vapt || 1) * (this.atos ? this.atos.calma() : 1); this.diz('cancela', { f, ab: k.ab ? 1 : 0 }); }
      if (this.fase === 'fim') k.ab = true; k.k += ((k.ab ? 1 : 0) - k.k) * Math.min(1, dt * 6);
    }
    if (this.fase === 'vermelho' && this.atos && this.turnoT >= TURNO - 8 && this.avisei !== this.farol && this.resta() > 16) { this.avisei = this.farol; this.atos.verde(this.farol + 1); } // aqui não há verde: o aviso do que vem sai 8 segundos antes
    if (this.fase === 'vermelho' && (this.turnoT += dt) >= TURNO && this.resta() > 8) { this.turnoT = 0; this.turno(); }
  }
  turno() { this.farol++; for (const v of this.v) v.recarrega(); this.gn = 0; this.gq = 5 + this.r() * 3; this.golT = this.dia.goleada ? 3 + this.r() * 2 : this.dia.gol && this.r() < .75 && !(this.atos && this.atos.jogo(this.farol)) ? 6 + this.r() * 9 : 1e9; this.turmaT = this.dia.torcida ? 3 + this.r() * 6 : 1e9; this.turmaN = this.dia.torcida ? 1 + (this.r() < .3 + .1 * (this.dia.n || 0) ? 1 : 0) : 0; if (this.atos) this.atos.sinal(this.farol); }

  /* ---------- farol ---------- */
  mudar(f, dur) { this.fase = f; this.dur = dur; this.ft = 0; this.diz('farol', { f }); }
  passoFarol(dt) {
    this.ft += dt; const d = this.dia;
    if (d.pedagio) { if (this.fase === 'verde') { if (this.ft >= this.dur) { this.turno(); this.mudar('vermelho', d.tempo); } } else if (this.fase === 'vermelho' && this.ft >= this.dur) this.mudar('fim', 5.5); this.passoPedagio(dt); return; }
    if (this.fase === 'verde') { if (!this.soltou && this.dur - this.ft <= 3.6) { this.soltou = true; this.soltarLeva(); } if (this.ft >= this.dur) this.mudar('amarelo', 1.6); }
    else if (this.fase === 'amarelo') { if (this.ft >= this.dur) { this.turno(); this.buzinaco = 0; this.mudar('vermelho', this.tempoVerm()); this.motosT = 3; this.motosN = Math.round(d.motos * (1 + this.r())); } }
    else if (this.fase === 'vermelho') {
      if (this.controla) { if (this.ft > 12) this.buzinaco = Math.min(1, this.buzinaco + dt / (d.infinito ? Math.max(14, 24 - this.farol) : 22)); if (this.buzinaco >= 1) { this.diz('buzinaco'); this.abrir(true); } }
      else if (this.ft >= this.dur) this.abrir();
      if (this.motosN > 0 && (this.motosT -= dt) <= 0 && this.dur - this.ft > 4) { this.motosN--; this.motosT = 2 + this.r() * 3.5; this.novaMoto(); }
    }
    if (this.controla && !d.infinito && this.t > d.tempo && this.fase === 'vermelho') this.abrir();
  }
  abrir(forcado) {
    if (this.fase !== 'vermelho' || this.dia.pedagio) return; const d = this.dia; this.liberada = this.levaN; this.soltou = false; const acabou = this.controla ? !d.infinito && this.t > d.tempo : this.farol >= d.farois;
    if (forcado) { this.multas++; for (const v of this.v) { const m = Math.round(v.tot.fat * .05); v.tot.fat -= m; this.diz('multa', { v: m, i: v.i }); } }
    this.mudar(acabou ? 'fim' : 'verde', acabou ? 5.5 : this.controla ? 7 : d.maluco ? 6.4 : 9.5); if (!acabou) { this.figurantes(); if (this.atos) this.atos.verde(this.farol + 1); } this.derrete = 2.2;
  }

  /* ---------- trânsito ---------- */
  passoCarros(dt) {
    const calma = this.v.some(v => v.simp > 0), pg = !!this.dia.pedagio;
    for (let f = 0; f < 3; f++) {
      const fila = this.carros[f];
      for (let i = 0; i < fila.length; i++) {
        const c = fila[i], v0 = 11.5; let gap = 1e3, vl = v0; if (c.fixo) { this.passoFixo(c, dt, calma); continue; }
        const para = c.z < .1 && (pg ? !this.canc[f].ab : this.fase === 'amarelo' && c.z < -3 - c.v * .5 || this.fase === 'vermelho' || c.leva > this.liberada);
        if (para) { gap = -.45 - c.z; vl = 0; }
        if (i) { const l = fila[i - 1], g = l.z - l.len - 1.85 - c.z; if (g < gap) { gap = g; vl = l.v; } }
        for (const p of this.v) if (Math.abs(p.x - c.x) < 1.45 && p.z > c.z - .2) { const g = p.z - c.z - 1.3; if (g < gap) { gap = g; vl = 0; if (c.v > 2.5 && g < 4 && p.buz <= 0) { p.buz = 2.5; this.diz('buzina', { x: c.x, z: c.z, i: p.i }); this.tontear(p, .5, false); } } }
        const a0 = 4.6, b0 = 5.5, dv = c.v - vl, s = Math.max(.05, gap), se = Math.max(0, c.v * .55 + c.v * dv / (2 * Math.sqrt(a0 * b0)));
        let a = a0 * (1 - Math.pow(c.v / v0, 4) - Math.pow((se + .1) / s, 2)); a = lim(a, -13, a0);
        if (gap < .12) { a = 0; c.v = 0; }
        if (c.v < .05 && a > 0) { c.quieto += dt; if (c.quieto < c.lat * .7) a = 0; } else if (c.v > .5) c.quieto = 0;
        c.v = Math.max(0, c.v + a * dt); c.z += c.v * dt;
        const quer = c.ped.some(p => p.est === 'espera' || p.est === 'atende'); if (quer || c.jan > .001) c.jan += ((quer ? 1 : 0) - c.jan) * Math.min(1, dt * 5); c.mao += ((quer ? 1 : 0) - c.mao) * Math.min(1, dt * 4);
        if (c.v < .3 && this.fase === 'vermelho' || pg && this.fase === 'vermelho' || c.v < .4 && c.leva === this.liberada && c.z < 0) for (const p of c.ped) {
          if (p.est === 'nasce' && this.fase === 'vermelho' && c.v < .3) { p.em -= dt; if (p.em <= 0 && c.z - p.dz > FIM_RUA) { /* a fila que sobra para fora da rua só chama quando entra nela */ const m = Math.max(...this.v.map(v => v.j.pac)); p.max *= m; p.t = p.max; p.est = 'espera'; this.diz('pedido', { p }); } }
          if (p.est === 'espera' && !calma && p.preso === undefined) { p.t -= dt; if (p.t <= 0) this.desiste(p); }
        }
        if (c.v > .9 && (pg ? c.z > .5 : c.leva <= this.liberada)) for (const p of c.ped) if (p.est === 'espera') this.desiste(p, 1);
      }
      while (fila.length && !fila[0].fixo && fila[0].z - fila[0].len > 26) fila.shift();
    }
  }
  passoFixo(c, dt, calma) { const quer = c.ped.some(p => p.est === 'espera' || p.est === 'atende'); if (c.tipo === 'barraca') return; c.jan += ((quer ? 1 : 0) - c.jan) * Math.min(1, dt * 5); c.mao = c.jan; for (const p of c.ped) { if (p.est === 'nasce' && this.fase === 'vermelho' && (p.em -= dt) <= 0) { p.t = p.max; p.est = 'espera'; this.diz('pedido', { p }); } if (p.est === 'espera' && !calma && p.preso === undefined && (p.t -= dt) <= 0) this.desiste(p); } }

  /* ---------- fregueses a pé: na feira ficam junto das barracas; na orla, no calçadão, e pagam mais ---------- */
  chamarPes() { const d = this.dia, n = (d.pes || 0) + (d.onda ? 2 : 0); for (let i = 0; i < n; i++) this.agenda.push({ t: this.t + 1 + (i + this.r()) * 34 / n, fn: () => this.novoPe() }); }
  novoPe() {
    if (this.fase === 'fim' || !Object.keys(this.dia.quer).length) return; const { r } = this, feira = !!this.dia.feira, item = sorteia(r, this.quer()), m = Math.max(...this.v.map(v => v.j.pac)), max = (17 + r() * 8) * m; let g, k = 0;
    do { const b = BARRACAS[Math.floor(r() * 4.4)], u = r(), c = !feira ? 0 : u < .4 ? 0 : u < .68 ? 1 : 3; g = feira ? { c, x: [-5.02, -2.2, 0, 6.35][c], z: c === 3 ? -2.5 - r() * 20 : b[0] - .9 - r() * 2.2, vao: VAO_FEIRA.reduce((a, z) => Math.abs(z - b[1]) < Math.abs(a - b[1]) ? z : a) } : this.peN % 2 ? { c: 0, x: -6.45, z: -3 - r() * 19 } : { c: 3, x: 6.45, z: -3 - r() * 19 }; } while (++k < 12 && this.gente.some(o => Math.hypot(o.x - g.x, o.fz - g.z) < 1.7));
    this.peN++; const e = this.poePe({ ...g, item, mult: feira ? 1.1 : 1.5, max, de: { x: g.c === 3 ? 9.4 : -9.4, z: feira && g.c < 3 ? g.vao : g.z }, rota: feira && g.c < 3 ? [{ x: g.c ? -2.2 : -5.3, z: g.vao }, { x: g.x, z: g.z }] : [{ x: g.x, z: g.z }] }); if (this.atos) this.atos.pe(e);
  }
  /* alguém a pé: nasce em `de`, segue a rota até (x, z), pede e vai embora pela volta */
  poePe({ c, x, z, item, mult, max, de, rota, volta, zig = 0 }) { // zig: gente em fila põe um balão para cada lado, para um não tapar o outro
    const { r } = this, e = { id: this.id++, pe: 1, tipo: 'pe', zig, c, fx: x, fz: z, x: de.x, z: de.z, v: 0, len: .5, w: .5, dir: 1.57, semente: Math.floor(r() * 1e6), humor: 'normal', est: 'chega', ped: [], jan: 0, mao: 0, rota, volta: volta || [...rota.slice(0, -1).reverse(), { x: c === 3 ? 9.6 : -9.6, z: de.z }] };
    e.ped.push({ id: this.id++, item, paga: Math.max(2, Math.round(ITENS[item].preco * (.95 + r() * .3) * mult)), max, t: max, est: 'nasce', dz: 0, car: e }); this.gente.push(e); return e;
  }
  passoGente(dt) {
    const calma = this.v.some(v => v.simp > 0); for (const e of this.gente) { const p = e.ped[0]; e.v = 0;
      if (e.est === 'fica') { if (p.est === 'espera' && !calma && p.preso === undefined && (p.t -= dt) <= 0) this.desiste(p); if (p.est === 'feito' || p.est === 'foi') { e.t = (e.t || 0) + dt; if (e.t > .5) { e.est = 'vai'; e.rota = e.volta; } } continue; }
      const q = e.rota[0]; if (!q) { if (e.est === 'chega') { e.est = 'fica'; e.dir = e.c === 3 ? -1.57 : this.dia.feira ? 0 : 1.57; if (this.fase === 'fim') p.est = 'foi'; else { p.est = 'espera'; this.diz('pedido', { p }); } } else e.sumiu = true; continue; }
      const dx = q.x - e.x, dz = q.z - e.z, d = Math.hypot(dx, dz), an = 2.6 * dt; e.v = 1; e.dir = Math.atan2(dx, dz); if (d <= an) { e.x = q.x; e.z = q.z; e.rota.shift(); } else { e.x += dx / d * an; e.z += dz / d * an; } }
    if (this.gente.some(e => e.sumiu)) this.gente = this.gente.filter(e => !e.sumiu);
  }

  /* ---------- novidades dos lugares ---------- */
  passoLugar(dt) {
    const d = this.dia, m = this.mar;
    if (d.rapa) this.passoRapa(dt); else if (d.tomate) this.passoTomate(dt);
    if (d.onda) { // orla: avisa, cobre o corredor da praia e volta; no mesmo instante o pelotão de bicicletas cobre o corredor da outra calçada. Quem está encostado num carro se segura
      const sobe = m.mansa ? 3 : 1.6; m.t -= dt; if (m.est === 'calmo') { m.k = 0; if (this.atos && this.atos.segura()) m.t = Math.max(m.t, 1.5); if (m.mansa) m.t = this.fase === 'vermelho' && this.ft > 6 ? 0 : 1; if (m.t <= 0 && this.fase !== 'fim') { m.est = 'vem'; m.t = sobe; this.diz('onda', { mansa: m.mansa }); } } else if (m.est === 'vem') { m.k = Math.min(1, m.k + dt / sobe); if (m.t <= 0) { m.est = 'cheia'; m.t = .9; } } else if (m.est === 'cheia') { m.k = 1; if (m.t <= 0) { m.est = 'volta'; m.t = 1.5; } } else { m.k = Math.max(0, m.k - dt / 1.5); if (m.t <= 0) { m.est = 'calmo'; m.mansa = 0; m.t = (this.ondaT || 17) * (.8 + this.r() * .4); } }
      if (m.k > .97) for (const v of this.v) if ((m.mansa ? -v.x : Math.abs(v.x)) > 5.12 && v.z < -.7 && v.z > -31 && v.imune <= 0 && !v.caido) { if (this.protege(v)) continue; this.tontear(v, 1.4, true, 'escorrega'); this.diz(v.x < 0 ? 'molhou' : 'pedalou', { i: v.i, x: v.x, z: v.z }); }
    }
    if (this.fase === 'vermelho') {
      if (this.golT !== undefined && this.golT < 1e8 && (this.golT -= dt) <= 0) { this.golT = this.dia.goleada ? 6.5 + this.r() * 2 : 1e9; this.gol(); }
      if (this.turmaN > 0 && (this.turmaT -= dt) <= 0 && (d.pedagio || this.dur - this.ft > 7)) { this.turmaN--; this.turmaT = 8 + this.r() * 5; const vem = this.r() < .4; this.turma.push({ id: this.id++, c: 1 + Math.floor(this.r() * 2), lado: this.r() < .5 ? 1 : -1, vem, s: 0, n: 5 + Math.floor(this.r() * 3), semente: Math.floor(this.r() * 1e6) }); this.diz('torcida', { g: this.turma[this.turma.length - 1] }); }
    }
    for (const g of this.turma) { g.s += dt * (this.fase !== 'vermelho' ? g.manso ? 3.6 : 6.5 : g.vel ?? (g.bloco ? 2.9 : 3.3)); if (!g.manso) for (const v of this.v) { if (v.livreT > 0 || v.caido || v.imune > 0) continue; for (let i = 0; i < g.n; i++) { const q = this.torcedor(g, i); if (!q || Math.hypot((q.x - v.x) * (q.dz ? 2.1 : 1), (q.z - v.z) * (q.dx ? 1.5 : 1)) > .78 || v.naBase()) continue; v.livreT = 2.2; if (this.protege(v)) break; this.largar(v); v.est = 'empurra'; v.t = .7 * v.j.folego; v.emp = { x: q.dx * 4.2, z: q.dz * 4.2 }; v.seq = 0; this.diz('empurrou', { i: v.i, x: v.x, z: v.z }); break; } } }
    if (this.turma.length) this.turma = this.turma.filter(g => g.s - g.n * .8 < 48);
    for (const c of this.chao) { if (c.tipo === 'solto') { c.vz = Math.min(4.4, c.vz + 2.4 * dt); c.z += c.vz * dt; c.idade += dt; if (c.z > 4.6) c.usada = true; for (const v of this.v) if (!c.usada && !v.caido && (v.i !== c.de || c.idade > .9) && Math.hypot(v.x - c.x, v.z - c.z) < .85 && v.j.mao.length < v.j.cap) { c.usada = true; v.j.mao.push(c.item); this.diz('apanhou', { item: c.item, i: v.i, x: v.x, z: v.z, de: c.de }); } } else if (d.ladeira && c.tipo === 'banana') c.z += .5 * dt; }
    for (const k of this.caixotes) k.t -= dt; if (this.caixotes.length) { const n = this.caixotes.length; this.caixotes = this.caixotes.filter(k => k.t > 0 && this.fase === 'vermelho'); if (this.caixotes.length !== n) this.diz('caixoteFoi'); }
    for (const o of this.voo) { o.t += dt; if (o.t >= o.T) { const v = this.v[o.para], j = v.j; if (j.mao.length < j.cap && !v.caido) j.mao.push(o.item); else j.estoque[o.item] = (j.estoque[o.item] || 0) + 1; this.diz('recebeu', { item: o.item, i: v.i, x: v.x, z: v.z }); } } if (this.voo.length) this.voo = this.voo.filter(o => o.t < o.T);
  }
  /* centro: dois fiscais descem juntos, um em cada metade da rua (corredores 0 e 3, ou 1 e 2). Pegam só quem está correndo: parado ou encostado num carro, parece freguês */
  passoRapa(dt) {
    const m = this.peri, solto = this.fase === 'vermelho'; if (m.est === 'calmo') { if (!solto || this.atos && this.atos.segura()) return; m.t -= dt; if (m.t <= 0 && (this.controla || this.dur - this.ft > 7.5)) { m.est = 'aviso'; m.t = 1.5; m.z = -34; m.par = (m.n = (m.n || 0) + 1) % 2; this.diz('rapa', { f: m.par }); } return; }
    if (m.est === 'aviso') { m.t -= dt; m.z = -34 + (1.5 - m.t) * 2; if (m.t > 0) return; m.est = 'vai'; }
    m.z += dt * (solto ? 6.4 : 12); if (m.z > TRAV + 4) { m.est = 'calmo'; m.t = 8 + this.r() * 4; return; }
    if (solto && m.z < TRAV - .5) for (const v of this.v) if (v.est === 'anda' && v.imune <= 0 && [m.par, 3 - m.par].some(c => Math.abs(v.x - CORR[c]) < .75) && Math.abs(v.z - m.z) < .95) { if (this.protege(v)) continue; this.tontear(v, 1.4, true); this.diz('rapou', { i: v.i, x: v.x, z: v.z }); }
  }
  /* feira: guerra de tomate. Marca círculos no chão, sempre em par (um de cada lado da rua, na mesma altura), e 1,5 segundo depois o tomate cai */
  passoTomate(dt) {
    const m = this.peri; if (m.est === 'calmo') { if (this.fase !== 'vermelho' || this.atos && this.atos.segura()) return; m.t -= dt; if (m.t <= 0 && (this.controla || this.dur - this.ft > 4)) { m.est = 'aviso'; m.dur = m.t = m.mansa ? 2.6 : 1.5; m.mansa = 0; m.al = []; const zs = this.v.map(v => v.z < -1.5 ? [Math.abs(v.x) > 3.6 ? 5.4 : 1.8, v.z] : null); while (zs.length < 3) zs.push(null); for (const q of zs) { const [x, z] = q || [this.r() < .5 ? 5.4 : 1.8, -2.5 - this.r() * 19]; if (!m.al.some(a => a[0] === x && Math.abs(a[1] - z) < 1.8)) m.al.push([x, z], [-x, z]); } this.diz('tomate'); } return; }
    if ((m.t -= dt) > 0) return; m.est = 'calmo'; m.t = 6 + this.r() * 4; this.diz('tomatada');
    for (const v of this.v) if (m.al.some(a => Math.hypot(v.x - a[0], v.z - a[1]) < TOMATE) && v.imune <= 0 && !v.caido) { if (this.protege(v)) continue; this.tontear(v, 1.3, true); this.diz('tomatou', { i: v.i, x: v.x, z: v.z }); }
  }
  /* onde está cada torcedor do grupo: vem da calçada, passa na faixa de pedestre e segue pelo corredor (ou o contrário). O bloco vem reto pelo corredor, do fundo até passar da faixa */
  torcedor(g, i) { if (g.bloco) { const z = -34 + g.s - i * .85; return z < -33 || z > 10 ? null : { x: CORR[g.c], z, dx: 0, dz: 1 }; } const L = 48; let s = g.s - i * .8; if (s < 0 || s > L) return null; const x0 = g.lado * 9.6, x1 = CORR[g.c], a = Math.abs(x1 - x0), z = i % 2 * .24 - .12, k = g.vem ? L - 1 - s : s, sg = g.vem ? -1 : 1; return k < a ? { x: x0 + Math.sign(x1 - x0) * k, z: TRAV + .1 + z, dx: Math.sign(x1 - x0) * sg, dz: 0 } : { x: x1 + z, z: TRAV - (k - a), dx: 0, dz: -sg }; }
  gol() { const a = this.atos, quem = !a ? undefined : this.dia.evento === 'show' ? 'refrao' : 'casa'; if (quem === 'casa') a.placar[0]++; this.diz('gol', { n: this.todosPedem(null, 1), quem }); }
  /* até oito carros parados pedem ao mesmo tempo, sorteados nas três faixas: qualquer coisa do dia ou, com item, o que ele disser */
  todosPedem(qual, gol, max = 8) { let n = 0; const L = this.carros.flat().filter(c => !c.fixo && c.v < .3 && c.z > -30 && c.z < 1 && !c.ped.some(p => p.est === 'espera' || p.est === 'atende')); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } for (const c of L.slice(0, max)) { const item = typeof qual === 'string' ? qual : sorteia(this.r, qual || this.quer()), t = 11 + this.r() * 5; const p = { id: this.id++, item, paga: Math.round(ITENS[item].preco * (1 + this.r() * .3)), max: t, t, gol, est: 'espera', dz: CABE[c.tipo] ? DZ[c.tipo][0] : JANELA[c.tipo], car: c }; c.ped.push(p); this.diz('pedido', { p }); n++; } return n; }

  desiste(p, saiu) { p.est = 'foi'; if (p.par) p.par.par = null; p.car.humor = 'bravo'; this.perdidos++; this.diz('desistiu', { p, saiu }); }
  novaMoto() {
    const c = 1 + Math.floor(this.r() * 2), quer = this.r() < .45, item = quer ? sorteia(this.r, this.quer()) : null;
    const m = { id: this.id++, moto: 1, tipo: 'moto', x: CORR[c] - .28, c, z: -46, v: 8, len: 2.1, w: .75, freia: 0, semente: Math.floor(this.r() * 1e6), humor: 'normal', ped: [], jan: 0, mao: 0 };
    if (item) m.ped.push({ id: this.id++, item, paga: Math.round(ITENS[item].preco * 1.4), max: 15, t: 15, est: 'espera', dz: 1, car: m });
    this.motos.push(m); this.diz('moto', { m });
  }
  passoMotos(dt) {
    for (const m of this.motos) {
      const entrou = m.z > FIM_RUA + 2; if (entrou) m.freia = Math.max(0, m.freia - dt); let alvo = this.fase === 'verde' || this.fase === 'fim' ? 12 : 7.6;
      if ((this.fase === 'vermelho' || this.fase === 'amarelo') && m.z < .9) { let g = .9 - m.z; for (const o of this.motos) if (o !== m && o.c === m.c && o.z > m.z) g = Math.min(g, o.z - 2.6 - m.z); alvo = Math.min(alvo, Math.max(0, g * 2.2)); }
      if (m.freia > 0 && entrou) alvo = 0; // chamada de longe: só para depois de entrar na rua
      for (const e of this.v) { const dz = e.z - m.z, junto = Math.abs(e.x - CORR[m.c]) < .75 && dz > -.6 && dz < 6; if (junto && dz > 1.2 && (e.j.colete || m.ped.some(p => p.est === 'espera') && e.acao && e.acao.car === m)) alvo = Math.min(alvo, Math.max(0, (dz - 1.6) * 2)); }
      m.v += lim(alvo - m.v, -16 * dt, 7 * dt); if (m.v < .02) m.v = 0; m.z += m.v * dt;
      for (const e of this.v) if (m.v > 2.5 && Math.abs(e.x - CORR[m.c]) < .7 && Math.abs(e.z - m.z + .6) < 1.05 && e.est === 'anda' && e.buz <= 0) { e.buz = 2; if (this.protege(e)) continue; this.tontear(e, 1.1, true); this.diz('batida', { x: e.x, z: e.z, i: e.i }); }
      for (const p of m.ped) if (p.est === 'espera') { p.t -= dt; if (p.t <= 0 || m.z > 4) p.est = 'foi'; }
    }
    this.motos = this.motos.filter(m => m.z < 24);
  }
  protege(v) { if (v.figa > 0) { v.figa = 0; v.imune = 1.2; this.diz('protegeu', { i: v.i, x: v.x, z: v.z }); return true; } return v.imune > 0; }
  largar(v) { const a = v.acao; if (a && a.p && a.p.est === 'atende' && a.p.por === v.i) a.p.est = a.p.t > 0 ? 'espera' : 'foi'; v.acao = null; v.rota = []; }
  tontear(v, s, derruba, est = 'tonto') {
    if (v.raca > 0) { v.pique = 4; v.imune = 1; this.diz('raca', { i: v.i, x: v.x, z: v.z }); return; }
    this.largar(v); v.stun = ''; v.esp = Math.min(1, v.esp + ESP.tombo); v.est = est; v.t = s * v.j.folego; v.imune = v.t + .8; v.seq = 0; v.tot.tombos += derruba ? 1 : 0;
    const j = v.j; if (derruba && !j.firme && j.mao.length) { const i = Math.floor(this.r() * j.mao.length), q = j.mao.splice(i, 1)[0]; this.diz('caiu', { item: q, x: v.x, z: v.z, i: v.i }); if (this.dia.ladeira) this.chao.push({ id: this.id++, tipo: 'solto', item: q, x: v.x, z: v.z, vz: .6, idade: 0, de: v.i, dono: -1, t: 30 }); }
  }

  /* ---------- caminho entre os carros ---------- */
  vaos(f) { const l = this.vaos0(f); return this.caixotes.length ? l.filter(z => !this.caixotes.some(k => k.f === f && Math.abs(k.z - z) < 1)) : l; }
  vaos0(f) { const q = this.carros[f], v = [TRAV]; let ant = null; for (const c of q) { if (c.z < 2 && c.z > -46) { if (ant && ant.z - ant.len - c.z > 1.25) v.push((ant.z - ant.len + c.z) / 2); } ant = c; } const u = q[q.length - 1]; if (u && u.v < 1) v.push(u.z - u.len - 1.2); else if (!u) v.push(-6, -12, -18, -24); return v.filter(z => z > FIM_RUA - .5); } // vão fora da rua não serve de passagem
  /* onde encostar para atender: cada um vai pela janela do lado da sua calçada, então ninguém sai na frente */
  alvoDe(a, v = this.eu, lado = v.base.x > 0 ? 1 : -1) { if (a.ponto) return a.ponto; if (a.car) return a.car.pe ? { c: a.car.c, x: a.car.c === 3 ? 5.55 : this.dia.feira ? a.car.c ? -1.75 : -5.5 : -5.55, z: a.car.fz + (this.dia.feira && a.car.c < 3 ? .8 : 0) } : a.car.moto ? { c: a.car.c, x: a.car.x + .75, z: a.car.z - 1 } : { c: a.car.f + (lado > 0 ? 1 : 0), x: a.car.x + lado * (a.car.w / 2 + .42), z: a.car.z - a.p.dz }; return null; }
  planejar(v, a, de) {
    const alvo = this.alvoDe(a, v), vx = de ? de.x : v.x, vz = de ? de.z : v.z;
    const col = x => { let b = 0, d = 9; CORR.forEach((c, i) => { if (Math.abs(x - c) < d) { d = Math.abs(x - c); b = i; } }); return b; };
    const c0 = vx > 5.95 ? 4 : vx < -5.95 ? -1 : col(vx), c1 = alvo ? alvo.c : v.base.x > 0 ? 4 : -1, z1 = alvo ? alvo.z : v.base.z, X = c => c === 4 ? 6.7 : c === -1 ? -6.7 : CORR[c];
    const pts = {}; const poe = (c, z) => { (pts[c] = pts[c] || []); if (!pts[c].some(q => Math.abs(q - z) < .01)) pts[c].push(z); };
    for (let c = -1; c <= 4; c++) poe(c, TRAV); poe(c0, vz); poe(c1, z1);
    const vs = [this.vaos(0), this.vaos(1), this.vaos(2)]; vs.forEach((q, f) => q.forEach(z => { poe(f, z); poe(f + 1, z); }));
    for (const z of [vz, z1]) { if (c0 === 4 || c1 === 4) { poe(4, z); poe(3, z); } if (c0 === -1 || c1 === -1) { poe(-1, z); poe(0, z); } }
    const N = []; for (const c in pts) for (const z of pts[c]) N.push({ c: +c, z, d: 1e9, ant: null, ok: false });
    const acha = (c, z) => N.find(n => n.c === c && Math.abs(n.z - z) < .011); const s = acha(c0, vz), g = acha(c1, z1); s.d = 0;
    for (;;) { let u = null; for (const n of N) if (!n.ok && n.d < 1e8 && (!u || n.d < u.d)) u = n; if (!u || u === g) break; u.ok = true;
      const liga = (n, p) => { if (!n.ok && u.d + p < n.d) { n.d = u.d + p; n.ant = u; } };
      for (const n of N) { if (n.c === u.c) liga(n, Math.abs(n.z - u.z) / this.rampa(Math.sign(n.z - u.z))); else if (Math.abs(n.c - u.c) === 1 && Math.abs(n.z - u.z) < .011) { const a1 = Math.min(n.c, u.c); if (a1 === -1 || a1 === 3) liga(n, Math.abs(X(n.c) - X(u.c))); else if (vs[a1].some(z => Math.abs(z - u.z) < .011)) liga(n, a1 === 1 && this.atos && this.atos.naAgua(0, u.z) ? 5.4 : 3.6); } } }
    const rota = []; if (g.d > 1e8) return null; for (let n = g; n; n = n.ant) rota.unshift({ x: X(n.c), z: n.z, c: n.c });
    if (Math.abs(rota[0].x - vx) < .02) rota.shift(); if (alvo) rota.push({ x: alvo.x, z: alvo.z, c: c1 }); rota.custo = g.d; return rota;
  }
  livre(v, p) { // dá para atravessar a faixa agora?
    for (let f = 0; f < 3; f++) { const lo = FAIXAS[f] - 1.2, hi = FAIXAS[f] + 1.2; if (Math.max(v.x, p.x) < lo || Math.min(v.x, p.x) > hi || v.x > lo && v.x < hi) continue; if ((p.x > v.x ? lo - v.x : v.x - hi) > .7) continue;
      for (const c of this.carros[f]) { if (c.z > v.z - .45 && c.z - c.len < v.z + .45) return false; const g = v.z - .5 - c.z; if (g > 0 && c.v > 1 && g / c.v < 1.05) return false; if (g > 0 && g < 1.3 && c.v > .4) return false; } if (this.caixotes.some(k => k.f === f && Math.abs(k.z - v.z) < .9)) return false; }
    return true;
  }

  /* ---------- vendedores ---------- */
  passoVendedor(v, dt) {
    v.buz = Math.max(0, v.buz - dt); v.anda = 0; if (this.fase === 'vermelho') v.esp = Math.min(1, v.esp + dt / ESP.tempo); if (v.espT > 0) this.passoEspecial(v, dt); for (const k of ['pique', 'lento', 'figa', 'simp', 'imune', 'raca', 'livreT', 'passaT']) v[k] = Math.max(0, v[k] - dt); v.seqT = Math.max(0, v.seqT - dt); if (v.seqT <= 0) v.seq = 0;
    for (const c of this.chao) if (c.tipo !== 'solto' && c.dono !== v.i && !c.usada && Math.hypot(c.x - v.x, c.z - v.z) < (c.tipo === 'banana' ? .62 : 1.35)) { if (c.tipo === 'chiclete') { if (v.imune <= 0) v.lento = Math.max(v.lento, 1.2); } else { c.usada = true; if (!this.protege(v)) { this.tontear(v, 2.1, true, 'escorrega'); this.diz('escorregou', { i: v.i, x: v.x, z: v.z }); const d = this.v[c.dono]; if (d) d.tot.roubos++; } } }
    if (v.est === 'tonto' || v.est === 'escorrega') { v.t -= dt; if (v.t <= 0) { v.est = 'parado'; v.rota = []; v.stun = ''; } return; }
    if (v.est === 'empurra') { const nx = v.x + v.emp.x * dt, nz = v.z + v.emp.z * dt; if (!this.ocupado(nx, nz)) { v.x = nx; v.z = nz; } v.t -= dt; if (v.t <= 0) { v.est = 'parado'; v.rota = []; } return; }
    if (v.est === 'rasante') return;
    if (v.est === 'pega') { v.t -= dt; if (v.t <= 0) v.est = 'parado'; return; }
    const forca = Math.hypot(v.stick.x, v.stick.z); if (forca > .22) { v.mexeu = 0; if (v.acao || v.fila.length) { v.fila = []; this.largar(v); } v.est = 'parado'; this.passoLivre(v, dt, forca); return; } v.mexeu += dt;
    if (v.est === 'atende') {
      const p = v.acao.p, c = v.acao.car; if (p.est !== 'atende') { v.est = 'parado'; v.acao = null; return; }
      if (c.moto ? c.v > 1 : c.v > .7 && !c.pe) { if (this.dia.pedagio && c.z < .4) { p.est = 'espera'; v.fila.unshift(v.acao); } else this.desiste(p, 1); v.est = 'parado'; v.acao = null; return; }
      v.t -= dt; if (v.t <= 0) { this.vender(v, p, c); v.est = 'parado'; v.acao = null; } return;
    }
    if (!v.acao) {
      if (v.fila.length) { v.acao = v.fila.shift(); v.rota = []; v.espera = 0; }
      else if (v.manual || v.mexeu < 2.5) { v.est = 'parado'; this.vendePerto(v, dt); return; }
      else if (!v.naBase() && (this.fase === 'verde' || this.fase === 'fim')) { v.acao = { base: 1 }; v.rota = []; }
      else { v.est = 'parado'; return; }
    }
    const a = v.acao;
    if (a.car) { const p = a.p; if (this.dia.pedagio && p.est === 'espera' && a.car.v > .5 && a.car.z < .4) { v.rota = []; v.est = 'parado'; return; } if (p.est !== 'espera' || p.preso !== undefined && p.preso !== v.i || (a.car.v > .9 && !a.car.moto && !a.car.pe)) { if (p.est !== 'feito' || p.por !== v.i) this.diz('perdeu', { p, i: v.i }); v.acao = null; v.est = 'parado'; return; } }
    if (!v.rota.length) { const r = this.planejar(v, a); if (!r) { v.espera += dt; if (v.espera > 1.5) v.acao = null; return; } v.rota = r; v.refaz = 1.2; if (!r.length) { this.chegou(v); return; } }
    if (a.car && a.car.moto) { const al = this.alvoDe(a, v); if (Math.abs(v.x - al.x) < 1.2) v.rota = [{ x: al.x, z: al.z }]; else if ((v.refaz -= dt) < 0) { v.rota = []; return; } }
    const p = v.rota[0], dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz), ch = this.molhado() && !v.j.capa, an = v.vel * (ch ? .93 : 1) * this.piso(v) * this.rampa(dz / (d || 1)) * dt;
    if (Math.abs(dx) > .5 && !this.livre(v, p)) { v.est = 'espera'; v.espera += dt; if (v.espera > .7) { v.espera = 0; v.rota = []; } return; }
    v.est = 'anda'; v.dir = Math.atan2(dx, dz); v.anda = 1;
    if (d <= an + .02) { v.x = p.x; v.z = p.z; v.rota.shift(); if (!v.rota.length) this.chegou(v); } else { v.x += dx / d * an; v.z += dz / d * an; }
  }
  piso(v) { if (this.atos && this.atos.noCortejo(v.x, v.z)) return .55; if (!this.atos || !this.atos.naAgua(v.x, v.z)) { v.pisa = 0; return 1; } if (!v.pisa) { v.pisa = 1; this.diz('pisou', { i: v.i, x: v.x, z: v.z }); } return .58; }
  molhado() { return this.clima === 'chuva' || this.clima === 'temporal'; }
  /* controle manual: anda livre, encosta nos carros e desliza até o vão */
  ocupado(x, z) { if (x > 8.9 || x < -8.9 || z > 3.7 || z < FIM_RUA - .5) return true; for (let f = 0; f < 3; f++) for (const c of this.carros[f]) if (Math.abs(x - c.x) < c.w / 2 + .3 && z < c.z + .3 && z > c.z - c.len - .3) return c; for (const k of this.caixotes) if (Math.abs(x - FAIXAS[k.f]) < 1.45 && Math.abs(z - k.z) < .8) return { x: FAIXAS[k.f], z: k.z }; return false; }
  passoLivre(v, dt, forca) {
    const k = Math.min(1, forca), an = v.vel * (this.molhado() && !v.j.capa ? .93 : 1) * this.piso(v) * k * dt, ux = v.stick.x / forca, uz = v.stick.z / forca; let mx = ux * an, mz = uz * an * this.rampa(uz); const preso = this.ocupado(v.x, v.z);
    if (preso && preso.z !== undefined) { const lado = v.x >= preso.x ? 1 : -1; v.x += lado * 6 * dt; } // carro chegou perto: ele sai para o corredor
    if (Math.abs(ux) > .35 && this.ocupado(v.x + Math.sign(ux) * (an + .05), v.z)) { // quer cruzar: escorrega até o vão mais próximo
      mx = 0; const f = FAIXAS.findIndex(x => Math.sign(ux) * (x - v.x) > 0 && Math.abs(x - v.x) < 2.6); if (f >= 0) { let b = null; for (const z of this.vaos(f)) if (b === null || Math.abs(z - v.z) < Math.abs(b - v.z)) b = z; if (b !== null && Math.abs(b - v.z) < 4.2 && Math.abs(uz) < .75) mz = lim(b - v.z, -an, an); }
    } else if (Math.abs(uz) > .8 && Math.abs(v.x) < 6) { let c = CORR[0]; for (const q of CORR) if (Math.abs(q - v.x) < Math.abs(c - v.x)) c = q; if (Math.abs(c - v.x) < 1.3 && Math.abs(ux) < .45) mx = lim(c - v.x, -an * .7, an * .7); } // alinha no corredor
    if (!this.ocupado(v.x + mx, v.z)) v.x += mx; else mx = 0; if (!this.ocupado(v.x, v.z + mz)) v.z += mz; else mz = 0;
    if (Math.hypot(mx, mz) > an * .15) { v.est = 'anda'; v.anda = k; v.dir = Math.atan2(mx, mz); v.perto = 0; }
  }
  alcance(v) { let b = null, d = 1.75; for (const l of [...this.carros, this.motos, this.gente]) for (const c of l) { if ((c.moto ? c.v > .5 : c.v > .4) || Math.abs(c.z - v.z) > 12) continue; for (const p of c.ped) if (p.est === 'espera' && !(p.preso !== undefined && p.preso !== v.i)) for (const lado of c.moto || c.pe ? [1] : [1, -1]) { const al = this.alvoDe({ car: c, p }, v, lado), q = Math.hypot(al.x - v.x, (al.z - v.z) * .8) + (v.j.mao.includes(p.item) ? 0 : 5); if (q < d) { d = q; b = { car: c, p, mao: 1 }; } } } return b; }
  vendePerto(v, dt) { const a = this.alcance(v); if (!a) { v.perto = 0; return; } if ((v.perto += dt) < .08) return; v.acao = a; this.atender(v, a); }
  atender(v, a) {
    const c = a.car, p = a.p; p.est = 'atende'; p.por = v.i; v.est = 'atende'; v.dir = c.pe ? Math.atan2(c.x - v.x, c.z - v.z) : c.x < v.x ? -Math.PI / 2 : Math.PI / 2; const ch = this.molhado() && !v.j.capa;
    v.t = v.max = v.arr ? .2 : v.leve > 0 ? .06 : v.j.serve + (c.tipo === 'suv' ? .75 : 0) + (ch && !c.moto ? .3 : 0); if (p.x > 1 && v.leve <= 0) v.t = v.max += .25 * (Math.min(p.x, v.j.mao.filter(i => i === p.item).length) - 1); if (v.leve > 0) v.leve--; if (c.moto) c.freia = v.t + .3; this.diz('atende', { p, i: v.i, suv: c.tipo === 'suv' });
  }
  chegou(v) {
    const a = v.acao; v.est = 'parado';
    if (a.car) {
      const p = a.p; if (p.est !== 'espera') { v.acao = null; return; } const al = this.alvoDe(a, v); if (Math.hypot(al.x - v.x, al.z - v.z) > .5) return;
      if (!v.j.mao.includes(p.item)) { this.diz('falta', { item: p.item, i: v.i }); v.acao = null; return; } this.atender(v, a);
    } else if (a.ponto) { v.acao = null; v.mexeu = 0; } else { v.x = v.base.x; v.z = v.base.z; v.acao = null; if (a.item) { this.pegarAgora(v, a.item, a.n || 1); v.est = 'pega'; v.t = .22; } }
  }
  vender(v, p, c) {
    const T = v.tot, j = v.j, n = Math.max(1, Math.min(p.x || 1, j.mao.filter(i => i === p.item).length)), resta = (p.x || 1) - n; for (let i = 0; i < n; i++) { const k = j.mao.indexOf(p.item); if (k >= 0) j.mao.splice(k, 1); } // quem quer três leva o que tiver na caixa e espera o resto
    if (resta) { p.x = resta; p.est = 'espera'; p.t = Math.min(p.max, p.t + 5); } else { p.est = 'feito'; c.humor = 'feliz'; } if (p.muda) delete p.muda;
    v.seq = v.seqT > 0 ? v.seq + 1 : 1; v.seqT = 6.5; T.embalo = Math.max(T.embalo, v.seq);
    let valor = p.paga * n * j.mult * (1 + .06 * j.embalo * Math.min(7, v.seq - 1)); const rapido = p.t / p.max > .45, verde = this.fase === 'verde' || this.fase === 'fim';
    if (v.conta > 0) { v.conta--; valor *= { bira: 1.25, julia: 1.15 }[v.quem] || 1.2; } v.esp = Math.min(1, v.esp + ESP.venda); let gor = rapido ? valor * j.gorjeta : 0; if (verde) { valor *= j.noVerde; T.verde++; } valor = Math.max(1, Math.round(valor)); gor = Math.round(gor); T.gorj += gor; T.fat += valor + gor; T.vendas += n; T.por[p.item] = (T.por[p.item] || 0) + n; if (!resta) T.tipo[c.tipo] = (T.tipo[c.tipo] || 0) + 1; if (p.gol) T.gol++; if (p.ouro) T.ouro++;
    { const g = this.golpe; if (g && g.tipo === 'prosa') { if (v.i !== g.i && !g.al.includes(p) && ++g.n >= 2) this.fimGolpe(true); } }
    if (this.atos) this.atos.vendeu(v, p, n, c);
    this.diz('venda', { p, n, resta, v: valor + gor, seq: v.seq, rapido: gor > 0, verde, x: v.x, z: v.z, i: v.i });
    if (j.joca && !j.mao.includes(p.item) && (j.estoque[p.item] || 0) > 0) { const n = Math.min(2, j.estoque[p.item], j.cap - j.mao.length); for (let i = 0; i < n; i++) { j.estoque[p.item]--; j.mao.push(p.item); } if (n) this.diz('joca', { item: p.item, n, i: v.i }); }
  }

  /* ---------- comandos (os mesmos para você, para o rival e para quem joga online) ---------- */
  reservado(v, item) { let n = 0; for (const a of [v.acao, ...v.fila]) if (a) { if (a.p && a.p.item === item) n += a.p.x || 1; if (a.item === item) n -= a.n || 1; } return n; }
  tocar(v, p) {
    const j = v.j; if (!p) return 'nao'; if (this.atos && this.atos.escondido(v, p)) return this.atos.espiar(v, p); if (this.cancelar(v, p)) return 'tirou'; if (p.est !== 'espera') return 'nao'; if (p.preso !== undefined && p.preso !== v.i) { this.diz('preso', { i: v.i, p }); return 'nao'; } if (v.fila.filter(a => a.p).length >= 6) return 'cheio'; v.mexeu = 9;
    if (j.mao.filter(i => i === p.item).length - this.reservado(v, p.item) <= 0) { if ((j.estoque[p.item] || 0) <= 0) { this.diz('sem', { item: p.item, i: v.i }); return 'sem'; } v.fila.push({ base: 1, item: p.item, n: Math.min(Math.max(2, p.x || 0), j.estoque[p.item]), para: p }); }
    v.fila.push({ car: p.car, p }); if (v.acao && (v.acao.ponto || v.acao.base && !v.acao.item)) { v.acao = null; v.rota = []; v.est = 'parado'; } return 'ok';
  }
  /* cancela um pedido marcado (ou todos), inclusive o que já está sendo atendido */
  cancelar(v, p) {
    if (!p) { const tem = v.fila.length || v.acao; v.fila = []; if (v.acao) { this.largar(v); if (v.est === 'atende' || v.est === 'anda' || v.est === 'espera') v.est = 'parado'; } if (tem) this.diz('cancelou', { i: v.i }); return !!tem; }
    let ok = false; const n = v.fila.length; if (v.fila.some(a => a.p === p)) ok = true; v.fila = v.fila.filter(a => a.p !== p && a.para !== p);
    if (v.acao && (v.acao.p === p || v.acao.para === p)) { ok = true; this.largar(v); if (v.est !== 'tonto' && v.est !== 'escorrega') v.est = 'parado'; } if (ok) this.diz('cancelou', { i: v.i, p }); return ok || v.fila.length !== n;
  }
  tocarMoto(v, m) { if (m.v > 1 && m.freia <= 0) { m.freia = 1.8; this.diz('freou', { m }); } const p = m.ped.find(q => q.est === 'espera'); if (p) { m.freia = 5; return this.tocar(v, p); } return 'freou'; }
  pegar(v, item) { if ((v.j.estoque[item] || 0) <= 0) return false; if (v.naBase() && v.est !== 'anda') return this.pegarAgora(v, item, 1); if (v.manual) return false; if (!v.fila.some(a => a.item === item && !a.para)) v.fila.push({ base: 1, item, n: 2 }); return true; }
  pegarAgora(v, item, n) {
    const j = v.j; let ok = false; while (n-- > 0 && (j.estoque[item] || 0) > 0) { if (j.mao.length >= j.cap) { const c = {}; for (const i of j.mao) if (i !== item) c[i] = (c[i] || 0) + 1 - (this.reservado(v, i) > 0 ? 9 : 0); const s = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; if (!s || ok) break; this.devolver(v, s[0]); if (j.mao.length >= j.cap) break; } j.estoque[item]--; j.mao.push(item); ok = true; }
    if (ok) this.diz('pegou', { item, i: v.i }); return ok;
  }
  devolver(v, item) { const j = v.j, i = j.mao.indexOf(item); if (i < 0 || !v.naBase()) return false; j.mao.splice(i, 1); j.estoque[item] = (j.estoque[item] || 0) + 1; return true; }
  /* melhor caixinha para o que vem aí; usado pelo rival e pela opção "encher sozinho" */
  sugestao(v) {
    const pv = this.fase === 'vermelho' ? this.contaAgora() : this.vemAi(), j = v.j, l = pv.filter(([k]) => (j.estoque[k] || 0) + j.mao.filter(x => x === k).length > 0).map(([k, n]) => ({ k, n, peso: Math.sqrt(ITENS[k].preco) })), alvo = {}; let falta = j.cap;
    while (falta > 0) { let b = null, s = 0; for (const q of l) { const tem = alvo[q.k] || 0, max = Math.min(q.n + 1, (j.estoque[q.k] || 0) + j.mao.filter(x => x === q.k).length); if (tem >= max) continue; const g = q.peso * q.n / (tem + 1); if (g > s) { s = g; b = q; } } if (!b) break; alvo[b.k] = (alvo[b.k] || 0) + 1; falta--; } return alvo;
  }
  contaAgora() { const c = {}; for (const p of this.todosPedidos()) if (p.est === 'espera') c[p.item] = (c[p.item] || 0) + (p.x || 1); for (const f of this.carros) for (const x of f) for (const p of x.ped) if (p.est === 'nasce') c[p.item] = (c[p.item] || 0) + .7 * (p.x || 1); if (this.atos) { const f = this.atos.falta(); for (const k in f) c[k] = (c[k] || 0) + f[k] * .7; } return Object.entries(c).sort((a, b) => b[1] - a[1]); }
  encher(v) { if (!v.naBase() || v.est === 'pega') return false; const a = this.sugestao(v), m = v.j.mao, q = k => m.filter(x => x === k).length; for (const k in a) if (q(k) < a[k] && (v.j.estoque[k] || 0) > 0) { if (m.length >= v.j.cap) { const s = [...new Set(m)].find(x => q(x) > (a[x] || 0)); if (!s) return false; this.devolver(v, s); } return this.pegarAgora(v, k, 1); } return false; }
  /* anda até um ponto do chão: o corredor mais perto, encostado no carro se o toque foi perto dele */
  irPara(v, x, z) { if (v.caido) return false; this.cancelar(v); v.fila = []; if (Math.abs(x) > 5.95 || z > 1) { if (Math.sign(x) === Math.sign(v.base.x) && Math.abs(x) > 5.95) { v.fila.push({ base: 1 }); return true; } z = TRAV; } let c = 0; CORR.forEach((q, i) => { if (Math.abs(q - x) < Math.abs(CORR[c] - x)) c = i; }); v.mexeu = 9; v.fila.push({ ponto: { c, x: lim(x, CORR[c] - .42, CORR[c] + .42), z: lim(z, -32, TRAV) } }); return true; }
  /* em dupla: joga mercadoria para o outro por cima dos carros. Sem dizer qual, vai a que mais faz falta lá */
  passar(v, item) {
    if (this.modo !== 'dupla' || v.passaT > 0 || v.caido || this.fase === 'fim') return false; const o = this.v.find(q => q !== v), j = v.j, em = v.naBase(), tem = k => j.mao.includes(k) || em && (j.estoque[k] || 0) > 0;
    if (!item) { const c = Object.fromEntries(this.fase === 'vermelho' ? this.contaAgora() : this.vemAi()); let m = 0; for (const k of Object.keys(this.dia.quer)) { if (!tem(k) || (o.j.estoque[k] || 0) > 900) continue; const la = (o.j.estoque[k] || 0) + o.j.mao.filter(i => i === k).length + this.voo.filter(q => q.para === o.i && q.item === k).length, p = (.3 + (c[k] || 0)) * Math.sqrt(ITENS[k].preco) / (1 + la * la); if (p > m) { m = p; item = k; } } }
    if (!item || !tem(item)) return false; if (em && (j.estoque[item] || 0) > 0) j.estoque[item]--; else j.mao.splice(j.mao.indexOf(item), 1); v.passaT = .28; v.tot.passes++; this.voo.push({ id: this.id++, item, de: v.i, para: o.i, t: 0, T: .8, x: v.x, z: v.z }); this.diz('passou', { item, i: v.i, x: v.x, z: v.z }); return true;
  }
  gritar(v, item) {
    { const g = this.golpe; if (g && g.tipo === 'promocao' && g.est === 'aviso' && v.i !== g.i && !v.caido) { this.fimGolpe(true); if (v.gritos <= 0) { this.diz('grito', { item: v.j.mao[0] || Object.keys(this.dia.quer)[0], n: 0, i: v.i, x: v.x, z: v.z }); return true; } } }
    if (v.gritos <= 0 || this.fase !== 'vermelho' || v.caido) return false; const j = v.j; if (!item) { const c = {}; for (const i of j.mao) c[i] = (c[i] || 0) + 1 - this.reservado(v, i) * .5; const s = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; if (!s) return false; item = s[0]; }
    const l = []; for (const f of this.carros) for (const c of f) if (!c.fixo && c.v < .3 && c.z > -32 && c.z < 1 && !c.ped.some(p => p.est !== 'foi' && p.est !== 'feito')) l.push(c); l.sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z));
    v.gritos--; v.tot.gritou++; for (const c of l.slice(0, j.gritoN)) { const p = { id: this.id++, item, paga: Math.round(ITENS[item].preco * (.95 + this.r() * .2)), max: 14 * j.pac, t: 14 * j.pac, est: 'espera', dz: CABE[c.tipo] ? DZ[c.tipo][0] : JANELA[c.tipo], car: c, grito: 1 }; c.ped.push(p); this.diz('pedido', { p }); }
    for (const p of this.todosPedidos()) if (p.est === 'espera') { p.t = Math.min(p.max, p.t + 3); if (this.atos) p.vis = p.vis | 1 << v.i; } this.diz('grito', { item, n: Math.min(l.length, j.gritoN), i: v.i, x: v.x, z: v.z }); return true;
  }
  /* especial de cada personagem: o círculo no chão anda com quem usou. Levou tombo antes da hora, perdeu metade da carga */
  especial(v) { if (!(v.esp >= 1) || v.espT > 0 || v.caido || this.fase !== 'vermelho') return false; v.esp = 0; v.espT = ESP.aviso; this.diz('espAviso', { i: v.i, x: v.x, z: v.z }); return true; }
  passoEspecial(v, dt) {
    if (v.caido && v.est !== 'rasante') { v.espT = 0; v.esp = Math.max(v.esp, .5); this.diz('espFalhou', { i: v.i, x: v.x, z: v.z }); return; } if ((v.espT -= dt) > 0) return; v.espT = 0; const E = ESPECIAL[v.quem], d = o => Math.hypot(o.x - v.x, o.z - v.z); let n = 0;
    for (const m of this.motos) if (d(m) < ESP.raio) m.freia = 2.5;
    for (const o of this.rivais(v)) if (d(o) < ESP.raio && o.est !== 'rasante' && !this.protege(o)) { this.tontear(o, ESP.dura, false); if (o.est === 'tonto') { o.stun = E.fx; v.tot.roubos++; n++; } }
    this.bonus(v, E.fx); this.diz('especial', { i: v.i, n, x: v.x, z: v.z });
  }
  bonus(v, fx) {
    const j = v.j; if (fx === 'raio') v.leve += 3; else if (fx === 'vento') v.pique = Math.max(v.pique, 2); else if (fx === 'sono') { v.simp = Math.max(v.simp, 4); v.conta = 2; } else if (fx === 'chinelo') { v.figa = Math.max(v.figa, 20); v.conta = 1; } else if (fx === 'conta') v.conta = 2;
    else if (fx === 'bola') { v.seq++; v.seqT = 6.5; }
    else if (fx === 'gelo') { const c = Object.entries(this.sugestao(v)).filter(([k]) => (j.estoque[k] || 0) > 0); for (let i = 0; i < 1 && j.mao.length < j.cap; i++) { const a = c.find(([k, n]) => (j.estoque[k] || 0) > 0 && j.mao.filter(x => x === k).length < n); if (!a) break; j.estoque[a[0]]--; j.mao.push(a[0]); this.diz('pegou', { item: a[0], i: v.i }); } }
    else if (fx === 'som') { const it = j.mao[0], L = this.carros.flat().filter(c => !c.fixo && c.v < .3 && c.z > -32 && c.z < 1 && !c.ped.some(p => p.est !== 'foi' && p.est !== 'feito')).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z)); if (it) for (const c of L.slice(0, 2)) { const p = { id: this.id++, item: it, paga: Math.round(ITENS[it].preco * (.95 + this.r() * .2)), max: 14 * j.pac, t: 14 * j.pac, est: 'espera', dz: CABE[c.tipo] ? DZ[c.tipo][0] : JANELA[c.tipo], car: c, grito: 1 }; c.ped.push(p); this.diz('pedido', { p }); } }
  }
  usar(v, h) {
    if (h === 'esp') return this.especial(v);
    if (!(v.usos[h] > 0) || v.caido) return false; const alvo = this.rivais(v)[0], d = alvo ? Math.hypot(alvo.x - v.x, alvo.z - v.z) : 99;
    if (h === 'banana' || h === 'chiclete') { if (!alvo) return false; let x = v.x, z = v.z; if (h === 'chiclete') { if (d > 17) return false; const q = alvo.rota[0]; x = alvo.x; z = alvo.z; if (q) { const m = Math.hypot(q.x - x, q.z - z) || 1, k = Math.min(m, 2.2); x += (q.x - x) / m * k; z += (q.z - z) / m * k; } } this.chao.push({ id: this.id++, tipo: h, x, z, dono: v.i, t: h === 'banana' ? 26 : 9 }); }
    else if (h === 'buzina') { for (const m of this.motos) if (Math.hypot(m.x - v.x, m.z - v.z) < 12) m.freia = 3; if (alvo) { if (d > 9) return this.modo !== 'duelo' && this.modo !== 'solo' ? 0 : (this.diz('longe', { i: v.i }), false); if (!this.protege(alvo)) this.tontear(alvo, 1.7, true); v.tot.roubos++; } }
    else if (h === 'pique') v.pique = 4; else if (h === 'mao') v.leve = 3; else if (h === 'figa') v.figa = 22; else if (h === 'simpatia') v.simp = 6;
    v.usos[h]--; this.diz('usou', { h, i: v.i, x: v.x, z: v.z }); return true;
  }
  /* ---------- golpes de chefe: no duelo final e, uma vez, no ensaio da fase anterior (atos.js). Avisam 1,5 segundo antes e todo golpe tem saída ---------- */
  passoGolpe(dt) {
    const g = this.golpe, tr = this.dia.pedagio ? this.turnoT : this.ft; if (this.fase !== 'vermelho') { if (g) this.fimGolpe(null); return; } const C = this.v[this.gi], A = this.v[1 - this.gi];
    if (!g) { if (this.gn >= (this.farol >= 4 && !this.ensaia ? 2 : 1) || tr < this.gq || this.resta() < 8 || C.caido) return; if (this.armaGolpe(C, A)) { this.gn++; this.diz('golpe', { g: this.golpe.tipo, i: C.i, est: 'aviso' }); } else this.gq = tr + .6; return; }
    g.t -= dt; const vivos = () => g.al.filter(p => p.est === 'espera' || p.est === 'atende');
    if (g.est === 'aviso') {
      if (g.tipo === 'rasante') { const ja = Math.abs(C.x - CORR[g.c]) < .5 && Math.abs(C.z - g.z0) < .6; if (C.caido) return this.fimGolpe(true); if (!ja && !C.acao && !C.fila.length) C.fila.push({ ponto: { c: g.c, x: CORR[g.c], z: g.z0 } }); if (!ja && !C.rota.length) C.pique = Math.max(C.pique, .5); if (g.t > 0) return; if (!ja) { if (g.t < -2.6) this.fimGolpe(null); return; } this.cancelar(C); C.est = 'rasante'; C.anda = 1; C.x = CORR[g.c]; g.est = 'vai'; g.t = 4; this.diz('golpe', { g: g.tipo, i: C.i, est: 'vai' }); return; }
      if (g.tipo === 'arrastao' && vivos().some(p => p.est === 'atende' && p.por === A.i) || g.tipo === 'leilao' && g.al[0].est !== 'espera') return this.fimGolpe(g.al.some(p => p.por === A.i));
      if (g.t > 0) return; g.est = 'vai'; this.diz('golpe', { g: g.tipo, i: C.i, est: 'vai' });
      if (g.tipo === 'arrastao') { this.cancelar(C); C.fila = []; for (const p of vivos()) { const j = C.j, n = j.mao.filter(i => i === p.item).length; if (n < g.al.filter(q => q.item === p.item).length) { if ((j.estoque[p.item] || 0) > 0) j.estoque[p.item]--; if (j.mao.length >= j.cap) { const k = j.mao.findIndex(i => !g.al.some(q => q.item === i)); j.mao.splice(Math.max(0, k), 1); } j.mao.push(p.item); } C.fila.push({ car: p.car, p }); } C.arr = 1; g.t = 9; }
      else if (g.tipo === 'promocao') { for (const p of g.al) if (p.est === 'espera') { p.item = g.item; p.paga = Math.round(ITENS[g.item].preco * (1 + this.r() * .2)); p.trocou = 1; delete p.muda; p.t = Math.min(p.max, p.t + 4); } this.fimGolpe(false); }
      else if (g.tipo === 'caixote') { this.caixotes.push({ id: this.id++, f: g.f, z: g.z, t: 8 }); const pegou = Math.abs(A.x - FAIXAS[g.f]) < 1.5 && Math.abs(A.z - g.z) < 1; if (pegou && !this.protege(A)) this.tontear(A, 1.2, true); if (pegou) A.x = FAIXAS[g.f] + (A.x < FAIXAS[g.f] ? -1.8 : 1.8); for (const v of this.v) if (!v.caido) v.rota = []; this.fimGolpe(!pegou); }
      else if (g.tipo === 'leilao') g.t = 13; else if (g.tipo === 'raca') { C.raca = 6; g.t = 6; } else if (g.tipo === 'prosa') g.t = 5; return;
    }
    if (g.tipo === 'arrastao') { if (g.al.some(p => p.por === A.i && (p.est === 'atende' || p.est === 'feito'))) { this.cancelar(C); C.fila = []; if (!C.caido) this.tontear(C, .9, false); return this.fimGolpe(true); } if (!vivos().length || g.t <= 0 || C.caido || !C.acao && !C.fila.length) this.fimGolpe(C.caido); }
    else if (g.tipo === 'rasante') { const s = g.z0 > -10 ? -1 : 1; C.z += s * 17 * dt; C.dir = s < 0 ? Math.PI : 0; C.anda = 1; if (!g.pegou && Math.abs(A.x - CORR[g.c]) < .36 && Math.abs(A.z - C.z) < 1) { g.pegou = 1; if (this.protege(A)) g.pegou = 2; else { this.tontear(A, 1.7, true); this.diz('batida', { x: A.x, z: A.z, i: A.i }); } } if (s < 0 ? C.z < -30 : C.z > TRAV - .1) { C.est = 'parado'; C.pique = 2.5; C.z = lim(C.z, -30, TRAV); this.fimGolpe(g.pegou !== 1); } }
    else if (g.tipo === 'leilao') { const p = g.al[0]; if (p.est === 'feito' || p.est === 'foi' || g.t <= 0) this.fimGolpe(p.est === 'feito' && p.por === A.i); }
    else if (g.tipo === 'raca') { if (g.t <= 0) this.fimGolpe(!g.usou); else if (C.pique > 3.9) g.usou = 1; }
    else if (g.tipo === 'prosa') { if (g.t <= 0 || !vivos().length) this.fimGolpe(false); }
  }
  armaGolpe(C, A) {
    const t = this.gt, perto = v => (a, b) => Math.hypot(a.car.x - v.x, a.car.z - v.z) - Math.hypot(b.car.x - v.x, b.car.z - v.z), L = this.todosPedidos().filter(p => p.est === 'espera' && !p.car.moto && p.t > 5 && p.car.z > -30), g = { tipo: t, i: C.i, est: 'aviso', t: this.ensaia ? 2.6 : 1.5, al: [] }; // no ensaio, o aviso é mais comprido
    if (t === 'arrastao') { if (L.length < 3) return false; g.al = L.sort(perto(C)).slice(0, 3); this.cancelar(C); }
    else if (t === 'rasante') { if (Math.abs(A.x) > 5.95 || A.z > .5 || A.caido || C.z < -8 && C.z > -23) return false; g.c = 0; CORR.forEach((q, i) => { if (Math.abs(q - A.x) < Math.abs(CORR[g.c] - A.x)) g.c = i; }); g.z0 = C.z < -15 ? -30 : TRAV; this.cancelar(C); C.fila = [{ ponto: { c: g.c, x: CORR[g.c], z: g.z0 } }]; C.pique = 3; }
    else if (t === 'promocao') { const c = {}; for (const i of C.j.mao) c[i] = (c[i] || 0) + 1; let k = Object.entries(c).sort((a, b) => b[1] * ITENS[b[0]].preco - a[1] * ITENS[a[0]].preco)[0]; if (!k) return false; g.item = k[0]; g.al = L.filter(p => p.item !== g.item).sort(perto(A)).slice(0, 3); if (g.al.length < 2) return false; }
    else if (t === 'caixote') { let m = 1e9; for (let f = 0; f < 3; f++) for (const z of this.vaos0(f)) { if (z > 0 || z < -28) continue; const rota = A.rota.some(q => Math.abs(q.z - z) < .3 && Math.abs(q.x - FAIXAS[f]) < 2), q = Math.abs(z - A.z) + Math.abs(FAIXAS[f] - A.x) * .6 - (rota ? 8 : 0); if (q < m) { m = q; g.f = f; g.z = z; } } if (g.f === undefined) return false; }
    else if (t === 'leilao') { let m = 1e9, c = null; for (const l of this.carros) for (const q of l) { if (q.fixo || q.v > .2 || q.z > -2.5 || q.z < -25 || q.ped.some(p => p.est === 'espera' || p.est === 'atende') || this.restaDe(q) < 9) continue; const d = Math.abs(Math.hypot(q.x - A.x, q.z - A.z) - Math.hypot(q.x - C.x, q.z - C.z)) + this.r() * 2; if (d < m) { m = d; c = q; } } if (!c) return false; const ks = Object.keys(this.dia.quer), item = ks.filter(k => A.j.mao.includes(k) || A.j.estoque[k] > 0).sort((a, b) => (C.j.mao.includes(b) + A.j.mao.includes(b) * 2) - (C.j.mao.includes(a) + A.j.mao.includes(a) * 2))[0] || ks[0]; const p = { id: this.id++, item, paga: ITENS[item].preco * 4, max: 15, t: 15, est: 'espera', dz: CABE[c.tipo] ? DZ[c.tipo][0] : JANELA[c.tipo], car: c, ouro: 1 }; c.ped.push(p); g.al = [p]; this.diz('pedido', { p }); }
    else if (t === 'prosa') { g.al = L.sort(perto(C)).slice(0, 2); if (g.al.length < 2) return false; g.n = 0; for (const p of g.al) { p.preso = C.i; if (A.acao && A.acao.p === p || A.fila.some(a => a.p === p)) this.cancelar(A, p); } }
    this.golpe = g; return true;
  }
  /* escapou: true se quem levou o golpe achou a saída, false se não, null se o golpe não chegou a acontecer */
  fimGolpe(escapou) {
    const g = this.golpe; if (!g) return; this.golpe = null; const C = this.v[g.i], A = this.v[1 - g.i]; C.arr = 0; if (C.est === 'rasante') C.est = 'parado'; if (g.tipo === 'arrastao' || g.tipo === 'rasante') { C.fila = C.fila.filter(a => !a.ponto); if (C.acao && C.acao.ponto) { C.acao = null; C.rota = []; } }
    for (const p of g.al) if (p.preso !== undefined) delete p.preso; if (escapou) A.tot.esc++; if (this.ensaia && g.est === 'aviso') this.gn = 0; this.gq = (this.dia.pedagio ? this.turnoT : this.ft) + 4 + this.r() * 3; this.diz('golpe', { g: g.tipo, i: g.i, est: 'fim', ok: escapou });
  }
  guiar(v, x, z) { v.stick.x = x; v.stick.z = z; }
  apitar() { if (this.controla && this.fase === 'vermelho' && this.ft > 2) { this.abrir(); return true; } return false; }

  passo(dt = PASSO) {
    if (this.fim) return; this.t += dt; for (let i = this.agenda.length - 1; i >= 0; i--) if (this.agenda[i].t <= this.t) this.agenda.splice(i, 1)[0].fn();
    this.passoFarol(dt); this.passoCarros(dt); this.passoMotos(dt); if (this.gente.length) this.passoGente(dt); this.passoLugar(dt); if (this.atos) this.atos.passo(dt); if (this.gt) this.passoGolpe(dt); const o = this.vez = !this.vez; for (const v of o ? this.v : [...this.v].reverse()) this.passoVendedor(v, dt);
    for (const c of this.chao) c.t -= dt; this.chao = this.chao.filter(c => c.t > 0 && !c.usada);
    if (this.derrete > 0 && this.fase !== 'vermelho' && (this.derrete -= dt) <= 0) for (const v of this.v) { const j = v.j, n = j.gelo ? 0 : j.mao.filter(i => i === 'picole').length; if (n) { j.mao = j.mao.filter(i => i !== 'picole'); this.diz('derreteu', { n, i: v.i }); } }
    if (this.fase === 'fim' && this.ft > this.dur && (this.eu.naBase() || this.eu.manual || this.ft > 12)) { this.fim = true; this.diz('fim'); }
    if (this.dia.infinito && this.multas >= 3 && !this.acabou) { this.acabou = true; this.fase = 'fim'; this.ft = 0; this.dur = 3; }
  }
  todosPedidos() { const l = []; for (const f of this.carros) for (const c of f) for (const p of c.ped) if (p.est === 'espera' || p.est === 'atende') l.push(p); for (const q of [this.motos, this.gente]) for (const m of q) for (const p of m.ped) if (p.est === 'espera' || p.est === 'atende') l.push(p); return l; }
  pedido(id) { for (const p of this.todosPedidos()) if (p.id === id) return p; return null; }
}
if (typeof module !== 'undefined') module.exports = { TOMATE, sorteia, CABE, DZ, Rua, Vendedor, BARRACAS, TURNO, FAIXAS, CORR, TAM, TIPOS_V, PASSO, TRAV, FIM_RUA, BASES, JANELA, lim, sorte };
