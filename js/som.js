'use strict';
/* OLHA A ÁGUA! · som.js — música, buzina, caixa registradora e gogó, tudo sintetizado.
   Se js/gravacoes.js listar um MP3 para o momento, ele toca no lugar do som sintetizado.
   O fundo de cada lugar (AMBIENTES) tem volume próprio e fica sempre abaixo da música. */
const NOTA = m => 440 * Math.pow(2, (m - 69) / 12);
// harmonia: [baixo, acorde do cavaco]
const HARM = [[43, [62, 67, 71, 76]], [43, [62, 67, 71, 74]], [40, [62, 68, 71, 76]], [40, [62, 68, 71, 74]], [45, [60, 64, 69, 76]], [45, [60, 67, 69, 72]], [38, [60, 66, 69, 74]], [38, [60, 66, 72, 74]]];
const TELECO = [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0], CAVACO = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0];
const ASSOBIO = [[0, 74, 3], [3, 76, 3], [6, 79, 4], [12, 78, 2], [14, 76, 2], [16, 74, 6], [24, 71, 4], [28, 74, 4], [32, 76, 3], [35, 74, 3], [38, 71, 4], [44, 68, 4], [48, 71, 10], [64, 72, 3], [67, 76, 3], [70, 81, 6], [78, 79, 2], [80, 76, 6], [88, 72, 4], [92, 76, 4], [96, 74, 3], [99, 72, 3], [102, 69, 4], [108, 66, 4], [112, 67, 14]];

/* cada lugar tem o seu ritmo. h: harmonia [baixo, acorde] por compasso · ch: acorde · bx: baixo · gr, ca, ag: grave, caixa e agudo em 16 passos · m: melodia [passo, nota, duração] em 4 compassos */
const F16 = s => [...s].map(c => +c || 0), RITMOS = {
  orla: { bpm: 84, h: [[45, [60, 64, 67, 71]], [38, [60, 65, 69, 72]], [43, [59, 65, 69, 74]], [36, [60, 64, 67, 71]]], ch: F16('1001001000100100'), bx: F16('1000001010000010'), gr: F16('1000000010000000'), ca: F16('0001001000010010'), ag: F16('1111111111111111'), cor: 'corda', lead: 'assobio', m: [[4, 76, 6], [12, 74, 3], [16, 72, 8], [28, 69, 3], [32, 71, 6], [40, 74, 5], [48, 72, 12]] },
  centro: { bpm: 104, h: [[40, [59, 64, 67, 74]], [40, [59, 64, 67, 74]], [45, [60, 64, 67, 74]], [47, [59, 63, 69, 74]]], ch: F16('0010010000100100'), bx: F16('1001001010010110'), gr: F16('1000001010010000'), ca: F16('0000100000001000'), ag: F16('1010101110101011'), cor: 'metal', lead: 'metal', m: [[0, 76, 2], [3, 79, 2], [6, 76, 3], [16, 74, 2], [19, 71, 5], [32, 72, 2], [35, 76, 2], [38, 79, 4], [48, 78, 3], [52, 75, 3], [56, 71, 6]] },
  feira: { bpm: 108, h: [[43, [62, 67, 71]], [43, [62, 67, 71]], [38, [62, 66, 69]], [43, [62, 67, 71]]], ch: F16('0010001000100010'), bx: F16('1000001000100000'), gr: F16('1000001000100000'), ca: F16('0010000100000001'), ag: F16('1012101210121012'), cor: 'sanfona', lead: 'sanfona', m: [[0, 74, 3], [3, 76, 1], [4, 77, 2], [6, 76, 2], [8, 74, 4], [12, 71, 4], [16, 74, 2], [18, 71, 2], [20, 67, 8], [32, 72, 3], [35, 74, 1], [36, 72, 2], [38, 69, 2], [40, 66, 6], [48, 67, 3], [51, 71, 1], [52, 74, 2], [54, 71, 2], [56, 67, 6]] },
  pedagio: { bpm: 92, h: [[43, [59, 62, 67, 71]], [36, [60, 64, 67, 72]], [38, [57, 62, 66, 69]], [43, [59, 62, 67, 71]]], ch: F16('1010110110101101'), bx: F16('1000000010000000'), gr: F16('1000000010000000'), ca: F16('0000100000001000'), ag: F16('0010001000100010'), cor: 'viola', lead: 'viola', m: [[0, 71, 4], [4, 74, 4], [8, 79, 6], [16, 76, 4], [20, 72, 4], [24, 76, 6], [32, 74, 4], [36, 69, 4], [40, 66, 6], [48, 67, 10]] },
  estadio: { bpm: 118, h: [[43, [62, 67, 71]], [48, [60, 64, 67]], [43, [62, 67, 71]], [50, [62, 66, 69]]], ch: F16('1000000010001010'), bx: F16('1000100010001000'), gr: F16('1000101010001010'), ca: F16('0010110100101101'), ag: F16('1111111111111111'), cor: 'metal', lead: 'metal', m: [[0, 67, 2], [2, 67, 2], [4, 71, 2], [6, 74, 5], [16, 72, 2], [18, 72, 2], [20, 76, 2], [22, 79, 5], [32, 74, 2], [34, 74, 2], [36, 71, 2], [38, 67, 5], [48, 69, 3], [52, 74, 3], [56, 74, 6]] },
  ladeira: { bpm: 88, h: [[38, [57, 62, 65, 69]], [36, [55, 60, 64, 67]], [34, [58, 62, 65, 70]], [45, [57, 61, 64, 69]]], ch: F16('1000100010001000'), bx: F16('1000001000101000'), gr: F16('1001001000101000'), ca: F16('0000100000001010'), ag: F16('1010110110101101'), cor: 'corda', lead: 'flauta', m: [[0, 74, 5], [6, 77, 2], [8, 76, 3], [12, 74, 3], [16, 72, 8], [26, 74, 4], [32, 70, 4], [36, 74, 4], [40, 77, 6], [48, 76, 5], [54, 73, 6]] },
  duelo: { bpm: 126, h: [[45, [60, 64, 69]], [45, [60, 64, 69]], [41, [60, 65, 69]], [40, [59, 64, 68]]], ch: F16('1001001010010010'), bx: F16('1011101110111011'), gr: F16('1000100010001000'), ca: F16('0010101100101011'), ag: F16('1111111111111111'), cor: 'metal', lead: 'metal', m: [[0, 69, 2], [3, 72, 2], [6, 76, 5], [16, 75, 2], [19, 76, 2], [22, 72, 5], [32, 77, 2], [35, 76, 2], [38, 72, 5], [48, 71, 2], [50, 72, 2], [52, 74, 2], [54, 76, 6]] },
};
/* fundo sintetizado: a cada tantos segundos [de, até] cada lugar solta um destes sons, sempre baixinho */
const FUNDO = {
  avenida: [['passarinho', 4, 10], ['motor', 6, 13]], orla: [['gaivota', 7, 16]], centro: [['bonde', 13, 26], ['vozes', 1, 2.2]], feira: [['vozes', .5, 1.3], ['passarinho', 9, 18]],
  pedagio: [['caminhao', 7, 15], ['passarinho', 12, 24]], estadio: [['torcida', 2.4, 4.2]], ladeira: [['sino', 18, 34], ['passarinho', 6, 14]] };
