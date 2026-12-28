// todos contra todos, começo, meio e fim do jogo: cada personagem deve vencer entre 40% e 60%. node testes/duelo.js [jogos por par] [etapa 0|1|2] [nivel]
const R = require('./robo.js'); const N = +(process.argv[2] || 6), E = process.argv[3] ? [+process.argv[3]] : [0, 1, 2], nv = +(process.argv[4] || .7), Q = Object.keys(ELENCO_JOGO);
const ETAPAS = [['começo', 170, [0, 1]], ['meio', 2700, [2, 3, 5]], ['fim', 9000, [6, 1, 7]]];
for (const e of E) { const [nome, verba, ms] = ETAPAS[e], w = {}, t = {}; let s = 1;
  // mesma roupa para todos, para medir só o dom
  const roupa = vestirChefe('dinho', verba); for (let a = 0; a < Q.length; a++) for (let b = a + 1; b < Q.length; b++) for (let k = 0; k < N; k++) { const [x, y] = k % 2 ? [Q[a], Q[b]] : [Q[b], Q[a]], m = ms[k % ms.length], d = DIAS[m === 7 ? 42 : FASE_DE(m, 1 + (s % 5))], js = [x, y].map(q => montarJogador({ quem: q, equip: roupa.equip, hab: roupa.hab, tem: {} })); js.forEach(j => R.estoqueRival(j, d)); const r = R.jogarDia(d, js, ++s * 17, [nv, nv]), A = r.v[0].tot.fat, B = r.v[1].tot.fat; for (const q of [x, y]) t[q] = (t[q] || 0) + 1; w[A >= B ? x : y] = (w[A >= B ? x : y] || 0) + 1; }
  console.log(nome.padEnd(8), Q.map(q => q + ' ' + Math.round(100 * (w[q] || 0) / t[q]) + '%').join('  ')); }
