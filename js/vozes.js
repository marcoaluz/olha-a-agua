'use strict';
/* OLHA A ÁGUA! · vozes.js — a voz de cada um, montada na hora, sem gravação nenhuma.
   Ninguém fala palavra de verdade: cada palavra do texto vira sempre a mesma palavra inventada, com as mesmas sílabas e a
   mesma sílaba forte, então parece uma língua. O som sai de uma garganta de mentira: cordas vocais, sopro, rouquidão e a
   boca indo de uma vogal à outra sem emenda. Devolve só as amostras; quem toca é som.js. Teste: node testes/vozes.js */
const Voz = (() => {
  const AGUDO = 1.7, SR = 24000, Q = 120, DT = Q / SR, PI = Math.PI, lim = (v, a, b) => Math.max(a, Math.min(b, v)); // Q amostras por quadro (5 ms)
  /* f = altura (Hz) · k = tamanho da garganta (maior que 1: mais fina) · brilho = até onde a voz é clara (Hz) · sopro, rouco, nasal, falha = 0 a 1
     canta = tamanho da melodia (semitons) · ritmo = duração das sílabas · forte = quanto a sílaba forte estica · vib = vibrato nas longas · treme = voz de idade
     sorri = boca aberta num sorriso · sobe = termina a frase para cima · pausa = respiro nas vírgulas · caixa = fala por um alto-falante velho · silaba = a preferida nas reações
     pregao = [notas de entrada], [nota longa: de, para], nota final, duração da longa, duração da final */
  /* por escolha do dono, todo mundo fala fino, rápido e cantado, como bichinho de desenho; os graves do grupo são Semá, Bira, Gilmar e Zeca */
  const PERFIL = {
    sema:   { f: 205,  k: 1.2,   brilho: 3600, sopro: .1,  rouco: 0.22,  nasal: 0,   falha: .02,  canta: 6,   ritmo: 0.98, forte: 1.25, vib: .15, treme: 0.1, sorri: 1,    pausa: 1.3, caixa: 1, silaba: 'b' },
    gilmar: { f: 250, k: 1.24,  brilho: 3600, sopro: .05, rouco: 0.1, nasal: .5,  falha: .012, canta: 4.2, ritmo: 0.8,  forte: 1,    vib: 0,   treme: 0,  sorri: .97,  pausa: .8,  silaba: 'g' },
    dinho:  { f: 305, k: 1.34,    brilho: 4600, sopro: .08, rouco: .03, nasal: 0,   falha: .008, canta: 8,   ritmo: 0.74,  forte: 1.1,  vib: .15, treme: 0,  sorri: 1.07, pausa: 1,   silaba: 'b', pregao: [[0, 0, 2], [7, 7], 3, .42, .3] , sobe: 1},
    keila:  { f: 375, k: 1.42, brilho: 5600, sopro: .03, rouco: .07, nasal: .1,  falha: .007, canta: 5.6, ritmo: 0.62,  forte: .92,  vib: 0,   treme: 0,  sorri: 1,    pausa: .7,  silaba: 'k', pregao: [[0, 0, 0], [5, 6], 5, .26, .16] },
    nanda:  { f: 410, k: 1.46, brilho: 5200, sopro: 0.1, rouco: 0,   nasal: 0,   falha: .008, canta: 8.5, ritmo: 0.64,  forte: 1.05, vib: .1,  treme: 0,  sorri: 1.06, sobe: 1, pausa: .7, silaba: 'v', pregao: [[0, 2, 0], [5, 9], 11, .3, .2] },
    bira:   { f: 236, k: 1.22,  brilho: 2600, sopro: 0.16, rouco: .1,  nasal: 0,   falha: .016, canta: 7, ritmo: 1.06, forte: 1.35, vib: .3,  treme: 0.35, sorri: .98, pausa: 1.6, silaba: 'm', pregao: [[0, 2, 3], [5, 7], 0, .62, .46] },
    cleide: { f: 350, k: 1.36, brilho: 4800, sopro: .05, rouco: .1,  nasal: .2,  falha: .008, canta: 8, ritmo: 0.84, forte: 1.3,  vib: .55, treme: 0,  sorri: 1.02, pausa: 1,   silaba: 'n', pregao: [[0, 0, 0], [7, 8], 3, .58, .42] },
    zeca:   { f: 270, k: 1.27,  brilho: 5600, sopro: .02, rouco: .02, nasal: 0,   falha: .005, canta: 11, ritmo: 0.84, forte: 1.6,  vib: .3,  treme: 0,  sorri: 1.02, pausa: 1.2, silaba: 'l', pregao: [[0, 0, 5], [12, 7], -3, .54, .44] },
    julia:  { f: 390, k: 1.42, brilho: 3000, sopro: 0.2,  rouco: 0,   nasal: 0,   falha: .004, canta: 3.5,   ritmo: 0.86,  forte: .8,   vib: .12, treme: 0,  sorri: 1.03, regua: 1, pausa: 1.1, silaba: 'j', pregao: [[0, 2, 4], [7, 7], 5, .36, .28] },
    leo:    { f: 275, k: 1.28, brilho: 4800, sopro: .12, rouco: 0.32, nasal: 0,   falha: .02,  canta: 8, ritmo: 0.6,  forte: 1.15, vib: 0,   treme: 0,  sorri: 1.04, pausa: .8,  silaba: 't', pregao: [[0, 0, 0], [5, 5], 7, .3, .56] , sobe: 1},
  };
  /* fregueses: quem está dentro do carro */
  const FREGUES = [
    { f: 265, k: 1.25, sopro: .08, rouco: .08, canta: 6 }, { f: 365, k: 1.38, sopro: .1, canta: 7 }, { f: 230, k: 1.2, sopro: .18, rouco: .2, canta: 5, ritmo: .95, treme: .4 },
    { f: 335, k: 1.33, sopro: .2, rouco: .1, canta: 7, ritmo: .92, treme: .5 }, { f: 300, k: 1.29, canta: 7, ritmo: .66 }, { f: 440, k: 1.48, sopro: .12, canta: 8, ritmo: .66, sorri: 1.05 }, { f: 395, k: 1.42, sopro: .06, canta: 8, ritmo: .7, sobe: 1 },
  ].map(p => ({ brilho: 3300, sopro: .08, rouco: 0, nasal: .1, falha: .01, ritmo: .8, forte: 1.1, vib: .1, treme: 0, sorri: 1, pausa: 1, silaba: 'm', ...p }));
  /* humor: st = semitons a mais, c = melodia, r = ritmo, b = brilho, s = sopro, ro = rouquidão */
  const HUMOR = { normal: {}, feliz: { st: 1.6, c: 1.25, r: .95, b: 1.15, so: 1.04 }, bravo: { st: 1.4, c: 1.1, r: .88, b: 1.5, ro: .16, v: 1.12 }, cansado: { st: -2, c: .6, r: 1.2, b: .7, s: .2, so: .98 }, sono: { st: -2.6, c: .5, r: 1.36, b: .6, s: .26, so: .97 }, susto: { st: 5, c: 1.35, r: .84, b: 1.2, s: .1, f: .012 } };

  /* vogais: as três ressonâncias da boca. A = a fraco do fim, E = é, O = ó */
  const VOG = { a: [730, 1300, 2500], A: [560, 1360, 2480], E: [540, 1830, 2560], e: [385, 2030, 2640], i: [290, 2220, 2960], O: [545, 930, 2520], o: [405, 810, 2480], u: [315, 770, 2350] };
  /* consoantes: d = segundos, F = para onde a boca vai, voz = cordas vocais, sopro, chia = [força, altura, largura], bate = [força, altura] */
  const CON = {
    m: { d: .062, F: [250, 1000, 2200], voz: .42, nas: 1 }, n: { d: .055, F: [250, 1550, 2550], voz: .42, nas: 1 }, N: { d: .066, F: [255, 2020, 2700], voz: .42, nas: 1 },
    l: { d: .052, F: [340, 1180, 2600], voz: .55 }, L: { d: .058, F: [300, 1950, 2650], voz: .5 }, r: { d: .026, F: [420, 1450, 2350], voz: .2 }, h: { d: .062, voz: .05, sopro: .5 },
    b: { d: .056, F: [210, 860, 2200], voz: .16, bate: [.2, 700] }, d: { d: .05, F: [210, 1720, 2620], voz: .16, bate: [.28, 3300] }, g: { d: .054, F: [220, 1850, 2250], voz: .15, bate: [.3, 1700] },
    p: { d: .07, F: [260, 860, 2200], voz: 0, bate: [.6, 850], sopro: .4 }, t: { d: .064, F: [260, 1720, 2620], voz: 0, bate: [.7, 3900], sopro: .4 }, k: { d: .07, F: [270, 1900, 2250], voz: 0, bate: [.75, 1850], sopro: .5 },
    v: { d: .056, F: [250, 1050, 2250], voz: .38, chia: [.035, 3600, 3000] }, z: { d: .06, F: [260, 1650, 2550], voz: .34, chia: [.3, 5900, 1500] }, j: { d: .062, F: [265, 1850, 2450], voz: .34, chia: [.36, 3100, 1000] },
    f: { d: .07, F: [280, 1050, 2250], voz: 0, chia: [.22, 4200, 3200] }, s: { d: .076, F: [280, 1650, 2550], voz: 0, chia: [.72, 6300, 1500] }, x: { d: .078, F: [280, 1850, 2450], voz: 0, chia: [.98, 3200, 1100] },
    c: { d: .084, F: [270, 1880, 2550], voz: 0, bate: [.5, 3600], chia: [.84, 3500, 1200], corta: .45 }, J: { d: .076, F: [250, 1880, 2550], voz: .22, bate: [.12, 3400], chia: [.36, 3300, 1200], corta: .45 },
  };
  const INICIO = 'mmbbddllvvppttkkggssnnjxfhcJ'.split('').concat(['', '']), MEIO = 'mmllrrrnndddbbvttkgszzjLNhcpp'.split('');
  const FORTES = ['a', 'a', 'a', 'E', 'e', 'O', 'o', 'i', 'u', 'ai', 'ei', 'oi', 'au', 'a~', 'o~', 'e~'], FRACAS = ['a', 'a', 'e', 'i', 'o', 'u', 'A'], FINAIS = ['A', 'A', 'u', 'u', 'i'];
  /* o sorteio não pode montar palavrão, nem emendando duas sílabas */
  const FEIO = /ku|bust|bo[sz]t|put|pik|pir[ou]k|mer[dJ]|por?h|fod|foJ|xot|xan|buset|kara[lL]|kase[tc]|rol[aAou]|via[dJ]|kag|bixa|mij|peni|peid|fak|xit|dik|kok|nig|neg|fag|kant|bix|sek[su]/i;

  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const sorteio = s => { let a = s >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const seca = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''), um = (l, r) => l[r() * l.length | 0];

  /* quantas sílabas a palavra tem e qual é a forte */
  function silabas(w) {
    const p = w.toLowerCase().normalize('NFC').replace(/[^a-z\u00e0-\u00ff0-9]/g, ''), g = [...p.matchAll(/[aeiou\u00e0-\u00ff]+/g)].filter(x => !/^\u00e7+$/.test(x[0])), n = g.length || Math.min(3, (p.match(/\d/g) || []).length * 2 || 1), N = lim(n, 1, 4);
    let f = g.findIndex(x => /[\u00e1\u00e9\u00ed\u00f3\u00fa\u00e2\u00ea\u00f4\u00e3\u00f5]/.test(x[0])); if (f < 0) f = /([aeo]s?|[ae]m|ens)$/.test(p) ? n - 2 : n - 1; return { N, f: lim(f - (n - N), 0, N - 1), leve: p.length <= 3 && N === 1 && !/[\u00e1\u00e9\u00ed\u00f3\u00fa\u00e3\u00f5]/.test(p) };
  }
  /* a palavra inventada: [consoante, vogal] por sílaba. Igual toda vez que a mesma palavra aparece */
  function palavra(w) {
    const S = silabas(w), base = hash(seca(w) || w); for (let tenta = 0; ; tenta++) {
      const r = sorteio(base + tenta * 7919), l = []; for (let i = 0; i < S.N; i++) { const forte = i === S.f && !S.leve; let c = um(i ? MEIO : INICIO, r); if (i && r() < .16) c = l[i - 1][0] || c; l.push([c, um(forte ? FORTES : i > S.f ? FINAIS : FRACAS, r), forte]); }
      const t = l.map(x => x[0] + x[1]).join(''); if (tenta > 40 || !FEIO.test(t.replace(/~/g, '')) && seca(t) !== seca(w)) return { ...S, l, t };
    }
  }

  /* ---------- montar: uma lista de pedaços { d, F, G, voz, sopro, chia, nas, st, sf } vira som ---------- */
  function consoante(P, L, c, st, k = 1) {
    const C = CON[c]; if (!C) return; const d = C.d * (.55 + .45 * P.ritmo) * k, B = { F: C.F, nas: C.nas || 0, st, sf: st };
    if (C.bate) { L.push({ ...B, d: d * (C.corta || .8), voz: C.voz }); L.push({ ...B, d: .01, voz: C.voz, chia: [C.bate[0], C.bate[1], 900] }); if (C.chia) L.push({ ...B, d: d * .6, voz: C.voz, chia: C.chia }); else if (C.sopro) L.push({ ...B, F: null, d: .018, voz: .1, sopro: C.sopro }); } else L.push({ ...B, d, voz: C.voz, sopro: C.sopro || 0, chia: C.chia });
  }
  function vogal(L, v, d, st, sf, voz, op = {}) { const nas = v.endsWith('~') ? .75 : 0, q = v.replace('~', ''); L.push({ d, F: VOG[q[0]], G: VOG[q[1] || q[0]], voz, nas, st, sf, vogal: 1, ...op }); }
  const cala = (L, d) => L.push({ d, F: null, voz: 0, st: null });
  const duracao = L => L.reduce((a, x) => a + x.d, 0);

  /* a frase inteira, com a melodia do português: sílaba forte sobe, a frase desce, pergunta sobe na última forte e cai depois dela */
  function planejar(txt, P, H, max, r) {
    const R = P.ritmo * (H.r || 1), canta = P.canta * (H.c || 1), g0 = [[]]; for (const w of String(txt).split(/\s+/)) { if (!/[a-z\u00e0-\u00ff0-9]/i.test(w)) continue; const fim = /[.!?\u2026]["\u00bb')]*$/.test(w), vira = /[,;:]$/.test(w); g0[g0.length - 1].push({ ...palavra(w), fim, vira, perg: w.includes('?'), excl: w.includes('!'), ret: /\.\.\.|\u2026/.test(w) }); if (fim) g0.push([]); }
    let fr = g0.filter(x => x.length); if (!fr.length) return []; const tam = w => w.l.reduce((a, s) => a + (s[2] ? .2 : .125), 0) * R + (w.fim ? .24 : w.vira ? .12 : 0) * P.pausa;
    /* não cabe no tempo? some palavra do meio, nunca o fim: a frase sempre termina com jeito de fim */
    for (let volta = 0; volta < 400 && fr.flat().reduce((a, w) => a + tam(w), 0) > max; volta++) { const m = fr.reduce((a, b) => b.length > a.length ? b : a); if (m.length > 2) m.splice(m.length >> 1, 1); else if (fr.length > 1) fr.splice(fr.length - 2, 1); else break; }
    const L = []; for (const f of fr) {
      const N = f.reduce((a, w) => a + w.N, 0), U = f[f.length - 1], perg = U.perg, excl = U.excl || H.v > 1; let n = 0, ant = 0;
      f.forEach((w, iw) => { const ult = iw === f.length - 1; w.l.forEach(([c, v, forte], i) => {
        const q = n++ / Math.max(1, N - 1), pos = ult && i > w.f, chave = ult && i === w.f; let st = canta * (.32 - .5 * q) + (forte ? canta * (iw % 2 ? .3 : .5) : 0) + (P.regua ? 0 : (r() - .5) * canta * .22) + (excl ? canta * .22 : 0), sf = st + (forte ? -.1 : .05) * canta, d = (forte ? .105 * P.forte : .066) * R * (P.regua ? 1 : .9 + r() * .22), voz = forte ? 1 : .74;
        if (chave) { d *= w.i === w.N - 1 ? 1.7 : 1.35; if (perg) { st = canta * .2; sf = canta * (i === w.N - 1 ? 1.15 : .95); } else { st = canta * (excl ? .85 : .25); sf = i === w.N - 1 ? canta * (P.sobe ? .75 : -.75) : canta * (excl ? .5 : 0); } }
        if (pos) { d *= 1.25; voz = .6; st = perg ? canta * .5 : canta * (P.sobe && !excl ? .3 : -.45); sf = perg ? -.2 * canta : canta * (P.sobe && !excl ? .8 : -.85); }
        if (w.vira && i === w.N - 1) { d *= 1.35; sf += canta * .35; } if (w.ret && i === w.N - 1) d *= 1.7;
        if (w.leve) { d *= .8; voz *= .85; } consoante(P, L, c, (ant + st) / 2); vogal(L, v, d, st, sf, voz); ant = sf;
      }); if (w.vira) cala(L, .1 * P.pausa * R); });
      cala(L, (U.ret ? .3 : .17) * P.pausa * R);
    }
    return L;
  }
  const risada = (P, L, st, n = 3) => { for (let i = 0; i < n; i++) { L.push({ d: .055 * P.ritmo, F: VOG.A, voz: .06, sopro: .55, st: st - i, sf: st - i }); vogal(L, i ? 'A' : 'a', .062 * P.ritmo, st + 1 - i * 1.1, st - .8 - i * 1.1, .8 - i * .14, { sopro: .12 }); } };

  /* ---------- a garganta ---------- */
  function cantar(L, P, H = {}, op = {}) {
    const n = Math.max(4, Math.ceil(duracao(L) / DT) + 10), novo = v => new Float32Array(n).fill(v || 0), r = sorteio(op.sem || 1), k = P.k * (P.sorri || 1) * (H.so || 1), kb = P.k, F = [novo(500), novo(1500), novo(2500)], voz = novo(), sopro = novo(), chia = novo(), zf = novo(3000), zb = novo(1200), nas = novo(), st = novo(), vib = novo(); let i = 4, fimSt = 0, uF = null;
    const prox = j => { for (; j < L.length; j++) if (L[j].F) return L[j].F; return uF || VOG.A; };
    L.forEach((x, j) => { const m = Math.max(1, Math.round(x.d / DT)), A = x.F || prox(j), B = x.G || A; for (let q = 0; q < m && i < n; q++, i++) { const u = m > 1 ? q / (m - 1) : 0, g = x.G && x.G !== x.F ? lim((u - .35) / .5, 0, 1) : 0; for (let b = 0; b < 3; b++) F[b][i] = A[b] + (B[b] - A[b]) * g;
      voz[i] = x.voz * (x.vogal ? .86 + .14 * Math.sin(PI * Math.min(1, u * 1.15)) : 1); sopro[i] = x.sopro || 0; if (x.chia) { chia[i] = x.chia[0]; zf[i] = x.chia[1]; zb[i] = x.chia[2]; } else if (i) { zf[i] = zf[i - 1]; zb[i] = zb[i - 1]; } nas[i] = Math.max(x.nas || 0, x.voz ? P.nasal * .6 : 0); if (x.st != null) st[i] = fimSt = x.st + (x.sf - x.st) * u; else st[i] = fimSt; if (x.vogal && x.d > .13) vib[i] = lim((u * x.d - .09) / .14, 0, 1); } if (x.F) uF = B; });
    for (; i < n; i++) { for (let b = 0; b < 3; b++) F[b][i] = F[b][i - 1]; st[i] = fimSt; } for (let q = 0; q < 4; q++) for (let b = 0; b < 3; b++) F[b][q] = F[b][4]; for (let q = 0; q < 4; q++) st[q] = st[4];
    /* a boca não pula de um som para o outro: ela já vai indo antes e termina depois */
    const alisa = (a, tau) => { const c = 1 - Math.exp(-DT / tau); for (let q = 1; q < n; q++) a[q] = a[q - 1] + (a[q] - a[q - 1]) * c; for (let q = n - 2; q >= 0; q--) a[q] = a[q + 1] + (a[q] - a[q + 1]) * c; }; for (const a of F) alisa(a, .011); alisa(st, .02); alisa(voz, .0045); alisa(nas, .012); alisa(sopro, .005); alisa(vib, .03);

    /* um ciclo das cordas vocais: abre devagar, fecha de uma vez */
    const T = 512, onda = new Float32Array(T + 1), abre = new Float32Array(T + 1), tp = .42 + P.sopro * .5, tn = .13, fecha = tp + tn; for (let q = 0; q <= T; q++) { const p = q / T; onda[q] = p < tp ? tn / tp * Math.sin(PI * p / tp) : p < fecha ? -Math.sin(PI / 2 * (p - tp) / tn) : 0; abre[q] = p < tp ? .5 - .5 * Math.cos(PI * p / tp) : p < fecha ? Math.cos(PI / 2 * (p - tp) / tn) : 0; }
    const d = new Float32Array(n * Q), y = new Float64Array(18), c = new Float64Array(24), pol = (o, f, b) => { const e = Math.exp(-PI * b / SR), B = 2 * e * Math.cos(2 * PI * Math.min(f, SR * .47) / SR), C = -e * e; c[o] = 1 - B - C; c[o + 1] = B; c[o + 2] = C; }, chiado = (o, f, b) => { const e = Math.exp(-PI * b / SR), w = 2 * PI * Math.min(f, SR * .47) / SR; c[o] = (1 - e) * Math.sqrt(1 - 2 * e * Math.cos(2 * w) + e * e); c[o + 1] = 2 * e * Math.cos(w); c[o + 2] = -e * e; }; // o chiado é medido no pico: não pode multiplicar o sopro
    const f0 = P.f * Math.pow(2, (H.st || 0) / 12) * (op.alto || 1), tilt = 1 - Math.exp(-2 * PI * Math.min(P.brilho * (H.b || 1) * (op.brilho || 1), 9000) / SR), sp = P.sopro + (H.s || 0), rouco = Math.min(.6, P.rouco + (H.ro || 0) + (op.rouco || 0)), falha = P.falha + (H.f || 0), larg = 1 + sp * .7; let fase = 0, per = 1, amp = 1, alt = 0, s1 = 0, s2 = 0, rv = 0, fr = 0, deriva = 0; pol(12, 3500 * kb, 210); pol(15, 4500 * kb, 280);
    for (let q = 0; q < n; q++) {
      for (let b = 0; b < 3; b++) pol(b * 3, F[b][q] * (b ? k : (k + 1) / 2), [75, 95, 140][b] * larg); pol(9, 275, 90); const z0 = 275 + nas[q] * 190, e = Math.exp(-PI * 95 / SR), zB = 2 * e * Math.cos(2 * PI * z0 / SR), zC = -e * e, zA = 1 / (1 - zB - zC); chiado(18, zf[q] * (.85 + .15 * kb), zb[q]);
      const t = q * DT; deriva += (r() - .5) * .09 - deriva * .06; const hz = f0 * Math.pow(2, (st[q] + deriva + vib[q] * P.vib * 1.5 * Math.sin(t * 2 * PI * 5.4) + P.treme * (.5 * Math.sin(t * 2 * PI * 5.9) + .3 * Math.sin(t * 2 * PI * 3.1))) / 12), passo = hz / SR, V0 = voz[q ? q - 1 : 0], V1 = voz[q], S0 = sopro[q ? q - 1 : 0], S1 = sopro[q], Z0 = chia[q ? q - 1 : 0], Z1 = chia[q], tr = 1 - P.treme * .16 * (1 + Math.sin(t * 2 * PI * 5.9));
      for (let j = 0, o = q * Q; j < Q; j++, o++) {
        const w = j / Q; fase += passo * per; if (fase >= 1) { fase -= 1; per = 1 + falha * (r() - .5) * 4; alt = 1 - alt; amp = (1 - falha * 6 * r()) * (alt ? 1 - rouco * (.55 + .45 * r()) : 1); }
        const p = fase * T, ip = p | 0, u0 = onda[ip] + (onda[ip + 1] - onda[ip]) * (p - ip); let tq = fase - fecha, bl = 0; if (tq < 0) tq += 1; if (tq < passo) { tq /= passo; bl = 2 * tq - tq * tq - 1; } else if (tq > 1 - passo) { tq = (tq - 1) / passo; bl = tq * tq + 2 * tq + 1; } // o fechamento seco sem chiado digital
        s1 += (u0 + .5 * bl - s1) * tilt; s2 += (s1 - s2) * .21; const gl = s1 + (s1 - s2) * AGUDO; // o ar da boca aberta: sem isto a voz sai abafada
        rv = r() * 2 - 1; fr = r() * 2 - 1; const VV = (V0 + (V1 - V0) * w) * tr, SS = S0 + (S1 - S0) * w; let x = gl * amp * VV + rv * (sp * .3 * VV * (.25 + abre[ip]) + SS * .16);
        let v = zA * (x - zB * y[16] - zC * y[17]); y[17] = y[16]; y[16] = x; x = v; // nariz: tira um pouco daqui e põe ali
        for (let b = 0; b < 6; b++) { const a = b * 3, m = b * 2; v = c[a] * x + c[a + 1] * y[m] + c[a + 2] * y[m + 1]; y[m + 1] = y[m]; y[m] = v; x = v; }
        v = c[18] * fr + c[19] * y[12] + c[20] * y[13]; y[13] = y[12]; y[12] = v; d[o] = x + v * (Z0 + (Z1 - Z0) * w) * 1.5;
      }
    }
    if (P.caixa) caixote(d, r);
    /* todo mundo com o mesmo volume: mede só onde há voz */
    const m = n >> 1, nivel = new Float32Array(m); let top = 0; for (let q = 0; q < m; q++) { let e = 0; for (let j = q * 2 * Q, f = j + 2 * Q; j < f; j++) e += d[j] * d[j]; nivel[q] = Math.sqrt(e / (2 * Q)); if (nivel[q] > top) top = nivel[q]; } let e = 0, ne = 0; for (const v of nivel) if (v > top * .12) { e += v * v; ne++; } const g = .2 * (H.v || 1) / (Math.sqrt(e / Math.max(1, ne)) || 1); for (let q = 0; q < d.length; q++) { const v = d[q] * g; d[q] = Math.abs(v) < .5 ? v : Math.sign(v) * (.5 + .42 * Math.tanh((Math.abs(v) - .5) / .42)); }
    for (let q = 0; q < 160; q++) { d[q] *= q / 160; d[d.length - 1 - q] *= q / 160; } for (let q = 0; q < m; q++) nivel[q] = Math.min(1, nivel[q] * g / .28); return { d, sr: SR, dur: d.length / SR, boca: nivel, passoB: 2 * DT };
  }
  /* o Seu Semá fala de dentro de uma caixa de lata com alto-falante velho: ronco no peito, um eco de metal bem curto e o estalo do relé ao começar */
  function caixote(d, r) {
    const N = 97, l = new Float32Array(N), y = new Float64Array(6), c = [[430, 190], [1450, 420]].map(([f, b]) => { const e = Math.exp(-PI * b / SR); return [(1 - e) * 1.4, 2 * e * Math.cos(2 * PI * f / SR), -e * e]; }); let k = 0, gr = 0, a1 = 0, a2 = 0, pico = 1e-6; for (const v of d) if (Math.abs(v) > pico) pico = Math.abs(v);
    for (let i = 0; i < d.length; i++) { const x = d[i] / pico * 1.5; let s = x; c.forEach((q, b) => { const v = q[0] * x + q[1] * y[b * 2] + q[2] * y[b * 2 + 1]; y[b * 2 + 1] = y[b * 2]; y[b * 2] = v; s += v * (b ? .5 : .55); }); const e = l[k]; l[k] = s * .3 + e * .34; k = (k + 1) % N; gr += (s - gr) * .024; a1 += (Math.tanh((s - gr * .5 + e * .55) * .9) - a1) * .62; a2 += (a1 - a2) * .62; d[i] = a2; } // alto-falante velho não tem agudo
    for (let i = 0; i < 420; i++) d[60 + i] += (Math.sin(i * .5) * .5 + (r() - .5)) * Math.exp(-i / 60) * .16;
  }

  /* ---------- o que o jogo pede ---------- */
  const perfil = q => typeof q === 'object' ? q : PERFIL[q] || PERFIL.dinho;
  function frase(txt, quem, { humor = 'normal', max = 5, variante = 0 } = {}) {
    const P = perfil(quem), H = HUMOR[humor] || HUMOR.normal, h = hash(txt + humor + variante), r = sorteio(h), L = [];
    if (humor === 'susto') L.push({ d: .13, F: VOG.i, voz: 0, sopro: .6, st: 0, sf: 0 }, { d: .04, F: null, voz: 0, st: null }); if (humor === 'sono') { vogal(L, 'a', .34 * P.ritmo, 5, 7, .5, { sopro: .5 }); vogal(L, 'Au', .3 * P.ritmo, 7, -4, .5, { sopro: .7 }); cala(L, .12); } if (humor === 'cansado') { L.push({ d: .26, F: VOG.A, voz: .03, sopro: .5, st: 0, sf: -2 }); cala(L, .05); }
    L.push(...planejar(txt, P, H, max, r)); if (humor === 'feliz' && max > 1.5 && P.ritmo > .95 && h % 3 === 0) risada(P, L, P.canta * .5); return cantar(L, P, H, { sem: h });
  }
  /* o pregão: as vogais do produto, cantadas; a sílaba forte é a nota comprida. Cada vendedor tem a sua melodia */
  function pregao(txt, quem, variante = 0) {
    const P = perfil(quem), [ent, lon, fim, dl, df] = P.pregao || PERFIL.dinho.pregao, r = sorteio(hash(txt + variante)), L = [], W = txt.replace(/[!.]/g, '').split(/\s+/), U = W.length - 1, muda = { '\u00e1': 'a', '\u00e9': 'E', '\u00f3': 'O', '\u00ea': 'e', '\u00f4': 'o', '\u00e3': 'a~', '\u00f5': 'o~', '\u00ed': 'i', '\u00fa': 'u', '\u00e2': 'a' }, macias = ['m', 'l', 'n', 'r', 'v', 'b', 'l']; let n = 0;
    const rs = (r() - .5) * .8, esp = P.ritmo * (.97 + r() * .06);
    W.forEach((w, iw) => { const S = silabas(w), g = [...w.toLowerCase().normalize('NFC').matchAll(/[aeiou\u00e0-\u00e6\u00e8-\u00ff]+/g)].map(x => x[0]).slice(-S.N), gr = sorteio(hash(seca(w))); g.forEach((v, i) => { const ult = iw === U, chave = ult && i === S.f, pos = ult && i > S.f; let q = muda[[...v].find(z => muda[z])] || v[0]; if (!chave && !muda[v[0]] && ult && i === g.length - 1) q = { a: 'A', e: 'i', o: 'u' }[v[v.length - 1]] || q; if (/\u00e3o/.test(v)) q = 'au';
      const c = i || iw ? um(macias, gr) : '';
      if (chave) { const so = i === g.length - 1, dd = (dl + (so ? df * .7 : 0)) * esp; consoante(P, L, c, lon[0]); vogal(L, q, dd * .5, lon[0] - 1 + rs, lon[0] + rs, 1); vogal(L, q, dd * .5, lon[0] + rs, (so ? (lon[1] + fim) / 2 : lon[1]) + rs, 1); } else if (pos) { const so = i === g.length - 1; consoante(P, L, c, fim); vogal(L, q, (so ? df : df * .4) * esp, fim + rs + (so ? 0 : 1), fim + rs - (so ? .8 : 0), .85); } else { const st = ent[Math.min(ent.length - 1, n)]; consoante(P, L, c, st, .8); vogal(L, q, .088 * esp, st, st, .82); } n++; }); });
    return cantar(L, P, { b: 1.6, ro: P.rouco > .2 ? .06 : 0 }, { sem: hash(txt + variante), alto: P.f > 230 ? 1.12 : P.f > 160 ? 1.22 : P.f > 125 ? 1.38 : 1.62 });
  }
  /* sem palavra nenhuma: só o susto do tombo, a alegria da venda, a força do golpe, a festa da vitória e o suspiro da derrota */
  function reacao(tipo, quem, variante = 0) {
    const P = perfil(quem), c = P.silaba, h = hash(tipo + P.silaba + variante), r = sorteio(h), L = [], k = Math.min(1.6, P.canta / 5), /* voz fina com muita melodia viraria apito */ R = .5 + P.ritmo * .5, V = (q, d, a, b, v = 1, op) => vogal(L, q, d * R, a * k, b * k, v, op), C = (x, s = 0) => consoante(P, L, x, s * k), H = {}; let alto = 1.12;
    if (tipo === 'tombo') { H.b = 1.3; H.f = .012; alto = P.f > 230 ? 1.1 : 1.35; V('u', .07, 5, 8); V('i', .2, 9, r() < .5 ? -3 : 0); cala(L, .05); C('h'); V('u~', .2, -5, -8, .6, { sopro: .25 }); }
    else if (tipo === 'venda') { H.b = 1.25; H.so = 1.04; C(c, 2); V('E', .075, 2, 3); C('l', 5); V(r() < .5 ? 'ai' : 'ei', .2, 7, 4); }
    else if (tipo === 'golpe') { H.b = 1.8; H.ro = .12; H.v = 1.12; alto = 1.25; C(c, 0); V('a', .08, 0, 2); C('r', 2); C(c, 4); V('au', .34, 7, 1); }
    else if (tipo === 'vitoria') { H.b = 1.5; H.so = 1.05; H.v = 1.08; alto = 1.25; C(c, 0); V('a', .1, 0, 0); C('l', 3); V('e', .1, 3, 3); C(c, 5); V('O', .12, 5, 5); C('l', 8); V('E', .5, 9, 9.5); if (r() < .6) risada(P, L, 5, 3); }
    else { H.b = .7; H.s = .22; H.so = .97; alto = 1; V('o', .16, 2, 1, .8); C('m', 0); V('a~', .3, 0, -4, .8, { sopro: .2 }); V('A', .22, -4, -7, .4, { sopro: .6 }); }
    return cantar(L, P, H, { sem: h, alto });
  }
  const fregues = (bravo, i, variante) => { const P = FREGUES[i % FREGUES.length]; return frase(['ol\u00e1 meu bem', 'ah oi oi', 'eba valeu', 'opa aqui', 'boa tarde', 'quero esse'][variante % 6] + (bravo ? '!' : variante % 5 < 2 ? '?' : '.'), P, { humor: bravo ? 'bravo' : 'normal', max: .75, variante: i }); };
  return { SR, PERFIL, FREGUES, HUMOR, frase, pregao, reacao, fregues, palavra, silabas };
})();
if (typeof module !== 'undefined') module.exports = { Voz };