const VOL_GRAVADA = .42; // a música gravada vem uns 7 dB acima da sintetizada: assim não cobre a venda nem o ambiente
const EMENDA = 2.5; // segundos em que o fim do som gravado se mistura com o começo dele mesmo
class Som {
  constructor() { this.ligado = true; this.ctx = null; this.modo = null; this.p = 0; this.animo = 0; }
  iniciar(fora) {
    if (this.faixaM && this.faixaM.paused) this.faixaM.play().catch(() => {}); // antes do primeiro clique o navegador não deixa tocar
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC && !fora) return; const c = this.ctx = fora || new AC();
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16;
    this.mestre = c.createGain(); this.mestre.gain.value = this.ligado ? .9 : 0; this.mestre.connect(comp); comp.connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = this.vM ?? .6; this.mus.connect(this.mestre); this.fx = c.createGain(); this.fx.gain.value = this.vE ?? .75; this.fx.connect(this.mestre);
    this.amb = c.createGain(); this.amb.gain.value = this.vA ?? 1; this.amb.connect(this.mestre);
    this.rui = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); { const d = this.rui.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const n = c.sampleRate * .9 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let h = 0; h < 2; h++) { const d = ir.getChannelData(h); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4); }
    this.sala = c.createConvolver(); this.sala.buffer = ir; const gs = c.createGain(); gs.gain.value = .28; this.sala.connect(gs); gs.connect(this.mestre);
    this.cordas = [55, 67, 76].map(m => ({ m, b: this.corda(NOTA(m)) }));
    // rua ao fundo
    const s = c.createBufferSource(); s.buffer = this.rui; s.loop = true; const f = this.fRua = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; const g = this.gRua = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.amb); s.start();
    const s2 = c.createBufferSource(); s2.buffer = this.rui; s2.loop = true; const f2 = c.createBiquadFilter(); f2.type = 'highpass'; f2.frequency.value = 2600; const g2 = this.gChuva = c.createGain(); g2.gain.value = 0; s2.connect(f2); f2.connect(g2); g2.connect(this.amb); s2.start();
    this.prox = c.currentTime + .1; if (!fora) setInterval(() => this.agenda(), 40);
  }
  corda(f) { const c = this.ctx, sr = c.sampleRate, N = Math.round(sr / f), len = sr * .7 | 0, b = c.createBuffer(1, len, sr), d = b.getChannelData(0), r = new Float32Array(N); let lp = 0; for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * .8; r[i] = lp; } let k = 0; for (let i = 0; i < len; i++) { const a = r[k], z = r[(k + 1) % N]; d[i] = a; r[k] = (a + z) * .5 * .988; k = (k + 1) % N; } for (let i = 0; i < 300; i++) d[len - 1 - i] *= i / 300; return b; }
  alternar() { this.ligado = !this.ligado; if (this.faixaM) this.faixaM.volume = this.volFaixa(); if (this.ctx) this.mestre.gain.setTargetAtTime(this.ligado ? .9 : 0, this.ctx.currentTime, .05); return this.ligado; }
  tocar(modo) { if (this.modo === modo) return; this.modo = modo; if (this.ctx) this.prox = Math.max(this.prox, this.ctx.currentTime + .05); this.trilha(); }
  volumes(p) { this.vM = p.volM * .86; this.vE = p.volE * .94; this.vV = p.volV; this.vA = (p.volA ?? .7) / .7; if (this.ctx) { this.amb.gain.setTargetAtTime(this.vA, this.ctx.currentTime, .1); this.mus.gain.setTargetAtTime(this.gravada ? 0 : this.vM, this.ctx.currentTime, .1); this.fx.gain.setTargetAtTime(this.vE, this.ctx.currentTime, .1); } if (this.faixaM) this.faixaM.volume = this.volFaixa(); }
  lugar(id) { if (this.onde === id) return; this.onde = id; this.trilha(); }
  /* se houver música gravada para o momento, ela toca no lugar da sintetizada */
  volFaixa() { return this.ligado ? (this.vM ?? .6) / .86 * VOL_GRAVADA * (this.gravada === MUSICAS.menu ? 1.35 : 1) : 0; }
  trilha() { const M = this.modo, k = M === 'menu' || M === 'festa' ? M : this.onde === 'duelo' ? 'duelo' : this.onde, u = MUSICAS[k]; if (!u) { if (this.faixaM) this.faixaM.pause(); this.faixaM = null; if (this.gravada) { this.gravada = null; if (this.ctx) this.mus.gain.value = this.vM; } return; } if (this.gravada === u) return; if (this.faixaM) this.faixaM.pause(); this.gravada = u; if (this.ctx) this.mus.gain.value = 0; try { this.faixaM = new Audio(u); this.faixaM.loop = true; this.faixaM.volume = this.volFaixa(); this.faixaM.play().catch(() => {}); } catch (e) {} }
  /* chamada a cada quadro. mov: trânsito de 0 a 1 · chuva: 0, 1 (chuva) ou 2 (temporal) · onde: lugar da rua · noite: passarinho dorme */
  rua(mov, chuva, onde, noite) {
    if (!this.ctx) return; const t = this.ctx.currentTime, gr = this.temFundo(onde), gc = this.temFundo('chuva'), k = gr ? .45 : 1; this.fRua.frequency.setTargetAtTime(180 + mov * 420, t, .3); this.gChuva.gain.setTargetAtTime(chuva && !gc ? .02 : 0, t, .6);
    this.gRua.gain.setTargetAtTime(k * (onde === 'orla' && !gr ? .07 + mov * .13 + .06 * Math.max(0, Math.sin(t * .9)) : .05 + mov * .16), t, .4);
    this.lacos({ [gr ? onde : '']: 1, [chuva && gc ? 'chuva' : '']: 1 }); if (!gr && this.ligado && this.ctx.state === 'running') this.fundo(onde, t, noite, chuva);
    if (chuva === 1) { if (this.longe === undefined) this.longe = t + 8; if (t > this.longe) { this.longe = t + 25 + Math.random() * 30; this.efeito('trovao', { longe: 1 }); } } else this.longe = undefined; // no temporal, quem chama o trovão é o relâmpago
  }

  /* ---------- fundo de cada lugar ---------- */
  temFundo(k) { return !!AMBIENTES[k] && !this.falhou?.[k]; }
  /* cada som gravado usa dois tocadores: o segundo entra antes de o primeiro acabar, então não se ouve a emenda. Funciona abrindo o index.html direto */
  lacos(quer) {
    const L = this.laco = this.laco || {}, ag = performance.now(), dt = Math.min(.2, (ag - (this.tL || ag)) / 1000); if (this.tL && ag - this.tL < 40) return; this.tL = ag;
    for (const k in quer) if (k && !L[k]) { const [u, vol] = AMBIENTES[k], novo = () => { const a = new Audio(u); a.preload = 'auto'; a.onerror = () => { (this.falhou = this.falhou || {})[k] = 1; }; return a; }; L[k] = { a: [novo(), novo()], i: 0, v: 0, vol }; }
    for (const k in L) {
      const l = L[k]; l.v += Math.max(-dt / 1.2, Math.min(dt / 1.2, (quer[k] ? 1 : 0) - l.v)); if (!quer[k] && l.v <= .001) { l.a.forEach(a => a.pause()); delete L[k]; continue; }
      let a = l.a[l.i]; const D = a.duration; if (D && (a.ended || a.currentTime > D - EMENDA)) { l.i = 1 - l.i; a = l.a[l.i]; a.currentTime = 0; l.anda = 0; } if (a.paused && !a.ended && ag > (l.anda || 0)) { l.anda = ag + 1000; a.play().catch(() => {}); }
      for (const x of l.a) { const d = x.duration || 0, e = Math.min(1, x.currentTime / EMENDA, (d - x.currentTime) / EMENDA); x.volume = this.ligado ? Math.min(1, l.vol * (this.vA ?? 1) * l.v * Math.sin(Math.max(0, e || 0) * Math.PI / 2)) : 0; }
    }
  }
  /* a janela sumiu ou voltou: o que é MP3 não para junto com o sintetizador */
  dormir(sim) { for (const k in this.laco) { const l = this.laco[k]; if (sim) l.a.forEach(a => a.pause()); l.anda = 0; } if (this.faixaM) sim ? this.faixaM.pause() : this.faixaM.play().catch(() => {}); }
  fundo(onde, t, noite, chuva) {
    if (this.ondeF !== onde) { this.ondeF = onde; this.proxF = (FUNDO[onde] || []).map(([, a, b]) => t + Math.random() * a + (b - a) * .3); }
    (FUNDO[onde] || []).forEach(([n, a, b], i) => { if (t < this.proxF[i]) return; this.proxF[i] = t + a + Math.random() * (b - a); if (!((noite || chuva) && (n === 'passarinho' || n === 'gaivota'))) this.somFundo(n, t + .02); });
  }
  somFundo(n, t) {
    const A = this.amb, r = Math.random, S = (...x) => this.osc(...x);
    if (n === 'passarinho') { const f = 2500 + r() * 1100, q = 2 + r() * 4 | 0; for (let i = 0; i < q; i++) S('sine', f * (1 + r() * .12), t + i * .13, .07, .02 + r() * .012, A, f * (i % 2 ? .82 : 1.22), .012); }
    else if (n === 'gaivota') { const q = 2 + r() * 2 | 0; for (let i = 0; i < q; i++) for (const m of [1, 2.02]) S('triangle', 1250 * m, t + i * .34, .26, .02 / m, A, 820 * m, .04); }
    else if (n === 'motor') this.ruido(t, 2.6, .07, 240, 'bandpass', A, 130, 1.4);
    else if (n === 'caminhao') { this.osc('sawtooth', 58, t, 3.4, .035, A, 43, .9); this.ruido(t, 3.6, .1, 200, 'bandpass', A, 100, 1.2); if (r() < .5) this.ruido(t + 3, .45, .03, 2600, 'highpass', A); }
    else if (n === 'bonde') { for (const d of [0, .32]) for (const m of [1, 2.76]) S('sine', 1040 * m, t + d, .8, .028 / m, A); this.ruido(t + .5, 3, .06, 420, 'bandpass', A, 260, 3); }
    else if (n === 'vozes') { const q = 2 + r() * 4 | 0, f = 380 + r() * 420; for (let i = 0; i < q; i++) this.ruido(t + i * .16, .15, .05, f * (.8 + r() * .5), 'bandpass', A, f, 6); }
    else if (n === 'torcida') { this.ruido(t, 4.6, .06, 620, 'bandpass', A, 820, 1.2); if (r() < .3) for (let i = 0; i < 5; i++) this.osc('sine', 95, t + [0, .3, .6, .75, .9][i], .16, .07, A, 60); }
    else if (n === 'sino') { const q = 1 + r() * 3 | 0; for (let i = 0; i < q; i++) for (const [m, v] of [[1, .035], [2, .02], [2.4, .014], [3, .01], [.5, .02]]) S('sine', 440 * m, t + i * 1.7, 2.8 / Math.sqrt(m), v, A); }
  }

  /* ---------- samba ---------- */
  agenda(ate) {
    const c = this.ctx; if (!this.modo || (!ate && c.state !== 'running')) return; const bpm = { menu: 96, calcada: 100, venda: 112, loja: 92, noite: 100, apagao: 118, festa: 116 }[this.modo] || 100, R = this.ritmo(), dp = 60 / (R ? R.bpm * bpm / 106 : bpm) / 4; if (this.gravada) { this.prox = c.currentTime + .1; return; }
    if (this.prox < c.currentTime - .4) this.prox = c.currentTime + .05; const fim = ate ?? c.currentTime + .17; while (this.prox < fim) { this.passo(this.p, this.prox, dp); this.prox += dp; this.p = (this.p + 1) % 256; }
  }
  ritmo() { const M = this.modo; return M === 'menu' || M === 'festa' || M === 'apagao' ? null : RITMOS[this.onde] || null; }
  passoR(R, p, t, dp) {
    const s = p % 16, bar = (p >> 4) % 4, [b, ac] = R.h[bar], M = this.modo, cheio = M === 'venda' || this.onde === 'duelo' && M !== 'loja', v = cheio ? 1 : .72; t += (s % 2) * dp * .08;
    if (R.gr[s]) this.surdo(t, (s ? .6 : .85) * v, s ? 74 : 62); if (R.ca[s] && (cheio || s % 8 === 4)) this.tamb(t, .2 * v); if (R.ag[s]) this.pand(t, R.ag[s] > 1 ? 3 : s % 4, (s % 4 === 0 ? .75 : .38) * v * .8);
    if (R.bx[s]) this.bx(NOTA(b + (s > 7 && s % 4 ? 7 : 0)), t, dp * 1.9, .34 * v); if (R.ch[s]) ac.forEach((m, i) => this.timbre(R.cor, m, t + i * .008, dp * 1.8, .15 * v)); if (cheio && (p >> 6) % 2 === 1 || M === 'noite') for (const [q, m, d] of R.m) if (q === p % 64) this.timbre(R.lead, m, t, d * dp * .92, .5, 1);
    if (cheio && this.animo > 3 && (s === 4 || s === 10)) this.cuica(t, .1);
  }
  timbre(q, m, t, d, v, solo) {
    if (q === 'corda') return this.pin(m, t, v * 1.1); if (q === 'viola') { this.pin(m, t, v); this.pin(m + 12, t + .012, v * .5); return; } if (q === 'assobio') return this.assobio(m, t, d, .075); if (q === 'flauta') { this.osc('sine', NOTA(m), t, d, .11, this.mus, 0, .04); this.osc('triangle', NOTA(m), t, d, .04, this.sala, 0, .04); this.ruido(t, d * .6, .012, NOTA(m) * 2, 'bandpass', this.mus); return; }
    if (q === 'sanfona') { for (const k of [1, 1.006, .5]) this.osc('sawtooth', NOTA(m) * k, t, d, solo ? .05 : .022, this.mus, 0, .02); return; } this.osc('sawtooth', NOTA(m) * .985, t, d, solo ? .075 : .026, this.mus, NOTA(m), .012); this.osc('square', NOTA(m), t, d, solo ? .035 : .012, this.mus, 0, .012); // metal
  }
  passo(p, t, dp) {
    const R = this.ritmo(); if (R) return this.passoR(R, p, t, dp);
    const M = this.modo, s = p % 16, bar = (p >> 4) % 8, [bx, ac] = HARM[bar], cheio = M === 'venda' || M === 'festa' || M === 'apagao', calmo = M === 'loja' || M === 'calcada', v = cheio ? 1 : calmo ? .7 : .85; t += (s % 2) * dp * .1 + (s % 4 === 3 ? dp * .04 : 0);
    if (s === 0 || s === 8) this.surdo(t, s === 8 ? .85 * v : .42 * v, s === 8 ? 62 : 84); if (cheio && (s === 14 || s === 6)) this.surdo(t, .25, 84);
    this.pand(t, s, (s % 4 === 0 ? .8 : s % 4 === 3 ? .6 : .32) * v * .8); if (TELECO[(s + (bar % 2) * 2) % 16] && (cheio || M === 'menu' || M === 'noite')) this.tamb(t, (s % 4 === 0 ? .5 : .8) * (cheio ? .2 : .11));
    if (CAVACO[s]) ac.forEach((m, i) => this.pin(m + (M === 'noite' ? 0 : 0), t + i * .007, (s % 8 === 0 ? .2 : .14) * v)); if (s === 0 || s === 3 || s === 8 || s === 11 || s === 14 && cheio) this.bx(NOTA(bx + (s === 8 || s === 11 ? 7 - (bar % 2) * 3 : 0) - (s === 14 ? -12 : 0)), t, dp * (s % 8 === 0 ? 2.6 : 1.6), .34 * v);
    const vz = p >> 7; if (M === 'menu' || M === 'festa' || vz && !calmo) for (const [q, m, d] of ASSOBIO) if (q === p % 128) this.assobio(m, t, d * dp * .9, M === 'festa' ? .1 : .075); if (cheio && this.animo > 3 && (s === 4 || s === 10)) this.cuica(t, .1);
  }
  env(g, t, a, v, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  osc(tipo, f, t, d, v, sai, f2, a = .005) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); this.env(g, t, a, v, d); o.connect(g); g.connect(sai); o.start(t); o.stop(t + d + a + .05); return g; }
  ruido(t, d, v, f, tipo, sai, f2, Q = 1) { const c = this.ctx, n = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.rui; q.type = tipo; q.Q.value = Q; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + d); this.env(g, t, Math.min(.01, d * .2), v, d); n.connect(q); q.connect(g); g.connect(sai); n.start(t, Math.random()); n.stop(t + d + .05); }
  surdo(t, v, f) { this.osc('sine', f * 1.6, t, .34, v * .8, this.mus, f * .85); this.ruido(t, .03, v * .15, 300, 'lowpass', this.mus); }
  pand(t, s, v) { this.ruido(t, s % 4 === 3 ? .07 : .035, v * .11, 7200, 'highpass', this.mus); if (s % 8 === 0 || s % 8 === 6) this.osc('sine', 230, t, .07, v * .16, this.mus, 150); }
  tamb(t, v) { this.osc('triangle', 920, t, .045, v, this.mus, 560); this.ruido(t, .02, v * .7, 3000, 'bandpass', this.mus); }
  pin(m, t, v) { const c = this.ctx, k = this.cordas.reduce((a, b) => Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a), s = c.createBufferSource(), g = c.createGain(); s.buffer = k.b; s.playbackRate.value = Math.pow(2, (m - k.m) / 12); g.gain.value = v; s.connect(g); g.connect(this.mus); g.connect(this.sala); s.start(t); }
  bx(f, t, d, v) { const g = this.osc('triangle', f, t, d, v, this.mus, 0, .01); this.osc('sine', f * 2, t, d * .5, v * .25, this.mus); }
  assobio(m, t, d, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), f = NOTA(m + 12); o.frequency.setValueAtTime(f * .94, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); l.frequency.value = 5.6; lg.gain.value = f * .007; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setValueAtTime(v, t + Math.max(.06, d - .06)); g.gain.linearRampToValueAtTime(0, t + d + .05); o.connect(g); g.connect(this.mus); g.connect(this.sala); o.start(t); l.start(t); o.stop(t + d + .1); l.stop(t + d + .1); }
  cuica(t, v) { this.osc('sawtooth', 320, t, .12, v * .6, this.mus, 560); this.osc('sawtooth', 560, t + .13, .1, v * .5, this.mus, 380); }

  /* ---------- efeitos ---------- */
  /* a música abaixa um instante para o especial aparecer */
  abafa(seg) { clearTimeout(this.abaT); if (this.faixaM) this.faixaM.volume = this.volFaixa() * .3; else if (!this.gravada) this.mus.gain.setTargetAtTime(this.vM * .3, this.ctx.currentTime, .05); this.abaT = setTimeout(() => { if (this.faixaM) this.faixaM.volume = this.volFaixa(); else if (!this.gravada) this.mus.gain.setTargetAtTime(this.vM, this.ctx.currentTime, .3); }, seg * 1000); }
  /* estouro grave e comprido que vem junto de todo especial, com eco de rua */
  pancada(t, F) { this.abafa(1.6); this.osc('sine', 150, t, .9, 1, F, 32); this.osc('triangle', 90, t, .5, .55, F, 38); this.ruido(t, .1, .9, 2400, 'lowpass', F, 300); this.ruido(t + .03, 1.3, .5, 900, 'lowpass', F, 90); for (const [d, v] of [[.24, .32], [.46, .16]]) { this.osc('sine', 110, t + d, .4, v, F, 34); this.ruido(t + d, .4, v * .8, 700, 'lowpass', F, 120); } }
  efeito(n, a = {}) {
    if (!this.ctx || !this.ligado || this.ctx.state !== 'running') return; const t = this.ctx.currentTime + .005, F = this.fx, S = (...x) => this.osc(...x);
    if (n.startsWith('esp_')) this.pancada(t, F);
    if (n === 'venda') { const k = Math.min(7, (a.seq || 1) - 1), b = 79 + [0, 2, 4, 5, 7, 9, 11, 12][k]; S('triangle', NOTA(b), t, .12, .3, F); S('triangle', NOTA(b + 5), t + .07, .3, .3, F); this.ruido(t + .05, .12, .1, 6500, 'highpass', F); if (a.verde) { S('triangle', NOTA(b + 12), t + .15, .4, .28, F); } }
    else if (n === 'pedido') { S('sine', 620, t, .09, .13, F, 940); }
    else if (n === 'desistiu') { S('triangle', 330, t, .22, .14, F, 170); }
    else if (n === 'buzina') { const f = a.f || 330 + Math.random() * 150; for (const m of [1, 1.26]) S('sawtooth', f * m, t, a.d || .3, .15, F); }
    else if (n === 'buzinaAr') { for (const f of [466, 587, 740]) S('sawtooth', f, t, .75, .3, F, f * .98); this.ruido(t, .7, .3, 1800, 'bandpass', F); }
    else if (n === 'bibi') { const v = a.v ?? 1; for (const d of a.longo ? [0, .13, .26] : [0, .15]) { const D = a.longo && d > .2 ? .3 : .1; for (const [f, k] of [[610, .27], [770, .22], [1220, .08]]) S('square', f, t + d, D, k * v, F, f * .985); } }
    else if (n === 'ronco') { S('sawtooth', 70, t, 1.9, .16, F, 190, .5); S('square', 141, t, 1.9, .05, F, 384, .5); this.ruido(t, 2, .16, 300, 'bandpass', F, 900, 1.2); }
    else if (n === 'gole') { for (const d of [0, .2]) S('sine', 300, t + d, .1, .12, F, 520); this.ruido(t + .5, .5, .07, 1800, 'bandpass', F, 700, 1.5); }
    else if (n === 'batida') { this.ruido(t, .16, .4, 900, 'bandpass', F, 200); S('triangle', 240, t, .3, .3, F, 70); }
    else if (n === 'pegou') { S('sine', 430, t, .05, .2, F, 760); this.ruido(t, .05, .12, 2600, 'bandpass', F); }
    else if (n === 'toque') { S('sine', 700, t, .05, .16, F, 900); }
    else if (n === 'nao') { S('square', 190, t, .1, .09, F); S('square', 150, t + .1, .14, .09, F); }
    else if (n === 'vidro') { this.ruido(t, .28, .08, 900, 'bandpass', F, 1900, 4); }
    else if (n === 'vermelho') { for (const [d, D] of [[0, .13], [.18, .5]]) { S('square', 2300, t + d, D, .06, F, 2360); this.ruido(t + d, D, .13, 2500, 'bandpass', F, 0, 8); } for (const [i, m] of [72, 76, 79, 84].entries()) S('triangle', NOTA(m), t + .1 + i * .08, i > 2 ? .5 : .18, .27, F); }
    else if (n === 'verde') { S('triangle', NOTA(79), t, .2, .2, F); S('triangle', NOTA(72), t + .12, .35, .2, F); }
    else if (n === 'tique') { S('square', 1250, t, .03, .07, F); }
    else if (n === 'apito') { for (const d of a.longo ? [0] : [0, .16]) { const o = this.osc('square', 2300, t + d, a.longo ? .7 : .12, .07, F, 2350); this.ruido(t + d, a.longo ? .7 : .12, .12, 2500, 'bandpass', F, 0, 8); } }
    else if (n === 'trovao') { const l = Object.keys(AMBIENTES).filter(k => k.startsWith('trovao') && this.temFundo(k)), k = l[Math.random() * l.length | 0], v = a.longe ? .35 : 1; if (k) { const x = new Audio(AMBIENTES[k][0]); x.volume = Math.min(1, AMBIENTES[k][1] * v * (this.vA ?? 1)); x.play().catch(() => {}); } else this.ruido(t, a.longe ? 3 : 2, .38 * v, a.longe ? 150 : 240, 'lowpass', this.amb, 50); }
    else if (n === 'derreteu') { S('sine', 900, t, .5, .16, F, 180); }
    else if (n === 'moeda') { S('triangle', NOTA(88), t, .06, .16, F); S('triangle', NOTA(93), t + .05, .16, .16, F); }
    else if (n === 'estrela') { [79, 83, 86, 91].forEach((m, i) => { this.pin(m, t + i * .055, .55); S('triangle', NOTA(m), t + i * .055, .3, .12, F); }); this.ruido(t + .16, .3, .07, 7000, 'highpass', F); }
    else if (n === 'ganhou') [67, 71, 74, 79, 83, 86].forEach((m, i) => { this.pin(m, t + i * .08, .5); S('triangle', NOTA(m), t + i * .08, .4, .13, F); });
    else if (n === 'perdeu') [67, 63, 60, 55].forEach((m, i) => S('triangle', NOTA(m), t + i * .16, .3, .2, F));
    else if (n === 'papel') this.ruido(t, .12, .14, 3400, 'bandpass', F, 1300);
    else if (n === 'grito') this.gogo(t, a.txt || 'olha a água', a.g === 'f' ? 1.42 : 1, a.longe ? .4 : 1);
    else if (n === 'onda') { this.ruido(t, 2.4, .5, 300, 'bandpass', F, 1500, .7); this.ruido(t + 1.2, 1.4, .3, 2400, 'highpass', F); }
    else if (n === 'bloco') { const p = .125, v = a.v ?? 1; for (let i = 0; i < 16; i++) { if (i % 8 === 4) S('sine', 118, t + i * p, .34, .75 * v, F, 58); if (i % 8 === 0) S('sine', 150, t + i * p, .22, .4 * v, F, 84); if (i % 4 === 0 || i % 4 === 3 || i === 10) this.ruido(t + i * p, .07, (i % 4 ? .13 : .2) * v, 2300, 'bandpass', F, 0, 1.2); } for (const i of [0, 3, 6, 8, 10, 13]) S('triangle', i % 8 === 0 || i === 10 ? 880 : 660, t + i * p, .1, .13 * v, F); if (a.apito) for (const d of [0, .14, .28]) { S('square', 2250, t + d, .1, .05, F, 2330); } }
    else if (n === 'fogos') { for (let i = 0; i < 7; i++) { const d = i * .42 + Math.random() * .2; S('sine', 700, t + d, .32, .07, F, 2100); this.ruido(t + d + .34, .7, .5, 700, 'lowpass', F, 90); S('sine', 120, t + d + .34, .4, .4, F, 40); this.ruido(t + d + .46, .5, .09, 6000, 'highpass', F); } }
    else if (n === 'casal') { [76, 80, 83, 88].forEach((m, i) => S('triangle', NOTA(m), t + i * .07, .3, .2, F)); S('sine', NOTA(64), t, .5, .14, F); }
    else if (n === 'conta') { S('triangle', NOTA(a.n === 1 ? 84 : 76), t, .22, .3, F); S('sine', 90, t, .2, .4, F, 50); }
    else if (n === 'corneta') { for (const d of [0, .16, .32]) for (const f of [233, 294, 349]) S('sawtooth', f, t + d, d > .3 ? .5 : .12, .12, F); }
    else if (n === 'gol') { this.ruido(t, 2.6, .5, 900, 'bandpass', F, 1500, .6); for (const f of [392, 494, 587]) S('sawtooth', f, t + .1, 1.4, .07, F, f * 1.05); this.efeito('corneta'); }
    else if (n === 'golpe') { for (const [i, m] of [57, 60, 66].entries()) S('sawtooth', NOTA(m), t + i * .09, .3, .2, F, NOTA(m) * 1.02); this.ruido(t, .5, .25, 400, 'bandpass', F, 2400); }
    else if (n === 'patins') { this.ruido(t, 1.8, .45, 1200, 'bandpass', F, 3600, 3); }
    else if (n === 'caixote') { S('sine', 140, t, .3, .6, F, 45); this.ruido(t, .25, .55, 500, 'bandpass', F, 180); this.ruido(t + .08, .2, .3, 1900, 'bandpass', F); }
    else if (n === 'passe') { this.ruido(t, .3, .3, 600, 'bandpass', F, 2600, 2); S('sine', 420, t, .25, .14, F, 900); }
    else if (n === 'cancelaPed') { S('square', 660, t, .06, .07, F); S('square', 660, t + .12, .06, .07, F); this.ruido(t, .5, .14, 500, 'bandpass', F, 900); }
    else if (n === 'cancela') { S('triangle', 520, t, .1, .16, F, 300); S('triangle', 390, t + .08, .12, .14, F, 230); }
    else if (n === 'compra') { this.efeito('venda', { seq: 4 }); this.ruido(t + .02, .2, .16, 2600, 'bandpass', F, 900); }
    else if (n === 'sininho') { for (const d of [0, .11, .22, .62, .73, .84]) for (const [f, v] of [[2350, .16], [3525, .09]]) S('sine', f, t + d, .22, v, F); }
    else if (n === 'rapa') { for (const [d, D] of [[0, .22], [.3, .22], [.6, .8]]) { S('square', 2200, t + d, D, .09, F, 2320); this.ruido(t + d, D, .18, 2400, 'bandpass', F, 0, 8); } for (let i = 0; i < 6; i++) this.ruido(t + .3 + i * .19, .06, .4, 300, 'lowpass', F); }
    else if (n === 'tomate') { S('sine', 1500, t + .75, .75, .2, F, 380); S('triangle', 520, t, .12, .2, F, 660); S('triangle', 520, t + .2, .12, .2, F, 660); }
    /* o que os atos do centro e da feira pedem: água, motor, sino, relógio e carimbo */
    else if (n === 'enxurrada') { const v = a.v ?? 1; this.ruido(t, 3, .5 * v, 260, 'bandpass', F, 900, .6); this.ruido(t + .4, 2.6, .22 * v, 1700, 'bandpass', F, 2600, 1.2); for (let i = 0; i < 9; i++) S('sine', 260 + (i * 73 % 5) * 90, t + .5 + i * .24, .14, .10 * v, F, 620 + (i * 41 % 4) * 120); }
    else if (n === 'splash') { const v = a.v ?? 1; this.ruido(t, .34, .55 * v, 1500, 'bandpass', F, 420, .8); this.ruido(t + .05, .3, .2 * v, 4200, 'highpass', F); for (const d of [.1, .19, .3]) S('sine', 420 + d * 900, t + d, .09, .12 * v, F, 980); }
    else if (n === 'ralo') { for (let i = 0; i < 8; i++) S('sine', 210 - i * 9, t + i * .15 + (i % 2) * .03, .13, .2, F, 420 - i * 22); this.ruido(t, 1.5, .3, 900, 'bandpass', F, 200, 1.4); }
    else if (n === 'solzinho') { for (const [i, m] of [72, 76, 79, 84, 88, 91].entries()) { this.pin(m, t + i * .09, .4); S('triangle', NOTA(m), t + i * .09, .5, .12, F); } for (const [d, f] of [[.6, 3100], [.72, 3600], [.84, 3300], [1.2, 3500], [1.3, 3900]]) S('sine', f, t + d, .09, .09, F, f * 1.18); }
    else if (n === 'tosse') { for (const [d, f, l] of [[0, 78, .16], [.2, 70, .14], [.38, 84, .2]]) { S('sawtooth', f, t + d, l, .3, F, f * .7); this.ruido(t + d, l, .4, 320, 'lowpass', F, 120); } S('sine', 95, t + .8, .25, .8, F, 38); this.ruido(t + .8, .3, .7, 1400, 'lowpass', F, 160); }
    else if (n === 'pegaMotor') { for (let i = 0; i < 5; i++) { S('sawtooth', 92 + i * 3, t + i * .13, .1, .2, F, 70); this.ruido(t + i * .13, .08, .25, 500, 'bandpass', F, 260); } S('sawtooth', 52, t + .7, 2.2, .26, F, 98, .25); S('square', 104, t + .7, 2.2, .07, F, 196, .25); this.ruido(t + .7, 2.2, .24, 240, 'lowpass', F, 420); for (const f of [233, 294]) for (const d of [1.2, 1.5]) S('sawtooth', f, t + d, .2, .16, F); }
    else if (n === 'sino') { for (let i = 0; i < 6; i++) for (const [f, v] of [[1180, .2], [2360, .1], [3190, .06]]) S('sine', f * (i % 2 ? 1.12 : 1), t + i * .17, .4, v, F); this.gogo(t + .25, 'olha a xepa freguesa', 1); }
    /* pedágio, estádio, ladeira e reta final: faísca, moeda, buzina de neblina, estádio, bandas, quadrilha e o sino grande */
    else if (n === 'curto') { for (let i = 0; i < 7; i++) { const d = i * .06 + (i > 3 ? .16 : 0); S('sawtooth', 100 + (i * 53 % 5) * 24, t + d, .045, .16, F, 60); this.ruido(t + d, .035, .34, 3600 + i * 420, 'bandpass', F); } S('square', 120, t, .5, .05, F, 100); S('sine', 1900, t + .52, .3, .1, F, 240); }
    else if (n === 'ouroAvisa') { for (let i = 0; i < 12; i++) S('triangle', NOTA(72 + [0, 4, 7, 11][i % 4] + (i / 4 | 0) * 5), t + i * .07, .16, .12, F); }
    else if (n === 'ouro') { for (let i = 0; i < 14; i++) { const d = i * .05 + (i % 3) * .012; for (const [m, v] of [[1, .09], [1.51, .06]]) S('sine', (2300 + (i * 71 % 9) * 160) * m, t + d, .18, v, F); } for (const m of [79, 83, 86, 91]) S('triangle', NOTA(m), t + .1, .7, .13, F); }
    else if (n === 'fog') { for (const [f, v] of [[87, .5], [130.5, .28], [174, .16]]) S('sawtooth', f, t, 1.5, v * .5, F, f * .94, .12); this.ruido(t, 2, .2, 420, 'lowpass', F, 160); }
    else if (n === 'viu') { S('sine', NOTA(79), t, .08, .16, F); S('sine', NOTA(86), t + .08, .16, .16, F); }
    else if (n === 'telao') { for (const [i, m] of [76, 81, 76, 88].entries()) S('square', NOTA(m), t + i * .08, .07, .06, F); }
    else if (n === 'radio') { this.ruido(t, .5, .16, 2400, 'bandpass', F, 5200, 3); S('sine', 700, t + .1, .3, .06, F, 2600); for (const [i, m] of [67, 72, 76, 79].entries()) S('square', NOTA(m), t + .55 + i * .11, .1, .08, F); this.ruido(t + 1, 1, .12, 900, 'bandpass', F, 1300, .7); }
    else if (n === 'perigo') { this.ruido(t, a.pen ? 1.4 : 2.8, .42, 500, 'bandpass', F, 1700, .6); const N = a.pen ? 6 : 11; for (let i = 0; i < N; i++) S('sine', 120, t + i * .25 * (1 - i * .025), .14, .3 + i * .03, F, 52); if (a.pen) for (const d of [0, .16]) { S('square', 2250, t + d, .13, .06, F, 2330); this.ruido(t + d, .12, .1, 2400, 'bandpass', F, 0, 8); } }
    else if (n === 'golDeles') { this.ruido(t, 2.2, .5, 1200, 'bandpass', F, 420, .6); for (const [i, m] of [58, 57, 56, 53].entries()) for (const k of [0, 4]) S('sawtooth', NOTA(m + k), t + .1 + i * .26, i > 2 ? .9 : .24, .12, F, i > 2 ? NOTA(m + k - 1) : undefined); }
    else if (n === 'defendeu') { S('sine', 170, t, .16, .7, F, 60); this.ruido(t, .08, .5, 1300, 'bandpass', F); this.ruido(t + .1, 1.7, .42, 1500, 'bandpass', F, 520, .7); this.gogo(t + .16, 'ooo', .9, .8); }
    else if (n === 'refrao') { this.ruido(t, 2.8, .46, 900, 'bandpass', F, 1500, .6); for (const [i, ac] of [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79]].entries()) { for (const m of ac) S('sawtooth', NOTA(m), t + i * .3, i > 2 ? 1.1 : .28, .09, F); S('sine', 130, t + i * .3, .2, .55, F, 46); this.ruido(t + i * .3 + .15, .12, .3, 2100, 'bandpass', F); } }
    else if (n === 'apitoFinal') { for (const [d, D] of [[0, .3], [.45, .3], [.9, 1.1]]) { S('square', 2200, t + d, D, .08, F, 2320); this.ruido(t + d, D, .16, 2400, 'bandpass', F, 0, 8); } this.ruido(t + 1.2, 1.6, .3, 700, 'bandpass', F, 1500, .6); }
    else if (n === 'canto') { const v = a.v ?? .8; for (let i = 0; i < 8; i++) { S('sine', i % 4 === 3 ? 170 : 105, t + [0, .25, .5, .625, 1, 1.25, 1.5, 1.75][i], .2, .6 * v, F, 52); if (i % 2) this.ruido(t + i * .25, .1, .26 * v, 1700, 'bandpass', F); } this.gogo(t + .02, 'o le o la', .8, .8 * v); this.gogo(t + .06, 'o le o la', 1.02, .5 * v); this.ruido(t, 1.9, .2 * v, 900, 'bandpass', F, 1200, .7); }
    else if (n === 'fanfarra') { const v = a.v ?? .8; [[72, 0, .2], [72, .25, .1], [72, .375, .1], [76, .5, .3], [79, .875, .1], [76, 1, .2], [79, 1.25, .5]].forEach(([m, d, D]) => { for (const k of [0, -5, -12]) S('sawtooth', NOTA(m + k), t + d, D, .1 * v, F, undefined, .02); }); for (let i = 0; i < 8; i++) { S('sine', i % 2 ? 180 : 100, t + i * .25, .16, .5 * v, F, 50); this.ruido(t + i * .25 + .125, .05, .2 * v, 5200, 'highpass', F); } this.ruido(t, 1.9, .16 * v, 1000, 'bandpass', F, 1400, .7); }
    else if (n === 'sinoLeve') { const v = a.v ?? .8; for (const [d, f] of [[0, 660], [.9, 550]]) for (const [m, k] of [[1, .13], [2, .07], [2.76, .04], [.5, .05]]) S('sine', f * m, t + d, 1.6 / Math.sqrt(m), k * v, F); for (const m of [60, 64, 67]) S('sine', NOTA(m), t, 1.9, .05 * v, F, undefined, .5); }
    else if (n === 'apitoGuia') { for (const [d, D] of [[0, .12], [.17, .12], [.34, .5]]) { S('sine', 2500, t + d, D, .12, F, 2650); S('square', 2500, t + d, D, .03, F, 2650); } for (const [i, m] of [76, 79, 84].entries()) this.pin(m, t + .9 + i * .1, .35); }
    else if (n === 'sanfona') { const p = .17; [[67, 0], [71, 1], [74, 2], [71, 3], [72, 4], [71, 5], [69, 6], [67, 7], [74, 8], [74, 9.5], [79, 11]].forEach(([m, i]) => { for (const [k, w] of [[0, .1], [.12, .08], [12, .04]]) S('sawtooth', NOTA(m + k), t + i * p, i > 10 ? .6 : .16, w, F, undefined, .02); }); for (let i = 0; i < 6; i++) { S('sine', 92, t + i * p * 2, .2, .6, F, 48); this.ruido(t + (i * 2 + 1.5) * p, .06, .2, 2600, 'bandpass', F); S('sine', 3400, t + i * 2 * p, .08, .06, F); S('sine', 3400, t + (i * 2 + 1) * p, .05, .05, F); } }
    else if (n === 'cobra') { for (let i = 0; i < 14; i++) this.ruido(t + i * .04, .05, .16 + i * .02, 1900, 'bandpass', F); S('sawtooth', 300, t, .6, .14, F, 1150); this.ruido(t + .6, .5, .5, 5200, 'highpass', F); this.gogo(t + .55, 'aaa', 1.25, .8); }
    else if (n === 'mentira') { for (const [i, m] of [72, 69, 65, 60].entries()) S('sawtooth', NOTA(m), t + i * .13, .2, .13, F, NOTA(m - 1)); for (const [i, m] of [72, 76, 79].entries()) S('triangle', NOTA(m), t + .62 + i * .06, .3, .16, F); }
    else if (n === 'banda_viola') { [[62, 0], [66, .1], [69, .2], [74, .3], [73, .5], [69, .62], [66, .74], [69, .88], [74, 1.05], [78, 1.2], [81, 1.36]].forEach(([m, d]) => { this.pin(m, t + d, .55); this.pin(m + 12, t + d + .012, .28); S('triangle', NOTA(m), t + d, .22, .1, F); }); }
    else if (n === 'banda_rock') { for (const [m, d, D] of [[40, 0, .22], [40, .28, .1], [43, .42, .22], [45, .7, .3], [40, 1.1, .9]]) for (const k of [0, 7, 12]) { S('sawtooth', NOTA(m + k), t + d, D, .13, F); S('square', NOTA(m + k) * 1.004, t + d, D, .06, F); } for (const d of [0, .42, .7, 1.1]) { S('sine', 130, t + d, .16, .6, F, 44); this.ruido(t + d, .1, .4, 6200, 'highpass', F); } for (const d of [.28, .98]) this.ruido(t + d, .16, .5, 1900, 'bandpass', F); }
    else if (n === 'banda_chorinho') { [[76, 0], [77, .1], [79, .2], [84, .3], [83, .4], [81, .5], [79, .6], [77, .7], [76, .8], [74, .9], [72, 1], [79, 1.2], [84, 1.4]].forEach(([m, d], i) => { S('sine', NOTA(m), t + d, i > 10 ? .4 : .11, .17, F, undefined, .012); this.ruido(t + d, .04, .05, 4200, 'highpass', F); }); for (const [m, d] of [[48, 0], [55, .2], [52, .4], [55, .6], [48, .8], [55, 1], [48, 1.2]]) { this.pin(m, t + d, .5); S('triangle', NOTA(m), t + d, .18, .14, F); } }
    else if (n === 'rangeSino') { for (const d of [0, .7, 1.45]) { S('sawtooth', 190, t + d, .5, .05, F, 330, .1); S('sawtooth', 283, t + d + .05, .42, .035, F, 470, .1); this.ruido(t + d, .45, .1, 1300, 'bandpass', F, 2100, 9); } }
    else if (n === 'badalada') { this.abafa(1.2); const f = 196; for (const [m, v, D] of [[.5, .3, 4.2], [1, .34, 3.4], [1.19, .2, 2.6], [1.5, .13, 2.1], [2, .2, 2], [2.52, .1, 1.3], [3.01, .08, 1], [4.17, .06, .6]]) S('sine', f * m, t, D, v, F); this.ruido(t, .05, .5, 1800, 'bandpass', F); for (let i = 0; i < 5; i++) this.ruido(t + .1 + i * .08, .05, .09, 3200, 'bandpass', F); }
    else if (n === 'acende') { for (let i = 0; i < 9; i++) { this.ruido(t + i * .17, .03, .4, 2600, 'bandpass', F); S('sine', 90, t + i * .17, .3, .22, F, 120); } for (const [i, m] of [48, 55, 60, 64, 67, 72, 76, 79, 84].entries()) { S('triangle', NOTA(m), t + i * .17, 2.8 - i * .14, .1, F, undefined, .06); S('sine', NOTA(m + 12), t + i * .17, 1.6, .05, F, undefined, .05); } }
    else if (n === 'duvida') { S('sine', NOTA(76), t, .12, .18, F, NOTA(74)); S('sine', NOTA(79), t + .16, .24, .18, F, NOTA(86)); }
    else if (n === 'troca') { S('triangle', NOTA(67), t, .08, .2, F, NOTA(79)); S('triangle', NOTA(84), t + .09, .18, .2, F, NOTA(91)); this.ruido(t, .1, .1, 3600, 'bandpass', F, 5200); }
    else if (n === 'relogio') { for (let i = 0; i < 6; i++) { S('square', i % 2 ? 1500 : 1900, t + i * .16, .025, .09, F); this.ruido(t + i * .16, .02, .12, 4200, 'bandpass', F); } for (let i = 0; i < 9; i++) S('triangle', 2100, t + 1 + i * .055, .05, .13, F, 2350); }
    else if (n === 'pregao') { for (const d of [0, .14]) { S('sine', 165, t + d, .1, .5, F, 80); this.ruido(t + d, .05, .4, 1600, 'bandpass', F); } this.ruido(t + .34, .28, .16, 3400, 'bandpass', F, 1300); for (const [i, m] of [79, 84].entries()) S('triangle', NOTA(m), t + .46 + i * .1, .25, .2, F); }
    else if (n === 'entregou') { S('sine', 130, t, .16, .7, F, 48); this.ruido(t, .1, .5, 900, 'lowpass', F, 200); for (const f of [1760, 2640, 3520]) S('sine', f, t + .16, .7, .12, F); [79, 83, 86, 91, 95].forEach((m, i) => { this.pin(m, t + .2 + i * .07, .5); S('triangle', NOTA(m), t + .2 + i * .07, .35, .15, F); }); }
    else if (n === 'prazo') { S('triangle', NOTA(64), t, .22, .2, F); S('triangle', NOTA(59), t + .2, .4, .2, F); this.ruido(t + .1, .22, .12, 2600, 'bandpass', F, 900); }
    else if (n === 'buzinaco2') { for (let i = 0; i < 5; i++) this.osc('sawtooth', [330, 415, 294, 370, 440][i], t + i * .21, .3, .11, F); this.efeito('apito'); }
    else if (n === 'splat') { for (let i = 0; i < 6; i++) { this.ruido(t + i * .045, .14, .5, 900 + i * 130, 'lowpass', F, 180); S('sine', 190, t + i * .045, .12, .28, F, 60); } }
    else if (n === 'espCheio') { for (const [i, m] of [72, 79, 84, 91].entries()) S('triangle', NOTA(m), t + i * .06, .35, .2, F); }
    else if (n === 'espAviso') { this.abafa(1.7); S('sine', 46, t, 1.45, .5, F, 105, .3); this.ruido(t, 1.45, .3, 300, 'bandpass', F, 3800, 1.4); for (let i = 0; i < 4; i++) S('sine', 74, t + [0, .55, .95, 1.22][i], .16, .55, F, 40); S('sawtooth', 110, t, 1.45, .13, F, 620); S('triangle', 220, t, 1.45, .16, F, 1240); for (let i = 0; i < 7; i++) S('square', 660, t + 1.45 * (1 - Math.pow(1 - i / 7, 1.7)), .05, .06, F); }
    else if (n === 'esp_gelo') { for (const [i, f] of [2093, 2637, 3136, 3951, 4699].entries()) S('sine', f, t + i * .035, .5, .11, F, f * 1.02); this.ruido(t, .5, .3, 5200, 'highpass', F); S('sine', 140, t, .3, .4, F, 60); }
    else if (n === 'quebraGelo') { this.ruido(t, .25, .4, 4200, 'highpass', F); for (const [i, f] of [3300, 2500, 4100, 1900].entries()) S('sine', f, t + i * .03, .14, .13, F, f * .8); }
    else if (n === 'esp_raio') { for (let i = 0; i < 9; i++) { S('sawtooth', 90 + (i * 53 % 7) * 40, t + i * .055, .05, .22, F, 60); this.ruido(t + i * .055, .035, .4, 3000 + i * 300, 'bandpass', F); } S('square', 1800, t, .12, .12, F, 120); }
    else if (n === 'esp_vento') { this.ruido(t, 1.5, .55, 500, 'bandpass', F, 1900, 3); S('sine', 380, t, .5, .13, F, 900); S('sine', 900, t + .5, .8, .13, F, 300); }
    else if (n === 'esp_sono') { for (const [i, m] of [79, 76, 72, 67].entries()) S('sine', NOTA(m), t + i * .22, .5, .2, F); for (const d of [.5, 1.25]) this.ruido(t + d, .5, .22, 260, 'bandpass', F, 520, 4); }
    else if (n === 'esp_chinelo') { S('sine', 1400, t, .16, .2, F, 300); this.ruido(t + .15, .12, .8, 1700, 'bandpass', F); S('sine', 150, t + .15, .3, .6, F, 42); S('sine', 300, t + 1, .25, .16, F, 900); }
    else if (n === 'esp_som') { for (let i = 0; i < 6; i++) { S('sine', 130, t + i * .22, .16, .5, F, 45); this.ruido(t + .11 + i * .22, .05, .22, 6000, 'highpass', F); S('sawtooth', NOTA([64, 67, 71, 67, 72, 71][i]), t + i * .22, .15, .12, F); } }
    else if (n === 'esp_conta') { for (let i = 0; i < 12; i++) S('square', NOTA(72 + i * 7 % 17), t + i * .055, .05, .1, F); S('sine', NOTA(91), t + .7, .5, .18, F); S('sine', NOTA(96), t + .78, .6, .18, F); }
    else if (n === 'esp_bola') { S('sine', 210, t, .16, .6, F, 70); this.ruido(t, .06, .5, 1200, 'bandpass', F); for (let i = 1; i < 4; i++) S('sine', 330, t + i * .5, .1, .28, F, 160); }
    else if (n === 'pique') { S('sawtooth', 220, t, .35, .3, F, 880); this.ruido(t, .4, .45, 700, 'bandpass', F, 3200); }
    else if (n === 'figa') { for (const [i, m] of [76, 83, 88].entries()) S('sine', NOTA(m), t + i * .05, .5, .14, F); }
    else if (n === 'simpatia') { for (const [i, m] of [71, 74, 79, 83].entries()) this.pin(m, t + i * .07, .45); }
    else if (n === 'banana') { S('sine', 500, t, .16, .45, F, 240); this.ruido(t + .12, .07, .4, 700, 'bandpass', F); }
    else if (n === 'chiclete') { S('sine', 180, t, .2, .3, F, 420); S('sine', 420, t + .2, .1, .16, F, 200); }
    else if (n === 'escorrega') { S('sine', 1500, t, .42, .22, F, 260); this.osc('sine', 120, t + .42, .25, .5, F, 50); this.ruido(t + .42, .12, .3, 600, 'lowpass', F); }
    else if (n === 'fala') this.fala(t, a.f || 150);
  }
  /* gogó de vendedor: vogais por formantes, na melodia de pregão */
  gogo(t, txt, k = 1, v = 1) {
    const F = { a: [800, 1250], e: [480, 1900], i: [320, 2300], o: [470, 880], u: [340, 760] }, sil = txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[aeiou]+/g) || ['o'], N = sil.length;
    sil.forEach((s, i) => { const ult = i >= N - 2, d = ult ? .34 : .13, f0 = (ult ? 262 : 196) * (i === N - 1 ? .84 : 1) * k; this.vogal(F[s[0]].map(q => q * (k > 1 ? 1.12 : 1)), f0, t, d, 1.7 * v, i === N - 2); t += d * .94; });
  }
  vogal(f, f0, t, d, v, sobe) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * .92, t); o.frequency.linearRampToValueAtTime(f0 * (sobe ? 1.08 : 1), t + d * .4); o.frequency.linearRampToValueAtTime(f0 * .97, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .025); g.gain.setValueAtTime(v * .9, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d); f.forEach((q, i) => { const b = c.createBiquadFilter(), k = c.createGain(); b.type = 'bandpass'; b.frequency.value = q; b.Q.value = 7; k.gain.value = i ? .55 : 1; o.connect(b); b.connect(k); k.connect(g); }); g.connect(this.fx); g.connect(this.sala); o.start(t); o.stop(t + d + .02); }
  /* língua inventada: ninguém diz palavra nenhuma, mas dá para ouvir quem fala, a pergunta, o susto e a pausa da vírgula.
     txt só dá o ritmo; f = altura da voz; max = segundos. Devolve quanto dura */
  papo(txt, f = 160, { v = 1, max = 5, bravo = 0, solto = 0 } = {}) {
    const c = this.ctx; if (!c || !this.ligado || c.state !== 'running') return 0; if (!solto) this.calarPapo(); const g = c.createGain(), eco = c.createGain(); g.gain.value = (this.vV ?? 1) * v * .55; eco.gain.value = .35; g.connect(this.mestre); g.connect(eco); eco.connect(this.sala); if (!solto) this.papoG = g;
    const R = Math.random, k = f > 200 ? 1.16 : f < 130 ? .92 : 1, V = { a: [790, 1300], e: [480, 1950], i: [310, 2350], o: [480, 900], u: [340, 780] }, ditongo = ['a', 'e', 'i', 'o', 'u', 'ai', 'au', 'oi', 'ei', 'ui', 'ia', 'ua'], consoante = ['b', 'd', 'g', 'm', 'n', 'v', 'z', 'l', 'r', 'ch', 'p', 't', 'k', 'm', 'l', ''], P = String(txt).split(/\s+/).filter(Boolean), t0 = c.currentTime + .03; let t = t0, na = 0;
    for (let i = 0; i < P.length && t - t0 < max; i++) {
      const w = P[i], fim = /[.!?…]["»]?$/.test(w), perg = w.includes('?'), excl = w.includes('!') || bravo, N = Math.max(1, Math.min(3, (w.normalize('NFD').match(/[aeiou]+/gi) || []).length)), forte = R() < .4 || fim;
      for (let s = 0; s < N && t - t0 < max; s++) {
        const ult = s === N - 1, d = (ult && fim ? .24 : ult ? .135 : .095) * (.9 + R() * .25) * (bravo ? .85 : 1), q = ditongo[R() * ditongo.length | 0], a = V[q[0]], b = V[q[1] || q[0]], base = f * (1.12 - Math.min(.2, na * .022)) * (.93 + R() * .16) * (forte && s === Math.max(0, N - 2) ? 1.18 : 1) * (excl ? 1.12 : 1);
        this.silaba(t, d, base, base * (ult && perg ? 1.4 : ult && fim ? .74 : .95 + R() * .1), a, b, k, consoante[R() * consoante.length | 0], (forte ? 1 : .78) * (bravo ? 1.15 : 1), g); t += d * .97; na++;
      }
      t += fim ? .16 : /[,;:]$/.test(w) ? .1 : .022; if (fim) na = 0;
    }
    return t - t0;
  }
  silaba(t, d, f0, f1, A, B, k, con, v, sai) {
    const c = this.ctx, nasal = con === 'm' || con === 'n', chia = con === 'z' || con === 'ch' || con === 'v', bate = 'bdgptk'.includes(con) && con, ini = t + (nasal ? .035 : chia ? .045 : bate ? .018 : .008), o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime((f0 + f1) / 2 * 1.03, t + d * .5); o.frequency.linearRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(.0001, t); if (nasal) g.gain.linearRampToValueAtTime(v * .35, t + .012); g.gain.linearRampToValueAtTime(v, ini + .016); if (con === 'r') for (let i = 1; i < 3; i++) { g.gain.linearRampToValueAtTime(v * .25, ini + i * .024); g.gain.linearRampToValueAtTime(v, ini + i * .024 + .012); } g.gain.setValueAtTime(v * .85, t + Math.max(d * .72, ini - t + .066)); g.gain.linearRampToValueAtTime(.0001, t + Math.max(d, ini - t + .09));
    const abre = 'pbm'.includes(con) && con ? .72 : 'kg'.includes(con) && con ? 1.18 : 1.08; for (let i = 0; i < 3; i++) { const q = c.createBiquadFilter(), n = c.createGain(), x = i < 2 ? A[i] * k : 2750 * k, y = i < 2 ? B[i] * k : 2850 * k; q.type = 'bandpass'; q.Q.value = [5, 9, 11][i]; q.frequency.setValueAtTime(i ? x * abre : nasal ? 260 : x * .7, t); q.frequency.linearRampToValueAtTime(x, ini + .03); q.frequency.linearRampToValueAtTime(y, t + d); n.gain.value = [1.15, .8, .35][i]; o.connect(q); q.connect(n); n.connect(g); }
    g.connect(sai); o.start(t); o.stop(t + d + .1); if (chia) this.ruido(t, .06, con === 'v' ? .05 : .12, con === 'z' ? 5600 : con === 'ch' ? 3200 : 1500, 'bandpass', sai, 0, 1.6); else if (bate) this.ruido(t, .022, 'ptk'.includes(con) ? .3 : .14, { p: 700, b: 500, t: 3800, d: 2800, k: 1900, g: 1400 }[con], 'bandpass', sai, 0, 1.2);
  }
  calarPapo() { const g = this.papoG; this.papoG = null; if (g && this.ctx) { g.gain.setTargetAtTime(0, this.ctx.currentTime, .015); setTimeout(() => g.disconnect(), 150); } }
  /* freguês resmungando dentro do carro: curtinho, baixo e sem atropelar quem está falando */
  fregues(bravo, longe = 0) { const t = performance.now(); if (t - (this.tF || 0) < 650) return; this.tF = t; this.papo(['olá meu bem', 'ah oi oi', 'eba valeu', 'opa aqui'][Math.random() * 4 | 0] + (bravo ? '!' : Math.random() < .4 ? '?' : '.'), Math.random() < .5 ? 115 + Math.random() * 45 : 205 + Math.random() * 60, { v: .42 * (1 - longe * .5), max: .75, bravo, solto: 1 }); }
  fala(t, f) { const V = [[800, 1250], [480, 1900], [470, 880], [340, 760]]; this.vogal(V[Math.random() * 4 | 0], f * (.9 + Math.random() * .25), t, .075, .7); }
  voz(id, quem, vol = 1) { const u = VOZES[id + '_' + quem] || VOZES[id]; if (!u || !this.ligado) return false; try { this.calarVoz(); this.a = new Audio(u); this.a.volume = Math.min(1, (this.vV ?? 1) * vol); this.a.play().catch(() => {}); return true; } catch (e) { return false; } }
  gritar(item, quem, longe) { if (this.voz('grito_' + item, quem, longe ? .45 : 1)) return; const f = this.fx; if (!f || !this.ctx) return; const g = this.ctx.createGain(); g.gain.value = (this.vV ?? 1) * .8; g.connect(this.mestre); this.fx = g; this.efeito('grito', { txt: ITENS[item].grito, g: ELENCO_JOGO[quem].g, longe }); this.fx = f; }
  /* reações só existem gravadas: tombo, venda, golpe, vitoria, derrota */
  reage(tipo, quem) { const t = Date.now(); if (t - (this.tR || 0) < 2500) return; if (this.voz(tipo, quem)) this.tR = t; }
  calarVoz() { if (this.a) { this.a.pause(); this.a = null; } }
}
