/* OLHA A ÁGUA! · trailer: as tomadas, na ordem, cortadas no compasso da música do duelo (130 batidas por minuto, 60 quadros por segundo).
   Cada tomada: n nome · b duração em batidas · prep arruma a rua · cada (k de 0 a 1, s segundos, q quadro) mexe na cena e na câmera
   leg legendas [batida em que entra, batida em que sai, jeito, português, inglês] · sons [batida, efeito, opções] */
(() => {
var EV = document.createElement('div'); EV.id = 'tr'; document.documentElement.append(EV);
{ const s = document.createElement('style'); s.textContent = `
.filme #hud,.filme #medalha,.filme #faixa,.filme #dica,.filme #canto,.filme #carga,.filme section,.filme #sinal,.filme #golpe{display:none!important}
.bal{width:88px!important;height:88px!important;margin:-94px 0 0 -44px!important}.bal img{width:66px!important;height:66px!important}.bal .rv,.bal .x,.bal .cad{display:none!important}
.pop span{font-size:52px!important}.pop.dele,.pop.mal,.filme .mt{display:none!important}.sembal #baloes{visibility:hidden}.sembal .bal{visibility:hidden}
#tr{position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;font-family:Knewave,Impact,sans-serif;line-height:1}
#tr div{position:absolute;white-space:nowrap}
#tr .cx{left:84px;padding:.1em .42em .2em;transform-origin:0 100%}
#tr .vm{background:#e4002b;color:#fff}#tr .am{background:#ffd505;color:#e4002b}#tr .az{background:#0b4da2;color:#fff}
#tr .cx.g{font-size:92px;bottom:96px}#tr .cx.p{font-size:60px;bottom:238px}#tr .cx.b{font-size:78px;bottom:84px}#tr .cx.a{font-size:78px;bottom:206px}
#tr .berro,#tr .letra{color:#e4002b;-webkit-text-stroke:.15em #fff;paint-order:stroke fill;filter:drop-shadow(.045em .055em 0 #0b4da2)}
#tr .berro{left:0;right:0;text-align:center;font-size:260px;top:120px}#tr .letra{font-size:264px}
#tr .estudio{font:800 30px "Barlow Condensed";color:#fff;text-shadow:0 2px 8px #0009;left:96px;bottom:40px}
#tr .luz{inset:0;background:#fff}`; document.head.append(s); }
var mola = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + Math.pow(2, -9 * t) * Math.sin((t * 9 - .75) * 2.094) * -1 * -1, liso = k => k * k * (3 - 2 * k), entre = (a, b, k) => a + (b - a) * k;
var cam = (p, o, fov) => { J.Cena.foco = 'video'; J.Cena.camV = { pos: p, olha: o, fov, corta: true }; };
var abre2 = (i, x = {}, seg = 1) => { document.body.classList.remove('sembal', 'filme'); camp(i, x); J.abrirFase(i); pula(); clica('#bSug'); clica('#bBora'); roda(5); enche(); ate('vermelho'); roda(Math.round(seg * 60)); JG.rua.motos.length = 0; JG.rua.motosN = 0; JG.rua.dur = 60; cer = null; document.body.classList.add('filme'); };
var acha = f => DIAS.findIndex(f), solta1 = v => { v.est = 'parado'; v.acao = null; v.rota = []; v.t = 0; v.imune = 0; v.livreT = 0; v.manual = true; };
var poe = (v, x, z) => { solta1(v); v.x = x; v.z = z; const g = J.Cena.pess[v.i]; g.position.x = x; g.position.z = z; };
var espera = v => { v.est = 'parado'; v.stick.x = v.stick.z = 0; v.acao = null; v.rota = []; };
var FORA = []; var turma = (quem, vis) => quem.map((q, i) => { const g = Modelos.pessoa(q, { visual: vis[i % vis.length] }); J.Cena.cena.add(g); FORA.push(g); g.userData.carga?.(['agua', 'bala', 'oculos', 'picole', 'flor', 'agua']); return g; });
var NIVEL = [{ roupa: 2, pes: 2, cabeca: 1, caixa: 2 }, { roupa: 3, pes: 3, cabeca: 1, caixa: 2 }], TODOS = ['dinho', 'keila', 'nanda', 'bira', 'cleide', 'zeca', 'julia', 'leo'];
var especialDe = (i, eu, antes = .33) => { abre2(i, { eu, equip: { pes: 2, roupa: 2, caixa: 2, cabeca: 1, grito: 1 } }, 2); const [a, o] = JG.rua.v; JG.cerebros = []; poe(a, -1.75, -5); poe(o, 1.75, -5.5); limpa(-6.2); a.esp = 1; a.dir = 1.2; o.dir = -1.2; o.figa = 0; o.j.hab = {}; JG.rua.especial(a); let g = 0; while (a.espT > antes && g++ < 200) { segura2(a, -1.75, -5); segura2(o, 1.75, -5.5); roda(1); } };
var limpa = (z, f) => { const C = JG.rua.carros; for (let i = 0; i < 3; i++) if (f === undefined || i === f) for (let k = C[i].length - 1; k >= 0; k--) if (!C[i][k].fixo && C[i][k].z > z) C[i].splice(k, 1); };
var segura2 = (v, x, z) => { if (v.est === 'tonto') return; espera(v); v.x = x; v.z = z; v.imune = 0; v.figa = 0; };
var especialC = lado => (k, s) => { const [a, o] = JG.rua.v; segura2(a, -1.75, -5); segura2(o, 1.75, -5.5); const e = liso(k); cam([entre(lado * 3.6, lado * 2.2, e), entre(4.6, 3.7, e), entre(3.2, 1.9, e)], [entre(.2, .9, e), 1.1, -5.4], 46); };

var TOMADAS = [
  { n: 'corre', b: 8, prep() { abre2(1, {}, 3); const r = JG.rua, v = r.eu; if (r.v[1]) poe(r.v[1], 7.4, 3); poe(v, 1.8, -20.5); document.body.classList.add('sembal'); v.imune = 9; v.vel0 = v.j.vel; r.novaMoto(); const m = r.motos[0]; m.c = 2; m.x = CORR[2] - .1; m.z = -26; m.v = 5; r.novaMoto(); const n = r.motos[1]; n.c = 1; n.x = CORR[1]; n.z = -27; roda(4); },
    cada(k, s) { const r = JG.rua, v = r.eu; v.manual = true; if (v.est === 'atende') solta1(v); r.guiar(v, 0, 1); v.imune = 9; const m = r.motos[0]; if (m) { m.x = CORR[2] - .1; m.v = Math.min(m.v, 6.2 + k); if (m.z > v.z - 2.4) m.z = v.z - 2.4; } const g = J.Cena.pess[0].position; cam([1.8 + Math.sin(s * 9) * .05, 1.5 + Math.sin(s * 17) * .035, g.z + entre(4.6, 3.5, liso(k))], [1.75, 1.25, g.z - 2], 54); },
    leg: [[4, 8, 'vm g', 'O sinal fechou!', 'Red light!']], sons: [[0, 'ronco'], [.1, 'bibi', { longo: 1 }], [2, 'bibi', { longo: 1 }], [3, 'buzina', { d: .4 }], [4, 'vermelho'], [5, 'bibi', { longo: 1 }], [6.5, 'ronco'], [7, 'buzina', { d: .5 }]] },
  { n: 'vende', b: 8, prep() { abre2(4, { equip: { pes: 2, roupa: 2, caixa: 2, cabeca: 2, grito: 2 } }, .2); corre(420, .97); },
    cada(k, s) { cer?.passo(1 / 60); const g = J.Cena.pess[0].position; this.c = this.c && s ? [entre(this.c[0], g.x, .06), entre(this.c[1], g.z, .06)] : [g.x, g.z]; const [x, z] = this.c; cam([x * .5 + entre(3.4, 1.6, k), 6.4, z + 8.6], [x * .8, .6, z - 1.5], 44); },
    leg: [[0, 8, 'vm b', 'Venda antes de abrir', 'Sell before it turns green']], sons: [[0, 'grito', { txt: 'olha a água' }], [1, 'venda', { seq: 1 }], [2, 'venda', { seq: 2 }], [3, 'venda', { seq: 3 }], [4, 'venda', { seq: 4 }], [5, 'venda', { seq: 5 }], [6, 'venda', { seq: 6 }], [6.5, 'venda', { seq: 7 }], [7, 'moeda'], [7.5, 'moeda']] },
  { n: 'sinal', b: 4, prep() { abre2(1, {}, 4); JG.rua.dur = JG.rua.ft + 3 * 60 / 130; },
    cada(k) { cam([entre(3.2, 4.2, k), 4.2, entre(8.6, 6.4, liso(k))], [5.7, 4.5, -.9], 38); },
    leg: [[0, 3, 'am b', 'Vai abrir…', 'Here it goes…'], [3, 4, 'berro', 'CORRE!', 'RUN!']], sons: [[0, 'tique'], [.5, 'tique'], [1, 'tique'], [1.5, 'tique'], [2, 'tique'], [2.5, 'tique'], [3, 'verde'], [3, 'buzinaAr']] },
  { n: 'abriu', b: 4, prep() { abre2(1, {}, 4); const r = JG.rua, v = r.eu; if (r.v[1]) poe(r.v[1], 7.4, 3); poe(v, -4.6, 1.6); r.dur = r.ft + .01; roda(44); },
    cada(k, s) { const r = JG.rua, v = r.eu; v.manual = true; v.imune = 9; v.buz = 9; if (v.est === 'tonto') solta1(v); r.guiar(v, v.x < 6.4 ? 1 : 0, .12); for (const f of r.carros) for (const c of f) if (!c.fixo && c.leva <= r.liberada) c.v = Math.max(c.v, Math.min(9, s * 7 + 1.5)); const g = J.Cena.pess[0].position; cam([entre(8.2, 7.4, k), 1.7, 9.4], [entre(-1.2, 3.6, k), 1.3, 0], 46); },
    leg: [[0, 4, 'berro', 'CORRE!', 'RUN!']], sons: [[0, 'ronco'], [0, 'buzina', { d: .7 }], [.7, 'bibi', { longo: 1 }], [1.5, 'buzina', { d: .5 }], [2.2, 'buzinaAr'], [3, 'buzina', { d: .8 }]] },
  { n: 'heroi', b: 4, prep() { abre2(5, { equip: { pes: 0, roupa: 0, caixa: 0, cabeca: 0, grito: 0 } }, 6); document.body.classList.add('sembal'); JG.cerebros = []; const [a, o] = JG.rua.v; poe(a, -1.5, 1.9); poe(o, 3.3, 1.7); a.dir = .5; o.dir = -.7; roda(20); },
    cada(k) { const [a, o] = JG.rua.v; espera(a); espera(o); a.x = -1.5; a.z = 1.9; o.x = 7.6; o.z = 2; a.dir = .35; cam([entre(-.4, -.7, k), 1.35, entre(6.6, 5.6, k)], [-1.5, 1.2, 1.9], 34); },
    leg: [[0, 4, 'vm b', 'Ele só queria vender água…', 'He just wanted to sell water…']], sons: [[0, 'golpe']] },
  { n: 'dono', b: 4, prep() { abre2(5, { equip: { pes: 0, roupa: 0, caixa: 0, cabeca: 0, grito: 0 } }, 6); document.body.classList.add('sembal'); JG.cerebros = []; const [a, o] = JG.rua.v; poe(a, -1.5, 3.4); poe(o, .9, 1.2); J.Cena.vestir(1, { roupa: 2, pes: 2, cabeca: 1, caixa: 2, grito: 1 }); roda(20); this.G = turma(['nanda', 'bira', 'cleide'], [NIVEL[0]]); },
    cada(k, s, q, dt) { const [a, o] = JG.rua.v; espera(a); espera(o); a.x = -1.9; a.z = 4.1; o.x = .9; o.z = 1.3; a.dir = 2.6; o.dir = -.45; J.Cena.gritaT[1] = s > .9 ? 1 : 0; this.G.forEach((g, i) => { g.visible = true; g.position.set([-1.3, 2.7, 4.2][i], 0, [-.2, -.1, .9][i]); g.rotation.y = [-.1, -.3, -.5][i]; g.userData.rosto?.('bravo'); g.userData.anima(s + i, dt, { vel: 0, acao: 'parado' }); }); J.Cena.pess[1].userData.rosto?.('bravo'); cam([entre(-2.6, -2.2, k), entre(1.15, 1.0, k), entre(8.2, 7.2, k)], [.5, 1.35, 1.2], 38); },
    leg: [[0, 4, 'am b', '…mas todo farol tem dono.', '…but every corner has a boss.']], sons: [[0, 'golpe'], [2, 'esp_chinelo']] },
  { n: 'orla', b: 4, prep() { abre2(7, {}, 4); const r = JG.rua; JG.cerebros = []; poe(r.v[0], -5.4, -7); if (r.v[1]) poe(r.v[1], 5.4, -7); r.mar.est = 'calmo'; r.mar.t = .01; roda(42); },
    cada(k, s) { const r = JG.rua; r.v.forEach((v, i) => { v.manual = true; v.imune = v.caido ? v.imune : 0; v.figa = 0; r.guiar(v, 0, 1); if (!v.caido) v.x = i ? 5.4 : -5.4; }); cam([entre(-.6, .2, k), entre(5.4, 4.6, k), entre(6.4, 4.6, k)], [0, .4, -7], 62); },
    leg: [[0, 4, 'am p', 'Orla', 'The Beachfront'], [0, 4, 'vm g', 'Olha a onda!', 'Watch the wave!']], sons: [[0, 'onda'], [0, 'sininho'], [1.2, 'sininho']] },
  { n: 'centro', b: 4, prep() { abre2(FASE_DE(2, 1), {}, 4); const r = JG.rua; JG.cerebros = []; poe(r.v[0], 1.8, -9); if (r.v[1]) poe(r.v[1], -1.8, -9.6); limpa(-13, 1); r.peri = { ...r.peri, est: 'vai', par: 1, z: -14.5, t: 0, n: 1 }; roda(2); },
    cada(k, s) { const r = JG.rua; r.v.forEach((v, i) => { v.manual = true; v.figa = 0; if (!v.caido) v.imune = s < 1.05 ? 9 : 0; r.guiar(v, 0, 1); if (!v.caido) v.x = i ? -1.8 : 1.8; }); const z = Math.max(...J.Cena.pess.filter(Boolean).map(g => g.position.z)); cam([.2, 2.3, z + entre(5.4, 4.4, k)], [0, .9, z - 3], 58); },
    leg: [[0, 4, 'am p', 'Centro', 'Downtown'], [0, 4, 'vm g', 'Olha o rapa!', 'Dodge the inspectors!']], sons: [[0, 'rapa'], [2, 'apito']] },
  { n: 'feira', b: 4, prep() { abre2(FASE_DE(3, 1), {}, 4); const r = JG.rua; JG.cerebros = []; poe(r.v[0], 1.8, -5.5); if (r.v[1]) poe(r.v[1], -1.8, -5.5); r.peri.est = 'calmo'; r.peri.t = .01; roda(3); r.peri.al = [[1.8, -5.5], [-1.8, -5.5], [1.8, -9], [-1.8, -9], [5.4, -7], [-5.4, -7]]; roda(26); r.peri.t = .92; },
    cada(k, s) { const r = JG.rua; r.v.forEach((v, i) => { if (v.caido || v.est === 'tonto') return; espera(v); v.imune = 0; v.figa = 0; v.x = i ? -1.8 : 1.8; v.z = -5.5; v.dir = 0; }); cam([entre(1.2, .3, k), entre(4.4, 3.8, k), entre(2.4, 1.2, k)], [0, .9, -6.5], 58); },
    leg: [[0, 4, 'am p', 'Feira livre', 'Street Market'], [0, 4, 'vm g', 'Olha o tomate!', 'Watch the tomatoes!']], sons: [[0, 'tomate'], [2, 'splat']] },
  { n: 'estadio', b: 4, prep() { abre2(acha(d => d.m === 5 && d.evento === 'jogo') < 0 ? FASE_DE(5, 1) : acha(d => d.m === 5 && d.evento === 'jogo'), {}, 4); const r = JG.rua; JG.cerebros = []; poe(r.v[0], 1.8, -6); if (r.v[1]) poe(r.v[1], -1.8, -11); r.turma = [{ id: 9001, c: 2, lado: 1, vem: true, s: 35.5, n: 8, semente: 5 }]; r.turmaN = 0; r.golT = 1e9; roda(3); },
    cada(k, s, q) { const r = JG.rua, v = r.v[0]; r.guiar(v, 0, .2); if (q === 28) r.gol(); if (q % 9 === 4) J.Cena.chuva((Math.random() - .5) * 12, 6, -Math.random() * 18, 12, 1.3); cam([entre(.2, 1, k), entre(2.4, 3.2, k), entre(8.4, 9, k)], [1.2, 2.6, -8], 54); },
    leg: [[0, 4, 'am p', 'Estádio', 'The Stadium'], [0, 4, 'vm g', 'Olha a torcida!', 'Watch the fans!']], sons: [[0, 'corneta'], [1, 'gol']] },
  { n: 'pedagio', b: 2, prep() { abre2(FASE_DE(4, 2), {}, 6); JG.cerebros = []; poe(JG.rua.v[0], 1.8, -2); JG.rua.canc.forEach(c => { c.t = 9; c.ab = false; }); },
    cada(k, s) { corre2(); if (s > .12) JG.rua.canc[1].ab = true; cam([entre(4.6, 3.6, k), entre(2.2, 2.6, k), entre(11.4, 10.4, k)], [.2, 1.7, -2], 50); },
    leg: [[0, 2, 'am p', 'Pedágio', 'Toll Plaza'], [0, 2, 'vm g', 'Olha a cancela!', 'Watch the gate!']], sons: [[0, 'cancelaPed'], [.4, 'buzina', { d: .5 }], [1, 'buzinaAr']] },
  { n: 'ladeira', b: 2, prep() { abre2(FASE_DE(6, 2), {}, 6); JG.cerebros = []; const r = JG.rua; r.motos.length = 0; for (let i = 0; i < 4; i++) { r.novaMoto(); const m = r.motos[i]; m.c = 2; m.x = CORR[2] + (i % 2 ? .3 : -.3); m.z = -4.5 - i * 2.6; m.v = 9; } poe(r.v[0], 5.4, -4); },
    cada(k, s) { for (const m of JG.rua.motos) { m.v = 9; m.z += s > .01 ? .06 : 0; } cam([entre(.6, 1.2, k), 1.3, entre(7, 6, k)], [1.6, 1.9, -12], 56); },
    leg: [[0, 2, 'am p', 'Ladeira', 'The Hill'], [0, 2, 'vm g', 'Olha a moto!', 'Watch the bikes!']], sons: [[0, 'ronco'], [0, 'bibi', { longo: 1 }], [1, 'bibi', { longo: 1 }]] },
  { n: 'gelo', b: 3, prep() { especialDe(acha(d => d.m === 0 && d.duelo), 'dinho'); }, cada: especialC(1), leg: [[0, 3, 'az a', '8 personagens', '8 characters'], [0, 3, 'am b', 'Água gelada!', 'Ice Water!']], sons: [] },
  { n: 'raio', b: 3, prep() { especialDe(acha(d => d.m === 5 && d.duelo), 'keila'); }, cada: especialC(-1), leg: [[0, 3, 'az a', '8 personagens', '8 characters'], [0, 3, 'am b', 'Mão elétrica!', 'Electric Hands!']], sons: [] },
  { n: 'chinelo', b: 3, prep() { especialDe(acha(d => d.m === 1 && d.duelo), 'cleide'); }, cada: especialC(1), leg: [[0, 3, 'az a', '8 especiais', '8 super moves'], [0, 3, 'am b', 'Chinelada!', 'Flip-flop Smash!']], sons: [] },
  { n: 'som', b: 3, prep() { especialDe(acha(d => d.m === 6 && d.duelo), 'zeca'); }, cada: especialC(-1), leg: [[0, 3, 'az a', '8 especiais', '8 super moves'], [0, 3, 'am b', 'Som na caixa!', 'Drop the Beat!']], sons: [] },
  { n: 'todos', b: 8, prep() { abre2(acha(d => d.m === 2 && d.duelo), { equip: { roupa: 3, pes: 1, cabeca: 2, caixa: 2 } }, 7); document.body.classList.add('sembal'); JG.cerebros = []; JG.rua.v.forEach(v => { v.x = v.i ? -40 : 40; }); this.G = turma(['leo', 'cleide', 'bira', 'dinho', 'keila', 'nanda', 'zeca', 'julia'], [{ roupa: 3, pes: 1, cabeca: 1, caixa: 1 }]); J.Cena.hora = J.Cena.horaAlvo = .74; },
    cada(k, s, q, dt) { const r = JG.rua; r.v.forEach(v => { espera(v); v.x = 60; v.z = 40; }); J.Cena.pess.forEach(g => { if (g) g.position.x = 60; }); this.G.forEach((g, i) => { const a = i - 3.5; g.visible = true; g.position.set(a * 1.42, 0, entre(-1.2, 2.9, Math.min(1, k * 1.15)) - Math.abs(a) * .42 + 1.2); g.rotation.y = 0; g.userData.rosto?.('bravo'); g.userData.anima(s + i * .13, dt, { vel: k < .87 ? .75 : 0, acao: k < .87 ? 'corre' : 'grita' }); }); cam([entre(-1.6, 0, k), entre(1.0, 1.35, k), entre(10.4, 11.6, k)], [0, entre(1.6, 1.35, k), 0], 46); },
    leg: [[0, 3.9, 'vm a', '7 mundos', '7 worlds'], [1, 3.9, 'am b', '45 fases', '45 stages'], [4, 8, 'vm a', '8 vendedores', '8 vendors'], [5, 8, 'am b', 'Um só rei do farol', 'Only one king of the lights']], sons: [[0, 'golpe'], [4, 'golpe'], [6, 'espAviso']] },
  { n: 'titulo', b: 0, seg: 9.5, prep() { abre2(1, {}, 7); J.Cena.hora = J.Cena.horaAlvo = .76; const c = J.Cena.cen; this.F = c.fogos(c.L); J.Cena.cena.add(this.F); FORA.push(this.F); document.body.classList.add('sembal'); JG.cerebros = []; this.G = turma(TODOS, NIVEL); },
    cada(k, s, q, dt) { const r = JG.rua; r.v.forEach(v => { espera(v); v.x = 60; v.z = 40; }); J.Cena.pess.forEach(g => { if (g) g.position.x = 60; }); this.G.forEach((g, i) => { g.visible = true; const f = i % 4, l = i > 3; g.position.set(2.0 + f * 1.45 + (l ? .7 : 0), 0, l ? 1.2 : 2.9); g.rotation.y = -.12; g.userData.rosto?.('feliz'); g.userData.anima(s + i * .21, dt, { vel: 0, acao: (Math.floor(s * 1.2 + i * .7) % 4) ? 'festa' : 'grita' }); }); if (q % 8 === 0) J.Cena.chuva((Math.random() - .5) * 14, 7, 2 - Math.random() * 8, 7, 1.1); cam([entre(1.2, .4, liso(k)), 3.0, entre(12.6, 13.6, liso(k))], [.2, 2.9, -6], 46); },
    leg: [], titulo: 1, sons: [[0, 'esp_gelo'], [.2, 'grito', { txt: 'olha a água' }], [1.4, 'ganhou'], [3.5, 'estrela']] },
];
var corre2 = () => { const v = JG.rua.v[0]; v.manual = true; v.imune = 9; JG.rua.guiar(v, 0, -.7); };
var BPM = 130, INICIO = (() => { let b = 0; return TOMADAS.map(t => { const f = Math.round(b * 60 / BPM * 60); b += t.b; return f; }); })();
var quantos = i => TOMADAS[i].seg ? Math.round(TOMADAS[i].seg * 60) : (INICIO[i + 1] - INICIO[i]);

/* relógio de mentira: o que o jogo marca com setTimeout ou com animação de CSS anda junto com o quadro, e não com o tempo da gravação */
var REL = 1e5, filaT = [], idT = 1e6; { window.setTimeout = (f, ms = 0, ...a) => { filaT.push({ id: ++idT, t: REL + ms, f, a }); return idT; }; const c = window.clearTimeout; window.clearTimeout = id => { filaT = filaT.filter(x => x.id !== id); c.call(window, id); }; performance.now = () => REL; }
var tique = () => { REL += 1000 / 60; const l = filaT.filter(x => x.t <= REL); filaT = filaT.filter(x => x.t > REL); l.forEach(x => x.f(...x.a)); for (const a of document.getAnimations()) { if (a.playState !== 'paused') { a.pause(); a._t = 0; } a._t += 1000 / 60; a.currentTime = a._t; } };
var SONS = [], TQ = 0, GRAVA = 0; for (const m of ['efeito', 'gritar', 'fregues']) som[m] = (...a) => { if (GRAVA) SONS.push([TQ, m, a.map(x => x && typeof x === 'object' ? Object.fromEntries(['seq', 'f', 'd', 'longo', 'longe', 'v', 'txt', 'g'].filter(k => typeof x[k] !== 'object' && x[k] !== undefined).map(k => [k, x[k]])) : x)]); };

function legendas(T, s) {
  const b = s * BPM / 60; let h = ''; const en = LING === 'en';
  if (T.n !== 'corre' && s < .085) h += `<div class="luz" style="opacity:${T.titulo ? 1 - s * 8 : .5 - s * 6}"></div>`;
  for (const [a, z, cl, pt, ing] of T.leg) if (b >= a && b < z) { const t = (b - a) * 60 / BPM, e = Math.min(1, t / .16), g = cl === 'berro', sc = entre(g ? 1.9 : 1.35, 1, 1 - Math.pow(1 - e, 3)) * (1 + (g ? Math.sin(s * 40) * .012 : 0)), sg = continua(T, cl, pt) && a === 0; h += `<div class="${g ? 'berro' : 'cx ' + cl}" style="transform:rotate(-2.4deg) scale(${sg ? 1 : sc});opacity:${sg ? 1 : e}">${en ? ing : pt}</div>`; }
  if (T.titulo) {
    let n = 0; [['Olha a', 88, 74], ['Água!', 104, 350]].forEach(([l, x, y]) => { medida(l).forEach(([c, dx]) => { const t = Math.max(0, Math.min(1, (s - .04 - n++ * .045) / .34)); if (t <= 0) return; const q = t >= 1 ? 1 : 1 + Math.exp(-6 * t) * Math.cos(t * 11) * (t < 1 ? 1 : 0) * 1.6, onda = Math.sin(s * 3 - n * .45) * 5 * Math.min(1, s / 2); h += `<div class="letra" style="left:${x + dx}px;top:${y - dx * .06 + onda + (1 - Math.min(1, t * 3)) * -260}px;transform:rotate(-4deg) scale(${q})">${c}</div>`; }); });
    const cx = (t0, cl, tx, st) => { const t = (s - t0) / .2; if (t > 0) h += `<div class="cx ${cl}" style="${st};transform:rotate(-2.4deg) scale(${entre(1.5, 1, 1 - Math.pow(1 - Math.min(1, t), 3))});opacity:${Math.min(1, t)}">${tx}</div>`; };
    if (en) cx(1.7, 'az', 'Traffic Light Hustle', 'font-size:58px;bottom:326px;left:100px'); cx(2.4, 'am', en ? 'Coming soon to Steam' : 'Em breve na Steam', 'font-size:92px;bottom:' + (en ? 168 : 196) + 'px;left:96px'); if (s > 3) h += `<div class="estudio" style="opacity:${Math.min(1, (s - 3) * 3)};bottom:${en ? 96 : 122}px">GameDev.M Game Development Studio</div>`;
    const f = T.seg - s; if (f < .5) h += `<div style="inset:0;background:#000;opacity:${1 - f / .5}"></div>`;
  }
  EV.innerHTML = h;
}
var continua = (T, cl, pt) => { const i = TOMADAS.indexOf(T), a = TOMADAS[i - 1]; return !!a && a.leg.some(l => l[2] === cl && l[3] === pt); };
var medC = {}, medida = l => { if (medC[l]) return medC[l]; const c = document.createElement('canvas').getContext('2d'); c.font = '264px Knewave'; return medC[l] = [...l].map((x, i) => [x, c.measureText(l.slice(0, i)).width]); };
var ATUAL = null; function prepara(i) { GRAVA = 0; FORA.forEach(g => g.removeFromParent()); FORA = []; const T = ATUAL = TOMADAS[i]; T.prep(); const l = filaT; filaT = []; REL += 9e3; l.forEach(x => { try { x.f(...x.a); } catch (e) {} }); document.querySelectorAll('.pop').forEach(e => e.remove()); return quantos(i); }
function filma(q, mostra) { const T = ATUAL, i = TOMADAS.indexOf(T), N = quantos(i), s = q / 60; GRAVA = 1; TQ = (INICIO[i] + q) / 60; tique(); T.cada(q / N, s, q, 1 / 60); J.atualizar(1 / 60); GRAVA = 0; if (T.b === 3 || T.n === 'vende') J.Cena.sema.visible = false; if (mostra) { legendas(T, s); J.Cena.desenhar(); } }
Object.assign(window, { TOMADAS, INICIO, prepara, filma, pegaSons: () => { const a = SONS; SONS = []; return a; } });
})();
