'use strict';
/* OLHA A ÁGUA! · cena.js — tudo que aparece em 3D e por cima dele: câmera, carros, gente, balões, efeitos.
   Lê a rua (Rua ou RuaRemota) e não muda regra nenhuma. */
const $ = id => document.getElementById(id);
const CALMO = matchMedia('(prefers-reduced-motion:reduce)').matches, mix = (a, b, k) => a + (b - a) * k, R$ = n => 'R$\u00a0' + Math.round(n).toLocaleString('pt-BR');
const V3 = THREE.Vector3;

const Cena = {
  t: 0, W: 1, H: 1, escala: 1, foco: 'capa', tremor: 0, arrasto: 0, perto: false, hora: .2, horaAlvo: .2, gritaT: [0, 0], usaT: [0, 0], festaT: [0, 0], humorSema: 'normal', falaT: 0, quem: ['dinho', 'keila'], visual: [VISUAL0(), VISUAL0()],
  vivos: new Map(), piscina: {}, bal: new Map(), motoAviso: new Map(), papel: [], aux: new THREE.Object3D(), elenco: {}, coisas: new Map(), cargaAnt: ['', ''],

  montar() {
    this.ren = new THREE.WebGLRenderer({ canvas: $('tela'), antialias: true, powerPreference: 'high-performance' }); this.ren.debug.checkShaderErrors = !!window.PARADO; /* conferir erro a cada efeito trava a tela; só nos testes */ this.cena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(34, 1, .5, 240);
    let placa = ''; try { const g = this.ren.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); placa = x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) {}
    const pequena = Math.min(screen.width, screen.height) < 500, semPlaca = /swiftshader|llvmpipe|basic render|software/i.test(placa), leve = P.graf === 'leve' || P.graf !== 'alta' && (pequena || semPlaca); this.leve = leve; this.cen = new Cenario(this.cena, this.ren, { qualidade: leve ? 'leve' : 'alta' }); { const c = this.cen, ap = c.aplicar; c.aplicar = (...a) => { const r = ap.apply(c, a); this.tempera(); return r; }; c.aplicar(); } this.sombraCheia = Math.min(leve ? 1536 : 3072, this.ren.capabilities.maxTextureSize); this.cen.luzDia.shadow.mapSize.set(this.sombraCheia, this.sombraCheia); if (P.graf === 'leve') this.graduar(3); this.cen.aoRelampago = () => { som.efeito('trovao'); if (JG.tela === 'dia') this.tremor = Math.max(this.tremor, .5); };
    const poe = (o, x, z, ry = 0) => { o.position.set(x, 0, z); o.rotation.y = ry; this.cena.add(o); return o; };
    this.sema = poe(Modelos.sema(), 6.3, -.9); this.isopor = poe(Modelos.isopor(), 8, 1.5, -.5); this.carr = {}; this.dog = poe(Modelos.cachorro(), 8.9, 3.4, -1); this.gilmar = poe(Modelos.pessoa('gilmar'), 9.6, -2.4, -.7); this.pombos = []; for (let i = 0; i < 5; i++) this.pombos.push(poe(Modelos.pombo(), -8.4 + i * .7, 4.6 + (i * 37 % 10) * .16, i * 1.9));
    const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.count = 0; this.cena.add(o); return o; }, chato = (c, op = .92) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false });
    const gp = new THREE.CircleGeometry(.17, 14).rotateX(-Math.PI / 2); this.trilha = [inst(gp, chato('#ffd400'), 60), inst(gp, chato('#ff5a6e'), 60)]; this.trilha.forEach((o, i) => o.position.y = .035 + i * .004);
    this.confete = inst(new THREE.PlaneGeometry(.17, .11), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 200); const cs = ['#ffd400', '#e4002b', '#0b4da2', '#2bd46f', '#ffffff']; for (let i = 0; i < 200; i++) this.confete.setColorAt(i, new THREE.Color(cs[i % 5]));
    const anel = (c, a, b) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 36).rotateX(-Math.PI / 2), chato(c, .85)); m.position.y = .045; this.cena.add(m); m.visible = false; return m; };
    this.alvoAro = anel('#ffd400', .5, .66); this.pe = [this.selo('30,139,255'), this.selo('255,49,72')]; this.bolha = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffe680', transparent: true, opacity: .22, depthWrite: false })); m.visible = false; this.cena.add(m); return m; });
    this.onda = this.selo();  this.ondaT = 0; this.cp = new V3(11, 5.5, 11); this.co = new V3(1, 1.6, -4); this.ap = new V3(); this.ao = new V3(); this.px = new V3(); this.fovA = 38;
  },
  /* ---------- novidades dos mundos: fregueses a pé, torcida, onda, cancelas, golpes, mercadoria no ar e no chão ---------- */
  gentePool: { feira: [], torcida: [] }, genteViva: new Map(), soltos: new Map(), golpeId: 0,
  pedestre(id, tipo, sem) { let g = this.genteViva.get(id); if (g) return g; const p = this.gentePool[tipo]; g = p.length > 13 || p.length && p.some(x => x.userData.sem === sem % 14) ? p.splice(Math.max(0, p.findIndex(x => x.userData.sem === sem % 14)), 1)[0] : Modelos.pedestre(sem % 14, tipo); g.userData.sem = sem % 14; g.userData.tipoP = tipo; g.visible = true; if (!g.parent) this.cena.add(g); this.genteViva.set(id, g); return g; },
  largaPedestre(id) { const g = this.genteViva.get(id); if (!g) return; g.visible = false; this.gentePool[g.userData.tipoP].push(g); this.genteViva.delete(id); },
  produtoNoAr(id, item) { let g = this.soltos.get(id); if (!g) { g = Modelos.produto(item); g.scale.setScalar(1.5); this.cena.add(g); this.soltos.set(id, g); } return g; },
  mundo(dt) {
    const r = JG.rua, t = this.t, dia = r && (JG.tela === 'dia' || JG.tela === 'pausa') && !r.dia.vitrine, ok = new Set(), oks = new Set(), c = this.cen;
    if (dia) {
      for (const e of r.gente) { ok.add(e.id); const g = this.pedestre(e.id, 'feira', e.semente); g.position.set(e.x, 0, e.z); const d = ((e.dir - g.rotation.y + Math.PI * 5) % (Math.PI * 2)) - Math.PI; g.rotation.y += d * Math.min(1, dt * 9); const q = e.ped[0]; g.userData.anima(t, dt, { vel: e.v || e.anda || 0, acao: e.v || e.anda ? 'anda' : q && (q.est === 'espera' || q.est === 'atende') ? 'chama' : q && q.est === 'feito' ? 'pula' : 'parado' }); }
      for (const b of r.turma) for (let i = 0; i < b.n; i++) { const q = r.torcedor(b, i), id = b.id * 10 + i + .5; if (!q) continue; ok.add(id); const novo = !this.genteViva.has(id), g = this.pedestre(id, 'torcida', b.semente + i * 5); g.position.set(q.x, 0, q.z); const alvo = Math.atan2(q.dx, q.dz), d = ((alvo - g.rotation.y + Math.PI * 5) % (Math.PI * 2)) - Math.PI; g.rotation.y = novo ? alvo : g.rotation.y + d * Math.min(1, dt * 10); g.userData.anima(t + i * .13, dt, { vel: 1.2, acao: 'anda' }); }
      for (const o of r.voo) { oks.add('v' + o.id); const g = this.produtoNoAr('v' + o.id, o.item), k = lim(o.t / o.T, 0, 1), B = r.v[o.para]; g.position.set(mix(o.x, B.x, k), 1.5 + Math.sin(k * Math.PI) * 5, mix(o.z, B.z, k)); g.rotation.set(t * 7, t * 5, 0); }
      for (const o of r.chao) if (o.tipo === 'solto') { oks.add('s' + o.id); const g = this.produtoNoAr('s' + o.id, o.item); g.position.set(o.x, (g.userData.raio || .2) * 1.5, o.z); g.rotation.x += (o.vz || 1) * dt * 2.4; }
      for (const o of r.caixotes) { oks.add('c' + o.id); let g = this.soltos.get('c' + o.id); if (!g) { g = Modelos.caixote(); g.scale.set(1.05, 1.45, 1.05); g.userData.y = 7; this.cena.add(g); this.soltos.set('c' + o.id, g); } g.userData.y = Math.max(0, g.userData.y - dt * 26); g.position.set(FAIXAS[o.f], g.userData.y, o.z); g.rotation.z = o.t < 1 ? Math.sin(t * 40) * .02 : 0; }
      if (r.dia.onda) c.onda?.(r.mar.k); if (r.dia.pedagio) for (let f = 0; f < 3; f++) c.cancela?.(f, r.canc[f].k);
    } else { if (this.ondaAnt) c.onda?.(0); if (JG.lugar === 'pedagio' && r) for (let f = 0; f < 3; f++) c.cancela?.(f, r.fase === 'vermelho' || r.fase === 'amarelo' ? 0 : 1); }
    this.ondaAnt = dia && r.dia.onda; for (const id of [...this.genteViva.keys()]) if (!ok.has(id)) this.largaPedestre(id); for (const [id, g] of this.soltos) if (!oks.has(id)) { this.cena.remove(g); this.soltos.delete(id); }
    // golpe do chefe: corredor que pisca, sombra do caixote e brilho de quem está na raça
    const g = dia && r.golpe, pisca = .35 + .35 * Math.sin(t * 16); if (!this.raia) { const m = (w, h, cor) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .5, depthWrite: false, toneMapped: false })); o.position.y = .06; o.visible = false; this.cena.add(o); return o; }; this.raia = m(1.15, 33, '#ff2d49'); this.sombraC = m(2.4, 1.2, '#160f22'); this.halo = m(2.2, 2.2, '#ffd505'); this.halo.material.map = pintar(128, 128, x => { const q = x.createRadialGradient(64, 64, 8, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }); }
    this.raia.visible = !!(g && g.tipo === 'rasante'); if (this.raia.visible) { this.raia.position.set(CORR[g.c], .06, -14.3); this.raia.material.opacity = CALMO ? .4 : pisca; } this.sombraC.visible = !!(g && g.tipo === 'caixote' && g.est === 'aviso'); if (this.sombraC.visible) { const k = lim(1.2 - g.t / 1.5, .25, 1); this.sombraC.position.set(FAIXAS[g.f], .07, g.z); this.sombraC.scale.set(k, 1, k); this.sombraC.material.opacity = .35 + .4 * k; }
    const br = dia && r.v.find(v => v.raca > 0) || g && g.tipo === 'raca' && r.v[g.i]; this.halo.visible = !!br; if (br) { this.halo.position.set(br.x, .08, br.z); const k = 1.2 + Math.sin(t * 12) * .15; this.halo.scale.set(k, 1, k); this.halo.material.opacity = .9; }
    for (const [k, a] of this.avisos || []) { a.t -= dt; if (a.t <= 0 || !dia) { a.el.remove(); this.avisos.delete(k); continue; } const [x, y] = this.naTela(a.x, a.y, a.z); a.el.style.transform = `translate3d(${lim(x, 60, this.W - 60).toFixed(1)}px,${lim(y, 120, this.H - 140).toFixed(1)}px,0)`; }
  },
  avisos: new Map(),
  /* plaquinha presa num ponto da rua */
  placa(k, txt, x, y, z, seg = 1.6) { const v = this.avisos.get(k); if (v) v.el.remove(); const el = document.createElement('div'); el.className = 'mt av'; el.textContent = _(txt); $('baloes').append(el); this.avisos.set(k, { el, x, y, z, t: seg }); },
  aviso(tipo, txt) { this.placa(tipo, txt, -5.4, .5, -8, 1.7); }, avisoTorcida(g) { this.placa('torcida' + g.id, 'Torcida!', CORR[g.c], .8, g.vem ? -24 : -4, 1.8); }, avisoFaixa(f) { this.placa('faixa' + f, 'Abriu!', FAIXAS[f], 1.6, 1, 1.5); },
  /* onde o clique bate no chão */
  noChao(px, py) { const v = this.px.set(px / this.W * 2 - 1, 1 - py / this.H * 2, .5).unproject(this.cam).sub(this.cam.position), k = -this.cam.position.y / v.y; if (!(k > 0)) return null; const x = this.cam.position.x + v.x * k, z = this.cam.position.z + v.z * k; return Math.abs(x) < 8.5 && z < 4 && z > -34 ? { x, z } : null; },
  marca(x, z) { this.onda.position.set(x, .05, z); this.ondaT = .22; },
  /* têmpera da luz, por cima da tabela de horas do cenário: sol de fim de tarde de dia, noite azul com luz creme (o roxo engolia carro e gente) */
  tempera() {
    const c = this.cen, sol = c.luzDia, h = c.hemi, L = this.luzes || (this.luzes = ['#ffb868', '#ffe6cf', '#ffc890', '#ffe9c4', '#4f8dff', '#4a5a80'].map(x => new THREE.Color(x))), nt = lim((c._h[6] - .6) / .35, 0, 1), q = (1 - lim(c._h[6] / .6, 0, 1)) * (1 - c._c[2]);
    sol.color.lerp(L[0], .36 * q).lerp(L[3], .8 * nt); sol.intensity *= 1 + .05 * q + .85 * nt; h.color.lerp(L[1], .28 * q).lerp(L[4], .7 * nt); h.groundColor.lerp(L[2], .34 * q).lerp(L[5], .75 * nt); h.intensity *= 1 - .08 * nt; this.ren.toneMappingExposure = 1.05 + .04 * nt;
  },
  /* marca de tinta no asfalto: aro branco, aro na cor da pessoa e um clarão macio; sem cor, a onda do grito */
  selo(cor) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: pintar(256, 256, c => {
      const aro = (r, l, k) => { c.strokeStyle = k; c.lineWidth = l; c.beginPath(); c.arc(128, 128, r, 0, 7); c.stroke(); }; if (!cor) { aro(112, 13, '#fff'); aro(92, 9, 'rgba(255,213,5,.95)'); aro(74, 6, 'rgba(255,255,255,.55)'); return; }
      const g = c.createRadialGradient(128, 128, 20, 128, 128, 127); g.addColorStop(0, `rgba(${cor},.5)`); g.addColorStop(.6, `rgba(${cor},.42)`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(0, 0, 256, 256); aro(82, 10, '#fff'); aro(70, 15, `rgb(${cor})`);
    }) })); m.position.y = .045; m.visible = false; this.cena.add(m); return m;
  },
  /* contorno de adesivo em quem joga: a mesma malha, alguns pixels maior, pintada de branco por baixo da pessoa */
  tinta: new THREE.ShaderMaterial({ depthWrite: false, uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: 2.2 } }, vertexShader: 'uniform vec2 uRes; uniform float uPx; void main(){ vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); vec2 d=(projectionMatrix*vec4(normalMatrix*normal,0.)).xy*uRes; p.xy+=d/max(length(d),1e-4)*uPx*2./uRes*p.w; gl_Position=p; }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' }),
  contorno(g, on) {
    let l = g.userData.adesivo; if (!l) { if (!on) return; l = g.userData.adesivo = []; const ms = []; g.traverse(o => o.isMesh && ms.push(o)); for (const o of ms) { o.renderOrder = 2; const m = new THREE.Mesh(o.geometry, this.tinta); m.renderOrder = 1; m.matrixAutoUpdate = false; m.raycast = () => {}; o.add(m); l.push(m); } }
    for (const m of l) { m.visible = on; if (on) m.geometry = m.parent.geometry; }
  },
  /* nitidez: desenha maior que a tela e reduz, para a borda sair lisa. O nível desce um degrau por vez quando o aparelho não acompanha */
  NIVEIS: [[1, 2], [.86, 2], [.74, 2], [.74, 1], [.6, 1], [.5, 0]], nivel: 0,
  nitidez() { const d = devicePixelRatio || 1, W = innerWidth, H = innerHeight, alvo = Math.min(2, this.leve ? Math.max(1.25, d) : Math.max(1.7, d)), teto = Math.sqrt((this.leve ? 3.2e6 : P.graf === 'alta' ? 8.6e6 : 6e6) / (W * H)); /* no Máximo, uma tela 4K fica inteira */ return Math.max(.7, Math.min(alvo, teto) * this.NIVEIS[this.nivel][0] * this.escala); },
  graduar(n) { n = lim(n, 0, this.NIVEIS.length - 1); if (n === this.nivel) return; const a = this.NIVEIS[this.nivel][1], b = this.NIVEIS[n][1]; this.nivel = n; if (a !== b) { const s = this.cen.luzDia; s.castShadow = b > 0; const m = b === 2 ? this.sombraCheia : 1024; if (s.shadow.mapSize.x !== m) { s.shadow.mapSize.set(m, m); if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } } } this.medir(); },
  medir() { this.W = innerWidth; this.H = innerHeight; this.deit = this.W >= 640 && this.W > this.H * 1.2; document.body.classList.toggle('deit', this.deit); document.body.classList.toggle('baixa', this.deit && this.H < 520); this.encaixe = 0; this.ren.setPixelRatio(this.nitidez()); this.ren.setSize(this.W, this.H, false); this.tinta.uniforms.uRes.value.set(this.W, this.H); this.cam.aspect = this.W / this.H; this.cam.updateProjectionMatrix(); },
  desenhar() { this.ren.render(this.cena, this.cam); },
  /* ainda na tela de carga: desenha uma vez tudo que costuma nascer no meio da fase, porque a placa de vídeo só termina o serviço no primeiro desenho */
  estrear() {
    const volta = [], some = [], mostra = o => o && o.traverse(x => { volta.push([x, x.visible, x.frustumCulled]); x.visible = true; x.frustumCulled = false; }), novo = o => { o.position.set(0, -40, -10); this.cena.add(o); some.push(o); o.traverse(x => { x.frustumCulled = false; }); }; this.mundo(.001);
    for (const o of [this.confete, ...this.trilha, this.alvoAro, ...this.pe, ...this.bolha, this.onda, this.raia, this.sombraC, this.halo]) mostra(o); const inst = [this.confete, ...this.trilha], n = inst.map(o => o.count); inst.forEach(o => o.count = 1);
    try { for (const k of ORDEM) novo(Modelos.produto(k)); novo(Modelos.caixote()); novo(Modelos.casca()); novo(Modelos.poca()); for (const t of ['feira', 'torcida']) novo(Modelos.pedestre(0, t)); for (const t of ['moto', 'onibus', 'suv']) novo(Modelos.carro(t, 1)); this.contorno(this.pess[0], true); this.desenhar(); } catch (e) { console.error('estrear', e); }
    inst.forEach((o, i) => o.count = n[i]); for (const [o, v, f] of volta) { o.visible = v; o.frustumCulled = f; } for (const o of some) this.cena.remove(o); this.contorno(this.pess[0], false);
  },
  /* monta os efeitos da placa de vídeo em segundo plano, inclusive do que ainda está escondido, para nada travar quando aparecer. segura: lugar novo, a tela espera pronta (no máximo 2,5 s) com a imagem anterior */
  prepT: 0, prepN: 0, preparando() { return performance.now() < this.prepT; },
  preparar(segura) { const n = ++this.prepN; if (segura) this.prepT = performance.now() + 2500; try { this.ren.compileAsync(this.cena, this.cam).then(() => { if (n === this.prepN) this.prepT = 0; }); } catch (e) { this.prepT = 0; } },
  chuva(x, y, z, n, f = 1) { if (CALMO) n = Math.min(n, 6); for (let i = 0; i < n && this.papel.length < 200; i++) this.papel.push({ x, y, z, vx: (Math.random() - .5) * 5 * f, vy: (3 + Math.random() * 4) * f, vz: (Math.random() - .5) * 5 * f, a: Math.random() * 6, v: 1.1 + Math.random() * .8 }); },

  /* ---------- quem está em cena ---------- */
  pessoa(q, visual) { let g = this.elenco[q]; if (!g) { g = this.elenco[q] = Modelos.pessoa(q, { visual }); g.userData.vk = JSON.stringify(visual); this.cena.add(g); } else { const k = JSON.stringify(visual); if (g.userData.vk !== k) { g.userData.vk = k; g.userData.veste?.(visual); } } return g; },
  elencar(q0, v0, q1, v1) { // define os dois personagens; q1 pode faltar
    this.quem = [q0, q1]; this.visual = [{ ...VISUAL0(), ...v0 }, { ...VISUAL0(), ...v1 }]; for (const k in this.elenco) this.elenco[k].visible = false; this.pess = [this.pessoa(q0, this.visual[0]), q1 && q1 !== q0 ? this.pessoa(q1, this.visual[1]) : null]; this.pess[0].visible = true; for (const k in this.carr) this.carr[k].visible = false;
    if (q1) { if (!this.carr[q1]) { const c = this.carr[q1] = Modelos.carrinho(q1); c.position.set(-8, 0, 1.5); c.rotation.y = .5; this.cena.add(c); } this.carrinho = this.carr[q1]; } else this.carrinho = null; this.cargaAnt = ['-', '-'];
  },
  vestir(i, visual) { this.visual[i] = { ...VISUAL0(), ...visual }; if (this.pess[i]) this.pessoa(this.quem[i], this.visual[i]); this.cargaAnt[i] = '-'; },
  gente(dt) {
    const r = JG.rua, f = this.foco, t = this.t, palco = f === 'loja' || f === 'capa' || f === 'vitrine' || f === 'video';
    this.pess.forEach((g, i) => {
      if (!g) return; const u = g.userData, v = r && !r.dia.vitrine && r.v[i]; g.visible = i === 0 || palco || !!v || JG.temRival; if (this.carrinho && i) this.carrinho.visible = f !== 'capa' && f !== 'vitrine' && (!!v || JG.temRival);
      if (!v) { const P = f === 'loja' ? [[8, -.3, -.36], [7.5, -2.9, -.25]] : f === 'capa' ? this.palco : f === 'video' && this.palcoV ? this.palcoV : [[6.7, 1.7, -.4], [-6.7, 1.7, .4]], p = P[i]; g.position.set(p[0], 0, p[1]); g.rotation.y = p[2]; const a = this.festaT[i] > 0 ? 'festa' : f === 'loja' ? 'festa' : f === 'capa' && Math.sin(t * .7 + i * 2.4) > .72 ? 'grita' : p[3] || 'parado'; u.anima(t, dt, { vel: a === 'corre' ? 1 : 0, acao: a }); if (this.cargaAnt[i] !== 'x') { this.cargaAnt[i] = 'x'; u.carga?.(['agua', 'bala', 'oculos', 'picole', 'flor'].slice(0, 5 - i)); } return; }
      const enc = v.est === 'atende' && !v.acao?.car?.moto && !v.acao?.car?.pe ? (v.dir < 0 ? -.16 : .16) : 0, kk = Math.min(1, dt * 18); g.position.x = mix(g.position.x, v.x + enc, kk); g.position.z = mix(g.position.z, v.z, kk); if (Math.hypot(g.position.x - v.x, g.position.z - v.z) > 3) g.position.set(v.x, 0, v.z);
      let alvo = v.est === 'atende' || v.anda ? v.dir : v.naBase() ? (i ? .5 : -.5) : v.dir, d = ((alvo - g.rotation.y + Math.PI * 5) % (Math.PI * 2)) - Math.PI; g.rotation.y += d * Math.min(1, dt * 13);
      const a = this.gritaT[i] > 0 ? 'grita' : this.usaT[i] > 0 ? 'usa' : v.est === 'tonto' || v.est === 'empurra' ? 'tonto' : v.est === 'rasante' ? 'corre' : v.est === 'escorrega' ? 'escorrega' : v.est === 'atende' ? 'vende' : v.anda ? 'corre' : this.festaT[i] > 0 ? 'festa' : 'parado'; u.rosto?.(v.lento ? 'bravo' : v.seq >= 4 || a === 'festa' ? 'feliz' : 'normal'); u.anima(t, dt, { vel: v.anda ? (v.pique || v.est === 'rasante' ? 1.3 : v.lento ? .5 : 1) : 0, acao: a, coisa: this.usaQ[i] || undefined });
      const s = v.j.mao.join(); if (s !== this.cargaAnt[i]) { this.cargaAnt[i] = s; u.carga?.(v.j.mao.slice(0, 9)); }
    });
    for (let i = 0; i < 2; i++) { const g = this.pess[i], v = r && !r.dia.vitrine && r.v[i], on = !!(g && v && g.visible && JG.tela !== 'balanco'); this.pe[i].visible = on; if (g) this.contorno(g, on && f === 'rua' && (JG.locais === 2 || i === JG.meuI)); this.bolha[i].visible = on && !!v.figa; if (on) { this.pe[i].position.x = g.position.x; this.pe[i].position.z = g.position.z; const p = v.pique ? 1.25 + Math.sin(t * 20) * .12 : 1; this.pe[i].scale.set(p, 1, p); this.bolha[i].position.set(g.position.x, 1.1, g.position.z); if (v.pique && Math.random() < dt * 14) this.chuva(g.position.x, .3, g.position.z, 1, .4); } this.gritaT[i] = Math.max(0, this.gritaT[i] - dt); this.usaT[i] = Math.max(0, this.usaT[i] - dt); this.festaT[i] = Math.max(0, this.festaT[i] - dt); }
    this.sema.userData.anima?.(t); this.gilmar.visible = !(r && r.dia.infinito) && (JG.lugar === 'avenida' || f === 'gilmar' || f === 'vitrine'); this.gilmar.userData.anima(t, dt, { vel: 0, acao: f === 'loja' ? 'festa' : 'parado' }); this.dog.userData.anima?.(t, { vel: 0 }); this.pombos.forEach((p, i) => p.userData.anima?.(t + i * 1.7));
  },
  get palco() { return this.W > this.H ? [[7.35, 3.5, .55], [5.2, 1.9, .5]] : [[2.75, 3.3, .3], [.75, 1.9, .4]]; },
  desv: [0, 0], usaQ: [null, null],

  /* ---------- câmera: segue você até as fileiras do fundo ---------- */
  camera(dt) {
    const { W, H, ap, ao, t } = this, a = W / H, k = lim((a - .5) / 1.15, 0, 1), r = JG.rua, f = this.foco; let fov, s = 1 - Math.exp(-dt * 2.2);
    if (f === 'capa') { ap.set(mix(7.6, 10.2, k), mix(4.6, 4.4, k), mix(14.2, 11.6, k)); ao.set(mix(5.7, 2.6, k), mix(1.9, 1.9, k), mix(-1, -2.6, k)); if (W < H) { ap.set(5.6, 3.9, 14.6); ao.set(4.6, 2.3, -1); } ap.x += Math.sin(t * .14) * (W < H ? .35 : .7); fov = mix(48, 36, k); }
    else if (f === 'loja') { ap.set(mix(3.6, 5.4, k), mix(5.6, 3.8, k), mix(9, 6.4, k)); ao.set(mix(9.4, 10.2, k), mix(2.6, 2.2, k), -4.4); fov = mix(56, 42, k); }
    else if (f === 'sema') { ap.set(3.2, 4.3, mix(8, 8.7, k)); ao.set(4.4, mix(3.6, 4.2, k), -.9); fov = mix(44, 36, k); }
    else if (f === 'rival') { ap.set(-3.4, 3, mix(9.5, 7.6, k)); ao.set(mix(-6.6, -5, k), mix(1.1, 1.4, k), 1.4); fov = mix(42, 34, k); }
    else if (f === 'eu') { ap.set(3.4, 2.9, mix(9.5, 7.6, k)); ao.set(mix(6.6, 5.2, k), mix(1.1, 1.4, k), 1.4); fov = mix(42, 34, k); }
    else if (f === 'gilmar') { ap.set(5.4, 2.8, mix(5.4, 4, k)); ao.set(mix(9.5, 8, k), mix(1.1, 1.4, k), -2.4); fov = mix(42, 34, k); }
    else if (f === 'vitrine') { ap.set(mix(-9, -8.4, k), mix(9, 8, k), mix(17, 16, k)); ao.set(0, mix(1, 1.5, k), mix(-10, -9, k)); ap.x += Math.sin(t * .15) * 1.5; fov = mix(44, 36, k); }
    else if (f === 'video') { const q = this.camV; ap.set(...q.pos); ao.set(...q.olha); fov = q.fov; s = q.corta ? 1 : 1 - Math.exp(-dt * (q.vel || 3)); q.corta = false; }
    else {
      const vs = r ? (JG.locais === 2 ? r.v : [JG.eu()]) : [{ x: 6.7, z: TRAV }]; let x = 0, z = 0; for (const v of vs) { x += v.x / vs.length; z += v.z / vs.length; } const perto = this.perto && JG.locais < 2; if ((this.encaixe -= dt) <= 0) { this.encaixe = 1.2; this.encaixar(k); } const E = this.E; this.arrasto *= Math.exp(-dt * (this.segura ? 0 : .5));
      if (perto) { const vai = lim(-(z - TRAV) * .84, 0, 24) + this.arrasto, lado = x * .5; ap.set(mix(1.2, 4, k) + lado, mix(20, 13.5, k), mix(15.5, 13.5, k) - vai); ao.set(lado, 0, mix(-3.4, -2.6, k) - vai); fov = mix(38, 34, k); }
      else { const vai = lim(-(z - TRAV) * .1, 0, 3) + this.arrasto; ap.set(E.px + x * .05, E.py, E.pz - vai); ao.set(E.ox + x * .05, 0, E.oz - vai); fov = E.fov; } s = 1 - Math.exp(-dt * 3.4);
    }
    if (H < 520 && (f === 'eu' || f === 'rival' || f === 'gilmar')) ao.y -= .62; // celular deitado: a fala cobre a parte de baixo
    this.cp.lerp(ap, s); this.co.lerp(ao, s); this.fovA = mix(this.fovA, fov, s); if (Math.abs(this.cam.fov - this.fovA) > .01) { this.cam.fov = this.fovA; this.cam.updateProjectionMatrix(); } const c = this.cam, D = this.desv, capa = f === 'capa', dx = !capa ? 0 : W < H ? -.4 : this.deit && H < 520 ? .2 : 0, dy = capa && W < H ? (H < 720 ? .12 : .075) : 0; D[0] = dt > 9 ? dx : mix(D[0], dx, s); D[1] = dt > 9 ? dy : mix(D[1], dy, s); if (Math.abs(D[0]) > .002) c.setViewOffset(W, H, W * D[0], H * D[1], W, H); else if (c.view) c.clearViewOffset(); c.position.copy(this.cp); if (this.tremor > 0 && !CALMO) { c.position.x += (Math.random() - .5) * this.tremor * .5; c.position.y += (Math.random() - .5) * this.tremor * .5; } c.lookAt(this.co); c.updateMatrixWorld();
    const rua = f === 'rua', dt2 = W > H; this.sema.position.set(rua ? (dt2 ? 9.1 : 7.5) : 6.3, 0, rua ? (dt2 ? -3.2 : -6.4) : -.9); this.sema.visible = !(rua && this.perto);
  },
  /* acha a câmera que mostra as quatro fileiras inteiras entre o placar e o painel, em qualquer tela */
  encaixe: 0, E: { px: 3, py: 26, pz: 19, ox: .3, oz: -8, fov: 38 },
  encaixar(k) {
    const { W, H, deit } = this, c = this.camT || (this.camT = new THREE.PerspectiveCamera()), q = n => { const r = $(n).getBoundingClientRect(); return !$('hud').hidden && r.height ? r.top : H * .82; }, dois = JG.locais === 2, yT = deit ? 58 : 62 + 50, yB = deit ? H - 16 : dois ? q('duo') - 6 : q('caixaP') - 8, yP = deit ? H - 14 : dois ? yB : P.ctrl === 'analogico' ? yB : q('grito') + 4; c.aspect = W / H; const p = this.px, y = (a, b, d) => (1 - p.set(a, b, d).project(c).y) / 2 * H, x = (a, b, d) => (p.set(a, b, d).project(c).x + 1) / 2 * W;
    const px = dois ? .2 : mix(1.4, 4.2, k), py = mix(27, 21, k), pz0 = mix(18, 16, k), ox = dois ? 0 : mix(.15, .5, k), incl = mix(26, 22.5, k), margem = deit ? Math.min(300, W * .27) : dois ? 8 : -6; let bom = null;
    for (let fov = 22; fov <= 64; fov += 1) { c.fov = fov; c.updateProjectionMatrix(); let lo = -16, hi = 16; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; c.position.set(px, py, pz0 + m); c.lookAt(ox, 0, pz0 + m - incl); c.updateMatrixWorld(); y(0, 0, .5) <= yB && y(6.7, 0, TRAV + .5) <= yP ? hi = m : lo = m; } c.position.set(px, py, pz0 + hi); c.lookAt(ox, 0, pz0 + hi - incl); c.updateMatrixWorld(); bom = { px, py, pz: pz0 + hi, ox, oz: pz0 + hi - incl, fov }; if (y(-3.6, 2.2, -21.5) >= yT && x(7.5, 0, TRAV) <= W - margem && x(JG.temRival || k > .3 ? -7.4 : -5.8, 0, TRAV) >= margem) break; } this.E = bom;
  },
  naTela(x, y, z) { this.px.set(x, y, z).project(this.cam); return [(this.px.x + 1) / 2 * this.W, (1 - this.px.y) / 2 * this.H, this.px.z]; },

  /* ---------- carros ---------- */
  noite() { const d = JG.rua && JG.rua.dia; return !!(d && (d.noite || d.clima === 'temporal' || d.clima === 'chuva' || d.clima === 'neblina')) || this.hora > .74; },
  modelo(c) { let g = this.vivos.get(c.id); if (g) return g; const pi = this.piscina[c.tipo] = this.piscina[c.tipo] || []; g = pi.length > (c.tipo === 'moto' ? 1 : 3) ? pi.splice(Math.floor(Math.random() * pi.length), 1)[0] : Modelos.carro(c.tipo, c.semente); g.visible = true; g.userData.tipoV = c.tipo; g.userData.hum = ''; if (!g.parent) this.cena.add(g); this.vivos.set(c.id, g); g.userData.farois?.(this.noite()); return g; },
  guardar(id) { const g = this.vivos.get(id); if (!g) return; g.visible = false; (this.piscina[g.userData.tipoV] = this.piscina[g.userData.tipoV] || []).push(g); this.vivos.delete(id); },
  carros(dt) {
    const ok = new Set(), r = JG.rua; if (r) for (const l of [...r.carros, r.motos]) for (const c of l) { if (c.tipo === 'barraca') continue;
      ok.add(c.id); const g = this.modelo(c), u = g.userData, dv = (c.v - (c.va ?? c.v)) / Math.max(dt, .001); c.va = c.v; c.inc = c.tipo === 'bonde' ? 0 : mix(c.inc || 0, lim(dv * .1, -1, 1), Math.min(1, dt * 7)); g.position.set(c.x, (this.cen.altura ? this.cen.altura(c.z) : 0) + (c.v < .3 && !c.moto ? Math.sin(this.t * 34 + c.id) * .004 : 0), c.z); g.rotation.x = -c.inc * .035; if (c.moto) g.rotation.z = Math.sin(this.t * 5 + c.id) * .05 * Math.min(1, c.v / 4);
      u.anda?.(c.v * dt); u.janela?.(c.jan || 0); u.mao?.((c.mao || 0) * (.86 + .14 * Math.sin(this.t * 6 + c.id))); if (u.hum !== c.humor) { u.hum = c.humor; u.humor?.(c.humor); } u.anima?.(this.t);
    }
    for (const id of [...this.vivos.keys()]) if (!ok.has(id)) this.guardar(id);
    const vis = new Set(); if (r) for (const c of r.chao) { if (c.tipo === 'solto') continue; vis.add(c.id); let g = this.coisas.get(c.id); if (!g) { g = c.tipo === 'banana' ? Modelos.casca() : Modelos.poca(); g.position.set(c.x, 0, c.z); g.rotation.y = c.id; this.cena.add(g); this.coisas.set(c.id, g); g.userData.n = 0; } g.position.z = c.z; g.userData.n = Math.min(1, (g.userData.n || 0) + dt * 5); g.scale.setScalar(.2 + .8 * g.userData.n); } for (const [id, g] of this.coisas) if (!vis.has(id)) { this.cena.remove(g); this.coisas.delete(id); }
  },
  aquecer(l) { for (const c of l) { if (c.tipo === 'barraca') continue; const pi = this.piscina[c.tipo] = this.piscina[c.tipo] || []; if (pi.length < 4) { const g = Modelos.carro(c.tipo, (Math.random() * 1e6) | 0); g.visible = false; g.userData.tipoV = c.tipo; this.cena.add(g); pi.push(g); } } },

  /* ---------- balões, avisos e números ---------- */
  baloes() {
    const r = JG.rua, vivos = r && JG.tela === 'dia' ? r.todosPedidos() : [], ok = new Set(vivos), eu = r && JG.eu(), ord = v => v ? [v.acao, ...v.fila].filter(a => a && a.p).map(a => a.p) : [], meus = ord(eu), dele = r && r.v.find(v => v !== eu), delas = JG.locais === 2 ? ord(dele) : dele && dele.acao && dele.acao.p ? [dele.acao.p] : [], topo = this.deit ? 62 : 118, cheios = {};
    vivos.sort((a, b) => b.car.z - a.car.z);
    for (const p of vivos) {
      let b = this.bal.get(p); const c = p.car; if (!b) { b = document.createElement('button'); b.className = 'bal' + (p.grito ? ' grito' : ''); b.innerHTML = `<div class="q"><img alt="${_(ITENS[p.item].nome)}" src="${JG.icone[p.item]}"></div><i hidden></i><i class="rv" hidden></i><i class="x" hidden>x</i><i class="cad" hidden></i>`; b._i = p.item; if (p.ouro) b.classList.add('ouro'); b._n = b.children[1]; b._r = b.children[2]; b._x = b.children[3]; b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); JG.tocar(p); }); $('baloes').append(b); this.bal.set(p, b); }
      if (b._i !== p.item) { b._i = p.item; const im = b.querySelector('img'); im.src = JG.icone[p.item]; im.alt = _(ITENS[p.item].nome); b.classList.remove('troca'); void b.offsetWidth; b.classList.add('troca'); } const alt = c.pe ? 1.75 : this.vivos.get(c.id)?.userData.altura || 1.7; let [x, y] = this.naTela(c.x + (c.moto || c.pe ? 0 : .35), alt + .25, c.z - (CABE[c.tipo] ? p.dz : Math.min(1.7, c.len * .42))); const pista = this.naTela(c.x + 1.8, alt, c.z)[0] - this.naTela(c.x - 1.8, alt, c.z)[0]; let s = lim(pista / 68, .64, 1.06); const cima = y < topo;
      if (cima) { const n = cheios[c.f ?? 9] = (cheios[c.f ?? 9] || 0) + 1; y = topo + (n - 1) * 8; x += (n - 1) * 40 - 14; s *= .86; } // fila que ainda não cabe na tela: o balão espera na borda, e dá para tocar
      x = lim(x, 30, this.W - 30); b.classList.toggle('cima', cima); b.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(3)})`; b.style.zIndex = 500 + Math.round(c.z * 8);
      const at = p.est === 'atende', q = at ? r.v[p.por] : null, k = at ? 1 - (q ? q.t / (q.max || 1) : .5) : p.t / p.max; b.style.setProperty('--k', lim(k, 0, 1).toFixed(3)); b.style.setProperty('--c', k > .5 ? '#0a8f4d' : k > .25 ? '#ff9d00' : '#e4002b');
      const n = meus.indexOf(p), d = delas.includes(p), tx = n >= 0 ? String(n + 1) : ''; if (b._t !== tx) { b._t = tx; b._n.hidden = !tx; b._n.textContent = tx; b._x.hidden = !tx; b.classList.toggle('meu', !!tx); } if (b._d !== d) { b._d = d; b._r.hidden = !d; b._r.textContent = dele ? ELENCO_JOGO[dele.quem].nome.replace('Seu ', '')[0] : ''; } const gp = r.golpe, mira = !!(gp && gp.al && gp.al.includes(p) && gp.tipo !== 'leilao'); if (b._m !== mira) { b._m = mira; b.classList.toggle('mira', mira); const k = b.querySelector('.cad'); k.hidden = !mira; k.textContent = mira ? ELENCO_JOGO[r.v[gp.i].quem].nome.replace('Seu ', '')[0] : ''; k.classList.toggle('tranca', mira && gp.tipo === 'prosa'); } b.classList.toggle('at', at); b.classList.toggle('falta', JG.locais < 2 && !eu.j.mao.includes(p.item) && !(eu.j.estoque[p.item] > 0));
    }
    for (const [p, b] of this.bal) if (!ok.has(p)) { b.remove(); this.bal.delete(p); }
    for (const [m, b] of this.motoAviso) { if (!r || !r.motos.includes(m) || m.z > -7 || JG.tela !== 'dia') { b.remove(); this.motoAviso.delete(m); continue; } const [x, y] = this.naTela(CORR[m.c], 1.2, Math.max(m.z, -30)); b.style.transform = `translate3d(${x.toFixed(1)}px,${Math.max(150, y).toFixed(1)}px,0)`; }
    // ícones do que está valendo sobre cada um
    for (let i = 0; i < 2; i++) { const v = r && JG.tela === 'dia' && r.v[i], h = v ? (v.leve > 0 ? 'mao' : v.pique ? 'pique' : v.lento ? 'chiclete' : v.simp ? 'simpatia' : '') : ''; let e = this['efe' + i]; if (!e) { e = this['efe' + i] = document.createElement('div'); e.className = 'efe'; e.append(document.createElement('img')); $('baloes').append(e); } e.hidden = !h; if (h) { if (e._h !== h) { e._h = h; e.firstChild.src = JG.ic(h); } const [x, y] = this.naTela(v.x, 2.7, v.z); e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; } }
  },
  avisoMoto(m) { const b = document.createElement('button'); b.className = 'mt'; b.textContent = _('Moto!'); b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); JG.rua.tocarMoto(JG.eu(), m); som.efeito('toque'); }); $('baloes').append(b); this.motoAviso.set(m, b); },
  /* dois avisos no mesmo ponto não se cobrem: o mais novo sobe uma linha */
  pops: [],
  pop(x, y, z, txt, cls = '') { let [a, b] = this.naTela(x, y, z); const ag = performance.now(); this.pops = this.pops.filter(q => ag - q.t < 700); for (let i = 0; i < 3 && this.pops.some(q => Math.abs(q.a - a) < 120 && Math.abs(q.b - b) < 30); i++) b -= 32; this.pops.push({ a, b, t: ag }); const d = document.createElement('div'); d.className = 'pop ' + cls; d.style.transform = `translate3d(${lim(a, 60, this.W - 60)}px,${lim(b, 90, this.H - 60)}px,0)`; const s = document.createElement('span'); s.textContent = _(txt); d.append(s); $('baloes').append(d); setTimeout(() => d.remove(), 1150); },
  limpar() { for (const a of this.avisos.values()) a.el.remove(); this.avisos.clear(); for (const id of [...this.vivos.keys()]) this.guardar(id); for (const b of this.bal.values()) b.remove(); this.bal.clear(); for (const b of this.motoAviso.values()) b.remove(); this.motoAviso.clear(); for (const g of this.coisas.values()) this.cena.remove(g); this.coisas.clear(); this.cargaAnt = ['-', '-']; this.arrasto = 0; },

  quadro(dt, anda = true) {
    this.t += dt; this.tremor = Math.max(0, this.tremor - dt * 2.6); const d2 = anda ? dt : 0, r = JG.rua, aux = this.aux; this.falaT -= dt; this.sema.userData.fala?.(this.falaT > 0); this.hora += (this.horaAlvo - this.hora) * Math.min(1, dt * .8); this.cen.hora(this.hora); this.carros(d2); this.gente(d2); this.mundo(d2); this.camera(dt); this.cen.atualizar(dt, this.t, this.cam);
    for (let i = 0; i < 2; i++) { let n = 0; const e = r && JG.tela === 'dia' && r.v[i], mostra = e && e.rota.length && (e.acao || r.remota) && (JG.locais === 2 || e === JG.eu()); if (mostra) { let x = e.x, z = e.z, resto = .55 - (this.t * 2.4 % .55); for (const p of e.rota) { const d = Math.hypot(p.x - x, p.z - z); let s = resto; while (s < d && n < 60) { aux.position.set(mix(x, p.x, s / d), 0, mix(z, p.z, s / d)); aux.rotation.set(0, 0, 0); aux.scale.setScalar(1); aux.updateMatrix(); this.trilha[i].setMatrixAt(n++, aux.matrix); s += .55; } resto = s - d; x = p.x; z = p.z; } } this.trilha[i].count = n; this.trilha[i].instanceMatrix.needsUpdate = true; }
    const e = r && JG.tela === 'dia' && JG.eu(), al = e && e.rota.length && e.acao && e.acao.p ? e.rota[e.rota.length - 1] : null; this.alvoAro.visible = !!al; if (al) { this.alvoAro.position.set(al.x, .05, al.z); const s = 1 + Math.sin(this.t * 8) * .1; this.alvoAro.scale.set(s, 1, s); }
    if (this.ondaT > 0) { this.ondaT -= dt; const s = 1 + (1 - this.ondaT / .5) * 8; this.onda.visible = this.ondaT > 0; this.onda.scale.set(s, 1, s); this.onda.material.opacity = Math.max(0, this.ondaT * 1.7); }
    const P = this.papel; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.v -= dt; p.vy -= 9 * dt; p.vx *= .985; p.vz *= .985; p.x += p.vx * dt; p.y = Math.max(.04, p.y + p.vy * dt); p.z += p.vz * dt; p.a += dt * 9; if (p.v <= 0) P.splice(i, 1); } P.forEach((p, i) => { aux.position.set(p.x, p.y, p.z); aux.rotation.set(p.a, p.a * .7, p.a * .4); aux.scale.setScalar(Math.min(1, p.v * 2.4)); aux.updateMatrix(); this.confete.setMatrixAt(i, aux.matrix); }); this.confete.count = P.length; this.confete.instanceMatrix.needsUpdate = true;
    let mov = 0; if (r) for (const f of r.carros) for (const c of f) mov += c.v; som.rua(Math.min(1, mov / 60), r ? { chuva: 1, temporal: 2 }[r.dia.clima] || 0 : 0, JG.lugar, this.hora > .7); this.baloes();
  },
};
