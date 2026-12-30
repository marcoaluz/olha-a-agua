'use strict';
/* OLHA A ÁGUA! · perigos.js — o que cada lugar tem para atrapalhar, desenhado sempre dos dois lados da rua:
   orla: pelotão de bicicletas na direita, na mesma hora da onda na esquerda, e o bloco de carnaval · centro: o rapa · feira: guerra de tomate.
   As regras ficam em rua.js (passoLugar, passoRapa, passoTomate); aqui só se desenha. */
const Perigos = (() => {
  const S = Math.sin, C = Math.cos, PI = Math.PI, lim1 = x => x < 0 ? 0 : x > 1 ? 1 : x, G = (...p) => new THREE.Vector3(...p);
  let cena = null, bikes = null, raia = null, fiscais = null, tomates = null, clock = -1, kAnt = 0, estAnt = '', manchaT = 0;
  const chapa = (cor, op) => new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false, toneMapped: false });

  /* ---------- orla: ciclistas (as pessoas e as bicicletas são de modelos.js) ---------- */
  const N = 11, PASSO_B = 3.6;
  const fazBikes = () => { const g = new THREE.Group(); for (let i = 0; i < N; i++) { const b = Modelos.ciclista(i, Cena.leve ? .36 : .56); b.userData.x = i % 2 ? .1 : -.1; b.scale.setScalar(1.18); g.add(b); } raia = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 31).rotateX(-PI / 2), chapa('#ff2d49', .4)); raia.position.set(5.5, .06, -16); g.add(raia); g.userData.b = g.children.slice(0, N); g.visible = false; cena.add(g); return g; };
  /* onde está a frente do pelotão T segundos depois do aviso. Entre 1,55 e 2,5 (quando a onda está cheia do outro lado) ele cobre o corredor inteiro */
  const frente = T => T < 1.55 ? -36 + T * 23.2 : T < 2.55 ? (T - 1.55) * 8 : 8 + (T - 2.55) * 24;
  const poeBikes = (T, t) => { if (!bikes) bikes = fazBikes(); const F = frente(T); bikes.visible = true; raia.visible = T < 2.55; raia.material.opacity = T < 1.55 && !CALMO ? .32 + .25 * S(t * 15) : .3; bikes.userData.b.forEach((b, i) => { const z = F - i * PASSO_B; b.visible = z > -62 && z < 17; b.position.set(5.62 + b.userData.x, .02, z); b.userData.anda(F, t); }); };

  /* ---------- centro: fiscais ---------- */
  const fazFiscais = () => [0, 1].map(i => {
    const g = new THREE.Group(), p = Modelos.pedestre(i ? 9 : 3, 'feira'), m = new Malha(); p.traverse(x => { x.frustumCulled = false; }); g.add(p); m.add(new THREE.CylinderGeometry(.245, .25, .5, 14, 1, true), '#1f3f8f', { y: 1.0, s: [1, 1, .84] }); for (const y of [.86, 1.08]) m.add(new THREE.CylinderGeometry(.256, .258, .07, 14, 1, true), '#ffd400', { y, s: [1, 1, .85] }); g.add(m.pronto());
    const q = new Malha(); q.add(new THREE.CylinderGeometry(.33, .3, .15, 16), '#1f3f8f', { y: 1.92 }); q.add(new THREE.CylinderGeometry(.305, .305, .08, 16), '#ffd400', { y: 1.83 }); q.caixa(.38, .035, .24, 0, 1.8, .3, '#16264f', { r: .015 }); q.esfera(.06, 0, 1.92, .31, '#ffd400', { seg: 8, seg2: 6 }); g.add(q.pronto()); g.scale.setScalar(1.12);
    const faixa = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1).rotateX(-PI / 2), chapa('#ff2d49', .4)), luz = new THREE.Mesh(new THREE.RingGeometry(.78, .95, 32).rotateX(-PI / 2), chapa('#ffffff', .9)); faixa.position.y = .055; luz.position.y = .07; cena.add(g, faixa, luz); return { g, p, faixa, luz };
  });
  const poeFiscais = (m, dt, t) => { if (!fiscais) fiscais = fazFiscais(); fiscais.forEach((f, i) => { const on = !!m && m.est !== 'calmo', x = on ? CORR[i ? 3 - m.par : m.par] : 0; f.g.visible = f.luz.visible = on; f.faixa.visible = on; if (!on) return; f.g.position.set(x, 0, m.z); f.p.userData.anima(t + i, dt, { vel: 1.25, acao: 'anda' }); const L = Math.max(.1, 1.5 - m.z); f.faixa.scale.z = L; f.faixa.position.set(x, .055, m.z + L / 2); f.faixa.material.opacity = m.est === 'aviso' ? (CALMO ? .35 : .28 + .22 * S(t * 15)) : .2; f.luz.position.set(x, .07, m.z); f.luz.scale.setScalar(1 + S(t * 9) * .06); }); };

  /* ---------- feira: tomates ---------- */
  const fazTomates = () => { const L = []; for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), d = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), chapa('#ff2d2d', .3)), b = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 40).rotateX(-PI / 2), chapa('#ffffff', .95)), c = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40).rotateX(-PI / 2), chapa('#ff2d2d', .95)); b.position.y = .012; c.position.y = .02; g.add(d, b, c);
    const tm = [0, 1, 2, 3, 4].map(k => { const m = new Malha(); m.add(new THREE.SphereGeometry(.27, 12, 9), k % 2 ? '#e4201f' : '#f2392b', { s: [1, .86, 1] }); for (let j = 0; j < 5; j++) m.caixa(.05, .03, .17, S(j * 1.257) * .09, .225, C(j * 1.257) * .09, '#2f9a3c', { ry: j * 1.257, r: 0 }); m.cil(.02, .025, .1, 0, .27, 0, '#2f7a32', { seg: 5 }); const q = m.pronto(); g.add(q); q.userData.p = [S(k * 2.4 + i) * .5 * (k ? 1 : 0), C(k * 2.4 + i) * .5 * (k ? 1 : 0)]; return q; });
    const pt = [], n = 22; for (let k = 0; k < n; k++) { const a = k / n * PI * 2, r = k % 2 ? .6 + (k * 7 % 5) * .03 : .84 + ((k * 13 + i * 5) % 7) * .055; pt.push([C(a) * r, S(a) * r]); } const sh = new THREE.Shape(), meio = k => { const a = pt[k % n], b = pt[(k + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; sh.moveTo(...meio(0)); for (let k = 1; k <= n; k++) sh.quadraticCurveTo(...pt[k % n], ...meio(k));
    const mc = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-PI / 2), chapa('#d81f1c', .9)), md = new THREE.Mesh(new THREE.CircleGeometry(.42, 18).rotateX(-PI / 2), chapa('#ff6a4a', .8)); md.position.y = .006; const mancha = new THREE.Group(); mancha.add(mc, md); mancha.visible = g.visible = false; cena.add(g, mancha); L.push({ g, d, b, c, tm, mancha }); } return L; };
  const poeTomates = (m, dt, t) => {
    if (!tomates) tomates = fazTomates(); const av = !!m && m.est === 'aviso', cai = estAnt === 'aviso' && !av && !!m; estAnt = m ? m.est : ''; if (cai) manchaT = 3.4; manchaT = m ? Math.max(0, manchaT - dt) : 0;
    tomates.forEach((o, i) => { const a = m && m.al[i]; o.g.visible = !!(av && a); if (o.g.visible) { const k = lim1(1 - m.t / (m.dur || 1.5)), q = lim1((.42 - m.t) / .42); o.g.position.set(a[0], .06, a[1]); o.d.scale.setScalar(TOMATE); o.b.scale.setScalar(TOMATE); o.c.scale.setScalar(Math.max(.01, TOMATE * k)); o.d.material.opacity = .22 + .22 * k + (CALMO ? 0 : .07 * S(t * 18)); o.tm.forEach((x, j) => { const w = lim1(q * 1.25 - j * .06); x.visible = w > 0; x.position.set(x.userData.p[0], .25 + 11 * (1 - w * w), x.userData.p[1] + (1 - w) * 2); x.rotation.set(t * 9 + j, t * 6, 0); }); }
      if (cai) { o.mancha.visible = !!a; if (a) { o.mancha.position.set(a[0], .05 + i * .002, a[1]); o.mancha.rotation.y = i * 1.3; Cena.respinga(a[0], .3, a[1]); } } if (manchaT <= 0) o.mancha.visible = false; else { const s = Math.min(1, (3.4 - manchaT) * 9) * TOMATE * 1.05; o.mancha.scale.set(s, 1, s); const p = Math.min(1, manchaT); o.mancha.children[0].material.opacity = .9 * p; o.mancha.children[1].material.opacity = .8 * p; } });
  };

  /* ---------- cortejo: bloco, torcida, time, quadrilha e procissão. As pessoas e o que elas levam estão em palco.js e palco2.js; o corredor pisca antes de elas chegarem. Lilás e sem piscar: não empurra ---------- */
  let raias = null, papelT = 0; const ondeVem = a => !a ? [] : a.t === 'quadrilha' || !a.c ? [1, 2] : Array.isArray(a.c[0]) ? a.c[(a.i || 0) % a.c.length] : a.c;
  const poeBloco = (a, dt, t) => {
    if (!raias) raias = [0, 1, 2, 3].map(c => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 33).rotateX(-PI / 2), chapa('#ff2d49', .4)); o.position.set(CORR[c], .06, -14.3); cena.add(o); return o; });
    const L = ondeVem(a), vem = a && (a.est === 'marca' || a.est === 'cobra' || a.est === 'mentira'); raias.forEach((o, c) => { o.visible = L.includes(c); if (!a) return; o.material.color.set(a.manso ? '#a77bff' : '#ff2d49'); o.material.opacity = a.manso ? .26 : !vem ? .16 : CALMO ? .4 : .36 + .26 * S(t * 13); });
    if (a && a.est === 'passa' && !a.manso && (papelT -= dt) <= 0) { papelT = .35; for (const q of a.g) { const z = q.s - 34 - Math.random() * q.n * .8; if (z > -30 && z < 3) Cena.chuva(CORR[q.c], 2.6, z, 5, .7); } }
  };

  return {
    iniciar(c) { cena = c; },
    /* na tela de carga: tudo existe e é desenhado uma vez, para nada travar na estreia */
    todos() { poeBikes(2, 0); poeFiscais({ est: 'vai', par: 0, z: -10 }, .016, 0); if (!tomates) tomates = fazTomates(); poeBloco(null, 0, 0); return [bikes, ...raias, ...fiscais.flatMap(f => [f.g, f.faixa, f.luz]), ...tomates.flatMap(o => [o.g, o.mancha])]; },
    quadro(r, dt, t) {
      const on = r && JG.tela !== 'pausa', d = r ? r.dia : {};
      const k = d.onda ? r.mar.k : 0; if (k > 0 && kAnt <= 0 && !r.mar.mansa) clock = 0; kAnt = k; if (!d.onda) clock = -1; if (clock >= 0) { if (on) clock += dt; if (clock > 5) clock = -1; } if (clock >= 0) poeBikes(clock, t); else if (bikes) bikes.visible = false;
      { const a = r && r.atos && r.atos.l.find(q => q.t === 'bloco' && (q.est === 'marca' || q.est === 'passa') || q.t === 'quadrilha' && /^(marca|desce|cobra|sobe|mentira)$/.test(q.est)); if (a || raias && raias.some(o => o.visible)) poeBloco(a, on ? dt : 0, t); }
      if (d.rapa) poeFiscais(r.peri, dt, t); else if (fiscais && fiscais[0].g.visible) poeFiscais(null, dt, t); if (d.tomate) poeTomates(r.peri, on ? dt : 0, t); else if (tomates && (estAnt || manchaT)) { poeTomates(null, dt, t); estAnt = ''; }
    },
  };
})();
