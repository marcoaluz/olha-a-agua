'use strict';
/* OLHA A ÁGUA! · efeitos.js — o especial de cada personagem: o círculo de aviso no chão e o atordoamento, cada um com o seu desenho.
   As regras ficam em rua.js (especial, passoEspecial, bonus); aqui só se desenha. Quem levou: v.stun = 'gelo', 'raio', 'vento'... */
const Efeitos = (() => {
  const PI2 = Math.PI * 2, S = Math.sin, C = Math.cos, lim1 = x => x < 0 ? 0 : x > 1 ? 1 : x, mola = x => { x = lim1(x); return 1 - Math.pow(1 - x, 3) * C(x * 9); };
  const COR = { gelo: '#8fe3ff', raio: '#ffe11a', vento: '#c9a8ff', sono: '#9fb4ff', chinelo: '#ff7a2f', som: '#ffc400', conta: '#2ee6c8', bola: '#7ddb3a', tomate: '#e4201f' };
  const QUANTO = { gelo: 12, raio: 8, vento: 12, sono: 0, chinelo: 10, som: 0, conta: 8, bola: 10 };
  let cena = null; const vit = [{}, {}], avisos = [null, null], cacos = [];
  const cru = (cor, op = 1, mais = {}) => new THREE.MeshBasicMaterial({ color: cor, transparent: op < 1 || !!mais.map, opacity: op, depthWrite: op >= 1 && !mais.map, toneMapped: false, ...mais });
  const malha = (geo, mat, pai, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); pai.add(m); return m; };
  const figuras = {}; // letra ou desenho sempre virado para a câmera
  const figura = (txt, cor, borda = '#23222c') => figuras[txt + cor] ||= pintar(128, 128, c => { c.font = '96px Knewave, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = borda; c.strokeText(txt, 64, 68); c.fillStyle = cor; c.fillText(txt, 64, 68); });
  const placa = (txt, cor, pai, borda) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: figura(txt, cor, borda), transparent: true, depthWrite: false, toneMapped: false })); pai.add(s); return s; };
  const peca = (fx, pai, k = 1) => { const o = Modelos.habilidade('esp_' + fx); o.scale.setScalar(k); o.traverse(x => { x.castShadow = false; if (x.isMesh && (fx === 'raio' || fx === 'sono')) x.material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); /* sem a folha de adesivos: o canto vazio dela deixava a peça preta */ }); const g = new THREE.Group(); g.add(o); pai.add(g); return g; };
  const anel = (r, e, cor, op) => new THREE.Mesh(new THREE.RingGeometry(r - e, r, 48).rotateX(-Math.PI / 2), cru(cor, op, { side: THREE.DoubleSide }));

  /* cada um devolve passo(k, t, p): k = segundos desde que pegou, t = relógio, p = boneco. pose diz ao boneco o que fazer */
  const FAZ = {
    /* Dinho: bloco de gelo, espinhos no pé e floquinhos; o boneco para no lugar */
    gelo(g) {
      const b = new THREE.Group(); g.add(b); const geo = new THREE.BoxGeometry(1.5, 2.5, 1.35, 2, 3, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = S(x * 13 + y * 7 + z * 5) * .07; p.setXYZ(i, x * (1 - y * .06) + q, y + q, z * (1 - y * .06) - q); } const f = geo.toNonIndexed(); f.computeVertexNormals();
      malha(f, new THREE.MeshStandardMaterial({ color: '#9be4ff', emissive: '#2f9fd8', emissiveIntensity: .35, roughness: .08, metalness: .1, transparent: true, opacity: .6, depthWrite: false }), b, 0, 1.25, 0);
      const cone = new THREE.ConeGeometry(.2, .8, 5), mat = new THREE.MeshStandardMaterial({ color: '#d8f6ff', emissive: '#4db8e8', emissiveIntensity: .3, roughness: .15, flatShading: true }); for (let i = 0; i < 9; i++) { const a = i / 9 * PI2, m = malha(cone, mat, b, C(a) * .82, .25, S(a) * .76); m.scale.setScalar(.7 + (i * 7 % 5) * .15); m.rotation.set(S(a) * .5, 0, -C(a) * .5); }
      const n = [0, 1, 2, 3].map(() => placa('*', '#ffffff', g, '#2f9fd8'));
      return (k, t) => { const q = mola(k / .28); b.scale.set(q, q, q); b.rotation.z = k > 1.25 ? S(t * 46) * .035 : 0; n.forEach((s, i) => { const a = t * .9 + i * 1.57; s.position.set(C(a) * 1.15, 1.1 + i * .4 + S(t * 2 + i) * .1, S(a) * 1.15); s.scale.setScalar(.42 * q); }); };
    },
    /* Keila: raios estalando em volta do corpo */
    raio(g) {
      const mats = [cru('#ffe11a'), cru('#ffffff')], L = []; for (let i = 0; i < 6; i++) { const pts = []; let x = 0, z = 0; for (let y = 2.4; y >= 0; y -= .3) { pts.push(new THREE.Vector3(x, y, z)); x = S(i * 31 + y * 17) * .26; z = C(i * 23 + y * 13) * .26; } const r = new THREE.Group(); for (let j = 1; j < pts.length; j++) { const d = pts[j].clone().sub(pts[j - 1]), m = malha(i % 2 ? raio0 : raio1, mats[i % 2], r); m.position.copy(pts[j - 1]).addScaledVector(d, .5); m.scale.y = d.length() * 1.08; m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); } g.add(r); L.push(r); }
      const chao = anel(1, .22, '#ffe11a', .8); chao.position.y = .08; g.add(chao); const p = peca('raio', g, 1.1);
      return (k, t, q) => { const v = Math.floor(t * (CALMO ? 3 : 13)); L.forEach((r, i) => { r.visible = (v + i) % 3 !== 0; const a = i / 6 * PI2 + (v * 1.7 + i) % 2; r.position.set(C(a) * .78, 0, S(a) * .78); r.rotation.y = v * 2.1 + i; }); chao.scale.setScalar(1 + (t * 2.4 % 1) * .7); chao.material.opacity = .8 * (1 - t * 2.4 % 1); p.position.set(0, 2.95 + S(t * 6) * .08, 0); p.rotation.y = S(t * 4) * .5; if (!CALMO) q.position.x += S(t * 71) * .045; };
    },
    /* Nanda: redemoinho que gira o boneco */
    vento(g) {
      const L = []; for (let i = 0; i < 7; i++) { const r = .5 + i * .14, m = malha(new THREE.TorusGeometry(r, .055 + i * .006, 6, 30, PI2 * .8).rotateX(Math.PI / 2), cru(i % 2 ? '#ffffff' : '#b48cff', .85), g, 0, .15 + i * .37, 0); L.push(m); }
      const f = [0, 1, 2, 3, 4].map(i => malha(new THREE.PlaneGeometry(.2, .28), cru(['#57b84e', '#ffd400', '#ff5fa8', '#1c74e0', '#ff7a2f'][i], 1, { side: THREE.DoubleSide }), g));
      return (k, t, q) => { const e = mola(k / .35); L.forEach((m, i) => { m.rotation.y = -t * (13 - i) + i; m.position.x = S(t * 5 + i * .6) * .09 * i * .5; m.position.z = C(t * 5 + i * .6) * .09 * i * .5; m.scale.setScalar(e); }); f.forEach((m, i) => { const h = (t * .5 + i / 5) % 1, a = -t * 8 + i * 1.3; m.position.set(C(a) * (.7 + h * .7), .2 + h * 2.5, S(a) * (.7 + h * .7)); m.rotation.set(t * 7 + i, t * 5, i); }); q.rotation.y = -t * 14 % PI2; q.position.y = .22 * e + S(t * 6) * .06; };
    },
    /* Seu Bira: lua, zês subindo e o boneco cochilando em pé */
    sono(g) {
      const lua = peca('sono', g, 1.25), z = [0, 1, 2, 3].map(() => placa('Z', '#ffffff', g, '#3b4bb0')), n = anel(1.1, .14, '#9fb4ff', .7); n.position.y = .08; g.add(n);
      return (k, t, q) => { const e = mola(k / .4); lua.position.set(-.75, 2.85 + S(t * 1.6) * .1, 0); lua.scale.setScalar(e); lua.rotation.z = S(t * 1.2) * .15; z.forEach((s, i) => { const h = (t * .5 + i / 4) % 1; s.position.set(.3 + h * .9 + S(h * 7) * .14, 1.9 + h * 1.7, .2); s.scale.setScalar((.28 + h * .55) * e); s.material.opacity = Math.min(1, h * 6, (1 - h) * 3); }); q.rotation.z = (.2 + S(t * 1.8) * .1) * e; };
    },
    /* Cleide: chinelo cai do céu, achata e fica em cima um instante */
    chinelo(g) {
      const c = peca('chinelo', g, 3.1), po = []; for (let i = 0; i < 9; i++) po.push(malha(bolinha, cru('#fff3da', .85), g)); const r = new THREE.Group(); g.add(r); for (let i = 0; i < 8; i++) { const a = i / 8 * PI2 + .2, m = malha(new THREE.PlaneGeometry(.09, .75 + i % 3 * .3).rotateX(-Math.PI / 2), cru('#2b2438', .85), r, C(a) * .95, .07, S(a) * .95); m.rotation.y = -a + Math.PI / 2; } const e2 = [0, 1, 2].map(() => placa('★', '#ffd400', g));
      return (k, t, q, b) => { const cai = lim1(k / .16), sai = lim1((k - 1.0) / .35), am = k < .16 ? 1 : k < 1 ? .34 + S(Math.min(1, (k - .16) / .3) * Math.PI) * .07 : .34 + .66 * mola((k - 1) / .5); q.scale.set(b * (1 + (1 - am) * .55), b * am, b * (1 + (1 - am) * .55));
        c.position.set(sai * 2.2, 5.5 - cai * 4.45 + sai * 4 + (k > .16 && k < .4 ? S((k - .16) / .24 * Math.PI) * .25 : 0), .1); c.rotation.set(0, .3 + sai * 5, sai * 2.5); c.visible = sai < 1; r.visible = k > .16; po.forEach((m, i) => { const a = i / 9 * PI2, h = lim1((k - .16) / .6); m.visible = h > 0 && h < 1; m.position.set(C(a) * (.7 + h * 1.4), .2 + h * .35, S(a) * (.7 + h * 1.4)); m.scale.setScalar(.3 * (1 - h) + .08); m.material.opacity = .85 * (1 - h); }); e2.forEach((s, i) => { const a = t * 4 + i * 2.1; s.visible = k > .3; s.position.set(C(a) * .9, 1.25 + (k > 1 ? 1 : 0), S(a) * .9); s.scale.setScalar(.4); }); };
    },
    /* Zeca: caixa de som, ondas no chão e notas; o boneco dança sem querer */
    som(g) {
      const o = [0, 1, 2].map(i => { const m = anel(1, .13, ['#ffc400', '#ff3d6e', '#1c74e0'][i], .8); m.position.y = .08; g.add(m); return m; }), n = ['♪', '♫', '♪', '♫', '♪'].map((x, i) => placa(x, ['#ffd400', '#ff5fa8', '#5fd4ff', '#8ce04a', '#ffffff'][i], g)), c = peca('som', g, 1.15);
      return (k, t) => { o.forEach((m, i) => { const h = (t * 1.1 + i / 3) % 1; m.scale.setScalar(.6 + h * 1.6); m.material.opacity = .85 * (1 - h); }); n.forEach((s, i) => { const a = t * 2.6 + i / 5 * PI2; s.position.set(C(a) * 1.2, 1.5 + S(t * 5 + i * 2) * .5, S(a) * 1.2); s.scale.setScalar(.62 * mola(k / .3)); s.material.rotation = S(t * 6 + i) * .3; }); const b = Math.abs(S(t * 7.4)); c.position.set(0, 3 + b * .16, 0); c.scale.set(1 + b * .12, 1 + b * .16, 1); };
    },
    /* Júlia: chuva de números e um ponto de interrogação na cabeça */
    conta(g) {
      const n = ['7', '%', '3', '+', '9', 'x', '5', '='].map((x, i) => placa(x, ['#2ee6c8', '#ffd400', '#ff7fb0', '#ffffff'][i % 4], g)), q1 = placa('?', '#ffd400', g, '#0b4d56'), c = peca('conta', g, 1);
      return (k, t, q) => { const e = mola(k / .3); n.forEach((s, i) => { const a = (i % 2 ? -1 : 1) * t * 2 + i / 8 * PI2, h = (t * .45 + i * .37) % 1; s.position.set(C(a) * (1.05 + .15 * S(i)), 2.5 - h * 2.2, S(a) * 1.05); s.scale.setScalar(.5 * e); s.material.opacity = Math.min(1, h * 7, (1 - h) * 5); }); q1.position.set(0, 2.95 + Math.abs(S(t * 5)) * .16, 0); q1.scale.setScalar(.95 * e); c.position.set(C(t * 1.7) * 1.35, 1.9, S(t * 1.7) * 1.35); q.rotation.z = S(t * 2.4) * .08; };
    },
    /* Léo: a bola quica na cabeça, outras duas pelo chão */
    bola(g) {
      const b = peca('bola', g, 1.05), m = [0, 1].map(() => peca('bola', g, .7)), e = [0, 1, 2, 3].map(() => placa('★', '#ffe11a', g)), r = anel(1, .12, '#7ddb3a', .8); r.position.y = .08; g.add(r);
      return (k, t, q, z) => { const h = Math.abs(S(k * 6.2)), bate = Math.pow(1 - h, 6); b.position.set(S(k * 3) * .12, 2.35 + h * 1.0, 0); b.rotation.set(k * 9, k * 4, 0); q.scale.set(z * (1 + bate * .12), z * (1 - bate * .16), z * (1 + bate * .12)); m.forEach((o, i) => { const a = t * 3.4 + i * Math.PI; o.position.set(C(a) * 1.25, .28 + Math.abs(S(t * 7 + i)) * .6, S(a) * 1.25); o.rotation.set(t * 8, 0, t * 6); }); e.forEach((s, i) => { const w = lim1(k / .45); s.visible = w < 1; const a = i / 4 * PI2 + .4; s.position.set(C(a) * w * 1.6, 2.2 + S(a) * w * 1.2, .5); s.scale.setScalar(.6 * (1 - w * .5)); }); r.scale.setScalar(1 + bate * .3); r.material.opacity = .3 + bate * .5; };
    },
  };
  /* o que o boneco faz enquanto está preso no efeito: [ação, velocidade do relógio, cara] */
  const POSE = { gelo: ['tonto', 0, 'susto'], raio: ['tonto', 5, 'susto'], vento: ['tonto', 2, 'tonto'], sono: ['parado', .5, 'cansado'], chinelo: ['parado', 1, 'susto'], som: ['festa', 1, 'grita'], conta: ['parado', 1.6, 'tonto'], bola: ['tonto', 1, 'tonto'] };
  const DURA = .75; // segundos do estouro na tela
  const bolinha = new THREE.SphereGeometry(1, 9, 7), raio0 = new THREE.CylinderGeometry(.035, .035, 1, 5), raio1 = new THREE.CylinderGeometry(.06, .06, 1, 5), caco = new THREE.TetrahedronGeometry(.17);

  const solta = (fx, x, y, z, n) => { if (CALMO) n = Math.min(n, 5); for (let i = 0; i < n; i++) { const a = i / n * PI2, m = new THREE.Mesh(caco, matCaco(fx)); m.position.set(x + C(a) * .5, y + Math.random() * 1.2, z + S(a) * .5); cena.add(m); cacos.push({ m, vx: C(a) * (2 + Math.random() * 2), vy: 2.5 + Math.random() * 3, vz: S(a) * (2 + Math.random() * 2), t: .8 }); } }, mc = {}, matCaco = fx => mc[fx] ||= cru(COR[fx]);
  const pega = (i, fx) => { let e = vit[i][fx]; if (!e) { const g = new THREE.Group(); g.visible = false; if (fx !== 'chinelo' && fx !== 'bola') g.scale.setScalar(1.16); cena.add(g); const passo = FAZ[fx](g); e = vit[i][fx] = { g, passo }; } return e; };
  /* desenho do chão: raios em volta e o símbolo do especial repetido na roda. Branco, tingido pela cor de cada um */
  const SIMB = {
    gelo(c) { for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * PI2 / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -30); c.moveTo(-9, -26); c.lineTo(0, -17); c.lineTo(9, -26); c.stroke(); c.restore(); } },
    raio(c) { c.beginPath(); [[6, -32], [-16, 4], [-2, 4], [-8, 32], [17, -7], [3, -7]].forEach(p => c.lineTo(...p)); c.fill(); },
    vento(c) { c.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .36, r = 2 + i * .75; c.lineTo(C(a) * r, S(a) * r); } c.stroke(); },
    sono(c) { c.beginPath(); c.arc(0, 0, 28, .6, PI2 - .6); c.arc(12, 0, 20, PI2 - .9, .9, true); c.fill(); },
    chinelo(c) { c.beginPath(); c.ellipse(0, 0, 15, 31, 0, 0, PI2); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(-14, 6); c.lineTo(0, -14); c.lineTo(14, 6); c.stroke(); c.globalCompositeOperation = 'source-over'; },
    som(c) { c.beginPath(); c.ellipse(-12, 20, 11, 8, -.3, 0, PI2); c.ellipse(16, 14, 11, 8, -.3, 0, PI2); c.fill(); c.beginPath(); c.moveTo(-3, 18); c.lineTo(-3, -24); c.lineTo(25, -30); c.lineTo(25, 12); c.stroke(); },
    conta(c) { c.beginPath(); c.moveTo(-18, 24); c.lineTo(18, -24); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 16, s * 16, 9, 0, PI2); c.stroke(); } },
    bola(c) { c.beginPath(); c.arc(0, 0, 28, 0, PI2); c.stroke(); c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(S(i * PI2 / 5) * 13, -C(i * PI2 / 5) * 13); c.fill(); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(S(i * PI2 / 5) * 13, -C(i * PI2 / 5) * 13); c.lineTo(S(i * PI2 / 5) * 28, -C(i * PI2 / 5) * 28); c.stroke(); } },
  }, selos = {};
  const selo = fx => selos[fx] ||= pintar(512, 512, c => { c.translate(256, 256); c.strokeStyle = c.fillStyle = '#fff'; c.lineCap = c.lineJoin = 'round'; c.globalAlpha = .3; for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 250, i * PI2 / 24, (i + .5) * PI2 / 24); c.fill(); } c.globalAlpha = 1; c.lineWidth = 5; for (const r of [150, 246]) { c.beginPath(); c.arc(0, 0, r, 0, PI2); c.stroke(); } c.lineWidth = 8; for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * PI2 / 8); c.translate(0, -198); SIMB[fx](c); c.restore(); } c.save(); c.scale(3.4, 3.4); c.lineWidth = 6; SIMB[fx](c); c.restore(); });
  const NF = 34, clarear = { blending: THREE.AdditiveBlending, side: THREE.DoubleSide }; let degrade = null; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), e4 = new THREE.Euler();
  /* o que só aparece no especial: parede de luz, desenho girando no chão, faíscas subindo, coluna e onda do estouro, jato até quem levou */
  const show = g => {
    degrade ||= pintar(8, 128, c => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.6, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,1)'); c.fillStyle = q; c.fillRect(0, 0, 8, 128); });
    const tubo = r2 => new THREE.CylinderGeometry(1, r2, 1, 48, 1, true).translate(0, .5, 0), chao = malha(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), cru('#fff', .9, { map: selo('gelo') }), g, 0, .06, 0), muro = malha(tubo(1), cru('#fff', .6, { map: degrade, ...clarear }), g, 0, .05, 0), coluna = malha(tubo(1), cru('#fff', .8, { map: degrade, ...clarear }), g, 0, .05, 0), ondas = [0, 1].map(() => malha(new THREE.TorusGeometry(1, .06, 8, 56).rotateX(Math.PI / 2), cru('#fff', .9), g, 0, .3, 0)), fa = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.13), cru('#fff', .95), NF); fa.frustumCulled = false; g.add(fa);
    const jato = new THREE.Group(); [.3, .13].forEach((r, i) => malha(new THREE.CylinderGeometry(r, r, 1, 10, 1, true), cru('#fff', i ? .95 : .5, i ? {} : clarear), jato)); jato.visible = false; cena.add(jato); return { chao, muro, coluna, ondas, fa, jato, tinge: [chao, muro, coluna, ...ondas, fa, jato.children[0]] };
  };
  let tela = null; const clarao = cor => { if (typeof document === 'undefined') return; if (!tela) { tela = document.createElement('div'); tela.id = 'clarao'; document.getElementById('tela').after(tela); } tela.style.background = `radial-gradient(circle at 50% 55%, ${cor}00 20%, ${cor} 100%)`; tela.animate?.([{ opacity: CALMO ? .22 : .75 }, { opacity: 0 }], { duration: CALMO ? 700 : 520, easing: 'ease-out' }); };
  const aro = i => { let a = avisos[i]; if (a) return a; const g = new THREE.Group(), disco = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), cru('#ffffff', .2)), borda = anel(1, .045, '#ffffff', 1), cresce = anel(1, .05, '#ffffff', .8); disco.position.y = .05; borda.position.y = .07; cresce.position.y = .08; g.add(disco, borda, cresce); g.visible = false; cena.add(g); return avisos[i] = { g, disco, borda, cresce, ...show(g), pecas: {}, fim: 0, fx: '', alvo: null }; };
  const base = g => g.userData.escala0 ??= g.scale.x;

  return {
    COR, POSE, solta,
    iniciar(c) { cena = c; for (let i = 0; i < 2; i++) aro(i); },
    /* desenha tudo uma vez na tela de carga para nada travar na estreia */
    todos() { for (const fx of STUNS) pega(0, fx); return [...Object.values(vit[0]).map(e => e.g), ...avisos.flatMap(a => [a.g, a.jato])]; },
    /* chamado depois de mover o boneco; volta o boneco ao normal quando acaba */
    preso(i, fx, p, t) {
      const at = vit[i].atual; if (at && (at.fx !== fx || at.p !== p)) { const b = base(at.p); at.p.scale.set(b, b, b); at.p.rotation.z = 0; at.p.position.y = ALTCHAO(at.p.position.x); const e = vit[i][at.fx]; e.g.visible = false; if (!fx && QUANTO[at.fx]) { solta(at.fx, at.p.position.x, .5, at.p.position.z, QUANTO[at.fx]); if (at.fx === 'gelo' && JG.tela === 'dia') som.efeito('quebraGelo'); } vit[i].atual = null; }
      if (!fx || !p) return; let a = vit[i].atual; if (!a) { a = vit[i].atual = { fx, p, t }; base(p); } const e = pega(i, fx); e.g.visible = p.visible; const y0 = ALTCHAO(p.position.x); e.g.position.set(p.position.x, y0, p.position.z); p.position.y = 0; e.passo(t - a.t, t, p, base(p)); p.position.y += y0;
    },
    /* círculo de aviso em volta de quem está usando; resta = segundos até soltar */
    aviso(i, fx, x, z, resta, dt, t) {
      const a = aro(i); if (resta > 0) { if (a.fx !== fx) { a.fx = fx; for (const o of [a.disco, a.borda, a.cresce, ...a.tinge]) o.material.color.set(COR[fx]); a.chao.material.map = selo(fx); } a.fim = 0; }
      if (resta <= 0 && a.fim <= 0) { a.g.visible = a.jato.visible = false; return; } const k = lim1(1 - resta / ESP.aviso), R = ESP.raio; a.g.visible = true; a.g.position.set(x, .12, z); let pc = a.pecas[a.fx]; if (!pc) { pc = a.pecas[a.fx] = peca(a.fx, a.g, 1.6); } for (const n in a.pecas) a.pecas[n].visible = n === a.fx && resta > 0;
      if (resta > 0) { a.disco.scale.set(R, 1, R); a.borda.scale.set(R, 1, R); a.cresce.scale.set(R * k + .01, 1, R * k + .01); a.disco.material.opacity = .24 + .16 * k + (CALMO ? 0 : .05 * S(t * 18)); a.borda.material.opacity = .95; a.cresce.material.opacity = .85; a.coluna.visible = a.ondas[0].visible = a.ondas[1].visible = a.jato.visible = false; a.muro.visible = a.chao.visible = a.fa.visible = true; a.chao.scale.set(R, 1, R); a.chao.rotation.y = t * (.5 + k * 2.6); a.chao.material.opacity = .45 + .45 * k; a.muro.scale.set(R, .5 + k * 2.3, R); a.muro.material.opacity = .35 + .4 * k + (CALMO ? 0 : .1 * S(t * 22));
        for (let j = 0; j < NF; j++) { const h = (t * (.7 + j % 5 * .12) + j * .37) % 1, w = j * 2.4 + t * 1.6, r = R * (j % 3 ? .97 : .35 + .5 * ((j * 7 % 10) / 10)) * (j % 3 ? 1 : 1 - k * .7); m4.compose(v1.set(C(w) * r, .1 + h * (1.6 + k * 2), S(w) * r), q4.setFromEuler(e4.set(t * 5 + j, t * 4, 0)), v2.setScalar((1 - h) * (.7 + k))); a.fa.setMatrixAt(j, m4); } a.fa.instanceMatrix.needsUpdate = true; pc.position.set(0, 2.9 + k * .5, 0); pc.scale.setScalar(.6 + k * .8); pc.rotation.y = t * 5; }
      else { a.fim -= dt; const q = lim1(1 - a.fim / DURA), s1 = 1 - Math.pow(1 - q, 3); a.muro.visible = a.fa.visible = a.chao.visible = a.coluna.visible = true; a.chao.scale.set(R * (1 + s1 * .15), 1, R * (1 + s1 * .15)); a.chao.material.opacity = .95 * (1 - q); a.muro.scale.set(R * (.3 + s1 * .8), 3.2 * (1 - q * .6), R * (.3 + s1 * .8)); a.muro.material.opacity = .9 * (1 - q); a.coluna.scale.set(1.5 * (1 - q * .7), 3 + s1 * 9, 1.5 * (1 - q * .7)); a.coluna.material.opacity = .85 * (1 - q);
        a.ondas.forEach((o, j) => { const w = lim1(q * 1.5 - j * .3), e = R * (.15 + 1.05 * (1 - Math.pow(1 - w, 2))); o.visible = w > 0 && w < 1; o.scale.set(e, 1 + (1 - w) * 5, e); o.position.y = .25 + j * .5; o.material.opacity = 1 - w; }); for (let j = 0; j < NF; j++) { const w = j * 2.4, r = R * s1 * (.45 + (j * 7 % 10) / 14); m4.compose(v1.set(C(w) * r, .4 + S(q * Math.PI) * (1 + j % 4 * .8), S(w) * r), q4.setFromEuler(e4.set(t * 9 + j, t * 7, 0)), v2.setScalar(2.3 * (1 - q) + .01)); a.fa.setMatrixAt(j, m4); } a.fa.instanceMatrix.needsUpdate = true;
        const al = a.alvo, J = q * DURA / .3; a.jato.visible = !!al && J < 1; if (a.jato.visible) { v1.set(x, 1.4, z); v2.set(al.x, 1.3, al.z).sub(v1); const L = Math.max(.1, v2.length()), pt = Math.min(1, J * 2.4); a.jato.position.copy(v1).addScaledVector(v2, pt * .5); a.jato.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.normalize()); a.jato.scale.set(1.5 * (1 - J) + .05, L * pt, 1.5 * (1 - J) + .05); } a.disco.material.opacity = .4 * (1 - q); a.borda.material.opacity = 0; a.cresce.material.opacity = 1 - q; a.cresce.scale.set(R * (.2 + s1 * .8), 1, R * (.2 + s1 * .8)); }
    },
    /* alvo = quem levou, ou nada se todo mundo escapou */
    estoura(i, alvo) { const a = aro(i); a.fim = DURA; a.alvo = alvo || null; clarao(COR[a.fx] || '#ffffff'); solta(a.fx, a.g.position.x, .6, a.g.position.z, 16); if (alvo) solta(a.fx, alvo.x, 1, alvo.z, 14); },
    para(i) { const a = aro(i); a.fim = 0; a.g.visible = a.jato.visible = false; },
    quadro(dt) { for (let i = cacos.length - 1; i >= 0; i--) { const o = cacos[i]; o.t -= dt; if (o.t <= 0) { cena.remove(o.m); cacos.splice(i, 1); continue; } o.vy -= 12 * dt; o.m.position.x += o.vx * dt; o.m.position.y = Math.max(.1, o.m.position.y + o.vy * dt); o.m.position.z += o.vz * dt; o.m.rotation.x += dt * 9; o.m.rotation.y += dt * 7; o.m.scale.setScalar(Math.min(1, o.t * 3)); } },
  };
})();
