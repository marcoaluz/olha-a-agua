'use strict';
/* OLHA A ÁGUA! · perigos.js — o que cada lugar tem para atrapalhar, desenhado sempre dos dois lados da rua:
   orla: pelotão de bicicletas na direita, na mesma hora da onda na esquerda · centro: o rapa · feira: guerra de tomate.
   As regras ficam em rua.js (passoLugar, passoRapa, passoTomate); aqui só se desenha. */
const Perigos = (() => {
  const S = Math.sin, C = Math.cos, PI = Math.PI, lim1 = x => x < 0 ? 0 : x > 1 ? 1 : x, G = (...p) => new THREE.Vector3(...p);
  let cena = null, bikes = null, raia = null, fiscais = null, tomates = null, clock = -1, kAnt = 0, estAnt = '', manchaT = 0;
  const chapa = (cor, op) => new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false, toneMapped: false });
  /* cano entre dois pontos */
  const cano = (m, a, b, r, cor) => { const A = G(...a), B = G(...b), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(G(0, 1, 0), d.clone().normalize())); m.add(new THREE.CylinderGeometry(r, r, d.length(), 7), cor, { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, z: (A.z + B.z) / 2, rx: e.x, ry: e.y, rz: e.z }); };
  const PELE = ['#8a5634', '#e0a878', '#5e3a24', '#c98a5c'], CORES = [['#ffd400', '#0a8f4d'], ['#e4002b', '#ffffff'], ['#1c74e0', '#ffd400'], ['#ff5fa8', '#3b2f7a'], ['#12b5b0', '#ff7a2f']];

  /* ---------- orla: ciclistas ---------- */
  const N = 11, PASSO_B = 3.6;
  const ciclista = i => {
    const [c1, c2] = CORES[i % 5], pele = PELE[i % 4], g = new THREE.Group(), m = new Malha(), R = .36;
    // quadro, garfo, guidão e selim
    cano(m, [0, .82, -.3], [0, .86, .42], .035, c1); cano(m, [0, .86, .42], [0, .36, .02], .035, c1); cano(m, [0, .82, -.3], [0, .36, .02], .03, c1); cano(m, [0, .36, .02], [0, .36, -.56], .025, c1); cano(m, [0, .82, -.3], [0, .36, -.56], .022, c1); cano(m, [0, .36, .6], [0, 1.02, .38], .03, '#dfe6ef'); cano(m, [-.26, 1.06, .42], [.26, 1.06, .42], .025, '#23222c'); cano(m, [0, .82, -.3], [0, .93, -.33], .025, '#dfe6ef'); m.caixa(.17, .07, .3, 0, .95, -.34, '#23222c'); m.caixa(.34, .24, .22, 0, .88, .66, i % 2 ? '#d9a04a' : '#f6e3b8', { r: .03 }); m.esfera(.05, 0, .8, .56, '#fff3b0');
    // corpo inclinado, braços, cabeça e capacete
    m.add(new THREE.CapsuleGeometry(.17, .36, 4, 10), c2, { y: 1.28, z: -.16, rx: .5 }); m.caixa(.3, .2, .27, 0, 1.03, -.3, '#2b3a5a', { r: .08 }); for (const s of [-1, 1]) cano(m, [s * .18, 1.45, -.02], [s * .23, 1.09, .4], .05, pele); m.esfera(.23, 0, 1.78, .1, pele); m.add(new THREE.SphereGeometry(.26, 14, 8, 0, PI * 2, 0, PI * .5), c1, { y: 1.82, z: .08, s: [1, .95, 1.15] }); m.caixa(.07, .05, .5, 0, 2.05, .08, '#ffffff', { r: .02 }); for (const s of [-1, 1]) m.esfera(.032, s * .08, 1.8, .32, '#1a1424'); m.caixa(.13, .025, .02, 0, 1.7, .32, '#ffffff', { r: 0 });
    g.add(m.pronto()); const rodas = [-.56, .6].map(z => { const w = new Malha(); w.add(new THREE.TorusGeometry(R, .045, 6, 20), '#23222c', { ry: PI / 2 }); for (let k = 0; k < 4; k++) w.caixa(.012, R * 1.95, .014, 0, 0, 0, '#dfe6ef', { rx: k * PI / 4, r: 0 }); w.esfera(.05, 0, 0, 0, '#dfe6ef', { seg: 8, seg2: 6 }); const q = w.pronto(); q.position.set(0, R + .03, z); g.add(q); return q; });
    const pernas = [-1, 1].map(s => { const a = new Malha(), b = new Malha(); a.cil(.085, .07, .44, 0, -.2, 0, '#2b3a5a', { seg: 8 }); b.cil(.065, .05, .44, 0, -.2, 0, pele, { seg: 8 }); b.caixa(.12, .09, .25, 0, -.42, .06, '#ffffff', { r: .03 }); const A = a.pronto(), B = b.pronto(); A.position.set(s * .11, 1.0, -.28); B.position.y = -.4; A.add(B); g.add(A); return { A, B, f: s > 0 ? 0 : PI }; });
    g.userData.anda = (d, t) => { for (const r of rodas) r.rotation.x = d / R; const w = d * 1.5; for (const p of pernas) { p.A.rotation.x = -.85 - S(w + p.f) * .42; p.B.rotation.x = 1.15 + C(w + p.f) * .5; } g.rotation.z = S(t * 5 + i) * .035; }; return g;
  };
  const fazBikes = () => { const g = new THREE.Group(); for (let i = 0; i < N; i++) { const b = ciclista(i); b.userData.x = i % 2 ? .1 : -.1; b.scale.setScalar(1.18); g.add(b); } raia = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 31).rotateX(-PI / 2), chapa('#ff2d49', .4)); raia.position.set(5.5, .06, -16); g.add(raia); g.userData.b = g.children.slice(0, N); g.visible = false; cena.add(g); return g; };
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
    tomates.forEach((o, i) => { const a = m && m.al[i]; o.g.visible = !!(av && a); if (o.g.visible) { const k = lim1(1 - m.t / 1.5), q = lim1((.42 - m.t) / .42); o.g.position.set(a[0], .06, a[1]); o.d.scale.setScalar(TOMATE); o.b.scale.setScalar(TOMATE); o.c.scale.setScalar(Math.max(.01, TOMATE * k)); o.d.material.opacity = .22 + .22 * k + (CALMO ? 0 : .07 * S(t * 18)); o.tm.forEach((x, j) => { const w = lim1(q * 1.25 - j * .06); x.visible = w > 0; x.position.set(x.userData.p[0], .25 + 11 * (1 - w * w), x.userData.p[1] + (1 - w) * 2); x.rotation.set(t * 9 + j, t * 6, 0); }); }
      if (cai) { o.mancha.visible = !!a; if (a) { o.mancha.position.set(a[0], .05 + i * .002, a[1]); o.mancha.rotation.y = i * 1.3; Cena.respinga(a[0], .3, a[1]); } } if (manchaT <= 0) o.mancha.visible = false; else { const s = Math.min(1, (3.4 - manchaT) * 9) * TOMATE * 1.05; o.mancha.scale.set(s, 1, s); const p = Math.min(1, manchaT); o.mancha.children[0].material.opacity = .9 * p; o.mancha.children[1].material.opacity = .8 * p; } });
  };

  return {
    iniciar(c) { cena = c; },
    /* na tela de carga: tudo existe e é desenhado uma vez, para nada travar na estreia */
    todos() { poeBikes(2, 0); poeFiscais({ est: 'vai', par: 0, z: -10 }, .016, 0); if (!tomates) tomates = fazTomates(); return [bikes, ...fiscais.flatMap(f => [f.g, f.faixa, f.luz]), ...tomates.flatMap(o => [o.g, o.mancha])]; },
    quadro(r, dt, t) {
      const on = r && JG.tela !== 'pausa', d = r ? r.dia : {};
      const k = d.onda ? r.mar.k : 0; if (k > 0 && kAnt <= 0) clock = 0; kAnt = k; if (!d.onda) clock = -1; if (clock >= 0) { if (on) clock += dt; if (clock > 5) clock = -1; } if (clock >= 0) poeBikes(clock, t); else if (bikes) bikes.visible = false;
      if (d.rapa) poeFiscais(r.peri, dt, t); else if (fiscais && fiscais[0].g.visible) poeFiscais(null, dt, t); if (d.tomate) poeTomates(r.peri, on ? dt : 0, t); else if (tomates && (estAnt || manchaT)) { poeTomates(null, dt, t); estAnt = ''; }
    },
  };
})();
