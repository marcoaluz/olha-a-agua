'use strict';
/* OLHA A ÁGUA! · modelos.js
   Tudo que tem vida: carros, gente, Seu Semá, mercadoria, bicho e barraca. Global: Modelos.
   Cada modelo é montado por código com a Obra (junta peças numa malha só) e pintado por vértice;
   letreiro, placa, filete e rosto vêm de dois atlas desenhados em canvas. */
const Modelos = (() => {
const PI = Math.PI, TAU = PI * 2;
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), par = f => { f(1); f(-1); };
const _q = new THREE.Quaternion(), _e = new THREE.Euler();

/* acabamento de cada peça (vai no 4º canal da cor do vértice) */
const FOSCO = 0, BRILHO = .33, NEON = .41, REFLETE = .47, METAL = .66, PINTURA = 1;   // NEON e REFLETE acendem à noite (colete, luzinha)
const TINTA = 'tinta';                       // cor vem do material (a mesma geometria serve para todas as cores)
const PRETO = '#262a36', BORRACHA = '#2e323f', CROMO = '#e9eff5', CREME = '#fff3dc', BRANCO = '#fffaf0', LUZ = '#fff6d2', VERM = '#e4002b', AMAR = '#ffd400', AZUL = '#0b4da2', VERDE = '#0a8f4d';

function matriz(op = {}) {
  if (op.m) return op.m;
  const s = op.s ?? 1;
  return new THREE.Matrix4().compose(V(op.x || 0, op.y || 0, op.z || 0), _q.setFromEuler(_e.set(op.rx || 0, op.ry || 0, op.rz || 0, op.ordem || 'XYZ')), Array.isArray(s) ? V(...s) : V(s, s, s));
}
/* ------------------------------------------------------------------ Obra */
class Obra {
  constructor(cod = FOSCO, det = 1) { this.cod = cod; this.det = det; this.p = []; this.n = 0; this.ni = 0; this.M = new THREE.Matrix4(); }
  /* segmentos de curva conforme o nível de detalhe */
  sg(n, min = 5) { return Math.max(min, Math.round(n * this.det)); }
  em(op, fn) { const a = this.M; this.M = a.clone().multiply(matriz(op)); fn(this); this.M = a; return this; }
  /* cor: '#hex', TINTA ou função (x,y,z locais) -> '#hex'; op: posição/rotação/escala, k: acabamento, cel: região do atlas, uv: Float32Array pronto, tom: escurece a tinta */
  add(geo, cor, op = {}) {
    const m = this.M.clone().multiply(matriz(op)), nm = new THREE.Matrix3().getNormalMatrix(m), inv = m.determinant() < 0;
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, c = P.count, ix = geo.index;
    const p = new Float32Array(c * 3), n = new Int16Array(c * 4), u = new Uint16Array(c * 2), k = new Uint16Array(c * 4), v = V(), w = new THREE.Color();
    const fn = typeof cor === 'function', tinta = cor === TINTA, cod = Math.round((op.k ?? (tinta ? PINTURA : this.cod)) * 65535), cel = op.cel, g = op.uv;
    const sy = op.degrade; if (!fn) tinta ? w.setScalar(op.tom ?? 1) : w.set(cor);
    for (let i = 0; i < c; i++) {
      v.fromBufferAttribute(P, i); if (fn) { const t = cor(v.x, v.y, v.z); t && t.isColor ? w.copy(t) : w.set(t); }
      v.applyMatrix4(m); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n[i * 4] = v.x * 32767; n[i * 4 + 1] = v.y * 32767; n[i * 4 + 2] = v.z * 32767;
      const e = sy ? mix(sy[2], 1, suave(sy[0], sy[1], P.getY(i))) : 1; k[i * 4] = lim(w.r * e) * 65535; k[i * 4 + 1] = lim(w.g * e) * 65535; k[i * 4 + 2] = lim(w.b * e) * 65535; k[i * 4 + 3] = cod;
      if (g) { u[i * 2] = lim(g[i * 2]) * 65535; u[i * 2 + 1] = lim(g[i * 2 + 1]) * 65535; }
      else if (cel) { u[i * 2] = mix(cel[0], cel[2], U.getX(i)) * 65535; u[i * 2 + 1] = mix(cel[1], cel[3], U.getY(i)) * 65535; }
    }
    const f = ix ? ix.count : c, I = new Uint32Array(f);
    for (let i = 0; i < f; i++) I[i] = this.n + (ix ? ix.getX(i) : i);
    if (inv) for (let i = 0; i < f; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; }
    this.p.push([p, n, u, k, I, op.somb ?? this.somb ?? false]); this.n += c; this.ni += f; return this;
  }
  /* cola uma geometria que já saiu de outra Obra */
  cola(geo, op = {}) {
    const m = this.M.clone().multiply(matriz(op)), nm = new THREE.Matrix3().getNormalMatrix(m), a = geo.attributes, c = a.position.count, v = V();
    const p = new Float32Array(c * 3), n = new Int16Array(c * 4);
    for (let i = 0; i < c; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(m); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
      v.set(a.normal.array[i * 4], a.normal.array[i * 4 + 1], a.normal.array[i * 4 + 2]).applyMatrix3(nm).normalize(); n[i * 4] = v.x * 32767; n[i * 4 + 1] = v.y * 32767; n[i * 4 + 2] = v.z * 32767;
    }
    const I = Uint32Array.from(geo.index.array, i => i + this.n);
    this.p.push([p, n, a.uv.array.slice(), a.color.array.slice(), I, op.somb ?? this.somb ?? false]); this.n += c; this.ni += I.length; return this;
  }
  caixa(w, h, d, x, y, z, cor, op = {}) { const r = Math.min(op.r ?? .05, w / 2.02, h / 2.02, d / 2.02); return this.add(r <= 0 ? new THREE.BoxGeometry(w, h, d) : op.seg >= 4 ? new THREE.RoundedBoxGeometry(w, h, d, 2, r) : macia(w, h, d, r), cor, { ...op, x, y, z }); }
  /* varinha: cilindro fino sem tampa (o mais barato) */
  vara(a, b, r, cor, op = {}) { a = Array.isArray(a) ? V(...a) : a; b = Array.isArray(b) ? V(...b) : b; const d = b.clone().sub(a), L = d.length(); return this.add(new THREE.CylinderGeometry(op.r2 ?? r, r, L, op.lados ?? 5, 1, !op.tampa), cor, { ...op, m: new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)) }); }
  cil(r1, r2, h, x, y, z, cor, op = {}) { const e = op.eixo; return this.add(new THREE.CylinderGeometry(r1, r2, h, this.sg(op.seg ?? 16, 6), 1, !!op.aberto), cor, { ...op, x, y, z, rz: (op.rz || 0) + (e === 'x' ? PI / 2 : 0), rx: (op.rx || 0) + (e === 'z' ? PI / 2 : 0) }); }
  esf(r, x, y, z, cor, op = {}) { const a = Array.isArray(r) ? r : [r, r, r]; return this.add(new THREE.SphereGeometry(1, this.sg(op.seg ?? 16, this.det < .5 ? 5 : 6), this.sg(op.seg2 ?? 11, this.det < .5 ? 3 : 4)), cor, { ...op, x, y, z, s: a }); }
  cone(r, h, x, y, z, cor, op = {}) { return this.add(new THREE.ConeGeometry(r, h, this.sg(op.seg ?? 14, 5)), cor, { ...op, x, y, z }); }
  toro(R, r, x, y, z, cor, op = {}) { return this.add(new THREE.TorusGeometry(R, r, this.sg(op.rad ?? 7, this.det < .5 ? 3 : 4), this.sg(op.seg ?? 20, 8), op.arco ?? TAU), cor, { ...op, x, y, z }); }
  disco(r, x, y, z, cor, op = {}) { return this.add(new THREE.CircleGeometry(r, op.seg ?? 20), cor, { ...op, x, y, z }); }
  plano(w, h, x, y, z, cel, op = {}) { return this.add(new THREE.PlaneGeometry(w, h), op.cor ?? BRANCO, { ...op, x, y, z, cel }); }
  /* osso arredondado entre dois pontos */
  osso(a, b, r, cor, op = {}) {
    a = Array.isArray(a) ? V(...a) : a; b = Array.isArray(b) ? V(...b) : b; const d = b.clone().sub(a), L = d.length();
    const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1));
    return this.add(new THREE.CapsuleGeometry(r, L, this.det < .8 ? 2 : op.cap ?? 4, this.sg(op.seg ?? 10, 5)), cor, { ...op, m });
  }
  tubo(pts, r, cor, op = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V(...p) : p), !!op.fecha, 'catmullrom', op.tensao ?? .5); return this.add(new THREE.TubeGeometry(c, this.sg(op.seg ?? pts.length * 4, 4), r, this.sg(op.rad ?? 7, 4), !!op.fecha), cor, op); }
  /* contorno 2D com espessura d */
  perfil(pts, d, cor, op = {}) { return this.add(chapa(Array.isArray(pts) ? arred(pts, op.canto ?? 0) : pts, d, op.b ?? .02, op.curva ?? 5), cor, op); }
  fecha() {
    const g = new THREE.BufferGeometry(), p = new Float32Array(this.n * 3), n = new Int16Array(this.n * 4), u = new Uint16Array(this.n * 2), k = new Uint16Array(this.n * 4), I = this.n > 65535 ? new Uint32Array(this.ni) : new Uint16Array(this.ni);
    let a = 0, b = 0, ns = 0; for (const q of this.p) { p.set(q[0], a * 3); n.set(q[1], a * 4); u.set(q[2], a * 2); k.set(q[3], a * 4); a += q[0].length / 3; }
    for (const vez of [true, false]) { for (const q of this.p) if (q[5] === vez) { I.set(q[4], b); b += q[4].length; } if (vez) ns = b; }   // o que faz sombra vai primeiro no índice
    if (ns && ns < this.ni) g.userData.sombra = ns;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(k, 4, true));
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); this.p = []; return g;
  }
}
/* caixa macia: quina chanfrada com normal suave; parece arredondada e custa 44 triângulos */
function macia(w, h, d, r) {
  const X = w / 2, Y = h / 2, Z = d / 2, p = [], n = [], ix = [], id = {}, S = [-1, 1];
  for (const x of S) for (const y of S) for (const z of S) { const k = [x, y, z]; [[X, Y - r, Z - r], [X - r, Y, Z - r], [X - r, Y - r, Z]].forEach((q, e) => { id[[...k, e]] = p.length / 3; p.push(q[0] * x, q[1] * y, q[2] * z); n.push(e === 0 ? x : 0, e === 1 ? y : 0, e === 2 ? z : 0); }); }
  const tri = (a, b, c) => { const A = V(...p.slice(a * 3, a * 3 + 3)), B = V(...p.slice(b * 3, b * 3 + 3)), C = V(...p.slice(c * 3, c * 3 + 3)), m = A.clone().add(B).add(C); B.sub(A).cross(C.sub(A)).dot(m) > 0 ? ix.push(a, b, c) : ix.push(a, c, b); }, quad = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); };
  for (let e = 0; e < 3; e++) { const f = (e + 1) % 3, g = (e + 2) % 3, v = (a, b, c, q) => { const k = []; k[e] = a; k[f] = b; k[g] = c; return id[[...k, q]]; }; for (const s of S) { quad(v(s, -1, -1, e), v(s, 1, -1, e), v(s, 1, 1, e), v(s, -1, 1, e)); for (const t of S) quad(v(-1, s, t, f), v(1, s, t, f), v(1, s, t, g), v(-1, s, t, g)); } }
  for (const x of S) for (const y of S) for (const z of S) tri(id[[x, y, z, 0]], id[[x, y, z, 1]], id[[x, y, z, 2]]);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); q.setIndex(ix); return q;
}
/* polígono 2D de cantos arredondados */
function arred(pts, r, Tipo = THREE.Shape) {
  const s = new Tipo(), n = pts.length, P = i => pts[(i + n) % n];
  for (let i = 0; i < n; i++) {
    const [ax, ay] = P(i - 1), [bx, by] = P(i), [cx, cy] = P(i + 1), l1 = Math.hypot(ax - bx, ay - by), l2 = Math.hypot(cx - bx, cy - by), d = Math.min(r, l1 * .48, l2 * .48);
    const x1 = bx + (ax - bx) * d / l1, y1 = by + (ay - by) * d / l1; i ? s.lineTo(x1, y1) : s.moveTo(x1, y1);
    if (r > 0) s.quadraticCurveTo(bx, by, bx + (cx - bx) * d / l2, by + (cy - by) * d / l2);
  }
  s.closePath(); return s;
}
function chapa(forma, d, b = .02, curva = 5, op = {}) {
  const g = new THREE.ExtrudeGeometry(forma, { depth: Math.max(.001, d - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: op.bs ?? 1, curveSegments: curva });
  g.translate(0, 0, -(d - 2 * b) / 2); return g;
}
/* pele entre anéis de pontos (anel = [V3...], todos com o mesmo tamanho) */
function pele(aneis, tampaA = true, tampaB = true) {
  const m = aneis.length, n = aneis[0].length, p = [], u = [], ix = [];
  aneis.forEach((a, j) => { for (let i = 0; i <= n; i++) { const q = a[i % n]; p.push(q.x, q.y, q.z); u.push(i / n, j / (m - 1)); } });
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; ix.push(a, b, d, a, d, c); }
  const tampa = (a, frente, vv) => { const c = a.reduce((s, q) => s.add(q), V()).divideScalar(n), k = p.length / 3; p.push(c.x, c.y, c.z); u.push(.5, vv); for (let i = 0; i <= n; i++) { const q = a[i % n]; p.push(q.x, q.y, q.z); u.push(i / n, vv); } for (let i = 0; i < n; i++) frente ? ix.push(k, k + i + 2, k + i + 1) : ix.push(k, k + i + 1, k + i + 2); };
  if (tampaA) tampa(aneis[0], true, 0); if (tampaB) tampa(aneis[m - 1], false, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal, t = V(), s = V(); for (let j = 0; j < m; j++) { const a = j * (n + 1), b = a + n; t.fromBufferAttribute(N, a).add(s.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, t.x, t.y, t.z); N.setXYZ(b, t.x, t.y, t.z); }
  return g;
}
/* interpolação monótona (não passa do ponto) numa lista de estações [t, a, b, c...] */
function estacoes(E, sub) {
  const n = E.length, q = E[0].length, D = [], T = [], out = [];
  for (let i = 0; i < n - 1; i++) D.push(E[i].map((v, k) => k ? (E[i + 1][k] - v) / (E[i + 1][0] - E[i][0]) : 0));
  for (let i = 0; i < n; i++) T.push(E[i].map((_, k) => { if (!k) return 0; if (!i) return D[0][k]; if (i === n - 1) return D[n - 2][k]; const a = D[i - 1][k], b = D[i][k]; return a * b <= 0 ? 0 : 2 * a * b / (a + b); }));
  const em = (i, t) => { const h = E[i + 1][0] - E[i][0], t2 = t * t, t3 = t2 * t; return E[i].map((v, k) => k ? (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * h * T[i][k] + (-2 * t3 + 3 * t2) * E[i + 1][k] + (t3 - t2) * h * T[i + 1][k] : v + h * t); };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sub; j++) out.push(em(i, j / sub)); out.push(E[n - 1].slice());
  out.em = x => { let i = 0; while (i < n - 2 && (x - E[i + 1][0]) * (E[n - 1][0] - E[0][0]) > 0) i++; return em(i, lim((x - E[i][0]) / (E[i + 1][0] - E[i][0]))); };
  return out;
}
const sgp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
/* vaso: estações [y, rx, rz, cx=0, cz=0]; e: 2 = elipse, maior = mais quadrado */
let DET = 1;                                 // nível de detalhe da obra em andamento
function vaso(E, op = {}) {
  const n = Math.max(8, Math.round((op.n ?? 18) * Math.min(1, DET * 1.15))), e = 2 / (op.e ?? 2); E = E.map(s => [s[0], s[1], s[2] ?? s[1], s[3] ?? 0, s[4] ?? 0]);
  return pele(estacoes(E, op.sub ?? (DET < .7 ? 1 : 2)).map(s => Array.from({ length: n }, (_, i) => { const a = -i / n * TAU - PI / 2 + (op.giro ?? 0); return V(s[3] + s[1] * sgp(Math.cos(a), e), s[0], s[4] + s[2] * sgp(Math.sin(a), e)); })), op.a ?? true, op.b ?? true);
}
/* casco: carroceria fofa. estações [z, yBaixo, yAlto, meiaLargura] da frente (z maior) para trás */
class Casco {
  constructor(E, op = {}) { this.E = E; this.op = op; this.e = op.e ?? 4.6; this.t = op.afina ?? .05; this.c = estacoes(E, op.sub ?? 1); this.z0 = E[0][0]; this.z1 = E[E.length - 1][0]; }
  geo() { const n = this.op.n ?? 20, e = 2 / this.e; return pele(this.c.map(s => Array.from({ length: n }, (_, i) => { const a = -i / n * TAU + PI / 4 + .0001, sy = sgp(Math.sin(a), e), cy = (s[1] + s[2]) / 2, hy = (s[2] - s[1]) / 2; return V(s[3] * sgp(Math.cos(a), e) * (1 - this.t * sy), cy + hy * sy, s[0]); }))); }
  /* igual à malha: linear entre estações */
  em(z) { const c = this.c, n = c.length; let i = 0; while (i < n - 2 && z < c[i + 1][0]) i++; const t = lim((z - c[i][0]) / (c[i + 1][0] - c[i][0])); return c[i].map((v, k) => mix(v, c[i + 1][k], t)); }
  topo(x, z) { const s = this.em(z), cy = (s[1] + s[2]) / 2, hy = (s[2] - s[1]) / 2, k = lim(Math.abs(x) / (s[3] * (1 - this.t))); return cy + hy * Math.pow(Math.max(0, 1 - Math.pow(k, this.e)), 1 / this.e); }
  lado(y, z) { const s = this.em(z), cy = (s[1] + s[2]) / 2, hy = (s[2] - s[1]) / 2, k = lim((y - cy) / hy, -1, 1); return s[3] * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k), this.e)), 1 / this.e) * (1 - this.t * k); }
  _dentro(x, y, z) { const s = this.em(z); return y > s[1] && y < s[2] && Math.abs(x) <= this.lado(y, z); }
  nariz(x, y) { for (let z = this.z0; z > this.z1; z -= .01) if (this._dentro(x, y, z)) { let a = z, b = Math.min(this.z0, z + .01); for (let i = 0; i < 7; i++) { const m = (a + b) / 2; this._dentro(x, y, m) ? a = m : b = m; } return a; } return this.z0; }
  cauda(x, y) { for (let z = this.z1; z < this.z0; z += .01) if (this._dentro(x, y, z)) { let a = z, b = Math.max(this.z1, z - .01); for (let i = 0; i < 7; i++) { const m = (a + b) / 2; this._dentro(x, y, m) ? a = m : b = m; } return a; } return this.z1; }
}
/* remendo de adesivo colado na superfície: f(s,t) -> V3, s e t de 0 a 1 */
function remendo(f, nx = 8, ny = 8, afasta = .006) {
  const p = [], u = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const q = f(i / nx, j / ny); p.push(q.x, q.y, q.z); u.push(i / nx, j / ny); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; ix.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * afasta, P.getY(i) + N.getY(i) * afasta, P.getZ(i) + N.getZ(i) * afasta); return g;
}
/* painel com janelas: quadro plano BL,BR,TR,TL (visto de fora, anti-horário) com furos de cantos redondos.
   desenha a chapa furada, a borracha chanfrada de cada janela e devolve os vidros (geometria + matriz) */
function quadro(o, q, furos, op = {}) {
  const [BL, BR, , TL] = q, U = BR.clone().sub(BL).normalize(), N = U.clone().cross(TL.clone().sub(BL)).normalize(), W = N.clone().cross(U), m = new THREE.Matrix4().makeBasis(U, W, N).setPosition(BL), esp = op.esp ?? .07;
  const em2 = p => { const d = p.clone().sub(BL); return [d.dot(U), d.dot(W)]; }, forma = arred(q.map(em2), 0), vidros = [];
  for (const f of furos) {
    const pts = f.pts.map(em2), r = f.r ?? op.r ?? .1, furo = arred(pts, r, THREE.Path); forma.holes.push(furo); const g = new THREE.ShapeGeometry(arred(pts, r), op.curva || 2); g.translate(0, 0, -esp * .45); vidros.push({ geo: g, m, pts, N, W, f });
    const c = furo.getPoints(op.curva || 2), cx = c.reduce((s, p) => s + p.x, 0) / c.length, cy = c.reduce((s, p) => s + p.y, 0) / c.length, n = c.length - 1, P = [], I = [], bo = op.vedacao ?? .024;
    for (const [e, z] of [[bo, .008], [0, .009], [0, -esp * .5]]) for (let i = 0; i < n; i++) { const L = Math.hypot(c[i].x - cx, c[i].y - cy), k = 1 + e / L; P.push(cx + (c[i].x - cx) * k, cy + (c[i].y - cy) * k, z); }
    for (const k of [0, n]) for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(k + i, k + j, k + n + j, k + i, k + n + j, k + n + i); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); if (b.attributes.normal.getZ(0) < 0) { b.setIndex(I.map((_, i) => I[i - i % 3 + 2 - i % 3])); b.computeVertexNormals(); } o.add(b, PRETO, { m, k: FOSCO });
  }
  const g = new THREE.ShapeGeometry(forma, op.curva || 2); o.add(g, op.cor ?? TINTA, { m, k: op.k, tom: op.tom, somb: true }); return vidros;
}
/* fita fina colada na superfície (vão de porta, friso): pts V3 e a normal aproximada */
function fita(o, pts, N, larg, cor, op = {}) {
  const e = op.sai ?? (larg > .025 ? .012 : .007);
  const p = [], n = [], ix = [], t = V(), l = V(); pts.forEach((q, i) => { t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); l.copy(t).cross(N).normalize().multiplyScalar(larg / 2); for (const s of [-1, 1]) { p.push(q.x + l.x * s + N.x * e, q.y + l.y * s + N.y * e, q.z + l.z * s + N.z * e); n.push(N.x, N.y, N.z); } if (i) { const a = i * 2; ix.push(a - 2, a, a - 1, a - 1, a, a + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); const A = V().fromArray(p, 0), B = V().fromArray(p, 6), C = V().fromArray(p, 3); if (B.sub(A).cross(C.sub(A)).dot(N) < 0) g.setIndex(ix.map((_, i) => ix[i - i % 3 + 2 - i % 3])); o.add(g, cor, op);
}
/* -------------------------------------------------------------- materiais */
const RIM = { value: 1 }; let _ceu = null;
/* céu pintado para refletir na lataria e no vidro */
function ceu() {
  if (_ceu) return _ceu;
  _ceu = pintar(512, 256, (c, w, h) => {
    let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3c96ea'); g.addColorStop(.3, '#7cc3f7'); g.addColorStop(.47, '#eaf6ff'); g.addColorStop(.5, '#fff1cf'); g.addColorStop(.505, '#a99e95'); g.addColorStop(.62, '#6f7080'); g.addColorStop(1, '#565a6a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = sorteador(4), cor = ['#ffb59a', '#ffe09a', '#a8dcc0', '#f6f0e4', '#ffc7d2', '#a9cbe8'];
    for (let x = 0; x < w;) { const l = 14 + r() * 26, a = 10 + r() * 28; c.fillStyle = cor[r() * 6 | 0]; c.fillRect(x, h * .5 - a, l + 1, a); x += l; }
    c.filter = 'blur(5px)'; c.fillStyle = 'rgba(255,255,255,.92)';
    for (const [x, y, a, b] of [[70, 62, 46, 11], [110, 72, 40, 9], [260, 50, 60, 12], [300, 62, 44, 10], [430, 70, 52, 11], [470, 58, 36, 9]]) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(190, 34, 26, 18, 0, 0, TAU); c.fill(); c.filter = 'none';
  });
  _ceu.mapping = THREE.EquirectangularReflectionMapping; _ceu.generateMipmaps = false; _ceu.minFilter = THREE.LinearFilter; return _ceu;
}
/* material mestre: cor do vértice + tinta do carro + adesivo do atlas + brilho por peça, numa chamada só */
const _semDifuso = THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '').replace('radiance += getIBLRadiance(', 'radiance += uEnv * getIBLRadiance(');
/* no jogo o reflexo vem do céu da cena (muda com a hora); sem cena.environment (ícones, testes) usa o céu pintado aqui */
const NOITE = { k: 0 };
function _antes(r, cena) { const e = cena.environment, q = e ? lim((cena.environmentIntensity - .3) / .3, .2, 1) : 1 - .75 * NOITE.k; this.envMap = e ? null : ceu(); this.envMapIntensity = e ? 1 : 1 - .8 * NOITE.k; this.userData.uEnv.value = this.userData.env * (e ? 1.45 : 1); RIM.value = q; }
function _oficina(s) {
  s.uniforms.uRim = RIM; s.uniforms.uEnv = this.userData.uEnv;
  s.fragmentShader = 'uniform float uRim, uEnv;\n' + s.fragmentShader
    .replace('#include <map_fragment>', '')
    .replace('#include <color_fragment>', `
      vec4 adesivo = texture2D( map, vMapUv ); float acab = vColor.a;
      diffuseColor.rgb = vColor.rgb * mix( vec3( 1.0 ), diffuse, smoothstep( .84, .9, acab ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, min( vec3( 1.0 ), adesivo.rgb / pow( max( adesivo.a, .02 ), 1.5 ) ), adesivo.a );`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = acab < .17 ? .86 : ( acab < .5 ? .34 : ( acab < .84 ? .16 : roughness ) );')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = ( acab > .5 && acab < .84 ) ? .8 : 0.0;')
    .replace('#include <emissivemap_fragment>', `
      float borda = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.0 );
      totalEmissiveRadiance += ( diffuseColor.rgb * .55 + vec3( .10, .12, .14 ) ) * borda * uRim * ( acab < .17 ? .5 : .3 );
      if ( acab > .37 && acab < .5 ) totalEmissiveRadiance += diffuseColor.rgb * ( acab < .44 ? mix( .52, .16, uRim ) : mix( .95, .12, uRim ) );`)
    .replace('#include <lights_fragment_maps>', _semDifuso);
}
const _cacheMat = {};
function mestre(qual, cor = '#ffffff') {
  const k = qual + cor; if (_cacheMat[k]) return _cacheMat[k];
  const m = new THREE.MeshStandardMaterial({ color: cor, vertexColors: true, map: (qual === 'gente' ? GENTE : qual === 'palco' ? PALCO : LETRAS).tex(), roughness: .24, metalness: 0 });
  m.userData.env = qual === 'gente' ? .45 : .95; m.userData.uEnv = { value: m.userData.env }; m.onBeforeRender = _antes; m.onBeforeCompile = _oficina; m.customProgramCacheKey = () => 'agua-mestre'; return _cacheMat[k] = m;
}
let _vidro = null;
function matVidro() {
  if (_vidro) return _vidro;
  _vidro = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: .06, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  _vidro.userData.env = 1.35; _vidro.userData.uEnv = { value: 1.35 }; _vidro.onBeforeRender = _antes;
  _vidro.onBeforeCompile = s => { s.uniforms.uEnv = _vidro.userData.uEnv; s.fragmentShader = 'uniform float uEnv;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float refl = clamp( dot( totalSpecular, vec3( .5 ) ), 0.0, 1.0 ); gl_FragColor = vec4( outgoingLight, clamp( diffuseColor.a + refl, 0.0, .93 ) );').replace('#include <lights_fragment_maps>', _semDifuso); };
  _vidro.customProgramCacheKey = () => 'agua-vidro'; return _vidro;
}
/* luz acesa: cor chapada que ignora a noite; aceita letreiro do atlas (TÁXI, destino do ônibus) */
let _luz = null; function matLuz() { if (_luz) return _luz; _luz = new THREE.MeshBasicMaterial({ vertexColors: true, map: LETRAS.tex(), toneMapped: false }); _luz.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', 'vec4 adesivo = texture2D( map, vMapUv ); diffuseColor.rgb = mix( vColor.rgb, min( vec3( 1.0 ), adesivo.rgb / pow( max( adesivo.a, .02 ), 1.5 ) ), adesivo.a );'); }; _luz.customProgramCacheKey = () => 'agua-luz'; return _luz; }
/* 0 = sol, 1 = noite. Só faz diferença em cena sem environment; no jogo é automático */
function noite(k) { NOITE.k = k; }

/* ------------------------------------------------------------------ atlas */
class Atlas {
  constructor(w, h) { this.w = w; this.h = h; this.l = []; this.r = null; }
  reg(nome, w, h, fn) { this.l.push([0, 0, w, h, fn, nome]); return this; }
  /* encaixa tudo em prateleiras, do mais alto para o mais baixo (o cantinho 0,0 fica vazio: é o "sem adesivo") */
  arruma() {
    this.r = {}; let x = 0, y = 0, a = 0; for (const q of this.l.map((q, i) => [q, i]).sort((p, q) => q[0][3] - p[0][3] || p[1] - q[1]).map(q => q[0])) {
      if (x + q[2] > this.w) { x = 0; y += a + 4; a = 0; } if (y + q[3] > this.h - 4) console.error('atlas cheio em ' + q[5]);
      q[0] = x; q[1] = y; this.r[q[5]] = [(x + .5) / this.w, 1 - (y + q[3] - .5) / this.h, (x + q[2] - .5) / this.w, 1 - (y + .5) / this.h]; x += q[2] + 4; a = Math.max(a, q[3]);
    }
  }
  cel(n) { if (!this.r) this.arruma(); const c = this.r[n]; if (!c) console.error('atlas sem ' + n); return c; }
  pinta(c) { c.clearRect(0, 0, this.w, this.h); for (const [x, y, w, h, fn] of this.l) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; fn(c, w, h); c.restore(); } }
  tex() {
    if (this.t) return this.t; if (!this.r) this.arruma();
    let c; this.t = pintar(this.w, this.h, x => { c = x; this.pinta(x); }); this.t.premultiplyAlpha = true; this.t.anisotropy = 8;
    const f = document.fonts; if (f && f.load) { const q = ['40px Knewave', '800 40px "Barlow Condensed"']; if (!q.every(k => f.check(k))) Promise.all(q.map(k => f.load(k))).then(() => { this.pinta(c); this.t.needsUpdate = true; }).catch(() => { }); }
    return this.t;
  }
}
const PINCEL = 'Knewave, "Barlow Condensed", sans-serif', PLACA = '"Barlow Condensed", "Arial Narrow", sans-serif';
/* texto que cabe na largura, com contorno e sombra de letrista */
function letra(c, s, x, y, tam, o = {}) {
  const f = t => `${o.fonte === PLACA ? '800 ' : ''}${t}px ${o.fonte || PINCEL}`; c.font = f(tam); if (o.larg) { const w = c.measureText(s).width; if (w > o.larg) { tam *= o.larg / w; c.font = f(tam); } }
  c.textAlign = o.ali || 'center'; c.textBaseline = 'middle';
  if (o.sombra) { c.fillStyle = o.sombra; c.strokeStyle = o.sombra; c.lineWidth = (o.lw || 0); const d = o.ds ?? tam * .07; if (o.lw) c.strokeText(s, x + d, y + d); c.fillText(s, x + d, y + d); }
  if (o.borda) { c.strokeStyle = o.borda; c.lineWidth = o.lw || tam * .16; c.strokeText(s, x, y); }
  c.fillStyle = o.cor || '#222'; c.fillText(s, x, y);
}
const bola = (c, x, y, r, cor, ry) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, r, ry ?? r, 0, 0, TAU); c.fill(); };
const ret = (c, x, y, w, h, r, cor) => { c.fillStyle = cor; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const risca = (c, pts, cor, lw) => { c.strokeStyle = cor; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? c.bezierCurveTo(...p) : c.lineTo(...p)) : c.moveTo(...p)); c.stroke(); };
function florzinha(c, x, y, r, cor, miolo = '#ffd400', n = 5) { for (let i = 0; i < n; i++) { const a = i / n * TAU - PI / 2; bola(c, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .46, cor); } bola(c, x, y, r * .36, miolo); }
/* voluta de filete de caminhão: caracol de duas cores com luz */
function voluta(c, x, y, e, gx, gy, cor, luz) {
  c.save(); c.translate(x, y); c.scale(e * gx, e * gy); const p = [[0, 0], [20, -26, 60, -26, 70, 0], [76, 20, 52, 30, 44, 14], [40, 4, 54, 0, 56, 8]];
  risca(c, p, cor, 11); risca(c, p.map(q => q.map((v, i) => v + (i % 2 ? -2.5 : -1))), luz, 3.4);
  const f = [[4, 4], [26, 6, 44, 34, 92, 30], [120, 26, 128, 8, 116, 2]]; risca(c, f, cor, 8); risca(c, f.map(q => q.map((v, i) => v + (i % 2 ? -2 : 0))), luz, 2.4);
  bola(c, 20, 20, 5, cor); bola(c, 34, 32, 3.6, cor); c.restore();
}
/* ---------------------------------------------- atlas de letreiros e adesivos */
const LETRAS = new Atlas(2048, 1664), PALCO = new Atlas(1024, 2900); // PALCO: letreiros do que os atos põem na rua (palco.js)
const PLACAS = ['OLÁ 1A23', 'SOL 4U40', 'VRÃ 0O26', 'BIP 2B22', 'RUA 7D07', 'MAR 3X10'];
const FRASES = ['DEVAGAR EU TAMBÉM CHEGO', 'SAUDADE NÃO PAGA FRETE'];
LETRAS
  .reg('bau', 1000, 300, (c, w, h) => {                                  // lateral do baú: filete de caminhão
    c.strokeStyle = '#e4002b'; c.lineWidth = 9; c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 34); c.stroke(); c.strokeStyle = '#0b4da2'; c.lineWidth = 4; c.beginPath(); c.roundRect(27, 27, w - 54, h - 54, 26); c.stroke();
    for (const [x, y, gx, gy] of [[56, 58, 1, 1], [w - 56, 58, -1, 1], [56, h - 58, 1, -1], [w - 56, h - 58, -1, -1]]) { voluta(c, x, y, 1.25, gx, gy, '#0a8f4d', '#c9f27a'); voluta(c, x + gx * 100, y - gy * 8, .8, gx, gy, '#e4002b', '#ffb7a8'); florzinha(c, x + gx * 6, y + gy * 6, 19, '#ffd400', '#e4002b'); }
    letra(c, 'FRETES', w / 2, 92, 58, { cor: '#0b4da2', fonte: PLACA }); letra(c, 'ESTRADA BOA', w / 2, 172, 120, { cor: '#e4002b', borda: '#fff', lw: 12, sombra: '#ffb300', ds: 7, larg: 640 });
    risca(c, [[330, 246], [430, 228, 570, 264, 670, 246]], '#0a8f4d', 7); florzinha(c, w / 2, 246, 17, '#0b4da2');
  })
  .reg('frase', 1000, 110, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#0b4da2'); c.strokeStyle = '#ffd400'; c.lineWidth = 7; c.strokeRect(9, 9, w - 18, h - 18); for (const g of [1, -1]) { voluta(c, g > 0 ? 34 : w - 34, 50, .72, g, 1, '#e4002b', '#ffd0c4'); } letra(c, FRASES[0], w / 2, h / 2 + 2, 68, { cor: '#fff6e3', sombra: '#06245a', larg: 740 }); })
  .reg('destino', 640, 100, (c, w, h) => {                               // letreiro de LED do ônibus
    ret(c, 0, 0, w, h, 0, '#12141d'); letra(c, '407', 64, h / 2 + 3, 76, { cor: '#ffb21a', fonte: PLACA }); letra(c, 'VILA ESPERANÇA', 372, h / 2 + 3, 80, { cor: '#ffc53d', fonte: PLACA, larg: 470 });
    c.fillStyle = 'rgba(18,20,29,.42)'; for (let x = 0; x < w; x += 5) c.fillRect(x, 0, 1.3, h); for (let y = 0; y < h; y += 5) c.fillRect(0, y, w, 1.3);
  })
  .reg('onibusLado', 700, 110, (c, w, h) => { risca(c, [[0, 92], [160, 40, 330, 128, w, 60]], '#0b9a47', 30); risca(c, [[0, 84], [160, 26, 330, 116, w, 44]], '#ffd400', 18); risca(c, [[0, 106], [180, 60, 330, 146, w, 78]], '#fffaf0', 8); letra(c, 'EXPRESSO ABRAÇO', 270, 34, 46, { cor: '#fffaf0', ali: 'center', larg: 400 }); c.fillStyle = '#fffaf0'; c.fillRect(541, 3, 140, 100); pintaBrasil(c, 545, 7, 132, 92); })
  .reg('brasil', 330, 231, (c, w, h) => pintaBrasil(c, 0, 0, w, h))
  .reg('aguaGelada', 640, 200, (c, w, h) => {
    ret(c, 0, 0, w, h, 26, '#fffdf4'); c.strokeStyle = '#0b6fd0'; c.lineWidth = 10; c.beginPath(); c.roundRect(10, 10, w - 20, h - 20, 20); c.stroke();
    letra(c, 'ÁGUA', w / 2 - 20, 66, 96, { cor: '#0b6fd0', sombra: '#9bdcff', ds: 6 }); letra(c, 'GELADA', w / 2 + 10, 142, 92, { cor: '#e4002b', sombra: '#ffd400', ds: 6, larg: 460 });
    for (const [x, y, r] of [[78, 96, 30], [566, 70, 24], [582, 150, 17], [70, 160, 13]]) { c.fillStyle = '#39aef2'; c.beginPath(); c.moveTo(x, y - r * 1.5); c.bezierCurveTo(x + r * 1.3, y - r * .2, x + r, y + r, x, y + r); c.bezierCurveTo(x - r, y + r, x - r * 1.3, y - r * .2, x, y - r * 1.5); c.fill(); bola(c, x - r * .3, y + r * .25, r * .22, '#e9f8ff'); }
  })
  .reg('keilaTem', 640, 180, (c, w, h) => {
    ret(c, 0, 0, w, h, 30, '#e4002b'); c.strokeStyle = '#ffd400'; c.lineWidth = 9; c.beginPath(); c.roundRect(12, 12, w - 24, h - 24, 22); c.stroke();
    letra(c, 'KEILA TEM', w / 2, h / 2 + 4, 116, { cor: '#fff6e3', sombra: '#7d0018', ds: 8, larg: 500 }); florzinha(c, 48, 50, 20, '#ffd400', '#fff'); florzinha(c, w - 48, h - 50, 20, '#ffd400', '#fff');
  })
  .reg('taxi', 200, 90, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#ffd400'); letra(c, 'TÁXI', w / 2, h / 2 + 4, 84, { cor: '#1b2030', fonte: PLACA, larg: 170 }); })
  .reg('xadrez', 512, 48, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#ffd400'); c.fillStyle = '#1b2030'; for (let i = 0; i < 32; i++) c.fillRect(i * 16, i % 2 ? 24 : 0, 16, 24); })
  .reg('pao', 420, 200, (c, w, h) => {
    c.save(); c.translate(76, 104); c.rotate(-.5); bola(c, 0, 0, 62, '#c97a26', 30); bola(c, 0, -4, 58, '#f0ae4e', 25); for (let i = -1; i < 2; i++) risca(c, [[i * 30 - 9, 10], [i * 30 - 4, -4, i * 30 + 2, -10, i * 30 + 11, -16]], '#c97a26', 6); c.restore();
    letra(c, 'PÃO', 270, 62, 92, { cor: '#fff6e3', sombra: 'rgba(60,20,0,.45)', ds: 5 }); letra(c, 'DA HORA', 268, 146, 74, { cor: '#ffd400', sombra: 'rgba(60,20,0,.45)', ds: 5, larg: 270 });
  })
  .reg('flores', 420, 200, (c, w, h) => { florzinha(c, 62, 70, 46, '#ff5c93'); florzinha(c, 104, 146, 34, '#fff6e3', '#ff9a1f'); risca(c, [[60, 110], [54, 150, 70, 180, 66, 200]], '#0a8f4d', 7); letra(c, 'FLORES', 274, 62, 82, { cor: '#fff6e3', sombra: 'rgba(0,40,40,.45)', ds: 5, larg: 270 }); letra(c, 'DA DONA LIA', 274, 142, 60, { cor: '#ffd400', sombra: 'rgba(0,40,40,.45)', ds: 5, larg: 270 }); })
  .reg('escolar', 512, 90, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#ffd400'); letra(c, 'ESCOLAR', w / 2, h / 2 + 4, 84, { cor: '#1b2030', fonte: PLACA }); })
  .reg('hortifruti', 420, 120, (c, w, h) => { letra(c, 'SÍTIO DO SEU ZÉ', w / 2, 42, 58, { cor: '#fff6e3', sombra: 'rgba(0,0,0,.35)', ds: 4, larg: 400 }); letra(c, 'TÁ FRESQUINHO!', w / 2, 92, 42, { cor: '#ffd400', sombra: 'rgba(0,0,0,.35)', ds: 3, larg: 330 }); });
/* rótulos dos produtos dos mundos novos */
LETRAS
  .reg('bondeLetra', 480, 112, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#fff6e3'); c.strokeStyle = '#0a6b3a'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); letra(c, 'MORRO DAS FLORES', w / 2, h / 2 + 3, 62, { cor: '#c4122c', sombra: '#ffd400', ds: 4, larg: 370 }); florzinha(c, 36, h / 2, 17, '#ff5c93'); florzinha(c, w - 36, h / 2, 17, '#ff5c93'); })
  .reg('caixoteLetra', 300, 112, (c, w, h) => { letra(c, 'DA ROÇA', w / 2, h / 2 + 3, 84, { cor: '#c4122c', larg: 270 }); })
  .reg('bondeNum', 112, 112, (c, w) => { bola(c, 56, 56, 54, '#c4122c'); bola(c, 56, 56, 46, '#fff6e3'); letra(c, '7', 56, 60, 78, { cor: '#0b4da2' }); })
  .reg('rotPao', 160, 112, (c, w, h) => { ret(c, 0, 0, w, h, 12, '#ffd400'); ret(c, 6, 6, w - 12, h - 12, 8, '#e4002b'); c.fillStyle = '#ffd94a'; c.beginPath(); c.moveTo(24, 82); c.lineTo(136, 82); c.lineTo(136, 52); c.lineTo(110, 26); c.lineTo(24, 58); c.fill(); c.fillStyle = '#ffb300'; c.beginPath(); c.moveTo(24, 58); c.lineTo(110, 26); c.lineTo(136, 52); c.fill(); for (const [x, y, r] of [[52, 70, 7], [84, 72, 5], [112, 68, 8], [70, 60, 4]]) bola(c, x, y, r, '#e08a00'); })
  .reg('rotDoce', 160, 112, (c, w, h) => { ret(c, 0, 0, w, h, 14, '#fff6df'); c.strokeStyle = '#12a79f'; c.lineWidth = 7; c.beginPath(); c.roundRect(7, 7, w - 14, h - 14, 10); c.stroke(); letra(c, 'DOCE', w / 2, 44, 46, { cor: '#8a3d0e', larg: 124 }); letra(c, 'DE LEITE', w / 2, 80, 30, { cor: '#e4002b', larg: 120 }); });
/* letreiro do carrinho de cada vendedor (o da Keila já existe) */
for (const [q, nome, a, b, e] of [['dinho', 'DINHO', '#1c74e0', '#ffd400', '#0a3274'], ['nanda', 'NANDA', '#7a35e0', '#c6f02e', '#32106e'], ['bira', 'BIRA', '#0a8f4d', '#ffe9b8', '#05451f'], ['cleide', 'CLEIDE', '#ff3d8b', '#ffd400', '#8a0c42'], ['zeca', 'ZECA', '#ff7a1a', '#fffaf0', '#8a3200'], ['julia', 'JÚLIA', '#0d8c9c', '#ffd9a0', '#05444d'], ['leo', 'LÉO', '#6f9a12', '#ffffff', '#33480a']])
  LETRAS.reg(q + 'Tem', 400, 112, (c, w, h) => { ret(c, 0, 0, w, h, 19, a); c.strokeStyle = b; c.lineWidth = 6; c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 14); c.stroke(); letra(c, nome + ' TEM', w / 2, h / 2 + 3, 73, { cor: '#fff6e3', sombra: e, ds: 5, larg: 316 }); florzinha(c, 30, 31, 13, b, '#fff'); florzinha(c, w - 30, h - 31, 13, b, '#fff'); });
PLACAS.forEach((p, i) => LETRAS.reg('placa' + i, 168, 60, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#fdfdfa'); c.fillStyle = '#1c4fb0'; c.fillRect(0, 0, w, 13); letra(c, p, w / 2, 38, 46, { cor: '#15181f', fonte: PLACA, larg: 156 }); }));
LETRAS
  .reg('sol', 128, 128, (c, w) => { c.translate(64, 64); for (let i = 0; i < 12; i++) { c.save(); c.rotate(i / 12 * TAU); c.fillStyle = i % 2 ? '#ff9a1f' : '#ffd400'; c.beginPath(); c.moveTo(-9, -34); c.lineTo(0, -60); c.lineTo(9, -34); c.fill(); c.restore(); } bola(c, 0, 0, 34, '#ffd400'); bola(c, -11, -5, 4.5, '#5a3200', 6); bola(c, 11, -5, 4.5, '#5a3200', 6); risca(c, [[-14, 8], [-8, 20, 8, 20, 14, 8]], '#5a3200', 4.5); })
  .reg('margarida', 128, 128, c => florzinha(c, 64, 64, 58, '#fffaf0', '#ffc21a', 7))
  .reg('coracao', 128, 128, c => { c.fillStyle = '#ff4f86'; c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.moveTo(64, 112); c.bezierCurveTo(-14, 60, 22, 2, 64, 36); c.bezierCurveTo(106, 2, 142, 60, 64, 112); c.fill(); c.stroke(); bola(c, 40, 46, 8, '#ffd3e1'); })
  .reg('raio', 128, 128, c => { c.fillStyle = '#ffd400'; c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(74, 8); c.lineTo(28, 72); c.lineTo(58, 72); c.lineTo(48, 120); c.lineTo(100, 50); c.lineTo(68, 50); c.closePath(); c.fill(); c.stroke(); })
  .reg('chamas', 256, 128, (c, w, h) => { const f = (o, cor) => { c.fillStyle = cor; c.beginPath(); c.moveTo(0, h); for (const [a, b, d, e] of [[14, 40, 44, 70], [60, 4, 92, 74], [112, 22, 138, 66], [168, 0, 196, 78], [222, 36, 256, 96]]) { c.quadraticCurveTo(a, b + o, a + 6, b + o); c.quadraticCurveTo(d - 16, e + o * .6, d, e + o * .6); } c.lineTo(w, h); c.fill(); }; f(0, '#ff5a1f'); f(24, '#ffb300'); f(50, '#fff0a0'); })
  .reg('bebe', 128, 128, c => { c.save(); c.translate(64, 64); c.rotate(PI / 4); ret(c, -44, -44, 88, 88, 12, '#ffd400'); c.strokeStyle = '#1b2030'; c.lineWidth = 4; c.beginPath(); c.roundRect(-38, -38, 76, 76, 8); c.stroke(); c.restore(); letra(c, 'BEBÊ', 64, 50, 34, { cor: '#1b2030', fonte: PLACA }); letra(c, 'A BORDO', 64, 78, 25, { cor: '#1b2030', fonte: PLACA }); })
  .reg('aprendiz', 300, 74, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#ffd400'); letra(c, 'AUTOESCOLA', w / 2, 24, 40, { cor: '#1b2030', fonte: PLACA }); letra(c, 'CALMA LÁ', w / 2, 55, 34, { cor: '#c4001f' }); })
  .reg('fogaca', 192, 192, (c, w, h) => { letra(c, 'CHEGA', 96, 62, 66, { cor: '#fff6e3', sombra: 'rgba(0,0,0,.4)', larg: 170 }); letra(c, 'JÁ!', 96, 130, 78, { cor: '#ffd400', sombra: 'rgba(0,0,0,.4)' }); })
  .reg('pizza', 192, 192, (c, w, h) => { c.save(); c.translate(96, 72); c.rotate(.3); c.fillStyle = '#c97a26'; c.beginPath(); c.roundRect(-52, -58, 104, 22, 10); c.fill(); c.fillStyle = '#ffcf4a'; c.beginPath(); c.moveTo(-46, -40); c.lineTo(46, -40); c.lineTo(0, 62); c.fill(); for (const [x, y] of [[-20, -22], [18, -18], [0, 14]]) bola(c, x, y, 10, '#d8301f'); c.restore(); letra(c, 'QUENTINHA', 96, 160, 44, { cor: '#fff6e3', sombra: 'rgba(0,0,0,.4)', larg: 176 }); })
  .reg('gota', 192, 96, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#fffdf4'); c.fillStyle = '#e4002b'; c.fillRect(0, 0, w, 9); c.fillRect(0, h - 9, w, 9); letra(c, 'ÁGUA', w / 2, h / 2 + 8, 54, { cor: '#0b5fc0', sombra: '#a8e2ff', ds: 4, larg: 150 }); })
  .reg('balas', 192, 110, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#ff4f86'); bola(c, 96, 55, 84, '#ffd400', 42); letra(c, 'BALA', w / 2, 58, 66, { cor: '#e4002b', borda: '#fff', lw: 8, larg: 130 }); })
  .reg('galo', 200, 220, (c, w, h) => {
    ret(c, 0, 0, w, h, 0, '#fffaf0'); c.fillStyle = '#e4002b'; for (let i = 0; i < 9; i++) { c.fillRect(4 + i * 24, 0, 12, 18); c.fillRect(4 + i * 24, h - 18, 12, 18); } c.fillStyle = '#0b8fc0'; c.fillRect(0, 22, w, 5); c.fillRect(0, h - 27, w, 5);
    c.save(); c.translate(100, 112); for (const [cor, a, b, d, e] of [['#0a8f4d', -88, -34, -70, -62], ['#0b4da2', -86, -10, -86, -38], ['#ffb300', -78, 14, -84, -10]]) risca(c, [[-28, 12], [-56, 14, a, b, d, e]], cor, 15);
    c.fillStyle = '#c8401d'; c.beginPath(); c.moveTo(-44, 6); c.bezierCurveTo(-40, 56, 34, 58, 38, 8); c.bezierCurveTo(40, -14, 30, -30, 34, -46); c.lineTo(8, -46); c.bezierCurveTo(8, -8, -16, 4, -44, 6); c.fill(); bola(c, 22, -48, 17, '#e4712a'); bola(c, -6, 20, 20, '#ffb300', 13);
    bola(c, 10, -66, 8, '#e4002b'); bola(c, 22, -70, 9, '#e4002b'); bola(c, 33, -63, 7, '#e4002b'); bola(c, 33, -30, 6, '#e4002b', 10); c.fillStyle = '#ffd400'; c.beginPath(); c.moveTo(36, -54); c.lineTo(58, -46); c.lineTo(36, -40); c.fill(); bola(c, 27, -50, 4, '#1b2030'); risca(c, [[-8, 46], [-10, 66]], '#ff9a1f', 5); risca(c, [[10, 46], [12, 66]], '#ff9a1f', 5); c.restore();
    florzinha(c, 164, 164, 15, '#ff5c93'); florzinha(c, 34, 160, 12, '#0b8fc0'); florzinha(c, 160, 58, 11, '#ffd400', '#e4002b');
  })
  .reg('oferta', 150, 200, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#ffd400'); c.fillStyle = '#e4002b'; c.fillRect(0, 0, w, 46); letra(c, 'OFERTA', w / 2, 25, 40, { cor: '#fff', fonte: PLACA, larg: 130 }); letra(c, 'BALA', w / 2, 76, 46, { cor: '#1b2030', larg: 130 }); letra(c, '3 POR', w / 2, 116, 42, { cor: '#1b2030', larg: 130 }); letra(c, '2', w / 2, 162, 72, { cor: '#e4002b' }); })
  .reg('fiado', 180, 130, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#fffaf0'); c.strokeStyle = '#0b4da2'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); letra(c, 'FIADO', w / 2, 46, 46, { cor: '#e4002b' }); letra(c, 'SÓ AMANHÃ', w / 2, 90, 34, { cor: '#0b4da2', larg: 150 }); })
  .reg('sinal', 200, 130, (c, w, h) => { ret(c, 0, 0, w, h, 16, '#ffd400'); c.strokeStyle = '#1b2030'; c.lineWidth = 7; c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 12); c.stroke(); letra(c, 'OLHE O', w / 2, 42, 40, { cor: '#1b2030', fonte: PLACA }); letra(c, 'SINAL!', w / 2, 88, 52, { cor: '#e4002b', larg: 160 }); });

/* peças de carro pintadas: de longe valem mais que geometria e custam quase nada */
const cromo = (c, y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#ffffff'); g.addColorStop(.42, '#dbe7f2'); g.addColorStop(.52, '#8d9db4'); g.addColorStop(.64, '#c9d6e4'); g.addColorStop(1, '#f4f8fc'); return g; };
const _lente = (nome, a, b, borda) => LETRAS.reg(nome, 128, 128, c => { bola(c, 64, 64, 62, '#39435c'); c.fillStyle = cromo(c, 4, 124); c.beginPath(); c.arc(64, 64, 60, 0, TAU); c.fill(); bola(c, 64, 64, 49, borda); const g = c.createRadialGradient(58, 50, 4, 64, 64, 48); g.addColorStop(0, a); g.addColorStop(1, b); bola(c, 64, 64, 46, g); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2.5; for (const x of [-26, -9, 9, 26]) { c.beginPath(); c.moveTo(64 + x, 26); c.lineTo(64 + x, 102); c.stroke(); } c.save(); c.translate(48, 42); c.rotate(-.6); bola(c, 0, 0, 16, 'rgba(255,255,255,.95)', 9); c.restore(); bola(c, 82, 88, 5, 'rgba(255,255,255,.75)'); });
_lente('farol', '#ffffff', '#a9d4ee', '#4c5a78'); _lente('lantV', '#ff8a7a', '#d60f26', '#7a0a18'); _lente('lantA', '#ffe08a', '#ff8a12', '#9a4a08');
const _caixaR = r => (c, e, W, H) => c.roundRect(e, e, W - e * 2, H - e * 2, Math.max(2, r - e));
const _barras = (c, W, H, n, esp) => { for (let i = 1; i <= n; i++) { const y = H * i / (n + 1); c.fillStyle = '#6e7d96'; c.fillRect(0, y - esp / 2, W, esp); c.fillStyle = '#eef4fa'; c.fillRect(0, y - esp / 2, W, esp * .55); } }, _dentes = (c, W, H, n, esp) => { for (let i = 1; i <= n; i++) { const x = W * i / (n + 1); c.fillStyle = '#6e7d96'; c.fillRect(x - esp / 2, 0, esp, H); c.fillStyle = '#eef4fa'; c.fillRect(x - esp / 2, 0, esp * .6, H); } };
const _reg2 = (nome, w, h, forma, dentro) => LETRAS.reg(nome, w, h, (c, W, H) => { const f = (e, cor) => { c.beginPath(); forma(c, e, W, H); c.fillStyle = cor; c.fill(); }; f(1, '#5a6880'); f(4, cromo(c, 0, H)); c.beginPath(); forma(c, 13, W, H); c.save(); c.clip(); c.fillStyle = '#1b2234'; c.fillRect(0, 0, W, H); dentro(c, W, H); c.restore(); });
_reg2('grBarras', 256, 88, _caixaR(30), (c, W, H) => { _barras(c, W, H, 3, 9); bola(c, W / 2, H / 2, 22, '#5a6880'); bola(c, W / 2, H / 2 - 1, 19, '#f4f8fc'); bola(c, W / 2, H / 2 - 1, 12, '#e4002b'); });
_reg2('grDentes', 256, 96, _caixaR(20), (c, W, H) => _dentes(c, W, H, 6, 20));
_reg2('grSorriso', 256, 96, (c, e, W, H) => { c.moveTo(e, e + 6); c.quadraticCurveTo(W / 2, H * .52 + e * .3, W - e, e + 6); c.quadraticCurveTo(W * .86, H * 1.08 - e, W / 2, H - e); c.quadraticCurveTo(W * .14, H * 1.08 - e, e, e + 6); }, (c, W, H) => { c.strokeStyle = '#eef4fa'; c.lineWidth = 6; for (const k of [.62, .8]) { c.beginPath(); c.moveTo(0, H * k - 34); c.quadraticCurveTo(W / 2, H * k + 14, W, H * k - 34); c.stroke(); } });
_reg2('grFavo', 256, 72, _caixaR(34), (c, W, H) => { for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) { bola(c, 10 + i * 19 + (j % 2) * 9, 10 + j * 18, 6.5, '#46536e'); } bola(c, W / 2, H / 2, 24, '#5a6880'); bola(c, W / 2, H / 2 - 1, 21, '#f4f8fc'); c.save(); c.translate(W / 2 - 14, H / 2 - 15); c.scale(.23, .23); c.fillStyle = '#0b4da2'; c.beginPath(); c.moveTo(74, 8); c.lineTo(28, 72); c.lineTo(58, 72); c.lineTo(48, 120); c.lineTo(100, 50); c.lineTo(68, 50); c.fill(); c.restore(); });
_reg2('grCaminhao', 256, 128, _caixaR(22), (c, W, H) => { _barras(c, W, H, 5, 12); });
const _roda = (nome, fn) => LETRAS.reg(nome, 128, 128, c => { bola(c, 64, 64, 64, '#2e323f'); c.translate(64, 64); fn(c); });
_roda('rodaRaios', c => { bola(c, 0, 0, 58, '#6f7d95'); bola(c, 0, 0, 55, cromo(c, -55, 55)); bola(c, 0, 0, 47, '#262b3a'); for (let i = 0; i < 5; i++) { c.save(); c.rotate(i / 5 * TAU); c.fillStyle = '#8392aa'; c.beginPath(); c.moveTo(-15, 0); c.lineTo(-11, -50); c.lineTo(11, -50); c.lineTo(15, 0); c.fill(); c.fillStyle = '#eef4fa'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-7, -50); c.lineTo(7, -50); c.lineTo(10, 0); c.fill(); c.restore(); } bola(c, 0, 0, 17, '#8392aa'); bola(c, 0, -1, 14, '#f7fafd'); });
_roda('rodaCalota', c => { bola(c, 0, 0, 58, '#7f8da6'); bola(c, 0, 0, 55, cromo(c, -55, 55)); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; bola(c, Math.cos(a) * 38, Math.sin(a) * 38, 7.5, '#3a4258'); } c.strokeStyle = '#9aa8be'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.stroke(); bola(c, 0, 0, 19, '#8392aa'); bola(c, 0, -2, 16, '#ffffff'); });
_roda('rodaFaixa', c => { bola(c, 0, 0, 62, '#fff6e3'); bola(c, 0, 0, 46, '#39435c'); bola(c, 0, 0, 43, cromo(c, -43, 43)); c.strokeStyle = '#a6b4c8'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 32, 0, TAU); c.stroke(); bola(c, 0, 0, 19, '#a3001f'); bola(c, 0, -1, 16, '#ff2a44'); bola(c, -5, -7, 4, '#ffd0d6'); });
_roda('rodaCaminhao', c => { bola(c, 0, 0, 58, '#d8c79f'); bola(c, 0, 0, 55, '#fffaf0'); bola(c, 0, 0, 43, '#cfc2a4'); bola(c, 0, 0, 40, '#efe6d0'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; bola(c, Math.cos(a) * 31, Math.sin(a) * 31, 5.5, '#7d8aa0'); bola(c, Math.cos(a) * 31 - 1, Math.sin(a) * 31 - 1, 3.6, '#f4f8fc'); } bola(c, 0, 0, 22, '#8a0a1c'); bola(c, 0, -1, 19, '#e4002b'); bola(c, 0, -1, 10, '#ffd400'); });
_roda('rodaMoto', c => { bola(c, 0, 0, 59, '#8392aa'); bola(c, 0, 0, 54, '#3a4154'); c.strokeStyle = '#dfe7f0'; c.lineWidth = 2.6; for (let i = 0; i < 9; i++) { const a = i / 9 * PI; c.beginPath(); c.moveTo(Math.cos(a) * 54, Math.sin(a) * 54); c.lineTo(-Math.cos(a) * 54, -Math.sin(a) * 54); c.stroke(); } c.strokeStyle = '#eef4fa'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 53, 0, TAU); c.stroke(); bola(c, 0, 0, 14, '#8392aa'); bola(c, 0, 0, 11, '#f4f8fc'); });
LETRAS
  .reg('ripas', 128, 64, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#6e4722'); for (let i = 0; i < 3; i++) { ret(c, 0, 2 + i * 21, w, 17, 3, ['#f6d08e', '#ecbd72', '#f3c983'][i]); c.fillStyle = 'rgba(150,90,30,.35)'; c.fillRect(0, 16 + i * 21, w, 3); } for (const x of [0, w - 14]) { ret(c, x, 0, 14, h, 2, '#d59c50'); for (let i = 0; i < 3; i++) bola(c, x + 7, 10 + i * 21, 2, '#7a4a1c'); } })
  .reg('bandeira', 192, 128, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#0a9f4d'); c.fillStyle = '#ffdc1a'; c.beginPath(); c.moveTo(w / 2, 12); c.lineTo(w - 16, h / 2); c.lineTo(w / 2, h - 12); c.lineTo(16, h / 2); c.fill(); });

/* -------------------------------------------------------- atlas de gente (rostos) */
const GENTE = new Atlas(2048, 2048);
const HUMORES = ['normal', 'feliz', 'bravo', 'susto', 'cansado', 'pisca', 'grita', 'tonto'];
/* rosto desenhado em [-1,1]²; e = estilo {iris, cilios, sobr, gros, labio, idade, bochecha, dente} */
function rosto(c, S, e, h) {
  c.translate(S / 2, S / 2); c.scale(S / 2, S / 2); const ox = .355, oy = -.03, esc = e.traco || '#2a1410', sob = e.sobr || esc, g = e.gros || .085;
  const arco = (x, y, r, a, b, cor, lw, ry) => { c.strokeStyle = cor; c.lineWidth = lw; c.beginPath(); c.ellipse(x, y, r, ry ?? r, 0, a, b); c.stroke(); };
  const olho = (s, o = {}) => {
    const x = s * ox, rx = .185 * (o.t || 1), ry = .245 * (o.t || 1), corte = o.corte;   // corte: [y perto do nariz, y do lado de fora] onde a pálpebra cobre
    c.save(); if (corte) { c.beginPath(); c.moveTo(x - s * .4, oy + corte[0]); c.lineTo(x + s * .4, oy + corte[1]); c.lineTo(x + s * .4, 1); c.lineTo(x - s * .4, 1); c.clip(); }
    bola(c, x, oy, rx, '#fffdf8', ry); const ix = x - s * .025 + (o.dx || 0), iy = oy + .015 + (o.dy || 0), k = o.iris || 1;
    bola(c, ix, iy, .128 * k, e.iris || '#3a1e12', .172 * k); bola(c, ix, iy + .055 * k, .08 * k, e.iris2 || '#8a5230', .09 * k); bola(c, ix, iy - .01, .075 * k, '#120a08', .1 * k); bola(c, ix - .045 * k, iy - .075 * k, .05 * k, '#fff', .06 * k); bola(c, ix + .05 * k, iy + .07 * k, .022 * k, '#fff'); c.restore();
    if (corte) { const L = [x - s * rx * 1.08, oy + corte[0]], R = [x + s * rx * 1.12, oy + corte[1]]; risca(c, [L, R], esc, .06); if (e.cilios) risca(c, [R, [R[0] + s * .075, R[1] - .05]], esc, .045); }
    else { arco(x, oy, rx * 1.02, PI * 1.08, PI * 1.92, esc, .058, ry * 1.02); if (e.cilios) for (const [a, l] of [[-.42, .09], [-.78, .085]]) { const px = x + s * Math.cos(a) * rx, py = oy + Math.sin(a) * ry; risca(c, [[px, py], [px + s * l, py - l * .62]], esc, .042); } }
  };
  const sobra = (s, yi, yo, arq = .06) => { const x = s * ox; c.strokeStyle = sob; c.lineWidth = g; c.beginPath(); c.moveTo(x - s * .17, yi); c.quadraticCurveTo(x + s * .02, Math.min(yi, yo) - arq, x + s * .2, yo); c.stroke(); };
  const bocaAberta = (y, w, a, o = {}) => { c.save(); c.beginPath(); if (o.o) c.ellipse(0, y + a * .4, w, a * .62, 0, 0, TAU); else { c.moveTo(-w, y); c.quadraticCurveTo(0, y + (o.reto ?? .06), w, y); c.bezierCurveTo(w * .95, y + a * 1.25, -w * .95, y + a * 1.25, -w, y); } c.fillStyle = '#6b1420'; c.fill(); c.clip(); bola(c, 0, y + a * 1.02, w * .62, '#ff6b72', a * .42); if (!o.semDente) { c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(-w * .8, y - .06, w * 1.6, .06 + a * (o.dente ?? .34), .04); c.fill(); } c.restore(); c.strokeStyle = e.labio || esc; c.lineWidth = e.labio ? .06 : .042; c.beginPath(); if (o.o) c.ellipse(0, y + a * .4, w, a * .62, 0, 0, TAU); else { c.moveTo(-w, y); c.quadraticCurveTo(0, y + (o.reto ?? .06), w, y); c.bezierCurveTo(w * .95, y + a * 1.25, -w * .95, y + a * 1.25, -w, y); } c.stroke(); };
  const sorriso = (y, w, d, cor = e.labio || esc, lw = .062) => risca(c, [[-w, y], [-w * .5, y + d * 1.3, w * .5, y + d * 1.3, w, y]], cor, lw);
  const B = e.boca ?? .5;
  par(s => bola(c, s * .66, .31, .15, e.bochecha || 'rgba(255,86,64,.30)', .1));
  if (e.idade) par(s => { risca(c, [[s * .2, .235], [s * .28, .285, s * .42, .285, s * .52, .235]], 'rgba(70,25,10,.28)', .03); risca(c, [[s * .3, .4], [s * .36, .5, s * .36, .56, s * .32, .62]], 'rgba(70,25,10,.26)', .03); });
  if (e.barba) { c.fillStyle = e.barba; c.globalAlpha = .28; c.beginPath(); c.ellipse(0, .56, .6, .36, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
  if (e.curativo) { c.save(); c.translate(-.62, .2); c.rotate(-.35); ret(c, -.15, -.055, .3, .11, .05, '#ffe2b0'); ret(c, -.055, -.055, .11, .11, .01, '#ffb46b'); c.restore(); }
  if (e.sardas) for (const [x, y] of [[-.62, .2], [-.53, .27], [-.43, .22], [-.5, .35], [-.36, .3], [.62, .2], [.53, .27], [.43, .22], [.5, .35], [.36, .3]]) bola(c, x, y, .019, e.sardas);
  if (e.pinta) bola(c, .34, .34, .028, '#4a2212');
  if (e.bigodinho) par(s => risca(c, [[s * .035, B - .17], [s * .12, B - .2, s * .2, B - .15, s * .29, B - .1]], e.bigodinho, .052));
  if (h === 'normal' || h === 'pisca') {
    par(s => { if (h === 'pisca') { arco(s * ox, oy - .02, .18, PI * .1, PI * .9, esc, .07, .1); sobra(s, -.38, -.365); } else { olho(s, e.calmo ? { corte: [-.12, -.09] } : {}); sobra(s, e.arq ? -.37 : -.40, e.arq ? -.43 : -.385, e.arq ? .1 : .06); } });
    if (e.sorri === 'calmo') { sorriso(B - .02, .2, .1, e.labio || esc, .055); par(s => risca(c, [[s * .2, B - .06], [s * .25, B - .01]], esc, .04)); } else if (e.sorri === 'largo') bocaAberta(B - .06, .3, .26, { dente: .42 }); else if (e.sorri === 'maroto') { c.save(); c.translate(.03, 0); c.rotate(-.1); bocaAberta(B, .22, .15, { dente: .6 }); c.restore(); } else bocaAberta(B, .2, .14, { dente: .55 });
  }
  else if (h === 'feliz') { par(s => { arco(s * ox, oy + .1, .185, PI * 1.1, PI * 1.9, esc, .088, .2); if (e.cilios) risca(c, [[s * (ox + .175), oy + .03], [s * (ox + .26), oy - .03]], esc, .045); sobra(s, -.43, -.41, .09); }); bocaAberta(B - .05, .34, .31); }
  else if (h === 'bravo') { par(s => { olho(s, { corte: [-.02, -.17], dy: .03, iris: .9 }); sobra(s, -.17, -.40, -.02); }); risca(c, [[-.06, -.2], [-.045, -.13]], esc, .035); risca(c, [[.06, -.2], [.045, -.13]], esc, .035); c.fillStyle = '#fffdf6'; c.strokeStyle = e.labio || esc; c.lineWidth = .05; c.beginPath(); c.moveTo(-.24, B + .15); c.quadraticCurveTo(0, B - .1, .24, B + .15); c.quadraticCurveTo(0, B + .07, -.24, B + .15); c.fill(); c.stroke(); }
  else if (h === 'susto') { par(s => { olho(s, { t: 1.16, iris: .72 }); sobra(s, -.53, -.47, .08); }); bocaAberta(B - .02, .135, .3, { o: 1, semDente: 1 }); }
  else if (h === 'cansado') { par(s => { olho(s, { corte: [-.07, .0], dy: .05 }); sobra(s, -.37, -.27, .02); }); bocaAberta(B + .02, .17, .17, { semDente: 1, reto: -.05 }); c.fillStyle = '#58c4ff'; c.strokeStyle = '#eafaff'; c.lineWidth = .025; c.beginPath(); c.moveTo(.74, -.42); c.bezierCurveTo(.9, -.2, .84, -.08, .74, -.08); c.bezierCurveTo(.64, -.08, .58, -.2, .74, -.42); c.fill(); c.stroke(); }

  else if (h === 'grita') { par(s => { olho(s); sobra(s, -.45, -.41, .08); }); bocaAberta(B - .1, .27, .42, { dente: .22 }); }
  else if (h === 'tonto') { par(s => { bola(c, s * ox, oy, .19, '#fffdf8', .22); c.strokeStyle = esc; c.lineWidth = .042; c.beginPath(); for (let a = 0; a < 13; a += .3) { const r = a * .0125; c.lineTo(s * ox + Math.cos(a * s) * r, oy + Math.sin(a * s) * r * 1.15); } c.stroke(); sobra(s, -.46, -.34, .02); }); risca(c, [[-.24, B + .08], [-.14, B - .06, -.06, B + .2, .04, B + .06], [.1, B - .02, .16, B + .16, .25, B + .04]], esc, .06); }
}
const ESTILOS = {
  dinho: { traco: '#23100c', gros: .095, iris: '#2c140c', bochecha: 'rgba(255,92,60,.26)' },
  keila: { traco: '#2b120e', gros: .08, cilios: 1, labio: '#d3123f', iris: '#3b1c0e', bochecha: 'rgba(255,70,80,.32)' },
  gilmar: { traco: '#3a1d14', sobr: '#6f655f', gros: .12, idade: 1, iris: '#3a2415', boca: .6 },
  nanda: { traco: '#1d1420', sobr: '#1f5fb8', gros: .07, cilios: 1, iris: '#2a1712', iris2: '#7a4a34', labio: '#d9486e', bochecha: 'rgba(255,110,120,.36)', sorri: 'maroto', curativo: 1 },
  bira: { traco: '#1c0d08', sobr: '#f4efe6', gros: .11, idade: 1, iris: '#2a130a', boca: .47, bochecha: 'rgba(255,110,70,.2)', sorri: 'calmo', calmo: 1 },
  cleide: { traco: '#2a100c', gros: .095, cilios: 1, labio: '#e0115f', iris: '#2f160c', bochecha: 'rgba(255,70,80,.34)', sorri: 'largo', pinta: 1 },
  julia: { traco: '#5a3422', sobr: '#8f5a30', gros: .062, cilios: 1, iris: '#66702c', iris2: '#a9b65c', bochecha: 'rgba(255,96,112,.40)', sardas: '#cf8c62' },
  leo: { traco: '#46281a', sobr: '#5f3a20', gros: .1, iris: '#4f2c17', iris2: '#9a6236', bochecha: 'rgba(255,100,90,.28)', sorri: 'maroto', boca: .49 },
  zeca: { traco: '#3a1c10', sobr: '#5a2d14', gros: .115, iris: '#2f6b3a', iris2: '#7fbf5a', bochecha: 'rgba(255,96,60,.3)', sorri: 'maroto', arq: 1, bigodinho: '#4a2410', boca: .53 },
  povo0: { gros: .09 }, povo1: { gros: .07, cilios: 1, labio: '#c92a4c' }, povo2: { gros: .11, idade: 1, sobr: '#8f8a86' }, povo3: { gros: .075, idade: 1, cilios: 1, labio: '#b8324a', sobr: '#8f8a86' },
};
for (const q of ['dinho', 'keila', 'gilmar', 'nanda', 'bira', 'cleide', 'zeca', 'julia', 'leo']) for (const h of HUMORES) GENTE.reg(q + '_' + h, 219, 219, (c, w) => rosto(c, w, ESTILOS[q], h));
for (let i = 0; i < 4; i++) for (const h of ['normal', 'feliz', 'bravo', 'susto']) GENTE.reg(`povo${i}_${h}`, 124, 124, (c, w) => rosto(c, w, ESTILOS['povo' + i], h));
GENTE
  .reg('xadrezCamisa', 124, 124, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#f4ead2'); const n = 4, p = w / n; for (let i = 0; i < n; i++) { c.fillStyle = 'rgba(214,58,32,.72)'; c.fillRect(i * p, 0, p * .5, h); c.fillRect(0, i * p, w, p * .5); c.fillStyle = 'rgba(20,60,110,.8)'; c.fillRect(i * p + p * .72, 0, 2.6, h); c.fillRect(0, i * p + p * .72, w, 2.6); } })
  .reg('peitoSol', 124, 124, c => { c.save(); c.translate(62, 62); for (let i = 0; i < 10; i++) { c.save(); c.rotate(i / 10 * TAU); c.fillStyle = '#ffd400'; c.beginPath(); c.moveTo(-8, -33); c.lineTo(0, -56); c.lineTo(8, -33); c.fill(); c.restore(); } bola(c, 0, 0, 30, '#ffd400'); c.restore(); risca(c, [[34, 66], [46, 54, 52, 78, 62, 66], [72, 54, 78, 78, 90, 66]], '#fffaf0', 8); })
  .reg('listras', 124, 124, (c, w, h) => { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#fffaf0' : 'rgba(255,255,255,0)'; if (i % 2) c.fillRect(0, i * h / 5, w, h / 5); } })
  .reg('estampa', 124, 124, (c, w, h) => { for (const [x, y, k] of [[24, 26, 0], [78, 14, 1], [104, 62, 0], [50, 72, 1], [16, 100, 1], [86, 106, 0]]) florzinha(c, x, y, 14, k ? '#ffd400' : '#fffaf0', '#ff7a3c'); })
  .reg('bolinhas', 124, 124, (c, w, h) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) bola(c, 12 + i * 25 + (j % 2) * 12, 12 + j * 25, 5, '#fffaf0'); })
  /* roupa gasta, retalhos, estampas e figurinhas da versão 2 (o fundo transparente deixa a cor do pano aparecer) */
  .reg('rasgo', 124, 124, (c, w) => { c.translate(62, 62); const p = RASGO.map(([x, y]) => [x * 61, -y * 61]); c.fillStyle = 'rgba(60,20,10,.22)'; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(70,26,12,.35)'; c.lineWidth = 20; c.stroke(); c.strokeStyle = '#fff8ea'; c.lineWidth = 12; c.stroke(); for (const [x, a, b] of [[-30, -26, 14], [-8, -34, 28], [14, -28, 24]]) risca(c, [[x, a], [x + 3, 0, x - 3, 2, x + 2, b]], '#fff8ea', 3.6); })
  .reg('remA', 124, 124, (c, w, h) => { ret(c, 13, 14, 98, 96, 7, '#ff3d5a'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) bola(c, 26 + i * 25 + (j % 2) * 8, 26 + j * 24, 6, '#fff3d6'); _pontos(c, '#fffaf0'); })
  .reg('remB', 124, 124, (c, w, h) => { ret(c, 13, 14, 98, 96, 7, '#ffcf1f'); c.fillStyle = 'rgba(10,143,77,.75)'; for (let i = 0; i < 3; i++) { c.fillRect(22 + i * 32, 14, 13, 96); c.fillRect(13, 24 + i * 32, 98, 13); } _pontos(c, '#fffaf0'); })
  .reg('chita', 124, 124, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#ff3d8b'); for (const [x, y, r, k, a] of [[32, 34, 25, 0, .4], [94, 88, 27, 1, 2.2], [98, 24, 14, 1, 4], [26, 98, 15, 0, 5]]) { for (const q of [a, a + 2.4]) { c.save(); c.translate(x, y); c.rotate(q); bola(c, r * 1.15, 0, r * .5, '#12a35a', r * .24); c.restore(); } florzinha(c, x, y, r, k ? '#ffd400' : '#fffaf0', k ? '#e4002b' : '#ff9a1f'); } for (const [x, y] of [[62, 62], [62, 8], [8, 66], [66, 116]]) bola(c, x, y, 4.5, '#ffd400'); })
  .reg('havai', 124, 124, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#ff7a1a'); for (const [x, y, a] of [[30, 30, .5], [92, 26, 2.3], [34, 92, 3.8], [96, 94, 5.4]]) { c.save(); c.translate(x, y); c.rotate(a); for (let i = -2; i < 3; i++) { c.save(); c.rotate(i * .48); bola(c, 19, 0, 15, i % 2 ? '#fff3dc' : '#fffaf0', 4.2); c.restore(); } c.restore(); } florzinha(c, 62, 60, 16, '#ffd400', '#e4002b'); florzinha(c, 4, 62, 13, '#ffd400', '#e4002b'); florzinha(c, 62, 118, 12, '#ffd400', '#e4002b'); })
  .reg('xadrezVerde', 124, 124, (c, w, h) => { ret(c, 0, 0, w, h, 0, '#0f9a55'); for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(4,70,40,.55)'; c.fillRect(i * 31, 0, 15, h); c.fillRect(0, i * 31, w, 15); c.fillStyle = 'rgba(255,240,190,.85)'; c.fillRect(i * 31 + 21, 0, 3, h); c.fillRect(0, i * 31 + 21, w, 3); } })
  .reg('figus', 124, 124, c => {                                             // quatro figurinhas de 62 px
    c.save(); c.translate(31, 31); c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 13 : 27, a = i / 10 * TAU - PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.strokeStyle = '#fffaf0'; c.lineWidth = 9; c.stroke(); c.fillStyle = '#ffd400'; c.strokeStyle = '#ffd400'; c.lineWidth = 3; c.fill(); c.stroke(); bola(c, -5, -1, 2.4, '#5a3200', 3); bola(c, 5, -1, 2.4, '#5a3200', 3); risca(c, [[-6, 5], [-3, 10, 3, 10, 6, 5]], '#5a3200', 2.2); c.restore();
    c.save(); c.translate(93, 26); for (const [r, q] of [[29, '#fffaf0'], [25, '#0a9f55'], [21, '#e9ffd0'], [18, '#ff3d5a']]) { c.fillStyle = q; c.beginPath(); c.arc(0, 0, r, 0, PI); c.closePath(); c.fill(); if (r === 29) { c.lineWidth = 6; c.strokeStyle = q; c.stroke(); } } for (const [x, y] of [[-9, 5], [0, 9], [9, 5]]) bola(c, x, y, 1.8, '#2a1410', 2.8); c.restore();
    c.save(); c.translate(31, 93); c.beginPath(); c.moveTo(0, 22); c.bezierCurveTo(-36, -2, -20, -28, 0, -12); c.bezierCurveTo(20, -28, 36, -2, 0, 22); c.strokeStyle = '#fffaf0'; c.lineWidth = 9; c.stroke(); c.fillStyle = '#ff3d8b'; c.fill(); bola(c, -10, -8, 4, '#ffd3e1'); c.restore();
    bola(c, 93, 93, 27, '#fffaf0'); bola(c, 93, 93, 23, '#1c9be8'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(93, 76); c.bezierCurveTo(108, 93, 105, 107, 93, 107); c.bezierCurveTo(81, 107, 78, 93, 93, 76); c.fill();
  })
  .reg('papelao', 124, 124, (c, w, h) => { letra(c, 'ÁGUA', 62, 34, 46, { cor: '#22304f', larg: 112 }); letra(c, 'GELADA', 62, 76, 34, { cor: '#c4122c', larg: 114 }); risca(c, [[12, 104], [40, 94, 80, 112, 112, 100]], '#22304f', 5); })
  .reg('pix', 124, 124, (c, w, h) => { ret(c, 0, 0, w, 84, 13, '#fffaf0'); ret(c, 5, 5, w - 10, 74, 9, '#0f9f8f'); letra(c, 'PIX', 61, 45, 72, { cor: '#fffaf0', fonte: PLACA, larg: 104 }); ret(c, 0, 90, w, 34, 8, '#ffd400'); letra(c, 'ACEITO PIX', 62, 108, 24, { cor: '#1b2030', fonte: PLACA, larg: 112 }); })
  .reg('uniforme', 124, 124, (c, w, h) => { letra(c, 'ÁGUA', 62, 36, 52, { cor: '#fffaf0', fonte: PLACA, larg: 112 }); letra(c, 'GELADA', 62, 80, 44, { cor: '#fffaf0', fonte: PLACA, larg: 116 }); c.fillStyle = '#fffaf0'; c.fillRect(6, 106, 112, 7); })
  .reg('peitoRaio', 124, 124, c => { bola(c, 62, 62, 54, '#c6f02e'); c.fillStyle = '#5a25b8'; c.beginPath(); c.moveTo(76, 14); c.lineTo(32, 70); c.lineTo(58, 70); c.lineTo(46, 112); c.lineTo(94, 52); c.lineTo(68, 52); c.closePath(); c.fill(); });
/* ----------------------------------------------------------------- cabeças */
function cranio(o, pele_, cel, queixo = .8) {
  let g = new THREE.SphereGeometry(1, o.sg(29, o.det < .4 ? 10 : 12), o.sg(20, o.det < .4 ? 8 : 9)); const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const b = Math.exp(-Math.pow((y + .38) / .42, 2)), q = suave(-.62, -1, y); x *= .99 + .075 * b; z *= .93 + .05 * b; if (z > 0) z *= 1 - .05 * suave(.1, .9, y); x *= 1 - .06 * q; y *= y < 0 ? .97 : 1; P.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); g = g.toNonIndexed(); const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  if (cel) for (let i = 0; i < p.count; i += 3) { let ok = true; for (let j = 0; j < 3; j++) if (p.getZ(i + j) < .14 || Math.abs(p.getX(i + j)) > .985 || Math.abs(p.getY(i + j)) > .985) ok = false; if (ok) for (let j = 0; j < 3; j++) { uv[(i + j) * 2] = mix(cel[0], cel[2], (p.getX(i + j) + 1) / 2); uv[(i + j) * 2 + 1] = mix(cel[1], cel[3], (p.getY(i + j) + 1) / 2); } }
  const a = new THREE.Color(pele_), b = a.clone().multiplyScalar(queixo);
  o.add(g, (x, y) => b.clone().lerp(a, suave(-1, -.45, y)), { uv }); o.cara = p.count;
}
const escurece = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString(), clareia = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#fff'), k).getHexString();
/* calota (cabelo colado, boné): esfera cortada com beirada grossa */
function calota(o, r, ang, tomba, cor, op = {}) {
  o.em({ rx: tomba, y: op.y || 0, z: op.z || 0, s: op.s }, q => {
    q.add(new THREE.SphereGeometry(r, o.sg(24, 12), o.sg(11, 5), 0, TAU, 0, ang), cor, { k: op.k, cel: op.cel });
    if (op.beira !== 0 && o.det >= .5) q.toro(r * Math.sin(ang) - (op.beira ?? .06) * .6, op.beira ?? .06, 0, r * Math.cos(ang), 0, op.corBeira || cor, { rx: PI / 2, seg: 26, rad: 6, k: op.k });
  });
}
/* tufos espalhados numa esfera (cabelo cacheado, copa) */
function tufos(o, cor, n, R, r, dentro, op = {}) {
  const cc = new THREE.Color(cor), c2 = op.c2 || '#' + cc.clone().lerp(new THREE.Color(cc.r > .5 ? '#ffffff' : '#b0603a'), .13).getHexString(), rr = sorteador(n * 7 + 3), q = o.det < .48 ? .36 : o.det < .55 ? .6 : o.det < .8 ? .66 : 1, seg = o.det < .5 ? [6, 3] : o.det < .8 ? op.seg || [6, 4] : [10, 7]; n = Math.round(n * q); r *= Math.pow(q, -.32);
  const g = new THREE.SphereGeometry(1, ...seg);
  for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, a = i * 2.39996, k = Math.sqrt(1 - y * y), v = V(Math.cos(a) * k, y, Math.sin(a) * k); if (!dentro(v)) continue; o.add(g, i % 3 ? cor : c2, { s: r * (.88 + rr() * .24), x: v.x * R[0] + (op.x || 0), y: v.y * R[1] + (op.y || 0), z: v.z * R[2] + (op.z || 0), rx: v.z, rz: -v.x }); }
}
const CABELOS = {
  careca() { },
  curto(o, c) { calota(o, 1.06, 1.6, -.62, c); o.esf([.5, .2, .26], .2, .78, .56, c, { rz: -.25, rx: -.5 }); o.esf([.42, .18, .24], -.36, .76, .5, c, { rz: .35, rx: -.5 }); },
  topete(o, c) { calota(o, 1.06, 1.6, -.62, c); o.esf([.66, .32, .42], .05, .98, .42, c, { rx: -.35 }); o.esf([.44, .26, .32], .38, 1.06, .36, clareia(c, .08), { rz: -.3 }); },
  calvo(o, c, d) { const n = o.det < .5 ? 7 : 11, e = 11 / n * .9 + .1; for (let i = 0; i < n; i++) { const a = PI * .5 + PI * .46 + (TAU - PI * .92) * i / (n - 1), k = i === 0 || i === n - 1 ? .72 : 1; o.esf([.25 * k * e, .33 * k, .25 * k * e], Math.cos(a) * .95, -.02 + .05 * Math.sin(i * 2) + (k < 1 ? .06 : 0), Math.sin(a) * .92, i % 2 ? c : clareia(c, .12), d && d.jogo ? { seg: 9, seg2: 7 } : { seg: 12, seg2: 9 }); } },
  black(o, c) { o.esf([1.24, 1.12, 1.14], 0, .44, -.24, c, { seg: 18, seg2: 13 }); tufos(o, c, 54, [1.2, 1.08, 1.1], .27, v => v.y > -.45 && !(v.z > .52 && v.y < .52), { y: .44, z: -.24 }); },
  cachos(o, c) { calota(o, 1.06, 1.6, -.6, c); tufos(o, c, 70, [1.2, 1.16, 1.12], .36, v => !(v.z > .1 && v.y < .74) && v.y > -.86, { y: .02, z: -.12 }); },
  longo(o, c) { calota(o, 1.07, 1.62, -.6, c); o.esf([1.04, 1.2, .5], 0, -.42, -.58, c); par(s => { o.esf([.24, .86, .36], s * .98, -.38, -.06, c, { rz: s * .06 }); }); o.esf([.62, .2, .24], .3, .72, .62, c, { rz: -.42, rx: -.4 }); },
  chanel(o, c) { calota(o, 1.09, 1.62, -.5, c); o.esf([1.06, .74, .62], 0, -.2, -.46, c); par(s => o.esf([.26, .56, .44], s * .98, -.16, .06, c)); for (let i = -2; i < 3; i++) o.esf([.23, .24, .16], i * .27, .66 - Math.abs(i) * .05, .8 - Math.abs(i) * .11, c, { seg: 10, seg2: 7 }); },
  coque(o, c) { calota(o, 1.06, 1.62, -.62, c); o.esf([.42, .4, .42], 0, 1.16, -.34, c); o.toro(.27, .07, 0, .92, -.28, '#ff4f86', { rx: PI / 2 - .3 }); },
  rabo(o, c) { calota(o, 1.06, 1.62, -.62, c); o.toro(.17, .07, 0, .52, -1.06, AMAR, { rx: .5 }); o.esf([.3, .34, .34], 0, .42, -1.24, c); o.esf([.26, .5, .26], 0, -.05, -1.4, c, { rx: .15 }); },
  trancas(o, c) { calota(o, 1.06, 1.62, -.6, c); par(s => { for (let i = 0; i < 5; i++) o.esf(.2 - i * .014, s * (.98 + i * .02), -.12 - i * .27, -.1 + i * .03, i % 2 ? c : clareia(c, .12), { seg: 9, seg2: 7 }); o.esf(.13, s * 1.08, -1.42, .04, s > 0 ? '#ff4f86' : AMAR, { seg: 9, seg2: 7 }); }); },
};
/* cabelos do elenco. d.sob: 0 = à mostra, 1 = faixa, viseira ou lenço (o alto aparece), 2 = chapéu cobrindo tudo */
const _hsl = {}, claro = (c, k, s = 0) => { const q = new THREE.Color(c); q.getHSL(_hsl, THREE.SRGBColorSpace); return '#' + q.setHSL(_hsl.h, lim(_hsl.s + s), lim(_hsl.l + k), THREE.SRGBColorSpace).getHexString(); };
/* mecha que afina: anéis de raios rs ao longo da curva */
function mecha(o, pts, rs, cor, n = 7, op = {}) { const c = new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V(...p) : p)), m = rs.length, q = c.computeFrenetFrames(m - 1, false), k = op.chato || 1; o.add(pele(rs.map((r, j) => { const p = c.getPointAt(j / (m - 1)), N = q.normals[j], B = q.binormals[j]; return Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return p.clone().addScaledVector(N, Math.cos(a) * r * k).addScaledVector(B, Math.sin(a) * r); }); }), true, true), cor, op); }
/* rabo de cavalo da Júlia: peça solta, origem no elástico, para balançar */
function raboSolto(o, d) {
  const c = d.corCab, l = claro(c, .08), b = d.sob === 2, P = b ? [[0, .02, -.02], [0, -.02, -.26], [0, -.36, -.44], [0, -.82, -.34]] : [[0, 0, 0], [0, .24, -.20], [0, .10, -.62], [0, -.46, -.84], [0, -1.02, -.70], [0, -1.34, -.42]], R = b ? [.13, .25, .27, .05] : [.13, .25, .34, .35, .24, .04];
  o.toro(.18, .08, 0, b ? 0 : .05, b ? -.03 : -.05, d.cor, { rx: b ? .35 : .95, seg: 14, rad: 5 }); mecha(o, P, R, c, 9); par(s => mecha(o, P.slice(0, -1).map(([x, y, z], i) => [s * [.08, .17, .2, .16, .08][i], y + .04, z - .07]), R.slice(0, -1).map((r, i) => i === P.length - 2 ? .04 : r * .56), l, 6));
}
Object.assign(CABELOS, {
  /* liso puxado para trás, com franja leve repartida */
  raboLiso(o, c, d) {
    const l = claro(c, .07), k = d.sob === 2, e = claro(c, -.05); calota(o, k ? 1.035 : 1.055, 1.62, -.6, c);
    if (!k) { for (const x of [-.42, -.14, .14, .42]) o.tubo([[x, 1.02 - Math.abs(x) * .22, .22], [x * .92, 1.045 - Math.abs(x) * .16, -.2], [x * .5, 1.02, -.52], [0, .90, -.70]], .035, Math.abs(x) < .3 ? l : e, { rad: 4, seg: 8 }); }
    const f = k ? .1 : 0; for (const [x, y, z, w, h, r, q] of [[-.27, .66, .80, .36, .13, .46, c], [.34, .65, .78, .33, .13, -.52, l], [-.62, .42, .69, .24, .1, 1.0, l], [.66, .40, .66, .22, .1, -1.05, c]]) o.esf([w, h, .085], x, y - f, z + f * .3, q, { rz: r, ry: x * .75, rx: -.38, seg: 12, seg2: 7 });
    par(s => mecha(o, [[s * .84, .42, .5], [s * .99, .06, .42], [s * .98, -.34, .40], [s * .80, -.68, .50]], [.07, .1, .1, .02], s > 0 ? l : c, 6));
  },
  /* curto e bagunçado: mechas em redemoinho, com as pontas levantadas */
  baguncado(o, c, d) {
    const l = claro(c, .06), e = claro(c, -.03), k = d.sob === 2, r = sorteador(23); calota(o, k ? 1.04 : 1.06, 1.62, -.6, c); par(s => o.esf([.06, .22, .15], s * .985, -.06, .2, c, { seg: 8, seg2: 6 }));
    const fio = (n, dir, compr, w, cor) => { const t = V(...dir).addScaledVector(n, -V(...dir).dot(n)).normalize(), em = (a, h) => n.clone().multiplyScalar(Math.cos(a)).addScaledVector(t, Math.sin(a)).multiplyScalar(h); mecha(o, [em(-.12, .98), em(compr * .3, 1.09), em(compr * .72, 1.16), em(compr, 1.24)], [w * .7, w, w * .82, .03], cor, 7); };
    if (!k) for (let i = 0; i < 20; i++) { const v = 1 - (i + .4) / 20 * .98, a = i * 2.39996 + .9, q = Math.sqrt(1 - v * v), n = V(Math.sin(a) * q, v, Math.cos(a) * q - .16).normalize(); if (n.z > .5 && n.y < .62) continue; const g = a + 1.1 + (r() - .5) * 1.3; fio(n, [Math.sin(g), -.15 - r() * .5, Math.cos(g)], .42 + r() * .2, .2 + r() * .05, [c, l, e][i % 3]); }
    if (!k) for (const [x, y, z, w, h, rz, q] of [[-.52, .62, .7, .3, .15, .75, c], [-.12, .72, .83, .33, .16, .35, l], [.27, .74, .8, .3, .15, -.2, c], [.58, .58, .68, .26, .13, -.75, e]]) o.esf([w, h, .11], x, y, z, q, { rz, ry: x * .7, rx: -.35, seg: 11, seg2: 7 });
    if (k) for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * .43; fio(V(Math.sin(a) * .97, .1 - (i % 2) * .08, Math.cos(a) * .97).normalize(), [.25, -1, 0], .42 + (i % 2) * .1, .17, [c, l, e][i % 3]); }
  },
  crespo(o, c, d) {
    const f = claro(c, .03); if (d.sob === 2) return calota(o, 1.05, 1.62, -.6, c);
    calota(o, 1.035, 1.66, -.58, f, { beira: .035 }); tufos(o, c, 92, [.97, .98, .96], .245, v => v.y > .3 && !(v.z > .6 && v.y < .6), { y: .1, z: -.05, c2: claro(c, .05), seg: [8, 5] }); par(s => o.esf([.05, .2, .13], s * .985, -.04, .2, f, { seg: 8, seg2: 6 }));
  },
  cacheado(o, c, d) { const k = d.sob; calota(o, 1.05, 1.6, -.6, c); tufos(o, c, 64, [1.2, 1.16, 1.12], .37, v => !(v.z > .1 && v.y < .74) && v.y > -.86 && (k !== 2 || v.y < -.24), { y: .02, z: -.12, seg: [8, 5] }); },
  chanelAzul(o, c, d) {
    const k = d.sob === 2, l = claro(c, .13); calota(o, k ? 1.05 : 1.1, 1.66, -.48, c, { beira: k && d.vis.cabeca === 2 ? 0 : .05 }); o.esf([1.07, k ? .72 : .86, .64], 0, -.2, -.42, c, { seg: 18 });
    par(s => { o.esf([.22, .68, .42], s * 1.0, -.28, .1, c, { rz: s * .05 }); o.esf([.12, .3, .2], s * 1.0, -.72, .36, l, { rz: s * .12, rx: -.3, seg: 9, seg2: 6 }); });
    for (let i = -3; i < 4; i++) o.esf([.19, k ? .2 : .25, .13], i * .235, (k ? .5 : .57) - Math.abs(i) * .02, .87 - Math.abs(i) * Math.abs(i) * .035, i === -1 || i === 2 ? l : c, { ry: i * .16, rx: -.32, seg: 9, seg2: 6 });
    if (!k) o.em({ rx: -.3 }, q => q.add(new THREE.TorusGeometry(.72, .1, 4, o.sg(18, 10), 2.3), l, { y: .80, rx: -PI / 2, rz: PI / 2 - 1.15 + .3, k: BRILHO }));
  },
  coroa(o, c, d) { if (d.sob !== 2) for (const [x, r] of [[-.12, .1], [.02, .06], [.14, -.08]]) o.tubo([[x, 1.0, .1], [x * 1.3 + r * .3, 1.05, -.15], [x * 1.5, .98, -.42]], .022, c, { rad: 4, seg: 6 }); CABELOS.calvo(o, c, d); },
  coque(o, c, d) {
    const k = d.sob; calota(o, k === 2 ? 1.04 : 1.06, 1.62, -.62, c); if (k === undefined) { o.esf([.42, .4, .42], 0, 1.16, -.34, c); return o.toro(.27, .07, 0, .92, -.28, '#ff4f86', { rx: PI / 2 - .3 }); }
    const l = claro(c, .06); o.em(k === 2 ? { y: -.4, z: -.96, rx: -1.75 } : { y: k === 1 ? .82 : .9, z: k === 1 ? -.62 : -.42, rx: k === 1 ? -.75 : -.42 }, q => {
      q.esf([.46, .36, .46], 0, .3, 0, c, { seg: 14, seg2: 10 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; q.esf([.2, .13, .27], Math.cos(a) * .27, .42, Math.sin(a) * .27, i % 2 ? l : c, { ry: -a, rz: -.4, seg: 8, seg2: 6 }); }
      if (k !== 1) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; q.esf([.12, .1, .12], Math.cos(a) * .36, .06, Math.sin(a) * .36, i % 3 === 1 ? '#ffd400' : '#ff3d8b', { seg: 7, seg2: 5 }); }
    });
    if (!k) par(s => o.esf([.1, .34, .12], s * .92, .08, .4, c, { rz: s * .14, rx: -.2, seg: 8, seg2: 6 }));
  },
  /* topete de locutor: mechas que sobem da testa, viram para a frente e caem para trás */
  topetao(o, c, d) {
    const l = claro(c, .06, .05), k = d.sob; calota(o, k === 2 ? 1.04 : 1.06, 1.62, -.6, c); par(s => o.esf([.075, .36, .17], s * .985, -.2, .22, c, { rx: .12, seg: 9, seg2: 7 })); if (k === 2) return;
    for (let i = 0; i < 5; i++) { const x = (i - 2) * .235, h = 1 - Math.abs(i - 1.6) * .085, b = Math.abs(i - 2); o.tubo([[x * .95, .58, .80 - b * .05], [x * 1.05, .98 * h + .1, 1.04 - b * .07], [x + .05, 1.40 * h, .84 - b * .05], [x + .06, 1.36 * h, .3], [x * 1.05 + .03, 1.08, -.22], [x * 1.05, .82, -.62]], .205, i % 2 ? l : c, { rad: 7, seg: 16 }); }
    o.esf([.2, .2, .2], .53, .58, .72, c, { seg: 9, seg2: 6 }); o.esf([.2, .2, .2], -.5, .58, .74, c, { seg: 9, seg2: 6 });
  },
});
/* gomos de guarda-sol: raio R, altura H, 8 cores */
function gomos(o, cs, R, H, y0, fino) {
  const n = cs.length; for (let i = 0; i < n; i++) {
    const f = (s, t) => { const a = (i + s) / n * TAU, m = Math.sin(s * PI), r = R * Math.sin(t * PI * .5) * (1 - .075 * m * t); return V(Math.sin(a) * r, y0 + H * Math.cos(t * PI * .5) + .1 * H * m * t * t, Math.cos(a) * r); };
    o.add(remendo((s, t) => f(s, 1 - t), fino ? 4 : 2, fino ? 5 : 4, 0), cs[i], { k: BRILHO }); o.add(remendo((s, t) => f(1 - s, 1 - t), 2, 2, .012), escurece(cs[i], .78));
    { const p = [.12, .5, .8, 1].map(t => f(0, t)); for (let j = 0; j < 3; j++) o.vara(p[j], p[j + 1], R * .012, '#fffaf0', { lados: 3 }); } const p = f(0, 1.01); o.add(new THREE.OctahedronGeometry(R * .042, o.det > .8 ? 1 : 0), '#fffaf0', { x: p.x, y: p.y, z: p.z });
  }
}
const CHAPEUS = {
  /* chapéu de palha em espiral: cada volta da trança é um anel, com beirada, fita e florzinha na cor de quem usa */
  palhaFita(o, c, fitaCor) {
    const P = [[.001, 1.43], [.22, 1.425], [.44, 1.40], [.66, 1.35], [.84, 1.25], [.96, 1.08], [1.02, .86], [1.05, .64], [1.08, .40], [1.18, .335], [1.32, .30], [1.46, .285], [1.60, .295], [1.78, .36], [1.76, .31], [1.45, .225], [1.0, .30]], n = o.sg(32, 20), tons = [c, claro(c, .07), claro(c, -.08, -.02)];
    o.em({ rx: -.13, y: .02, z: -.03 }, k => {
      for (let i = 0; i < P.length - 1; i++) { if (i === 7) continue; const g = new THREE.LatheGeometry([P[i + 1], P[i]].map(p => new THREE.Vector2(p[0], p[1])), n), q = g.attributes.position; for (let v = 0; v < q.count; v++) { const x = q.getX(v), z = q.getZ(v), r = Math.hypot(x, z); if (r > 1.1) q.setY(v, q.getY(v) + (Math.sin(Math.atan2(z, x) * 3 + .6) * .07 - .02) * (r - 1.1)); } g.computeVertexNormals(); k.add(g, i === 12 || i === 13 ? fitaCor : i > 13 ? tons[2] : tons[i % 2 ? (i % 4 === 1 ? 2 : 0) : 1]); }
      k.add(new THREE.CylinderGeometry(1.045, 1.1, .27, n, 1, true), fitaCor, { y: .53 }); k.add(new THREE.CylinderGeometry(1.053, 1.062, .05, n, 1, true), BRANCO, { y: .57 }); k.em({ ry: .72, y: .55 }, m => { m.em({ z: 1.12 }, w => florzinha3(w, .25, '#ffd400', '#fffaf0')); par(s => m.esf([.1, .23, .03], s * .16, -.2, 1.13, fitaCor, { rz: s * .5, seg: 8, seg2: 5 })); });
    });
  },
  /* chapéu guarda-sol: tira na cabeça, hastes e a cúpula de oito gomos */
  guardaSol(o, c, c2, cel, d) {
    const cs = [c, c2, c, '#fffaf0', c, c2, c, '#fffaf0'], t = /^#fff[af]/.test(c2) ? c : c2; o.em({ rx: -.2, y: .02 }, q => {
      q.cil(1.11, 1.13, .22, 0, .46, 0, t, { aberto: 1, seg: 26, s: [1, 1, .98] }); q.cil(1.12, 1.125, .06, 0, .46, 0, '#fffaf0', { aberto: 1, seg: 26, s: [1, 1, .98] }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; q.tubo([[Math.sin(a) * 1.1, .5, Math.cos(a) * 1.08], [Math.sin(a) * .95, .86, Math.cos(a) * .93], [Math.sin(a) * .1, 1.36, Math.cos(a) * .1]], .04, '#fffaf0', { rad: 4, seg: 6 }); }
      q.em({ rx: .08 }, w => { w.cil(.06, .06, .6, 0, 1.5, 0, '#fffaf0', { seg: 8 }); gomos(w, cs, 2.0, .74, 1.08, o.det > .8); w.esf(.13, 0, 1.87, 0, t, { k: BRILHO, seg: 10, seg2: 7 }); w.esf(.075, 0, 2.0, 0, '#fffaf0', { seg: 8, seg2: 5 }); });
    });
  },
  /* tiara de pano, de orelha a orelha */
  tiara(o, c, c2) { o.em({ rx: -.06, y: .0, z: .27, s: [.985, .985, 1] }, q => { const f = (e, l) => (u, t) => { const a = mix(-1.62, 1.62, u), w = (t - .5) * l * (1 - .35 * Math.pow(Math.abs(a) / 1.62, 3)); return V(Math.sin(a) * e, Math.cos(a) * e, w); }; q.add(remendo((u, t) => f(1.125, .36)(u, 1 - t), 18, 2, 0), c); q.add(remendo((u, t) => f(1.132, .1)(u, 1 - t), 18, 1, 0), c2); for (const s of [1, -1]) q.add(remendo((u, t) => { const p = f(mix(1.05, 1.125, s > 0 ? t : 1 - t), .36)(u, s > 0 ? 0 : 1); return p; }, 16, 1, 0), escurece(c, .85)); }); },
  /* boné de aba reta, virado para a frente */
  boneReto(o, c, c2, cel, d) {
    calota(o, 1.13, 1.44, -.2, c, { beira: .045, y: .04, s: [1, 1.06, 1] }); o.em({ rx: -.2, y: .04 }, q => { q.add(remendo((u, t) => { const lon = (u - .5) * 1.25, pol = mix(1.34, .36, t); return V(Math.sin(pol) * Math.sin(lon) * 1.14, Math.cos(pol) * 1.14 * 1.06, Math.sin(pol) * Math.cos(lon) * 1.14); }, 6, 5, .012), c2); for (let i = 0; i < 2; i++) q.add(new THREE.TorusGeometry(1.135, .016, 3, o.sg(16, 8), PI * .84), escurece(c, .8), { ry: i * PI / 2 + PI / 4, rz: PI * .08, s: [1, 1.06, 1] }); q.esf([.11, .06, .11], 0, 1.2, 0, c, { seg: 8, seg2: 5 }); });
    const f = new THREE.Shape(); f.moveTo(-.82, -.12); f.bezierCurveTo(-.86, .52, -.52, .78, 0, .80); f.bezierCurveTo(.52, .78, .86, .52, .82, -.12); f.quadraticCurveTo(0, .34, -.82, -.12); o.add(chapa(f, .075, .02, o.det > .8 ? 8 : 4), claro(c, -.06), { rx: PI / 2 + .3, y: .47, z: .86 }); o.add(chapa(f, .03, 0, 4), c, { rx: PI / 2 + .3, y: .515, z: .872, s: [.9, .88, 1] }); o.em({ rx: -.2, y: .04 }, q => q.add(remendo((u, t) => { const lon = (u - .5) * .44, pol = mix(1.13, .73, t); return V(Math.sin(pol) * Math.sin(lon) * 1.14, Math.cos(pol) * 1.208, Math.sin(pol) * Math.cos(lon) * 1.14); }, 4, 4, .02), c2, { cel: _figu(3) }));
  },
  gorro(o, c, c2) { calota(o, 1.13, 1.38, -.32, c, { beira: 0, y: .06, s: [1, 1.08, 1] }); o.em({ rx: -.32, y: .06 }, q => { q.cil(1.17, 1.2, .34, 0, .3, 0, c2, { seg: 26, aberto: 1 }); q.add(new THREE.CylinderGeometry(1.1, 1.17, .06, o.sg(26), 1, true), clareia(c2, .2), { y: .5 }); q.toro(1.185, .05, 0, .14, 0, c2, { rx: PI / 2, seg: 26, rad: 5 }); for (let i = 0; i < 4; i++) q.add(new THREE.TorusGeometry(1.135, .024, 3, o.sg(12, 7), PI * .62), escurece(c, .86), { ry: i * PI / 4, rz: PI * .19, s: [1, 1.08, 1] }); q.add(new THREE.PlaneGeometry(.4, .4), c2, { x: .42, y: .3, z: 1.135, ry: .36, cel: _figu(0) }); }); o.em({ y: 1.34, z: -.34 }, q => { q.esf(.21, 0, 0, 0, c2, { seg: 9, seg2: 7 }); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = .16 - i * .045, r = Math.sqrt(.04 - y * y * .6); q.esf(.115, Math.cos(a) * r, y, Math.sin(a) * r, i % 2 ? c2 : claro(c2, .07), { seg: 6, seg2: 4 }); } }); },
  boina(o, c, c2, cel) { o.em({ rx: .06, rz: -.09, y: .02 }, q => { q.add(new THREE.SphereGeometry(1, o.sg(24, 14), o.sg(14, 8)), '#fff', { s: [1.27, .42, 1.3], y: .72, z: -.02, cel }); q.toro(1.02, .1, 0, .5, -.02, escurece(c, .8), { rx: PI / 2 + .04, seg: 26, rad: 6 }); q.esf([.78, .1, .5], 0, .52, .98, c2, { rx: .26, seg: 16, seg2: 8 }); q.esf([.11, .08, .11], 0, 1.15, -.02, c2, { seg: 8, seg2: 6 }); }); },
  viseira(o, c, c2) { o.em({ rx: -.2 }, q => { q.cil(1.1, 1.13, .27, 0, .34, 0, c, { aberto: 1, seg: 28, s: [1, 1, .98] }); q.toro(1.1, .035, 0, .48, 0, c2, { rx: PI / 2, seg: 28, rad: 4, s: [1, .98, 1] }); }); o.esf([.93, .075, .64], 0, .4, 1.02, c, { rx: .1, seg: 20, seg2: 8 }); o.esf([.86, .06, .58], 0, .435, 1.02, c2, { rx: .1, seg: 20, seg2: 6 }); o.esf([.88, .062, .5], 0, .44, .98, c, { rx: .1, seg: 18, seg2: 6 }); },
  /* lenço amarrado na frente, coque aparecendo atrás */
  lencoNo(o, c, c2, cel) { o.em({ rx: -.34 }, q => { estampado(q, (a, y, e) => { const r = mix(1.135, 1.0, (y - .21) / .5) + e; return V(Math.sin(a) * r * 1.02, y, Math.cos(a) * r); }, cel, .21, .71, 6, 1, 0, 4); q.toro(1.135, .045, 0, .22, 0, c2, { rx: PI / 2, seg: 26, rad: 4 }); q.toro(1.0, .045, 0, .71, 0, c2, { rx: PI / 2, seg: 24, rad: 4 }); }); o.em({ y: .98, z: .72, rx: -.35 }, q => { q.esf([.17, .16, .15], 0, 0, .05, c2, { seg: 10, seg2: 7 }); par(s => { q.esf([.32, .17, .1], s * .33, .13, 0, c, { rz: s * .5, seg: 11, seg2: 7 }); q.esf([.2, .06, .06], s * .33, .14, .07, '#ffd400', { rz: s * .5, seg: 8, seg2: 5 }); }); }); },
  bone(o, c, c2 = BRANCO) { calota(o, 1.14, 1.42, -.16, c, { beira: .05 }); o.esf([.72, .075, .62], 0, .34, 1.12, c2, { rx: .2, seg: 18 }); o.esf([.12, .06, .12], 0, 1.13, -.18, c2, { seg: 8, seg2: 6 }); },
  /* boné virado: aba para trás e de lado, meia-lua com cabelo aparecendo na testa */
  boneTras(o, c, c2, cel, d) {
    const cab = d && d.jogo ? d.corCab : '#1e1310';
    calota(o, 1.13, 1.5, -.3, c, { beira: .055, corBeira: c2 }); o.em({ ry: 2.45, rx: -.12 }, q => { q.esf([.74, .07, .62], 0, .22, 1.16, c2 || escurece(c, .86), { rx: .30, seg: 22, seg2: 9 }); }); o.esf([.13, .07, .13], 0, 1.09, -.33, BRANCO, { seg: 12, seg2: 8 });
    o.add(remendo((u, t) => { const k = u * 2 - 1, lon = k * .56, pol = 1.12 - t * .40 * Math.sqrt(Math.max(0, 1 - k * k)); return V(Math.sin(pol) * Math.sin(lon) * 1.13, Math.cos(pol) * 1.13, Math.sin(pol) * Math.cos(lon) * 1.13); }, 8, 3, .02), cab);
    for (let i = 0; i < 3; i++) o.em({ rx: -.3 }, q => q.add(new THREE.TorusGeometry(1.132, .016, 3, o.sg(18, 8), PI * .84), escurece(c, .82), { ry: i * PI / 3 + .52, rz: PI * .08 }));
  },
  palha(o, c, c2 = VERM) { calota(o, 1.04, 1.4, -.12, c, { beira: 0, y: .12, s: [1, 1.02, 1] }); o.cil(1.62, 1.74, .07, 0, .36, .0, c, { rx: -.12, seg: 28 }); o.toro(1.68, .05, 0, .37, 0, clareia(c, .3), { rx: PI / 2 - .12, seg: 28, rad: 5 }); o.cil(1.03, 1.06, .2, 0, .48, -.02, c2, { rx: -.12, seg: 26 }); },
  lenco(o, c, c2, cel) { calota(o, 1.1, 1.56, -.5, c, { beira: .06, cel }); o.esf([.16, .14, .13], 0, -.36, -1.0, c); par(s => o.esf([.12, .3, .07], s * .16, -.62, -1.04, c, { rz: s * .4 })); },
};
/* d: {pele, cab, corCab, chapeu:[tipo, cor, cor2], oculos, barba, bigode, brinco} · raio 1 centrado na origem, olhando para +z */
function cabeca(o, d, cel) {
  const nz = escurece(d.pele, .9);
  cranio(o, d.pele, cel, d.claraPele); o.esf([.135, .115, .14], 0, -.16, .95, nz, { seg: 12, seg2: 8 });
  par(s => { o.esf([.12, .21, .16], s * 1.03, -.06, -.02, d.pele, { rz: -s * .12, seg: 12, seg2: 8 }); o.esf([.05, .11, .08], s * 1.12, -.06, .04, nz, { seg: 8, seg2: 6 }); if (d.brinco && d.argola) o.toro(.2, .042, s * 1.13, -.46, 0, d.brinco, { k: METAL, seg: 16, rad: 5, ry: .5 }); else if (d.brinco) o.det < .5 ? o.esf(.09, s * 1.1, -.34, .02, d.brinco, { k: METAL, seg: 5, seg2: 3 }) : o.toro(.11, .035, s * 1.1, -.36, 0, d.brinco, { k: METAL, seg: 12, rad: 5, ry: .4 }); });
  const cc = d.corCab || '#2b1a14'; d.jogo ? CABELOS[d.cab](o, cc, d) : d.chapeu && ['curto', 'topete'].includes(d.cab) ? calota(o, 1.05, 1.62, -.6, cc) : (CABELOS[d.cab || 'curto'])(o, cc, d);
  if (d.chapeu) CHAPEUS[d.chapeu[0]](o, d.chapeu[1], d.chapeu[2], d.chapeu[3], d);
  if (d.faixa) o.em({ rx: -.42 }, q => { q.cil(1.13, 1.15, .24, 0, .3, 0, d.faixa, { aberto: 1, seg: 30, s: [1, 1, .97] }); par(s => q.esf([.2, .12, .09], .72 + s * .14, .46, .92, d.faixa, { rz: s * .55, ry: .6, seg: 10, seg2: 7 })); });
  if (d.barba && d.jogo) { for (let i = 0; i < 13; i++) { const a = PI * (.03 + .94 * i / 12), f = Math.sin(a); o.esf([.21 + f * .04, .25 + f * .03, .2], Math.cos(a) * .88, -.26 - f * .68, .14 + f * .52, d.barba, { seg: 9, seg2: 7 }); } }
  else if (d.barba) { for (let i = 0; i < 11; i++) { const a = PI * (.06 + .88 * i / 10); o.esf([.25, .3, .22], Math.cos(a) * .82, -.42 - Math.sin(a) * .4, .2 + Math.sin(a) * .5, d.barba, { seg: 9, seg2: 7 }); } }
  if (d.bigode && d.jogo) par(s => { o.esf([.2, .08, .08], s * .17, -.31, .945, d.bigode, { rz: -s * .22, seg: 12, seg2: 7 }); o.esf([.1, .06, .07], s * .36, -.32, .88, d.bigode, { rz: s * .55, seg: 9, seg2: 6 }); });
  else if (d.bigode) par(s => { o.esf([.24, .11, .1], s * .19, -.33, .93, d.bigode, { rz: -s * .28, seg: 12, seg2: 8 }); o.esf([.13, .075, .08], s * .42, -.36, .84, d.bigode, { rz: s * .5, seg: 9, seg2: 7 }); });
  if (d.oculos && o.det < .5) { const [cor, tipo] = d.oculos, esc = tipo === 'escuro'; par(s => { o.em({ x: s * .37, y: .04, z: 1.0, ry: s * .32 }, q => { if (esc) q.disco(.25, 0, 0, -.01, '#1a1f2e', { seg: 16, k: BRILHO }); q.add(new THREE.RingGeometry(.22, .3, 9), cor, { k: BRILHO }); }); o.vara([s * .64, .06, .92], [s * 1.06, .04, .05], .032, cor, { lados: 3, k: BRILHO }); }); o.vara([-.1, .08, 1.04], [.1, .08, 1.04], .034, cor, { lados: 3, k: BRILHO }); }
  else if (d.oculos) { const [cor, tipo] = d.oculos; par(s => { if (tipo === 'escuro') { o.esf([.28, .24, .06], s * .36, .05, .93, '#1a1f2e', { ry: s * .32, k: BRILHO }); o.toro(.26, .035, s * .36, .05, .935, cor, { ry: s * .32, s: [1.05, .9, 1], k: BRILHO, seg: 18 }); } else o.toro(.27, .032, s * .36, .03, .98, cor, { ry: s * .3, k: BRILHO, seg: 20, rad: 6 }); o.osso([s * .62, .06, .86], [s * 1.06, .04, .1], .026, cor, { k: BRILHO, seg: 5, cap: 2 }); }); o.osso([-.1, .08, 1.02], [.1, .08, 1.02], .028, cor, { k: BRILHO, seg: 5, cap: 2 }); }
}
/* motoristas e povo: gente de todo jeito */
const PELES = ['#f3c19a', '#e6a877', '#c98a57', '#a66a3f', '#7f4b2e', '#5f3622'];
const TURMA = [
  { pele: PELES[2], cab: 'curto', corCab: '#2b1a14', est: 0, camisa: '#fffaf0', barba: '#2b1a14' },
  { pele: PELES[4], cab: 'black', corCab: '#241612', est: 1, camisa: '#ffc21a', brinco: AMAR, saia: '#d63a6a' },
  { pele: PELES[0], cab: 'calvo', corCab: '#d9d4cf', est: 2, camisa: '#5aa7d6', bigode: '#e6e1dc', oculos: ['#3a3f4d'] },
  { pele: PELES[1], cab: 'longo', corCab: '#7a3f1c', est: 1, camisa: '#ff6f91', oculos: ['#e4002b', 'escuro'] },
  { pele: PELES[5], cab: 'curto', corCab: '#1c1210', est: 0, camisa: '#17a06a', chapeu: ['bone', '#e4002b', '#fffaf0'] },
  { pele: PELES[3], cab: 'coque', corCab: '#c9c3be', est: 3, camisa: '#8a5bd0', oculos: ['#ffb300'], saia: '#5a3fa0' },
  { pele: PELES[0], cab: 'topete', corCab: '#c98a3c', est: 0, camisa: '#ff7a2f', oculos: ['#1b2030', 'escuro'] },
  { pele: PELES[3], cab: 'curto', corCab: '#8f8a86', est: 2, camisa: '#fff3dc', chapeu: ['palha', '#f2cf83', '#0b4da2'], bigode: '#d8d2cc' },
  { pele: PELES[2], cab: 'cachos', corCab: '#4a2415', est: 1, camisa: '#12b5b0', brinco: '#fffaf0', saia: '#fffaf0' },
  { pele: PELES[1], cab: 'careca', est: 0, camisa: '#2f6fd6', barba: '#5a3420' },
  { pele: PELES[4], cab: 'trancas', corCab: '#201411', est: 1, camisa: '#fff3dc', cel: 'bolinhas' },
  { pele: PELES[0], cab: 'chanel', corCab: '#e2e0de', est: 3, camisa: '#e4708f', brinco: '#fffaf0', saia: '#7fa8d8' },
  { pele: PELES[5], cab: 'calvo', corCab: '#cfcac6', est: 2, camisa: '#ffb300', barba: '#dcd7d2' },
  { pele: PELES[2], cab: 'rabo', corCab: '#1f1512', est: 1, camisa: '#e4002b', chapeu: ['bone', '#fffaf0', '#0b4da2'] },
  { pele: PELES[1], cab: 'curto', corCab: '#a8501f', est: 0, camisa: '#6fbf3a', oculos: ['#1b2030'] },
  { pele: PELES[3], cab: 'longo', corCab: '#1f1512', est: 1, camisa: '#ff9a3c', chapeu: ['lenco', '#ff4f86', null, null] },
];

/* ------------------------------------------------------------- corpo de gente */
const BOCAS = { normal: 'normal', feliz: 'feliz', bravo: 'bravo', susto: 'susto' };
const ALT = { quadril: .74, peito: .74, ombroY: .43, ombroX: .235, pescoco: .54, cab: .335, coxa: .33, braco: .23 };
function mao(o, x, y, z, cor, s, op = {}) { o.esf([.088, .096, .082], x, y, z, cor, { seg: 12, seg2: 9 }); o.esf([.034, .055, .036], x - s * .055, y + .022, z + .06, cor, { rx: .5, rz: s * .5, seg: 8, seg2: 6 }); }
function tenis(o, y, cor, cor2, sola = BRANCO) {
  o.add(vaso([[y, .092, .172], [y + .02, .104, .186], [y + .07, .1, .182]], { n: 14, e: 2.5, sub: 1 }), sola, { z: .055 }); o.esf([.096, .088, .19], 0, y + .085, .055, cor, { seg: 14, seg2: 10 }); o.esf([.09, .1, .1], 0, y + .11, -.035, cor, { seg: 12, seg2: 9 });
  o.caixa(.13, .018, .03, 0, y + .165, .085, cor2, { r: .008, rx: .35, seg: 1 }); o.caixa(.13, .018, .03, 0, y + .148, .135, cor2, { r: .008, rx: .5, seg: 1 }); par(s => o.caixa(.02, .04, .12, s * .09, y + .09, .03, cor2, { r: .008, seg: 1 }));
}
function pecas(d) {
  const g = d.gordo || 0, cl = d.calca || {}, cc = cl.cor || '#2f5f9e', cel = d.cel && GENTE.cel(d.cel);
  return {
    quadril(o) {
      if (d.saia) o.add(vaso([[-.34, .29, .27], [-.33, .3, .28], [-.1, .25, .22], [.06, .19, .15]], { n: 20 }), d.saia, d.celSaia ? { cel: GENTE.cel(d.celSaia) } : {});
      else { o.add(vaso([[-.13, .17 + g * .04, .13], [-.1, .215 + g * .05, .165 + g * .05], [-.02, .205 + g * .07, .155 + g * .08], [.05, .17 + g * .07, .13 + g * .08]], { e: 2.5 }), cc); }
    },
    tronco(o) {
      const c = d.camisa || '#fff', c2 = new THREE.Color(c), c1 = c2.clone().multiplyScalar(.82);
      o.add(vaso([[-.055, .222 + g * .07, .174 + g * .1], [-.02, .23 + g * .09, .18 + g * .12], [.14, .225 + g * .11, .175 + g * .15, 0, g * .05], [.3, .232 + g * .05, .165 + g * .07, 0, g * .02], [.42, .235, .15], [.485, .19, .128], [.52, .1, .09]], { n: 22, e: 2.35 }), (x, y) => c1.clone().lerp(c2, suave(-.05, .25, y)), { cel });
      o.cil(.085, .095, .12, 0, .53, 0, escurece(d.pele, .86), { seg: 12 }); o.toro(.105, .026, 0, .515, .005, d.gola || escurece(c, .88), { rx: PI / 2 - .12, seg: 16, rad: 6 });
      if (d.peito) o.add(remendo((s, t) => { const x = (s - .5) * .25, y = .17 + t * .25, r = .176 + g * .13; return V(x, y, (Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x) / .238, 2.35))) * r)); }, 8, 6, .008), c, { cel: GENTE.cel(d.peito) });
      d.noTronco && d.noTronco(o, g);
    },
    braco(o, s) {
      const m = d.manga ?? .15, cm = d.corManga || d.camisa || '#fff';
      o.osso([0, 0, 0], [0, -ALT.braco, 0], .064, d.pele, { seg: 10 }); o.add(vaso([[-m - .02, .094, .094], [-m, .1, .1], [-.05, .096, .094], [.035, .07, .07], [.07, .02, .02]], { n: 14 }), cm, { cel: d.mangaCel && cel }); if (d.barra) o.toro(.096, .014, 0, -m - .008, 0, d.barra, { rx: PI / 2, seg: 14, rad: 5 });
    },
    ante(o, s) { if (d.mangaLonga) o.osso([0, 0, 0], [0, -.15, 0], .078, d.camisa, { seg: 10 }); o.osso([0, 0, 0], [0, -.19, 0], .058, d.pele, { seg: 10 }); mao(o, 0, -.245, .005, d.pele, s); d.noPulso && d.noPulso(o, s); },
    coxa(o, s) {
      if (d.saia) o.osso([0, -.05, 0], [0, -ALT.coxa, 0], .072, d.pele, { seg: 10 });
      else if (cl.tipo === 'bermuda') { o.osso([0, -.1, 0], [0, -ALT.coxa, 0], .076, d.pele, { seg: 10 }); o.add(vaso([[-.285, .118, .13], [-.27, .124, .136], [-.1, .118, .13], [.03, .1, .11], [.06, .04, .05]], { n: 16 }), cc, cl.cel ? { cel: GENTE.cel(cl.cel) } : {}); if (cl.barra) o.add(vaso([[-.288, .122, .134], [-.245, .128, .14]], { n: 16 }), cl.barra); }
      else o.add(vaso([[-ALT.coxa - .03, .088, .094], [-.2, .1, .108], [0, .11, .118], [.05, .05, .06]], { n: 14 }), cc);
    },
    canela(o, s) {
      const y = -.41; if (d.saia || cl.tipo === 'bermuda') { o.osso([0, 0, 0], [0, -.26, 0], .064, d.pele, { seg: 10 }); o.add(vaso([[-.31, .066, .068], [-.2, .072, .074], [-.17, .07, .072]], { n: 12 }), d.meia || BRANCO); } else o.add(vaso([[-.33, .095, .102], [-.315, .1, .107], [-.1, .09, .097], [.04, .088, .092], [.07, .04, .04]], { n: 14 }), cc);
      tenis(o, y, d.tenis || '#e4002b', d.cadarco || BRANCO, d.sola);
    },
    cabeca(o, cel) { o.em({ y: .3, s: ALT.cab }, q => { cabeca(q, d, cel); d.naCabeca && d.naCabeca(q); }); },
  };
}
const _geo = {}; const guarda = (k, f) => _geo[k] || (_geo[k] = f());
const obra = (f, det = 1) => { const o = new Obra(FOSCO, det), a = DET; DET = det; f(o); DET = a; return o.fecha(); };
const _soSombra = function (r, o, c, sc, g) { g.setDrawRange(0, g.userData.sombra ?? Infinity); }, _tudo = function (r, o, c, sc, g) { g.setDrawRange(0, Infinity); };
/* se a obra marcou peças "somb", só elas entram na passada de sombra */
function malha(geo, mat, sombra = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = sombra; m.receiveShadow = true; if (sombra && geo.userData.sombra) { m.onBeforeShadow = _soSombra; m.onAfterShadow = _tudo; } return m; }

/* ------------------------------------------------- elenco principal e guarda-roupa
   Oito vendedores jogáveis (jogo: 1) e o Gilmar. visual = { pes, roupa, colete, cabeca, caixa, grito, pix }.
   traje(quem, visual) monta a descrição final; pecasV desenha cada peça e pessoa() guarda a geometria por peça + visual. */
/* segunda cor para peças que ficariam branco no branco */
const viva = d => d.destaque || (d.cor2 === '#fffaf0' ? '#ffd400' : d.cor2);
const RASGO = [[-.94, .58], [-.5, .4], [-.22, .7], [.14, .44], [.5, .72], [.95, .5], [.56, .12], [.66, -.28], [.24, -.2], [.06, -.92], [-.2, -.3], [-.54, -.46], [-.56, .06]];
function _pontos(c, cor) { for (let i = 0; i < 6; i++) for (const [x, y, d] of [[22 + i * 16, 13, 1], [22 + i * 16, 111, 1], [12, 22 + i * 16, 0], [112, 22 + i * 16, 0]]) risca(c, d ? [[x - 1, y - 8], [x + 2, y + 8]] : [[x - 8, y - 1], [x + 8, y + 2]], cor, 5); }
function florzinha3(o, r, cor, miolo) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + PI / 2; o.esf([r * .5, r * .5, r * .2], Math.cos(a) * r * .6, Math.sin(a) * r * .6, 0, cor, { seg: 8, seg2: 5 }); } o.esf([r * .36, r * .36, r * .26], 0, 0, r * .1, miolo, { seg: 8, seg2: 5 }); }
/* superfície do tronco (ângulo 0 = frente, + = esquerda da pessoa): toda roupa de cima se apoia nela */
const _est235 = 2 / 2.35, _sub = {};
function sobre(g) {
  const E = _sub[g] || (_sub[g] = estacoes([[-.055, .222 + g * .07, .174 + g * .1, 0], [-.02, .23 + g * .09, .18 + g * .12, 0], [.14, .225 + g * .11, .175 + g * .15, g * .05], [.3, .232 + g * .05, .165 + g * .07, g * .02], [.42, .235, .15, 0], [.485, .19, .128, 0], [.52, .1, .09, 0]], 1));
  const S = (a, y, sai = 0) => { const s = E.em(y); return V((s[1] + sai) * sgp(Math.sin(a), _est235), y, s[3] + (s[2] + sai) * sgp(Math.cos(a), _est235)); };
  S.x = (x, y, sai, lado) => { const s = E.em(y), k = lim(Math.abs(x) / (s[1] + sai)); return V(x, y, s[3] + lado * (s[2] + sai) * Math.pow(1 - Math.pow(k, 2.35), 1 / 2.35)); }; return S;
}
const tubao = (rx, rz) => (a, y, sai = 0) => V((rx + sai) * Math.sin(a), y, (rz + sai) * Math.cos(a));
/* pano que acompanha a superfície S; a0, a1, y0 e y1 podem ser funções */
function pano(o, S, a0, a1, y0, y1, sai, cor, op = {}) { const f = (v, t) => typeof v === 'function' ? v(t) : v; o.add(remendo((u, t) => { const a = mix(f(a0, t), f(a1, t), u); return S(a, mix(f(y0, a), f(y1, a), t), f(sai, t)); }, op.nx || 8, op.ny || 2, 0), cor, op); }
const anel = (o, S, y0, y1, sai, cor, op = {}) => pano(o, S, -PI, PI, y0, y1, sai, cor, { nx: 18, ny: 1, ...op });
/* estampa repetida em volta: n figuras por volta, m na altura */
function estampado(o, S, cel, y0, y1, n, m, sai, nx = 3, giro = 0) { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) pano(o, S, i / n * TAU + giro + (j % 2) * PI / n, (i + 1) / n * TAU + giro + (j % 2) * PI / n, mix(y0, y1, j / m), mix(y0, y1, (j + 1) / m), sai, '#fff', { nx, ny: 2, cel }); }
/* fita em pé na altura do peito ou das costas, com x fixo */
function tira(o, S, x, y0, y1, larg, sai, lado, cor, op = {}) { o.add(remendo((u, t) => { const y = mix(y0, y1, t), X = x + (op.abre || 0) * (1 - t) + (u - .5) * larg * lado; return S.x(X, y, sai, lado); }, op.nx || 1, op.ny || 5, 0), cor, op); }
/* bainha desfiada: dentes de pano pendurados */
function franja(o, S, y, cor, n, alt, sem, sai = .002) { const r = sorteador(sem), p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = mix(a, b, .3 + r() * .4), h = alt * (.45 + r() * .75); for (const q of [S(a, y, sai), S(m, y - h, sai + .004), S(b, y, sai)]) p.push(q.x, q.y, q.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); o.add(g, cor); }
/* rasgo com a pele aparecendo e a beirada desfiada */
function rasgo(o, S, a, y, la, ly, giro, pele, sai = .007) { const g = new THREE.ShapeGeometry(arred(RASGO, 0), 1), P = g.attributes.position, u = new Float32Array(P.count * 2), c = Math.cos(giro), s = Math.sin(giro), cel = GENTE.cel('rasgo'); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getY(i); u[i * 2] = mix(cel[0], cel[2], (x + 1) / 2); u[i * 2 + 1] = mix(cel[1], cel[3], (z + 1) / 2); const q = S(a + (x * c - z * s) * la, y + (x * s + z * c) * ly, sai); P.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); o.add(g, pele, { uv: u }); }
/* retalho costurado: a cor de fundo é a do próprio pano */
function retalho(o, S, a, y, la, ly, giro, cel, cor, sai = .008) { const c = Math.cos(giro), s = Math.sin(giro); o.add(remendo((u, t) => { const x = u * 2 - 1, z = t * 2 - 1; return S(a + (x * c - z * s) * la, y + (x * s + z * c) * ly, sai); }, 3, 3, 0), cor, { cel: GENTE.cel(cel) }); }
const _figu = i => { const c = GENTE.cel('figus'), x = i % 2, y = i >> 1, u = (c[0] + c[2]) / 2, v = (c[1] + c[3]) / 2; return [x ? u : c[0], y ? c[1] : v, x ? c[2] : u, y ? v : c[3]]; };
const _pix = i => { const c = GENTE.cel('pix'); return i ? [c[0], c[1], c[2], mix(c[1], c[3], 34 / 124)] : [c[0], mix(c[1], c[3], 40 / 124), c[2], c[3]]; };
/* placa de papelão "PIX" com cordinha: origem no alto */
function placaPix(o, w = .3) { const h = w * .68; o.caixa(w + .016, h + .016, .018, 0, -h / 2 - .035, 0, '#0b7a6e', { r: 0 }); for (const q of [1, -1]) o.add(new THREE.PlaneGeometry(w, h), '#fff', { y: -h / 2 - .035, z: q * .0105, ry: q > 0 ? 0 : PI, cel: _pix(0) }); par(s => o.vara([s * w * .36, -.04, 0], [s * w * .22, .03, 0], .008, '#fffaf0', { lados: 3 })); }

/* alças: das bordas da caixa, por cima do ombro, até as costas; "busto" = caixa fora da frente */
function alcas(o, cor, op = {}) {
  const e = op.e || 0, r = op.r || .026, cap = { rad: 5, seg: 16, k: op.k };
  if (op.busto) return par(s => o.tubo([[s * .13, -.04, .19 + e], [s * .15, .2, .195 + e], [s * .165, .4, .165 + e], [s * .15, .5 + e * .5, .06], [s * .13, .53 + e * .5, -.06], [0, .5, -.15 - e]], r, cor, { rad: 7, seg: 20 }));
  const x = op.x || .30, y = op.y || .33, z = op.z || .44; par(s => o.tubo([[s * x, y, z], [s * mix(x, .18, .5), mix(y, .51, .5), .21 + e * .5], [s * .18, .505 + e * .6, .07], [s * .135, .53 + e * .6, -.06], [s * .06, .5 + e * .2, -.145 - e], [0, .48, -.155 - e]], r, cor, cap));
}
function megafone(o) { o.cil(.045, .055, .1, 0, 0, -.13, '#2a3244', { eixo: 'z' }); o.add(new THREE.CylinderGeometry(.05, .15, .24, 18), '#fffaf0', { rx: -PI / 2, z: .03, k: BRILHO }); o.toro(.15, .022, 0, 0, .15, VERM, { seg: 20, k: BRILHO }); o.disco(.14, 0, 0, .153, '#7a1422'); o.esf(.05, 0, 0, .15, AMAR, { k: BRILHO }); o.caixa(.035, .12, .045, 0, -.085, -.08, '#2a3244', { r: .015 }); }
/* cone de cartolina enrolada com fita adesiva */
function coneCartolina(o) { const f = new THREE.CylinderGeometry(.038, .135, .36, 14, 1, true); o.add(f, (x, y) => y < -.12 ? '#ff9a3c' : '#ffc46b', { rx: -PI / 2 }); const d = new THREE.CylinderGeometry(.034, .128, .355, 12, 1, true); d.scale(-1, 1, 1); o.add(d, '#a8622a', { rx: -PI / 2 }); o.toro(.133, .011, 0, 0, .18, '#fff3dc', { seg: 16, rad: 4 }); for (const [z, r] of [[-.03, .082], [.085, .112]]) o.cil(r - .006, r + .006, .035, 0, 0, z, '#fffaf0', { eixo: 'z', aberto: 1, seg: 14 }); o.osso([.0, .07, -.02], [.0, .13, .14], .012, VERM, { seg: 5 }); }
/* microfone com fio, par da caixa de som */
function microfone(o) { o.cil(.028, .036, .2, 0, 0, -.06, '#2a3244', { eixo: 'z', seg: 10 }); o.cil(.045, .045, .03, 0, 0, .05, AMAR, { eixo: 'z', seg: 12 }); o.esf([.062, .062, .068], 0, 0, .1, '#c9d3e2', { k: METAL, seg: 12, seg2: 9 }); o.cil(.064, .064, .014, 0, 0, .1, '#8d9ab2', { eixo: 'z', seg: 12, aberto: 1 }); o.tubo([[0, 0, -.16], [.03, -.06, -.2], [-.02, -.14, -.16]], .01, '#2a3244', { rad: 4, seg: 6 }); }
/* caixa de som portátil: origem no centro, frente para +z */
function caixaSom(o, cor, cor2) {
  o.caixa(.42, .48, .15, 0, 0, 0, '#2b3046', { r: .045 }); o.caixa(.445, .075, .165, 0, .215, 0, cor, { r: .03, k: BRILHO }); o.caixa(.445, .075, .165, 0, -.215, 0, cor, { r: .03, k: BRILHO });
  for (const [y, r] of [[-.065, .125], [.115, .062]]) { o.toro(r, .02, 0, y, .078, y < 0 ? '#7dffea' : '#ffe45c', { seg: 20, rad: 5, k: NEON }); o.disco(r, 0, y, .078, '#454c6b', { seg: 14 }); o.esf([r * .42, r * .42, .04], 0, y, .082, cor2, { seg: 10, seg2: 6, k: BRILHO }); }
  o.tubo([[-.13, .24, 0], [-.11, .31, 0], [.11, .31, 0], [.13, .24, 0]], .018, cor2, { rad: 5, seg: 12 });
}
/* mochila térmica quadrada, frente (a que aparece por trás) para -z; origem no centro */
function mochila(o, cor, cor2, som) {
  o.caixa(.56, .5, .27, 0, 0, 0, cor, { r: .055 }); o.caixa(.59, .09, .30, 0, .235, -.002, cor2, { r: .04 }); o.toro(.05, .015, 0, .285, -.02, '#2b3046', { seg: 12, rad: 4, arco: PI }); anel(o, tubao(.283, .138), -.215, -.17, 0, '#2b3046', { nx: 4 });
  o.em({ z: -.137, ry: PI }, q => { q.caixa(.50, .05, .012, 0, .14, .0, '#f4f8ff', { r: 0, k: REFLETE }); if (!som) { q.caixa(.42, .27, .035, 0, -.055, .005, escurece(cor, .84), { r: .025 }); q.add(new THREE.PlaneGeometry(.35, .25), escurece(cor, .84), { y: -.052, z: .0235, cel: GENTE.cel('uniforme') }); } });
  par(s => { o.caixa(.045, .24, .17, s * .295, -.09, 0, cor2, { r: .02 }); o.em({ x: s * .305, y: .02, z: 0 }, q => { q.cil(.038, .038, .16, 0, 0, 0, '#8fd8ff', { seg: 9, k: BRILHO }); q.cil(.022, .022, .04, 0, .095, 0, '#0b4fd0', { seg: 7 }); }); o.caixa(.012, .05, .24, s * .287, .14, 0, '#f4f8ff', { r: 0, k: REFLETE }); });
}

/* ---- roupas de cima */
function avental(o) {
  const f = (y0, y1, w, r0, r1) => remendo((s, t) => { const y = mix(y0, y1, t), a = (s - .5) * w, r = mix(r0, r1, t); return V(Math.sin(a) * r * 1.22, y, Math.cos(a) * r); }, 12, 6, .012);
  o.add(f(-.3, .06, 2.7, .222, .182), VERM); o.add(f(.05, .39, 1.55, .186, .168), VERM); o.add(vaso([[.03, .238, .19], [.075, .236, .188]], { n: 22, e: 2.3 }), '#fffaf0');
  o.add(f(-.2, -.06, 1.0, .226, .206), '#ffd400'); o.em({ x: .0, y: -.13, z: .228 }, q => { for (let i = 0; i < 5; i++) q.esf([.026, .026, .012], Math.cos(i * 1.257) * .034, Math.sin(i * 1.257) * .034, 0, BRANCO, { seg: 8, seg2: 6 }); q.esf([.02, .02, .016], 0, 0, .006, VERM, { seg: 8, seg2: 6 }); });
  par(s => { o.tubo([[s * .13, .37, .165], [s * .15, .46, .13], [s * .12, .53, .0], [0, .53, -.1]], .02, VERM, { rad: 5, seg: 12 }); o.esf([.08, .05, .03], s * .07, .05, -.2, VERM, { rz: s * .4, seg: 10, seg2: 7 }); });
}
/* colarinho de camisa: volta do pescoço com duas pontas na frente */
function colarinho(o, cor, abre = .2, z = 0) { o.add(remendo((u, t) => { const a = mix(abre, TAU - abre, u), f = Math.pow(Math.max(0, Math.cos(a)), 3), r = mix(.104, .158 + .05 * f, t); return V(Math.sin(a) * r * 1.12, mix(.565, .497 - .055 * f, t), Math.cos(a) * r * .98 + z * f); }, 16, 1, .004), cor); o.add(remendo((u, t) => { const a = mix(TAU - abre, abre, u); return V(Math.sin(a) * .11, mix(.49, .565, t), Math.cos(a) * .1); }, 12, 1, 0), escurece(cor, .8)); }
const _botoes = (o, S, ys, sai, cor, k = BRILHO) => { for (const y of ys) { const p = S(0, y, sai); o.det > .8 ? o.esf([.017, .017, .01], p.x, p.y, p.z, cor, { seg: 9, seg2: 5, k }) : o.disco(.018, p.x, p.y, p.z + .004, cor, { seg: 7, k }); } };
/* suspensório: duas tiras na frente e X nas costas */
function suspensorio(o, S, cor, sai = .012) { par(s => { tira(o, S, s * .115, -.05, .5, .042, sai, 1, cor, { ny: 6 }); tira(o, S, s * .115, .2, .505, .042, sai, -1, cor, { ny: 4, abre: -s * .115 }); const p = S.x(s * .115, .0, sai + .006, 1); o.caixa(.052, .05, .012, p.x, p.y, p.z, AMAR, { r: .008, k: METAL }); }); tira(o, S, 0, -.05, .22, .05, sai, -1, cor, { ny: 3 }); const q = S(PI, .21, sai + .004); o.caixa(.07, .07, .014, q.x, q.y, q.z, AMAR, { r: .01, rz: PI / 4, k: METAL }); }
/* capuz caído nas costas; com mochila ou caixa de som ele fica só enrolado na nuca */
function capuz(o, cor, forro, e, curto) {
  if (curto) { o.esf([.17, .06, .085], 0, .515, -.145 - e, cor, { rx: .2, seg: 14, seg2: 8 }); return o.esf([.12, .03, .05], 0, .56, -.13 - e, forro, { rx: .3, seg: 11, seg2: 6 }); }
  o.add(pele([[.10, .56, -.075, .03], [.205, .52, -.15, .085], [.215, .43, -.205, .082], [.17, .31, -.212, .062], [.09, .215, -.19, .035]].map(([w, y, z, p]) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return V(-Math.cos(a) * w, y, z - e + Math.sin(a) * p); })), true, true), cor); o.esf([.145, .035, .062], 0, .535, -.158 - e, forro, { rx: .62, seg: 14, seg2: 7 }); o.tubo([[-.185, .50, -.09 - e], [-.15, .555, -.19 - e], [0, .575, -.225 - e], [.15, .555, -.19 - e], [.185, .50, -.09 - e]], .024, clareia(cor, .18), { rad: 5, seg: 14 });
}
function gravata(o, cor, y = .455, z = .185) { par(s => { o.cone(.062, .115, s * .062, y, z, cor, { rz: s * PI / 2, s: [1, 1, .5], seg: 8, k: BRILHO }); o.esf([.022, .06, .034], s * .118, y, z, cor, { seg: 8, seg2: 6, k: BRILHO }); }); o.esf([.03, .034, .03], 0, y, z + .006, clareia(cor, .3), { seg: 8, seg2: 6, k: BRILHO }); }
/* colete refletivo: neon com duas faixas em volta e duas nos ombros */
function coleteNeon(o, S, g) {
  const L = '#d2ff1c', F = '#f3f7ff', O = '#ff6a13', gap = t => mix(.07, .72, Math.pow(t, 1.7)), sai = .03, y0 = -.085, y1 = .505, ya = y => (y - y0) / (y1 - y0);
  pano(o, S, gap, t => TAU - gap(t), y0, y1, sai, L, { nx: 17, ny: 5, k: NEON }); pano(o, S, t => -gap(t) + .02, t => -gap(t) - .5, y0, y1, sai - .012, '#8aa514', { nx: 2, ny: 3 }); pano(o, S, t => gap(t) + .5, t => gap(t) - .02, y0, y1, sai - .012, '#8aa514', { nx: 2, ny: 3 });
  for (const [a, b] of [[.02, .085], [.2, .265]]) { const q = t => gap(ya(mix(a, b, t))) + .0; pano(o, S, q, t => TAU - q(t), a - .012, b + .012, sai + .005, O, { nx: 17, ny: 1, k: NEON }); pano(o, S, q, t => TAU - q(t), a, b, sai + .009, F, { nx: 17, ny: 1, k: REFLETE }); }
  par(s => { for (const l of [1, -1]) { tira(o, S, s * .135, .27, .505, .068, sai + .004, l, O, { ny: 4, k: NEON }); tira(o, S, s * .135, .27, .507, .046, sai + .008, l, F, { ny: 4, k: REFLETE }); } const p = []; for (let i = 0; i <= 5; i++) p.push(S(s * gap(i / 5), mix(y0, y1, i / 5), sai + .002)); for (let i = 0; i < 5; i++) o.vara(p[i], p[i + 1], .012, O, { lados: 4, k: NEON }); });
  pano(o, S, gap(0), TAU - gap(0), y0 - .008, y0 + .016, sai + .005, O, { nx: 17, ny: 1, k: NEON }); const z = S(0, .14, sai + .004); o.caixa(.05, .035, .012, z.x, z.y, z.z, '#2b3046', { r: .006 });
}
/* colete de festa com lapela, debrum dourado, botões e brilhinhos */
function coleteFesta(o, S, cor, ouro, cel, soFrente) {
  const gap = t => mix(.05, .66, Math.pow(t, 1.35)), y1 = .5, y0 = a => -.075 - .055 * Math.exp(-Math.pow((Math.min(a, TAU - a) - .22) / .2, 2)), c = cel ? { cel: GENTE.cel(cel) } : {};
  if (soFrente) par(s => pano(o, S, t => s > 0 ? gap(t) : -1.15, t => s > 0 ? 1.15 : -gap(t), a => y0(Math.abs(a)), y1, .014, cor, { nx: 4, ny: 4, k: BRILHO })); else if (cel) { const m = 4; for (let i = 0; i < m; i++) pano(o, S, t => mix(gap(t), TAU - gap(t), i / m), t => mix(gap(t), TAU - gap(t), (i + 1) / m), y0, y1, .014, '#fff', { nx: 6, ny: 5, cel: GENTE.cel(cel) }); } else pano(o, S, gap, t => TAU - gap(t), y0, y1, .014, cor, { nx: 20, ny: 5, k: BRILHO });
  if (soFrente) return _botoes(o, S, [-.03, .06, .15], .024, ouro, METAL);
  par(s => { const p = []; for (let i = 0; i <= 7; i++) { const a = s * gap(i / 7); p.push(S(a, mix(y0(Math.abs(a)), y1, i / 7), .017)); } o.tubo(p, .011, ouro, { rad: 4, seg: 10, k: METAL }); pano(o, S, t => s > 0 ? gap(t) + .02 : -gap(t) - .3 * (1 - Math.abs(t - .55) * 1.4), t => s > 0 ? gap(t) + .3 * (1 - Math.abs(t - .55) * 1.4) : -gap(t) - .02, .2, .47, .021, escurece(cor, .72), { nx: 2, ny: 5, k: BRILHO }); });
  _botoes(o, S, [-.03, .06, .15], .024, ouro, METAL); tira(o, S, 0, .1, .15, .3, .02, -1, ouro, { nx: 4, ny: 1, k: METAL }); { const q = S(PI, .125, .026); o.caixa(.075, .075, .014, q.x, q.y, q.z, ouro, { r: .01, k: METAL }); }
}
const _brilhos = (o, S, L, sai, cor) => { for (const [a, y, r] of L) { const p = S(a, y, sai); o.add(new THREE.OctahedronGeometry(1, 0), cor, { x: p.x, y: p.y, z: p.z, s: [r, r * 1.35, r * .45], ry: a, k: BRILHO }); } };
const BRILHOS = [[2.5, .36, .02], [3.8, .3, .024], [2.75, .22, .017], [3.45, .42, .018], [4.1, .16, .016], [2.2, .1, .02], [3.3, .02, .02], [.95, .3, .018], [-1.0, .22, .02], [1.2, .08, .016], [-.8, .38, .016]];

/* ---- calçados (chão em y = -.41, tornozelo por volta de -.28) */
function chinelo(o, pele_, cor, cor2, s, vazio) {
  const p2 = escurece(pele_, .9), forma = [[-.41, .088, .185], [-.40, .092, .19], [-.385, .092, .19]]; o.add(vaso(forma, { n: 16, e: 2.5, sub: 1 }), cor2, { z: .06 }); o.add(vaso([[-.386, .087, .185], [-.374, .085, .182]], { n: 16, e: 2.5, sub: 1 }), clareia(cor, .22), { z: .06 });
  if (!vazio) { o.esf([.066, .055, .13], 0, -.325, .075, pele_, { rx: .16, seg: 12, seg2: 8 }); o.esf([.058, .062, .066], 0, -.325, -.05, pele_, { seg: 10, seg2: 7 }); o.osso([0, -.24, -.015], [0, -.32, -.01], .055, pele_, { seg: 9 });
  for (let i = 0; i < 5; i++) o.esf(i ? [.0185, .02, .028] : [.028, .026, .036], s * (-.052 + i * .0275 + (i ? .008 : 0)), -.35, .205 - i * .012 - (i ? 0 : .002), i % 2 ? p2 : pele_, { seg: 7, seg2: 5 }); }
  par(q => o.tubo([[-s * .022, -.352, .172], [-s * .012 + q * .03, -.292, .13], [q * .07, -.318, .055], [q * .08, -.368, .01]], .0165, cor, { rad: 5, seg: 8, k: BRILHO })); o.esf([.022, .02, .022], -s * .02, -.318, .163, cor, { seg: 7, seg2: 5, k: BRILHO });
}
function tenisPano(o, cor, cor2) {
  const y = -.41; o.disco(1, 0, y - .001, .055, cor2, { rx: PI / 2, s: [.084, .17, 1], seg: 12 }); o.add(vaso([[y, .09, .178], [y + .018, .1, .19], [y + .055, .098, .186]], { n: 14, e: 2.5, sub: 1 }), '#fffdf6', { z: .055 }); o.add(vaso([[y + .024, .1025, .1925], [y + .036, .1025, .1925]], { n: 14, e: 2.5, sub: 1, a: false, b: false }), cor2, { z: .055 });
  o.esf([.092, .076, .18], 0, y + .081, .05, cor, { seg: 14, seg2: 10 }); o.esf([.086, .108, .092], 0, y + .117, -.04, cor, { seg: 12, seg2: 9 }); o.esf([.083, .06, .075], 0, y + .07, .172, '#fffdf6', { seg: 12, seg2: 8 }); for (let i = 0; i < 3; i++) o.caixa(.1, .014, .022, 0, y + .162 - i * .013, .045 + i * .042, '#fffdf6', { r: 0, rx: .32 });
}
/* corrida: sola grossa em onda, cor viva, puxador no calcanhar */
function tenisCorrida(o, c1, c2, c3) {
  const y = -.41; o.disco(1, 0, y - .001, .055, c2, { rx: PI / 2, s: [.094, .182, 1], seg: 14, k: NEON }); o.add(vaso([[y, .1, .19], [y + .02, .118, .215], [y + .055, .116, .212], [y + .085, .108, .2]], { n: 16, e: 2.6, sub: 1 }), '#fffef8', { z: .055 }); o.add(vaso([[y + .028, .1215, .219], [y + .05, .121, .218]], { n: 16, e: 2.6, sub: 1, a: false, b: false }), c2, { z: .055, k: NEON });
  o.esf([.106, .094, .2], 0, y + .115, .058, c1, { seg: 14, seg2: 10, k: BRILHO }); o.esf([.1, .125, .105], 0, y + .15, -.045, c1, { seg: 12, seg2: 9, k: BRILHO }); o.esf([.075, .045, .07], 0, y + .125, .2, c3, { seg: 10, seg2: 7, k: BRILHO });
  par(s => { o.tubo([[s * .1, y + .1, .15], [s * .112, y + .15, .06], [s * .104, y + .11, -.04], [s * .085, y + .2, -.1]], .017, c2, { rad: 4, seg: 9, k: NEON }); }); for (let i = 0; i < 3; i++) o.caixa(.125, .02, .028, 0, y + .216 - i * .014, .05 + i * .043, c2, { r: 0, rx: .35, k: NEON }); o.caixa(.05, .1, .025, 0, y + .22, -.145, c2, { r: 0, rx: -.12, k: NEON });
}
/* patins de quatro rodinhas; as rodas descem .1 abaixo da sola (a pessoa sobe junto) */
function patins(o, c1, c2, c3) {
  const y = -.41; o.esf([.1, .1, .195], 0, y + .095, .055, c1, { seg: 14, seg2: 8, k: BRILHO }); o.add(vaso([[y + .06, .098, .115], [y + .16, .092, .1], [y + .3, .1, .107]], { n: 14, sub: 1 }), c1, { z: -.035, k: BRILHO }); o.add(vaso([[y + .285, .107, .115], [y + .335, .107, .115]], { n: 14, sub: 1 }), '#fffaf0', { z: -.035 });
  o.add(vaso([[y - .012, .095, .185], [y + .02, .102, .195], [y + .045, .1, .192]], { n: 14, e: 2.5, sub: 1 }), '#fffaf0', { z: .055 }); for (let i = 0; i < 4; i++) o.caixa(.12, .017, .024, 0, y + .285 - i * .035, .068 + i * i * .012, '#fffaf0', { r: 0, rx: .2 + i * .14 }); par(s => { o.perfil([[-.05, 0], [.0, .05], [.02, .02], [.07, .04], [.02, -.03], [0, 0]], .012, c2, { x: s * .093, y: y + .15, z: -.03, ry: PI / 2, b: 0, k: BRILHO }); });
  o.caixa(.09, .03, .3, 0, y - .025, .05, '#5b6684', { r: 0, k: METAL }); for (const z of [-.055, .165]) { o.cil(.014, .014, .2, 0, y - .052, z, '#5b6684', { eixo: 'x', seg: 6, k: METAL }); par(s => { o.cil(.05, .05, .055, s * .083, y - .052, z, c2, { eixo: 'x', seg: 12, k: BRILHO }); o.disco(.024, s * .1115, y - .052, z, '#fffaf0', { seg: 6, ry: s * PI / 2 }); }); } o.esf([.036, .036, .045], 0, y - .02, .245, c3, { seg: 9, seg2: 6 });
}
function calcado(o, d, s) { const p = d.vis.pes; if (p === 0) chinelo(o, d.pele, d.cor, d.chin, s, d.vazio); else if (p === 1) tenisPano(o, ...d.lona); else if (p === 2) o.em({ y: .41 * .17, s: 1.17 }, q => tenisCorrida(q, ...d.corrida)); else o.em({ y: .41 * .08, s: [1.1, 1.08, 1.08] }, q => patins(q, ...d.patins)); }

/* cor lavada muitas vezes: clara e macia, mas ainda viva */
const _lava = c => { const h = {}, q = new THREE.Color(c); q.getHSL(h, THREE.SRGBColorSpace); return '#' + q.setHSL(h.h, h.s * .66, mix(h.l, .82, .6), THREE.SRGBColorSpace).getHexString(); };
const ELENCO = {
  dinho: {
    jogo: 1, nome: 'DINHO', cor: '#1c74e0', cor2: '#ffd400', pele: '#84502f', cab: 'crespo', corCab: '#241510', chapeu1: ['boneTras', '#ffc800', '#f2a900'], chin: '#ffb300',
    bermuda0: '#c9b487', r1: { camisa: '#1c74e0', gola: AMAR, barra: AMAR, peito: 'peitoSol', calca: { tipo: 'bermuda', cor: '#fff0cf', barra: '#12a35a' } }, calca2: '#1b2c5e', r3: { camisa: '#fffaf0', colete: '#1552c4', gravata: VERM, calca: '#fff3dc', lista: '#e2a520' },
    lona: ['#e4002b', '#e4002b'], corrida: ['#ff4a1c', '#d8ff2a', '#1c74e0'], patins: ['#1c74e0', '#ffd400', '#e4002b'], meia: '#ffd400', alca: VERM, caixa1: 'isopor',
    noPulso(o, s) { if (s < 0) o.toro(.064, .018, 0, -.15, 0, AMAR, { rx: PI / 2, seg: 14, rad: 6 }); else { o.cil(.066, .066, .035, 0, -.15, 0, '#1b2030'); o.esf([.035, .03, .02], 0, -.15, .064, '#9ff0ff', { k: BRILHO }); } },
  },
  keila: {
    jogo: 1, nome: 'KEILA', cor: '#11b3b8', cor2: '#ffd400', toldo: VERM, pele: '#bd7a46', cab: 'cacheado', corCab: '#4b2214', faixa1: '#ffd400', brinco: '#ffcf3a', chin: '#ffd400',
    bermuda0: '#7d93c8', r1: { camisa: '#11b3b8', gola: BRANCO, barra: BRANCO, calca: { cor: '#3b3f9c' }, manga: .12, noTronco: avental }, calca2: '#26316b', r3: { camisa: '#fff3dc', colete: '#e4002b', gravata: '#11b3b8', calca: '#0d7f8c', lista: '#e2a520' },
    lona: ['#ff4f86', '#e4002b'], corrida: ['#ff2f7a', '#ffe11a', '#11b3b8'], patins: ['#fffaf0', '#ff2f7a', '#11b3b8'], meia: '#fffaf0', alca: '#ffd400', caixa1: 'cesta',
    noPulso(o, s) { for (let i = 0; i < 2; i++) o.cil(.066, .066, .024, 0, -.115 - i * .034, 0, ['#ffd400', '#ff4f86'][i], { seg: 13 }); },
  },
  nanda: {
    jogo: 1, nome: 'NANDA', cor: '#7a35e0', cor2: '#c6f02e', pele: '#f2c39c', cab: 'chanelAzul', corCab: '#149cf0', chapeu1: ['gorro', '#c6f02e', '#7a35e0'], chin: '#c6f02e', alt: .96, joelheira: '#262a3c',
    bermuda0: '#7f9ccb', r1: { camisa: '#7a35e0', gola: '#c6f02e', barra: '#c6f02e', peito: 'peitoRaio', costas: 'peitoRaio', corLonga: '#fffaf0', calca: { tipo: 'bermuda', cor: '#2c3566', barra: '#c6f02e' } }, calca2: '#2a2346', r3: { camisa: '#fffaf0', suspensorio: '#7a35e0', gravata: '#ff4fa0', calca: '#7a35e0', lista: '#c6f02e' },
    lona: ['#ff5fa8', '#7a35e0'], corrida: ['#c6f02e', '#ff3fa4', '#7a35e0'], patins: ['#7a35e0', '#c6f02e', '#ff3fa4'], meia: '#fffaf0', alca: '#ff4fa0', caixa1: 'isopor',
    noPescoco(o, d) {                                                    // fone de ouvido pendurado no pescoço
      const e = d.vis.colete ? .03 : d.vis.roupa === 3 ? .012 : 0; o.tubo([[.135, .45, .165 + e], [.185, .535 + e * .3, .05], [.13, .575, -.1], [0, .58, -.145], [-.13, .575, -.1], [-.185, .535 + e * .3, .05], [-.135, .45, .165 + e]], .021, '#20263c', { rad: 5, seg: 16, k: BRILHO }); par(s => o.em({ x: s * .125, y: .43, z: .185 + e, ry: s * .5, rx: -.25 }, q => { q.cil(.066, .066, .05, 0, 0, 0, '#ff4fa0', { eixo: 'z', seg: 14, k: BRILHO }); q.disco(.047, 0, 0, .027, '#c6f02e', { seg: 9, k: BRILHO }); q.cil(.07, .07, .025, 0, 0, -.024, '#20263c', { eixo: 'z', seg: 12 }); }));
    },
    noPulso(o, s) { if (s > 0) for (let i = 0; i < 2; i++) o.toro(.063, .014, 0, -.118 - i * .032, 0, ['#ff4fa0', '#c6f02e'][i], { rx: PI / 2, seg: 12, rad: 4 }); else o.cil(.067, .069, .06, 0, -.14, 0, '#20263c', { seg: 12 }); },
  },
  bira: {
    jogo: 1, nome: 'BIRA', cor: '#0a8f4d', cor2: '#ffe9b8', pele: '#5f3622', cab: 'coroa', corCab: '#fbf7ef', barba: '#fbf7ef', bigode: '#fffdf8', oculos: ['#f3c23a'], chapeu1: ['boina', '#0f9a55', '#0a6b3b', 'xadrezVerde'], chin: '#8a4a22', alt: 1.0, gordo: .42,
    bermuda0: '#b59a72', r1: { camisa: '#19a862', gola: '#ffe9b8', barra: '#ffe9b8', social: 1, calca: { cor: '#c79a58' }, suspensorio: '#7a3f1c' }, calca2: '#33405e', r3: { camisa: '#fffaf0', colete: '#07683a', gravata: '#c4122c', calca: '#fff3dc', lista: '#07683a', corrente: 1 },
    lona: ['#7a3f1c', '#ffe9b8'], corrida: ['#13b862', '#fff04a', '#ff6a13'], patins: ['#a8501f', '#ffe9b8', '#0a8f4d'], meia: '#ffe9b8', alca: '#7a3f1c', caixa1: 'isopor',
    noPulso(o, s) { if (s > 0) { o.cil(.066, .066, .03, 0, -.15, 0, '#7a3f1c', { seg: 12 }); o.cil(.036, .036, .02, 0, -.15, .066, '#f3c23a', { eixo: 'z', k: METAL, seg: 12 }); o.disco(.027, 0, -.15, .0775, '#fffaf0', { seg: 10 }); } },
    noQuadril(o, d) {                                                    // pochete de cobrador, com moedas e bilhetes
      const z = .215 + d.gordo * .12; if (d.vis.roupa === 3) return; o.em({ x: .1, y: -.05, z, ry: .3, rx: .1 }, q => { q.caixa(.19, .13, .07, 0, 0, 0, '#9a5426', { r: .025 }); q.caixa(.195, .06, .075, 0, .045, .002, '#7a3f1c', { r: .022 }); q.esf([.016, .016, .01], 0, .02, .042, '#f3c23a', { k: METAL, seg: 7, seg2: 5 }); q.caixa(.09, .06, .008, -.02, .085, 0, '#ffe45c', { r: 0, rz: .12 }); q.caixa(.08, .06, .008, .035, .08, -.012, '#8fe0b0', { r: 0, rz: -.1 }); });
    },
  },
  cleide: {
    jogo: 1, nome: 'CLEIDE', cor: '#ff3d8b', cor2: '#12a35a', pele: '#a8683c', cab: 'coque', corCab: '#1d1214', brinco: '#ffcf3a', argola: 1, chapeu1: ['lencoNo', '#ff3d8b', '#12a35a', 'chita'], chin: '#12a35a', gordo: .5, bracao: 1.16,
    bermuda0: '#8aa3cf', r1: { camisa: '#ff3d8b', tecido: 'chita', gola: '#ffd400', barra: '#ffd400', calca: { cor: '#2f5f9e' }, meioAvental: '#12a35a' }, calca2: '#33305e', r3: { camisa: '#fffaf0', colete: '#ff3d8b', celColete: 'chita', gravata: '#ffd400', calca: '#0a8f4d', lista: '#ffd400' },
    lona: ['#ffc21a', '#ff3d8b'], corrida: ['#ff3d8b', '#8dff3a', '#ffd400'], patins: ['#ff3d8b', '#ffd400', '#12a35a'], meia: '#fffaf0', alca: '#12a35a', caixa1: 'cesta', cesta: ['#d98a34', '#12a35a', '#a8641c', '#ffc46b'],
    noPulso(o, s) { if (s > 0) for (let i = 0; i < 3; i++) o.toro(.068, .013, 0, -.105 - i * .03, 0, ['#ffcf3a', '#ff3d8b', '#ffcf3a'][i], { rx: PI / 2, seg: 12, rad: 4, k: i === 1 ? BRILHO : METAL }); },
  },
  zeca: {
    jogo: 1, nome: 'ZECA', cor: '#ff7a1a', cor2: '#fffaf0', pele: '#eeb285', cab: 'topetao', corCab: '#5e2f14', chapeu1: ['viseira', '#e4002b', '#ffd400'], chin: '#22336e', alt: 1.03,
    bermuda0: '#8fa6c4', lava0: '#ffe08a', r1: { camisa: '#ff7a1a', tecido: 'havai', barra: '#fffaf0', gola: '#fffaf0', aberta: 1, calca: { cor: '#fff3dc' } }, calca2: '#20305f', polo2: '#ffd400', r3: { camisa: '#fffaf0', colete: '#ffb300', gravata: '#e4002b', calca: '#a3142e', lista: '#ffc93a', paete: 1 },
    lona: ['#e4002b', '#ff7a1a'], corrida: ['#ff7a1a', '#2af0ff', '#20305f'], patins: ['#fffaf0', '#ff7a1a', '#20305f'], meia: '#ff7a1a', alca: '#20305f', caixa1: 'isopor',
    naCabeca(q) { q.esf([.1, .15, .15], 1.15, -.04, .02, '#20263c', { seg: 9, seg2: 7, k: BRILHO }); q.tubo([[1.14, -.12, .1], [1.02, -.5, .62], [.62, -.66, .98], [.36, -.6, 1.06]], .03, '#20263c', { rad: 5, seg: 14 }); q.esf([.1, .09, .09], .33, -.59, 1.07, '#e4002b', { seg: 9, seg2: 7 }); },   // microfone de locutor
    noPulso(o, s) { if (s > 0) { o.cil(.067, .067, .034, 0, -.15, 0, '#ffcf3a', { seg: 12, k: METAL }); o.cil(.04, .04, .02, 0, -.15, .066, '#ffcf3a', { eixo: 'z', k: METAL, seg: 12 }); o.disco(.03, 0, -.15, .0775, '#20305f', { seg: 10 }); } },
  },
  julia: {
    jogo: 1, nome: 'JÚLIA', cor: '#0d8c9c', cor2: '#ffd9a0', pele: '#ffe0cb', cab: 'raboLiso', corCab: '#a5774a', claraPele: .9, chapeu1: ['tiara', '#0d8c9c', '#ffd9a0'], chin: '#ffd9a0', alt: .98, solto: 1,
    bermuda0: '#9dbbe0', r1: { camisa: '#fffaf0', listra: '#0d8c9c', gola: '#0d8c9c', barra: '#0d8c9c', calca: { cor: '#8fb8e6' } }, calca2: '#24406e', polo2: '#ff7d66', r3: { camisa: '#fffaf0', colete: '#0d8c9c', gravata: '#ff6b5a', calca: '#fff3e0', lista: '#0d8c9c' },
    lona: ['#fffaf0', '#0d8c9c'], corrida: ['#ff6b5a', '#7dfff0', '#0d8c9c'], patins: ['#0d8c9c', '#ffb45e', '#ff6b5a'], meia: '#fffaf0', alca: '#ff6b5a', caixa1: 'isopor',
    noPulso(o, s) { if (s > 0) { o.cil(.064, .064, .03, 0, -.15, 0, '#0d8c9c', { seg: 12 }); o.cil(.032, .032, .018, 0, -.15, .064, '#fffaf0', { eixo: 'z', seg: 12 }); } else o.toro(.062, .011, 0, -.15, 0, '#ff6b5a', { rx: PI / 2, seg: 12, rad: 4 }); },
  },
  leo: {
    jogo: 1, nome: 'LÉO', cor: '#6f9a12', cor2: '#ffffff', destaque: '#ffe45c', pele: '#ffd5b5', cab: 'baguncado', corCab: '#5c3c24', claraPele: .9, chapeu1: ['boneReto', '#6f9a12', '#fffaf0'], chin: '#33507f', alt: 1.02, capuz0: 1,
    bermuda0: '#8ea9d2', r1: { camisa: '#c6d0e0', moletom: '#fffdf6', barraZip: '#6f9a12', capuz: '#aab8ce', forro: '#8cc41c', gola: '#fffdf6', mangaLonga: 1, manga: .18, calca: { tipo: 'bermuda', cor: '#4a78bd', barra: '#3a62a0' } }, calca2: '#26395f', r3: { camisa: '#fffaf0', colete: '#7fae1a', gravata: '#1f3f78', calca: '#2f5590', lista: '#ffe45c' },
    lona: ['#7fae1a', '#7fae1a'], corrida: ['#8fcf1c', '#ff9a2a', '#26395f'], patins: ['#fffaf0', '#7fae1a', '#ff9a2a'], meia: '#fffaf0', alca: '#33507f', caixa1: 'isopor',
    noPulso(o, s) { if (s > 0) { o.cil(.066, .066, .034, 0, -.17, 0, '#26395f', { seg: 12 }); o.caixa(.05, .04, .02, 0, -.17, .066, '#dff6ff', { r: 0, k: BRILHO }); } },
  },
  gilmar: {
    pele: '#dea274', cab: 'calvo', corCab: '#8d8580', gordo: 1, camisa: '#fffaf0', cel: 'xadrezCamisa', mangaCel: 1, corManga: '#fffaf0', gola: '#c23a24', calca: { cor: '#2f4a7a' }, cinto: '#6b3a1e', tenis: '#7a4420', cadarco: '#4a2812', sola: '#f0dcb8', bigode: '#6f655f',
    noTronco(o) { for (let i = 0; i < 4; i++) o.esf([.017, .017, .012], 0, .05 + i * .105, [.31, .318, .27, .195][i], '#fff6e3', { seg: 8, seg2: 6, k: BRILHO }); o.caixa(.12, .1, .02, .13, .3, .2, '#f4ead2', { rx: -.42, ry: .3, r: .01 }); o.osso([.11, .3, .22], [.115, .37, .19], .011, AZUL, { seg: 6 }); o.osso([.15, .3, .21], [.152, .365, .185], .011, VERM, { seg: 6 }); },
    naCabeca(q) { q.osso([1.16, .24, -.40], [1.12, .12, .42], .055, AZUL, { k: BRILHO, seg: 8 }); q.osso([1.12, .12, .42], [1.11, .10, .56], .035, AMAR, { seg: 7 }); q.esf([.055, .055, .055], 1.165, .25, -.46, VERM, { k: BRILHO, seg: 8, seg2: 6 }); },
    noPulso(o, s) { if (s > 0) { o.em({ x: -.06, y: -.3, z: .17, rx: -1.2, ry: -.1, s: 1.12 }, q => { q.caixa(.3, .4, .022, 0, .08, 0, '#b56a2c', { r: .02 }); q.caixa(.25, .33, .01, 0, .07, .014, '#fffdf4', { r: .005, seg: 1 }); q.caixa(.12, .045, .03, 0, .265, .012, CROMO, { r: .01, k: METAL }); for (let i = 0; i < 4; i++) q.caixa(.18, .012, .004, -.01, .16 - i * .06, .021, i % 2 ? AZUL : '#8a93a6', { r: 0 }); }); } else { o.osso([.02, -.3, .1], [-.05, -.2, .26], .016, AZUL, { seg: 8, k: BRILHO }); o.osso([.026, -.312, .086], [.038, -.33, .06], .009, '#fff6e3', { seg: 6 }); } if (s < 0) o.toro(.064, .016, 0, -.15, 0, '#ffcf3a', { rx: PI / 2, k: METAL, seg: 14, rad: 6 }); },
  },
};
const JOGAVEIS = Object.keys(ELENCO).filter(k => ELENCO[k].jogo), PECAS_VISUAL = { pes: 3, roupa: 3, colete: 1, cabeca: 3, caixa: 3, grito: 3, pix: 1 };
/* visual completo e dentro dos limites; o que faltar vale 0 */
const visualDe = v => { const r = {}; for (const k in PECAS_VISUAL) r[k] = lim(Math.round(+((v || {})[k]) || 0), 0, PECAS_VISUAL[k]); const t = (v || {}).traje; if (t && ELENCO[t] && ELENCO[t].jogo) r.traje = t; return r; };
/* roupa de gala de cada chefe (visual.traje): casaca na cor dele, com cauda, bordado nas costas e um acessório de roupa */
const GALA = {
  dinho: { cor: '#1552c4', forro: '#ffd400', gravata: VERM, calca: '#fff3dc', lista: '#e2a520', dorso: 'peitoSol' },
  keila: { cor: '#e4002b', forro: '#ffd400', gravata: '#11b3b8', calca: '#0d7f8c', lista: '#ffc93a', flor: '#ffd400', saiote: 1 },
  nanda: { cor: '#7a35e0', forro: '#c6f02e', ouro: '#c6f02e', gravata: '#ff4fa0', calca: '#ff5fa8', lista: '#c6f02e', dorso: 'peitoRaio', fone: 1 },
  bira: { cor: '#0f9a55', celColete: 'xadrezVerde', forro: '#ffe9b8', gravata: '#c4122c', calca: '#fff3dc', lista: '#07683a', corrente: 1 },
  cleide: { cor: '#ff3d8b', celColete: 'chita', forro: '#12a35a', gravata: '#ffd400', calca: '#0a8f4d', lista: '#ffd400', lapela: '#ffd400' },
  zeca: { cor: '#ffb300', forro: '#e4002b', gravata: '#e4002b', calca: '#a3142e', lista: '#ffc93a', paete: 1, estrela: 1 },
  julia: { cor: '#0d8c9c', listra: '#fffaf0', forro: '#ffd9a0', gravata: '#ff6b5a', calca: '#fff3e0', lista: '#0d8c9c', lenco: '#ff6b5a' },
  leo: { cor: '#7fae1a', forro: '#ffe45c', gravata: '#1f3f78', calca: '#2f5590', lista: '#ffe45c', capuz: '#5f8a10', gota: 1 },
};
/* cauda da casaca: duas abas que descem do cinto, forro aparecendo por dentro */
function cauda(o, cor, forro, ouro, g) { for (const s of [-1, 1]) { const f = (u, t, e) => { const a = PI + s * mix(.05, mix(1.05, .5, t), u), y = mix(-.04, -.40 + u * .10, t), r = mix(0, .055, t) + e; return V((.236 + g * .07 + r) * Math.sin(a) * 1.02, y, (.19 + g * .1 + r) * Math.cos(a)); }, q = (u, t) => s > 0 ? u : 1 - u; o.add(remendo((u, t) => f(q(u), 1 - t, .02), 3, 3, 0), cor); o.add(remendo((u, t) => f(q(1 - u), 1 - t, .012), 3, 2, 0), forro); const p = [0, .5, 1].map(t => f(1, t, .024)).concat([f(.5, 1, .024), f(0, 1, .024)]); for (let i = 0; i < 4; i++) o.vara(p[i], p[i + 1], .013, ouro, { lados: 3, k: BRILHO }); } }
const PADRAO = quem => ({ pes: 1, roupa: 1, cabeca: 1, caixa: 1, grito: quem === 'keila' ? 2 : 0 });
function traje(quem, vis) {
  const b = ELENCO[quem]; if (!b.jogo) return b; let v = visualDe(vis); const G = GALA[v.traje]; if (G) v = { ...v, roupa: 3 }; const r = G ? 4 : v.roupa, d = { ...b, vis: v, quem };
  if (r === 0) { const c = b.lava0 || _lava(b.cor); Object.assign(d, { camisa: c, gola: escurece(c, .8), manga: .13, gasta: 1, capuz: b.capuz0 && escurece(c, .92), calca: { tipo: 'bermuda', cor: b.bermuda0, gasta: 1 } }); }
  else if (r === 1) Object.assign(d, b.r1);
  else if (r === 2) Object.assign(d, { camisa: b.cor, cor2: b.polo2 || b.cor2, gola: escurece(b.polo2 || b.cor2, .92), corManga: b.polo2 || b.cor2, barra: b.cor, polo: 1, manga: .16, calca: { cor: b.calca2, lista: b.polo2 || b.cor2 } });
  else if (G) { Object.assign(d, { mangaLonga: 1, manga: .17, camisa: G.cor, gola: '#fffdf6', festa: { ...G, colete: G.cor, gala: 1 }, calca: { cor: G.calca, lista: G.lista }, capuz: G.capuz, forro: G.forro }); if (G.fone) d.noPescoco = ELENCO.nanda.noPescoco; }
  else Object.assign(d, { mangaLonga: 1, manga: .17, festa: b.r3 }, b.r3, { calca: { cor: b.r3.calca, lista: b.r3.lista }, colete: null, gola: b.r3.camisa });
  d.faixa = v.cabeca === 1 ? b.faixa1 : null; d.chapeu = v.cabeca === 1 ? b.chapeu1 : v.cabeca === 2 ? ['palhaFita', '#f6cf7c', b.cor] : v.cabeca === 3 ? ['guardaSol', b.cor, b.cor2] : null; if (d.chapeu && d.chapeu[3]) d.chapeu = [...d.chapeu.slice(0, 3), GENTE.cel(d.chapeu[3])];
  d.sob = v.cabeca >= 2 ? 2 : v.cabeca === 0 ? 0 : { boneTras: 2, boina: 2, gorro: 2, boneReto: 2 }[(b.chapeu1 || [])[0]] || 1; if (v.cabeca === 3) d.sob = 2; return d;
}
/* peças vestidas: parte de pecas(d) e acrescenta o que cada visual pede */
function pecasV(d) {
  const B = pecas(d), v = d.vis, g = d.gordo || 0, S = sobre(g), cl = d.calca, curta = cl.tipo === 'bermuda', c2 = new THREE.Color(d.camisa), c1 = c2.clone().multiplyScalar(.82), tom = (x, y) => c1.clone().lerp(c2, suave(-.05, .25, y)), bc = d.bracao || 1;
  return { ...B,
    quadril(o) { B.quadril(o); d.noQuadril && d.noQuadril(o, d); },
    tronco(o, op = {}) {
      B.tronco(o);
      if (d.gasta) {
        franja(o, S, -.05, (x, y) => y < -.06 ? '#fffaf0' : c1, 22, .055, 5); rasgo(o, S, PI - .58, d.capuz ? .1 : .27, .5, d.capuz ? .1 : .115, .15, d.pele); retalho(o, S, PI + .55, .13, .46, .105, -.18, 'remA', tom); rasgo(o, S, -.55, .33, .36, .085, -.2, d.pele); retalho(o, S, .6, .17, .4, .095, .2, 'remB', tom);
      }
      if (d.tecido) estampado(o, S, GENTE.cel(d.tecido), -.05, .47, 5, 2, .005, 4, -PI / 5);
      if (d.listra) for (let i = 0; i < 5; i++) anel(o, S, -.035 + i * .1, .015 + i * .1, .006, d.listra, { nx: 17 });
      if (d.moletom) { pano(o, S, t => -mix(.5, .42, t), t => mix(.5, .42, t), -.05, .5, .006, d.moletom, { nx: 5, ny: 4 }); par(s => { o.tubo([0, .33, .66, 1].map(t => S(s * mix(.5, .42, t), mix(-.05, .5, t), .008)), .014, d.barraZip, { rad: 4, seg: 7 }); const p = S(s * .42, .43, .02), q = S(s * .3, .24, .03); o.vara(p, q, .009, d.barraZip, { lados: 4 }); o.esf(.015, q.x, q.y, q.z, d.barraZip, { seg: 6, seg2: 4 }); }); anel(o, S, -.058, -.02, .009, escurece(d.camisa, .86), { nx: 17 }); }
      if (d.costas) retalho(o, S, PI, .2, .62, .14, 0, d.costas, tom);
      if (d.social || d.festa) { colarinho(o, d.gola, .16); if (!d.festa) { tira(o, S, 0, -.04, .47, .05, .006, 1, clareia(d.camisa, .18), { ny: 5 }); _botoes(o, S, [.02, .13, .24, .35], .012, '#fffaf0'); } }
      if (d.aberta) { pano(o, S, t => -mix(.05, .5, t), t => mix(.05, .5, t), .2, .5, .007, '#fffaf0', { nx: 4, ny: 4 }); par(s => o.tubo([S(s * .06, .2, .012), S(s * .3, .36, .016), S(s * .62, .49, .012)], .02, '#ff9a45', { rad: 4, seg: 7 })); colarinho(o, '#ff8f36', .55); o.tubo([[-.1, .49, .1], [0, .4, .175], [.1, .49, .1]], .008, '#ffcf3a', { rad: 4, seg: 9, k: METAL }); }
      if (d.meioAvental) { const f = (y0, y1, w, r0, r1) => remendo((s, t) => { const y = mix(y0, y1, t), a = (s - .5) * w, r = mix(r0, r1, t); return V(Math.sin(a) * r * 1.16, y, Math.cos(a) * r); }, 12, 5, .014), k = d.meioAvental; o.add(f(-.28, .03, 2.8, .27, .262), k); anel(o, S, -.005, .045, .014, '#ffd400'); o.add(f(-.2, -.07, .9, .278, .27), '#ffd400'); o.em({ y: -.135, z: .292 }, q => florzinha3(q, .045, '#ff3d8b', '#fffaf0')); par(s => o.esf([.1, .055, .03], s * .085, .02, -.232 - g * .02, '#ffd400', { rz: s * .45, seg: 9, seg2: 6 })); }
      if (d.polo) {
        const cc = d.cor2, bx = a => .3 - .05 * Math.max(0, Math.cos(a)); pano(o, S, -PI, PI, bx, .5, .012, cc, { nx: 24, ny: 6 }); pano(o, S, -PI, PI, a => bx(a) - .022, a => bx(a) + .004, .015, '#fffaf0', { nx: 20, ny: 1 }); colarinho(o, d.cor, .14); tira(o, S, 0, .3, .47, .055, .018, 1, d.cor, { ny: 3 }); _botoes(o, S, [.35, .42], .023, '#fffaf0');
        const a = .72, p = S(a, .32, .026); o.em({ x: p.x, y: p.y, z: p.z, ry: .62, rx: -.1 }, q => { q.caixa(.085, .1, .012, 0, 0, 0, '#fffaf0', { r: .008 }); q.caixa(.07, .03, .006, 0, .028, .007, d.cor, { r: 0 }); q.esf([.018, .02, .006], 0, -.012, .007, d.pele, { seg: 7, seg2: 5 }); }); retalho(o, S, PI, .15, .62, .115, 0, 'uniforme', tom, .008);
      }
      if (d.festa && d.festa.gala) {
        const f = d.festa, ou = f.ouro || '#ffc93a'; pano(o, S, -.72, .72, -.05, .5, .005, '#fffdf6', { nx: 4, ny: 3 }); cauda(o, f.cor, f.forro, ou, g); if (f.saiote) pano(o, tubao(.236 + g * .07, .19 + g * .1), -1.25, 1.25, -.2, -.02, t => mix(.05, .012, t), f.forro, { nx: 8, ny: 2 });
        coleteFesta(o, S, f.cor, ou, f.celColete, v.colete); if (!v.colete) {
          if (f.listra) for (let i = 0; i < 5; i++) pano(o, S, .62, TAU - .62, -.03 + i * .1, .012 + i * .1, .018, f.listra, { nx: 14, ny: 1 }); if (f.dorso) retalho(o, S, PI, .28, .62, .15, 0, f.dorso, f.cor, .02); const p = S(PI, .3, .024);
          if (f.flor) o.em({ x: p.x, y: p.y, z: p.z, ry: PI }, q => florzinha3(q, .15, f.flor, '#fffaf0')); if (f.gota || f.estrela) o.add(remendo((u, t) => S.x((.5 - u) * .3, .16 + t * .28, .021, -1), 4, 3, 0), f.gota ? '#fffdf6' : f.cor, { cel: _figu(f.gota ? 3 : 0) });
          _brilhos(o, S, f.paete ? [...BRILHOS, ...BRILHOS.map(([a, y, r]) => [a + .35, y - .07, r])] : BRILHOS.filter(([a]) => a < 2.4 || a > 3.9), .022, '#ffe9a0');
        }
        if (f.lapela) { const p = S(.5, .36, .04); o.em({ x: p.x, y: p.y, z: p.z, ry: .5 }, q => florzinha3(q, .07, f.lapela, '#fffaf0')); } if (f.corrente) o.tubo([S(.12, .08, .025), S(.45, .02, .03), S(.8, .09, .025)], .009, '#ffcf3a', { rad: 4, seg: 8, k: METAL });
        if (f.lenco) { o.toro(.125, .04, 0, .515, .012, f.lenco, { rx: PI / 2 - .2, seg: 16, rad: 5 }); par(s => o.esf([.035, .085, .02], s * .035, .41, .185, f.lenco, { rz: s * .3, seg: 8, seg2: 5 })); } else gravata(o, f.gravata, .452, .185 + (g ? .01 : 0));
      }
      else if (d.festa) { const f = d.festa; tira(o, S, 0, .1, .46, .07, .005, 1, '#fffdf6', { ny: 4 }); if (f.suspensorio) { suspensorio(o, S, f.suspensorio); _botoes(o, S, [.05, .16, .27], .012, f.gravata); _brilhos(o, S, BRILHOS, .008, '#ffe27a'); } else { coleteFesta(o, S, f.colete, f.lista === '#07683a' ? '#f0bd3c' : '#ffc93a', f.celColete, v.colete); if (!v.colete) _brilhos(o, S, f.paete ? [...BRILHOS, ...BRILHOS.map(([a, y, r]) => [a + .35, y - .07, r]), ...BRILHOS.map(([a, y, r]) => [a - .3, y + .05, r])] : BRILHOS, .02, '#ffe9a0'); } if (f.corrente) o.tubo([S(.12, .08, .025), S(.45, .02, .03), S(.8, .09, .025)], .009, '#ffcf3a', { rad: 4, seg: 8, k: METAL }); gravata(o, f.gravata, .452, .18 + (g ? .01 : 0)); }
      if (v.colete) coleteNeon(o, S, g); else if (d.suspensorio && !d.festa) suspensorio(o, S, d.suspensorio);
      if (op.nu) return; d.noPescoco && d.noPescoco(o, d);
      if (d.capuz) capuz(o, d.capuz, d.forro || d.cor, v.colete ? .032 : 0, v.caixa === 3 || v.grito === 3);
      const e = (v.colete ? .034 : d.festa ? .02 : 0) + g * .03, k = v.caixa;
      if (k === 3) {                                                     // mochila nas costas com alça na frente; tirante fino segura a bandeja
        const zb = -.335 - e - g * .06; o.em({ y: .2, z: zb }, q => mochila(q, d.toldo || d.cor, viva(d), v.grito === 3)); par(s => o.tubo([[s * .19, .0, .1 + e], [s * .215, .12, .17 + e + g * .08], [s * .19, .36, .19 + e], [s * .17, .52 + e * .5, .05], [s * .17, .47, -.17 - e]], .032, '#2b3046', { rad: 5, seg: 11 }));
        if (!op.busto) par(s => o.tubo([[s * .40, .22, .52], [s * .3, .4, .3], [s * .2, .53 + e * .5, .05]], .014, '#fffaf0', { rad: 4, seg: 10 })); if (v.grito === 3) o.em({ y: .15, z: zb - .2, ry: PI }, q => caixaSom(q, d.toldo || d.cor, d.cor2));
      } else {
        const pos = [{ x: .3, y: .31, z: .41, r: .017 }, { x: .3, y: .33, z: .44 }, { x: .36, y: .35, z: .46, r: .034 }][k], cor = k === 0 ? '#d8b98a' : k === 2 ? escurece(d.cor, .7) : d.alca;
        if (!(k === 1 && d.quem === 'keila' && v.roupa === 1)) alcas(o, cor, { ...pos, e, busto: op.busto }); if (v.grito === 3) { o.em({ y: .17, z: -.285 - e - g * .06, ry: PI }, q => caixaSom(q, d.toldo || d.cor, d.cor2)); par(s => o.tubo([[s * .2, .02, .08 + e], [s * .225, .14, .15 + e + g * .08], [s * .2, .36, .17 + e], [s * .185, .515 + e * .5, .03], [s * .16, .42, -.2 - e]], .024, '#2b3046', { rad: 5, seg: 10 })); }
      }
      if (v.pix && !op.busto) o.em({ x: -.27 - g * .05 - e, y: .02, z: -.13, ry: PI + .75, rx: 0 }, q => placaPix(q, .27));
    },
    braco(o, s) { o.em({ s: [bc, 1, bc] }, q => { B.braco(q, s); const R = tubao(.1, .1), m = d.manga ?? .15; if (d.tecido) estampado(q, tubao(.1, .1), GENTE.cel(d.tecido), -m + .012, .0, 2, 1, .002, 5, .3 + s); if (d.gasta) { franja(q, R, -m, (x, y) => y < -m - .008 ? '#fffaf0' : c2, 11, .045, s + 9); s < 0 ? rasgo(q, R, -1.7, -.05, .62, .058, .2, d.pele, .002) : retalho(q, R, 1.7, -.055, .52, .048, .1, 'remA', c2, .002); } if (d.corLonga) q.osso([0, -m, 0], [0, -ALT.braco, 0], .072, d.corLonga, { seg: 9 }); if (d.polo) q.add(vaso([[-m - .024, .105, .105], [-m + .015, .106, .106]], { n: 14, sub: 1 }), d.cor); if (d.festa) { q.esf([.112, .034, .112], s * .012, .035, 0, '#ffc93a', { rz: -s * .32, seg: 14, seg2: 7, k: BRILHO }); franja(q, tubao(.108, .108), .03, '#ffdf7a', 10, .05, 4 + s); } }); },
    ante(o, s) { o.em({ s: [bc, 1, bc] }, q => { if (d.corLonga) { q.osso([0, 0, 0], [0, -.13, 0], .07, d.corLonga, { seg: 9 }); q.cil(.073, .073, .03, 0, -.165, 0, d.cor2, { seg: 12 }); } B.ante(q, s); if (d.moletom) q.cil(.081, .081, .035, 0, -.19, 0, d.cor, { seg: 12 }); if (d.festa) q.cil(.078, .078, .035, 0, -.185, 0, '#ffcf3a', { seg: 12, k: METAL }); }); },
    coxa(o, s) {
      B.coxa(o, s); const R = curta ? tubao(.119, .131) : tubao(.106, .114);
      if (cl.gasta) { franja(o, R, -.282, '#fffaf0', 15, .05, 3 + s); s > 0 ? retalho(o, R, .35, -.17, .55, .06, .15, 'remB', cl.cor, .003) : rasgo(o, R, -.2, -.16, .66, .075, .1, d.pele, .004); }
      if (cl.lista) pano(o, tubao(.1, .11), s * PI / 2 - .3, s * PI / 2 + .3, -ALT.coxa - .02, .0, t => mix(-.006, .013, t), cl.lista, { nx: 1, ny: 3, k: d.festa ? BRILHO : undefined });
    },
    canela(o, s) {
      const p = v.pes; if (curta) { o.osso([0, 0, 0], [0, -.26, 0], .064, d.pele, { seg: 10 }); if (p) { const y1 = p === 3 ? -.06 : p === 2 ? -.13 : -.17; o.add(vaso([[-.31, .066, .068], [y1 - .03, .072, .074], [y1, .07, .072]], { n: 12 }), d.meia); if (p > 1) o.add(vaso([[y1 - .045, .0745, .0765], [y1 - .02, .0745, .0765]], { n: 12, sub: 1, a: false, b: false }), d.cor); } }
      else { o.add(vaso(p === 3 ? [[-.16, .072, .078], [-.09, .09, .096], [.04, .088, .092], [.07, .04, .04]] : [[-.335, .101, .122, 0, -.008], [-.31, .105, .126, 0, -.008], [-.12, .094, .1], [.04, .088, .092], [.07, .04, .04]], { n: 14 }), cl.cor); if (cl.lista) pano(o, tubao(.095, .102), s * PI / 2 - .3, s * PI / 2 + .3, p === 3 ? -.09 : -.31, .03, t => mix(p === 3 ? .006 : .018, .006, t), cl.lista, { nx: 1, ny: 3, k: d.festa ? BRILHO : undefined }); }
      if (d.joelheira && v.roupa < 3) { const e = curta ? 0 : .02; o.add(vaso([[-.07, .078 + e, .082 + e], [.055, .082 + e, .086 + e]], { n: 12, sub: 1 }), d.joelheira); o.esf([.066, .075, .04], 0, -.005, .078 + e, d.cor2, { seg: 12, seg2: 8, k: BRILHO }); par(q => o.disco(.013, q * .028, .002, .1155 + e, d.joelheira, { seg: 7, ry: q * .25 })); }
      calcado(o, d, s);
    },
  };
}
function descPovo(sem) {
  const r = sorteador(sem * 7717 + 11), t = TURMA[Math.floor(r() * TURMA.length)], cs = ['#2f5f9e', '#fff0cf', '#3b3f9c', '#0a8f4d', '#c2562e', '#4a5578'], ts = ['#e4002b', '#fffaf0', '#12b5b0', '#ffb300'];
  return { ...t, calca: { cor: cs[r() * cs.length | 0], tipo: r() < .4 ? 'bermuda' : '' }, tenis: ts[r() * ts.length | 0], gordo: r() < .3 ? .6 : 0, celSaia: t.saia && r() < .6 ? ['bolinhas', 'estampa'][r() * 2 | 0] : null, cel: t.cel || (r() < .3 ? 'listras' : r() < .25 ? 'estampa' : null), alt: .94 + r() * .1 };
}
/* o que se carrega na frente (origem no centro). topo: altura extra da mercadoria; pega: abertura dos braços */
const CARGA = [{ y: .22, z: .455, pega: .62, topo: 0, passo: .25 }, { y: .24, z: .47, pega: .76, topo: 0, passo: .25 }, { y: .23, z: .51, pega: 1.02, topo: .045, passo: .28 }, { y: .2, z: .5, pega: 1.06, topo: -.035, passo: .29 }];
function caixinha(o, d) {
  const n = d.vis.caixa, gelo_ = (q, w, l, y, m) => { for (let i = 0; i < q; i++) o.caixa(.09, .08, .09, -w / 2 + (i * .173) % w, y, -l / 2 + (i % 3) * l / 2, i % 2 ? '#e8f8ff' : '#bfe6fb', { r: 0, ry: i, rx: i * .7, k: BRILHO }); };
  if (n === 0) {                                                          // papelão com abas, fita adesiva e letra de canetão
    const w = .74, h = .26, l = .46, t = .022, c = '#dca566', e = '#b97f42'; o.caixa(w, .03, l, 0, -h / 2, 0, e, { r: 0 }); par(s => { o.caixa(w, h, t, 0, 0, s * (l - t) / 2, c, { r: .006 }); o.caixa(t, h, l, s * (w - t) / 2, 0, 0, '#d0975a', { r: .006 }); }); o.caixa(w - .06, .02, l - .06, 0, -.03, 0, '#8f5d2c', { r: 0 });
    o.caixa(w - .02, .11, .012, 0, h / 2 - .05, l / 2 + .007, '#edbd80', { r: 0 }); o.em({ y: h / 2, z: -l / 2, rx: -.5 }, q => q.caixa(w - .03, .012, .13, 0, 0, -.062, '#edbd80', { r: 0 })); par(s => o.em({ x: s * w / 2, y: h / 2, rz: -s * .62 }, q => q.caixa(.12, .012, l - .04, s * .058, 0, 0, '#f3c98f', { r: 0 })));
    o.add(new THREE.PlaneGeometry(.36, .25), '#e4b173', { x: -.13, y: -.002, z: l / 2 + .016, cel: GENTE.cel('papelao') }); for (const [x, a] of [[.17, .04], [.31, -.03]]) o.caixa(.055, h + .02, .008, x, 0, l / 2 + .012, '#f6e6b4', { r: 0, rz: a, k: BRILHO }); par(s => o.caixa(.008, .055, l + .02, s * (w / 2 + .001), -.03, 0, '#f6e6b4', { r: 0, k: BRILHO })); o.caixa(.17, .055, .008, .23, -.06, l / 2 + .014, '#f6e6b4', { r: 0, rz: .5, k: BRILHO });
  } else if (n === 1 && d.caixa1 === 'isopor') {
    const w = .82, h = .27, l = .5, t = .055, c = '#fdfefe', F = d.cor, E = viva(d); o.caixa(w, .05, l, 0, -h / 2 + .025, 0, c, { r: .02 }); par(s => { o.caixa(w, h, t, 0, 0, s * (l - t) / 2, c, { r: .024 }); o.caixa(t, h, l, s * (w - t) / 2, 0, 0, c, { r: .024 }); }); o.caixa(w - .1, .1, l - .1, 0, -.02, 0, '#cfeeff', { r: 0 });
    par(s => o.caixa(w + .012, .05, .012, 0, -.045, s * (l / 2), F, { r: .004 })); par(s => o.caixa(.012, .05, l + .012, s * w / 2, -.045, 0, F, { r: .004 })); o.esf([.075, .075, .012], 0, -.03, l / 2 + .012, E, { seg: 14, seg2: 8 }); o.esf([.03, .042, .01], 0, -.034, l / 2 + .022, F, { seg: 10, seg2: 7 }); o.cone(.024, .05, 0, .008, l / 2 + .022, F, { seg: 10, s: [1, 1, .4] }); par(s => o.esf([.036, .036, .03], s * .4, .1, .0, d.alca, { seg: 8, seg2: 6 })); gelo_(9, .6, .28, .045);
  } else if (n === 1) {
    const [A, B, C, D] = d.cesta || ['#e9a83c', VERM, '#c77f1f', '#ffd27a']; o.add(vaso([[-.14, .3, .17], [-.13, .32, .19], [.0, .375, .235], [.12, .4, .25]], { n: 24, e: 2.8, b: false }), A); o.add(vaso([[.03, .392, .247], [.1, .404, .256]], { n: 24, e: 2.8, a: false, b: false }), B);
    for (const i of [0, 2]) o.tubo(Array.from({ length: 16 }, (_, j) => { const a = j / 16 * TAU, k = [.345, .36, .372][i]; return [k * sgp(Math.cos(a), .72), -.1 + i * .05, k * .625 * sgp(Math.sin(a), .72)]; }), .011, C, { fecha: 1, seg: 32, rad: 4 });
    o.tubo(Array.from({ length: 16 }, (_, j) => { const a = j / 16 * TAU; return [.4 * sgp(Math.cos(a), .72), .125, .25 * sgp(Math.sin(a), .72)]; }), .027, D, { fecha: 1, seg: 32, rad: 6 }); o.add(vaso([[.02, .37, .225], [.06, .37, .225]], { n: 20, e: 2.8 }), '#fffaf0'); par(s => o.toro(.055, .017, s * .42, .09, 0, C, { ry: PI / 2, seg: 12, rad: 5 }));
  } else if (n === 2) {                                                   // isopor grandão: borda colorida, cantoneira, alça e figurinhas
    const w = .98, h = .36, l = .58, t = .06, c = '#fdfefe', F = d.toldo || d.cor, E = viva(d); o.caixa(w - .03, .06, l - .03, 0, -h / 2 + .02, 0, '#e9f0f5', { r: .025 }); par(s => { o.caixa(w, h, t, 0, 0, s * (l - t) / 2, c, { r: .03 }); o.caixa(t, h, l, s * (w - t) / 2, 0, 0, c, { r: .03 }); }); o.caixa(w - .1, .1, l - .1, 0, .02, 0, '#bfe9ff', { r: 0, k: BRILHO });
    par(s => { o.caixa(w + .035, .06, .075, 0, h / 2 - .01, s * (l / 2 - .02), F, { r: .026, k: BRILHO }); o.caixa(.075, .06, l + .035, s * (w / 2 - .02), h / 2 - .01, 0, F, { r: .026, k: BRILHO }); par(q => o.caixa(.085, .1, .085, s * (w / 2 - .03), -h / 2 + .045, q * (l / 2 - .03), F, { r: 0 })); o.tubo([[s * (w / 2), .06, -.13], [s * (w / 2 + .06), .02, -.07], [s * (w / 2 + .06), .02, .07], [s * (w / 2), .06, .13]], .02, E, { rad: 5, seg: 10, k: BRILHO }); });
    [[-.33, .0, .2, .1], [-.1, -.03, .19, -.12], [.12, .01, .19, .1], [.34, -.02, .2, -.08]].forEach(([x, y, r, a], i) => o.add(new THREE.PlaneGeometry(r, r), c, { x, y, z: l / 2 + .004, rz: a, cel: _figu(i) })); par(s => o.add(new THREE.PlaneGeometry(.2, .2), c, { x: s * (w / 2 + .004), y: -.07, ry: s * PI / 2, cel: _figu(s > 0 ? 0 : 1) })); gelo_(9, .76, .34, .085);
  } else {                                                                // bandeja larga de vendedor
    const w = 1.0, l = .6, F = d.toldo || d.cor, E = viva(d); o.caixa(w, .035, l, 0, -.075, 0, E, { r: .015 }); par(s => { o.caixa(w + .03, .11, .035, 0, -.035, s * l / 2, F, { r: .015, k: BRILHO }); o.caixa(.035, .11, l, s * w / 2, -.035, 0, F, { r: .015, k: BRILHO }); o.caixa(w + .045, .022, .045, 0, .02, s * l / 2, '#fffaf0', { r: .01 }); o.caixa(.045, .022, l + .03, s * w / 2, .02, 0, '#fffaf0', { r: .01 }); o.caixa(.018, .07, l - .03, s * w / 6, -.035, 0, '#fffaf0', { r: 0 }); o.esf([.045, .05, .045], s * (w / 2 - .02), .035, l / 2 - .02, '#ffcf3a', { seg: 8, seg2: 6, k: METAL }); });
    for (let i = 0; i < 9; i++) o.disco(.036, -.44 + i * .11, -.035, l / 2 + .021, i % 2 ? '#fffaf0' : E, { seg: 10 });
  }
  if (d.vis.pix) { const [w, z] = [[.2, .245], [.24, .265], [.0, .305], [.27, .325]][n]; n === 2 ? o.em({ x: .0, y: -.13, z: .305, rx: -.05 }, q => placaPix(q, .34)) : o.em({ x: n === 1 ? -.24 : w, y: n === 3 ? -.06 : -.02, z: d.caixa1 === 'cesta' && n === 1 ? .235 : z, rx: -.06, rz: n === 1 ? .05 : -.05 }, q => placaPix(q, .33)); }
}
function estrelas(o) { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, p = []; for (let j = 0; j < 10; j++) { const r = j % 2 ? .045 : .1; p.push([Math.sin(j * PI / 5) * r, Math.cos(j * PI / 5) * r]); } o.perfil(p, .04, i % 2 ? AMAR : '#ff9a1f', { b: .01, x: Math.cos(a) * .42, z: Math.sin(a) * .42, y: (i % 2) * .06, ry: -a + PI / 2, k: BRILHO }); } }

/* rosto trocado sem refazer a cabeça: só muda o pedaço do atlas */
function geoCabeca(K, desenha, face, h, det) {
  const b = guarda(K + 'normal', () => { let n = 0; const g = obra(o => { desenha(o, GENTE.cel(face + '_normal')); n = o.cara; }, det); g.userData.cara = n; return g; }); if (h === 'normal') return b;
  return guarda(K + h, () => { const g = new THREE.BufferGeometry(), A = GENTE.cel(face + '_normal'), B = GENTE.cel(face + '_' + h), du = Math.round((B[0] - A[0]) * 65535), dv = Math.round((B[1] - A[1]) * 65535), u = b.attributes.uv.array.slice(); for (let i = 0; i < b.userData.cara; i++) if (u[i * 2] || u[i * 2 + 1]) { u[i * 2] += du; u[i * 2 + 1] += dv; } for (const k of ['position', 'normal', 'color']) g.setAttribute(k, b.attributes[k]); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setIndex(b.index); g.boundingSphere = b.boundingSphere; return g; });
}
const MEGA = [null, coneCartolina, megafone, microfone];
/* pessoa(quem, { visual, semente, det }) ou, como antes, pessoa(quem, semente, det) */
function pessoa(quem = 'povo', semente = 0, det) {
  let op = {}; if (semente && typeof semente === 'object') { op = semente; semente = op.semente || 0; det = op.det ?? det; } det = det ?? (ELENCO[quem] ? .62 : .5); semente = +semente || 0;
  const povo = !ELENCO[quem], joga = !povo && !!ELENCO[quem].jogo, mat = mestre('gente'), g = new THREE.Group(), cor = new THREE.Group(), K0 = (povo ? 'povo' + semente : quem) + '_' + det + '_'; g.add(cor);
  let vis = joga ? visualDe(op.visual || PADRAO(quem)) : null, d = povo ? descPovo(semente) : traje(quem, vis), P = joga ? pecasV(d) : pecas(d);
  /* chave da geometria: só o que muda aquela peça */
  const chave = n => { if (!joga) return ''; const v = vis, rr = v.traje ? 't' + v.traje + '_' : v.roupa; return { quadril: rr, tronco: [rr, v.colete, v.caixa, +(v.grito === 3), v.pix, +!!op.busto].join(''), braco: rr, ante: rr, coxa: rr, canela: rr + '' + v.pes, caixa: v.caixa + '' + v.pix, solto: +(v.cabeca >= 2) }[n.replace(/[ED]$/, '')] + '_'; };
  const lista_ = [], mk = (n, f, pai, x = 0, y = 0, z = 0) => { const faz = () => guarda(K0 + n + chave(n), () => obra(o => f()(o), det)), m = malha(faz(), mat); m.position.set(x, y, z); pai.add(m); lista_.push([m, faz]); return m; };
  const J = {}, face = povo ? 'povo' + d.est : quem, rostos = h => geoCabeca(K0 + 'cab' + (joga ? vis.cabeca : '') + '_', (o, c) => P.cabeca(o, c), face, h, det);
  J.tronco = new THREE.Group(); J.tronco.position.y = ALT.peito; cor.add(J.tronco);
  mk('quadril', () => P.quadril, cor, 0, ALT.quadril); mk('tronco', () => o => P.tronco(o, op), J.tronco);
  J.cab = malha(rostos('normal'), mat); J.cab.position.y = ALT.pescoco; J.tronco.add(J.cab);
  if (d.solto) J.rabo = mk('solto', () => o => o.em({ s: ALT.cab }, q => raboSolto(q, d)), J.cab);
  for (const [n, s] of [['E', 1], ['D', -1]]) {
    if (povo) {
      J['b' + n] = mk('braco' + n, () => o => { P.braco(o, s); o.em({ y: -ALT.braco, rx: -.22 }, q => P.ante(q, s)); }, J.tronco, s * ALT.ombroX, ALT.ombroY); J['c' + n] = new THREE.Group();
      J['p' + n] = mk('perna' + n, () => o => { P.coxa(o, s); o.em({ y: -ALT.coxa }, q => P.canela(q, s)); }, cor, s * .125, ALT.quadril); J['j' + n] = new THREE.Group();
    } else {
      J['b' + n] = mk('braco' + n, () => o => P.braco(o, s), J.tronco, s * ALT.ombroX, ALT.ombroY); J['c' + n] = mk('ante' + n, () => o => P.ante(o, s), J['b' + n], 0, -ALT.braco);
      J['p' + n] = mk('coxa' + n, () => o => P.coxa(o, s), cor, s * .125, ALT.quadril); J['j' + n] = mk('canela' + n, () => o => P.canela(o, s), J['p' + n], 0, -ALT.coxa);
    }
  }
  const u = g.userData, gordo = d.gordo || 0; let caixa, dentro, namao, mega, estr, lista = [], humor = 'normal', atual = 'normal', fase = 0, carga = CARGA[1], sobe = 0, acaoAnt = '', ini = 0, naMao = '';
  if (joga) {
    caixa = mk('caixa', () => o => caixinha(o, d), J.tronco); dentro = malha(new THREE.BufferGeometry(), mestre('letras')); dentro.visible = false; caixa.add(dentro);
    namao = malha(new THREE.BufferGeometry(), mestre('letras')); namao.visible = false; namao.position.set(0, -.36, .1); namao.rotation.x = PI; J.cD.add(namao); mega = malha(new THREE.BufferGeometry(), mat); mega.visible = false; J.tronco.add(mega);
  }
  const alt = d.alt || 1; g.scale.setScalar(alt); u.altura = 2.05 * alt; u.quem = quem; u.juntas = J; u.jogavel = joga; u.caixa = caixa; u.mega = mega;
  u.carga = (l = []) => {
    if (!joga) return; lista = l.slice(0, 9); if (dentro.visible) dentro.geometry.dispose(); dentro.visible = lista.length > 0; if (!lista.length) { namao.visible = false; return; }
    const o = new Obra(), n = lista.length, cols = 3, lin = Math.ceil(n / cols), rr = sorteador(n * 31 + 5), e = carga.passo, det_ = n > 6 ? .34 : .36;
    lista.forEach((nome, i) => { const l = Math.floor(i / cols), qt = l === lin - 1 ? n - l * cols : cols, c = i % cols, alto = nome === 'guarda' || nome === 'bandeira' || nome === 'flor'; o.cola(geoItem(nome, det_), { x: (c - (qt - 1) / 2) * (qt === 2 ? e * 1.2 : e), y: (alto ? .24 : .17) + carga.topo + (lin - 1 - l) * .035, z: (l - (lin - 1) / 2) * e * .6, s: alto ? .72 : .7, ry: (rr() - .5) * .7, rz: (rr() - .5) * .24, rx: -.12 }); });
    dentro.geometry = o.fecha(); namao.geometry = geoItem(lista[0]); namao.scale.setScalar(.62);
  };
  const troca = h => { if (h !== atual) { atual = h; J.cab.geometry = rostos(h); } };
  const arruma = () => { carga = CARGA[vis.caixa]; sobe = vis.pes === 3 ? .11 : 0; caixa.position.set(0, carga.y - (vis.caixa === 1 && d.caixa1 === 'cesta' ? .04 : 0), carga.z + gordo * .07); mega.visible = vis.grito > 0; if (vis.grito) mega.geometry = guarda('mega' + vis.grito + '_' + det, () => obra(MEGA[vis.grito], det)); if (J.rabo) J.rabo.position.set(0, .3 + (d.sob === 2 ? -.06 : .92) * ALT.cab, (d.sob === 2 ? -1.03 : -.68) * ALT.cab); u.visual = { ...vis }; };
  if (joga) arruma();
  /* troca de roupa ao vivo: só as peças que mudaram ganham outra geometria (guardada para a próxima vez) */
  u.veste = visual => { if (!joga) return; const cx = vis.caixa; vis = visualDe(visual); d = traje(quem, vis); P = pecasV(d); for (const [m, faz] of lista_) m.geometry = faz(); J.cab.geometry = rostos(atual); arruma(); if (cx !== vis.caixa && lista.length) u.carga(lista); };
  u.rosto = h => { if (h === 'sono') h = 'cansado'; if (!HUMORES.includes(h)) h = 'normal'; humor = povo && !BOCAS[h] ? (h === 'cansado' || h === 'tonto' ? 'susto' : 'feliz') : h; troca(humor); };
  const A = {}; let nasc = true;
  /* poses por código: cada quadro diz o alvo de cada junta e o corpo persegue o alvo */
  u.anima = (t, dt = .016, o = {}) => {
    const vel = o.vel || 0, acao = o.acao || (vel > .05 ? 'corre' : 'parado'), S = Math.sin, C = Math.cos, seg = joga; t += (semente * 1.7) % 6; if (acao !== acaoAnt) { acaoAnt = acao; ini = t; } const ta = Math.max(0, t - ini), roda = joga && vis.pes === 3;
    let y = 0, incl = 0, giro = 0, lado = 0, tx = 0, tz = 0, cx = -.13 + S(t * 1.7) * .03, cy = S(t * .8) * .22, cz = S(t * 1.3) * .05, squash = 0, rbx = 0, rbz = S(t * 1.3) * .08, ligeiro = 16;
    let bEx = S(t * 1.9) * .06, bEz = .16 + S(t * 1.9) * .03, bDx = -bEx, bDz = -bEz, cE = -.35, cD = -.35, pE = 0, pD = 0, jE = 0, jD = 0, abre = .02, zE = 0, zD = 0, cxr = 0, cyb = 0;
    const segura = () => { bEx = -.62; bEz = carga.pega; cE = -1.02; bDx = -.62; bDz = -carga.pega; cD = -1.02; };
    if (acao === 'parado') { squash = S(t * 2.4) * .012; tz = S(t * 1.2) * .025; if (seg) segura(); if (roda) { tx = S(t * 1.1) * .03; pE = S(t * 1.1) * .07; pD = -pE; abre = .06; } if (quem === 'gilmar') { const oi = suave(.0, .5, t % 9) * (1 - suave(2.2, 2.7, t % 9)), e = S(t * 9) * (1 - oi); bEx = -.62; cE = -1.12; bEz = -.12; bDx = mix(-.7 + e * .02, -.35, oi); bDz = mix(.3 + e * .05, -2.45 + S(t * 8) * .2 * oi, oi); cD = mix(-1.28, -.25, oi); cx = mix(.12, -.12, oi); cy = mix(.2, -.1, oi); } }
    else if (acao === 'corre' && roda) {                                  // patinação: impulso largo para o lado e deslize numa perna só
      fase += dt * mix(4.6, 7.6, vel); const f = fase, k = .5 + .5 * vel, s = S(f), a = Math.max(0, s), b = Math.max(0, -s); pE = mix(-.34, .62, a) * k; pD = mix(-.34, .62, b) * k; zE = a * .52 * k; zD = b * .52 * k; jE = (.5 + a * .25) * k; jD = (.5 + b * .25) * k; abre = .05; y = -.045 * k + Math.abs(s) * .03; incl = .3 * k; lado = s * .13 * k; tx = -s * .1 * k; giro = -s * .2 * k; cx = -.38 * k; cz = -lado * .9; cy = -giro * .8; rbx = .62 * k; rbz = C(f + .4) * .55 * k;
      if (seg) { segura(); bDx = -.2 - s * .85 * k; bDz = -.5 - b * .35; cD = -.75; cxr = S(f + .6) * .05 * k; } else { bEx = s * .9; bDx = -s * .9; bEz = .5; bDz = -.5; }
    }
    else if (acao === 'corre') {
      fase += dt * mix(8, 15, vel); const f = fase, k = .45 + .55 * vel; pE = -S(f) * .95 * k; pD = S(f) * .95 * k; jE = Math.max(0, C(f + .5)) * 1.35 * k; jD = Math.max(0, -C(f + .5)) * 1.35 * k; y = Math.abs(C(f)) * .11 * k - .03; incl = .24 * k; giro = S(f) * .13 * k; lado = C(f) * .045; cx = -.30 * k; cz = -lado * 1.4; cy = -giro * .8; squash = (Math.abs(C(f)) - .5) * .05; rbx = (.42 - Math.abs(C(f + .5)) * .5) * k; rbz = S(f - .5) * .62 * k;
      if (seg) { segura(); bDx = S(f) * -.9 * k - .15; cD = -1.25; bDz = -.42; bEx = -.66 + S(f * 2) * .06; cxr = S(f * 2 + .8) * .09 * k; cyb = Math.abs(S(f)) * .025; } else { bEx = S(f) * 1.0 * k; bDx = -S(f) * 1.0 * k; cE = cD = -1.35; bEz = .25; bDz = -.25; }
    }
    else if (acao === 'vende') { const b = Math.abs(S(t * 5.2)); y = b * .07; squash = (b - .5) * .06; if (seg) segura(); bDx = -2.75 + S(t * 10.4) * .16; bDz = -.28 + S(t * 5.2) * .22; cD = -.22; tz = .06 + S(t * 5.2) * .05; cy = -.12; cx = -.24; cz = -.08; giro = -.12; jE = jD = (1 - b) * .16; pE = pD = -(1 - b) * .08; rbx = .3 - b * .4; rbz = C(t * 5.2) * .22; }
    else if (acao === 'grita') { const b = Math.max(0, S(t * 9)); incl = .1 + b * .07; cx = -.2 - b * .1; squash = b * .03; if (seg) segura(); if (joga && vis.grito) { bDx = -1.82; bDz = .3; cD = -.42; cy = 0; cz = 0; cx = -.12 - b * .06; } else { bDx = -2.15; bDz = -.1; cD = -1.75; if (!seg) { bEx = -2.15; bEz = .1; cE = -1.75; } } pE = -.14; pD = .16; }
    else if (acao === 'tonto') { lado = S(t * 3.1) * .22; incl = C(t * 3.1) * .13; cz = S(t * 3.1 + 1) * .3; cx = C(t * 3.1 + 1) * .2; cy = 0; bEx = S(t * 3.1) * .3; bEz = .75; bDx = -bEx; bDz = -.75; cE = cD = -.25; abre = .2; jE = .12 + S(t * 3) * .1; jD = .12 - S(t * 3) * .1; tx = S(t * 3.1) * .05; rbz = -S(t * 3.1 - .6) * .5; }
    else if (acao === 'festa') { const f = t * 7.4, b = Math.abs(S(f)); y = b * .26; squash = (b - .45) * .09; bEx = bDx = -2.8 + S(f * 2) * .12; bEz = .42 + S(f) * .14; bDz = -.42 + S(f) * .14; cE = cD = -.18; jE = jD = b * .8; pE = pD = -b * .45; abre = .1 + b * .08; giro = S(f * .5) * .4; cx = -.3; cz = S(f) * .12; rbx = .55 - b * .8; rbz = C(f) * .45; }
    else if (acao === 'escorrega') {                                      // 0 a .34 s: pés para cima; depois cai sentado, quica e fica vendo estrela
      const a = lim(ta / .34), q = Math.max(0, ta - .34), quica = q > 0 && q < .26 ? S(q / .26 * PI) * .1 : 0, b = S(q * 7) * Math.exp(-q * .5); ligeiro = 26;
      if (a < 1) { y = S(a * PI * .62) * .5 - a * a * .35; incl = -.95 * S(a * PI * .7); pE = -1.75 * a; pD = -1.35 * a; jE = .25; jD = .5; abre = .24; bEx = bDx = -2.3 * a; bEz = .85; bDz = -.85; cE = cD = -.3; cx = .2; squash = .05; cyb = -a * .1; cxr = -.35 * a; rbx = .2 + a * 1.3; }
      else { y = -.55 + quica; incl = -.14 + b * .05; pE = -1.5 + b * .05; pD = -1.38 - b * .05; jE = .1; jD = .28; abre = .3; if (seg) { segura(); bDx = -2.3; bDz = .12; cD = -1.75; } else { bEx = bDx = .5; bEz = .5; bDz = -.5; cE = cD = -.2; } lado = b * .1; tz = b * .08; cz = S(q * 4.2) * .26; cx = -.06 + C(q * 4.2) * .12; cy = 0; squash = q < .16 ? -.13 * S(q / .16 * PI) : 0; cxr = -.12; rbx = .1; rbz = -S(q * 4.2 - .5) * .4; }
    }
    else if (acao === 'usa') {                                            // arma o braço para trás, lança por cima e volta (repete a cada .85 s)
      const q = (ta % .85) / .85, a = suave(0, .28, q), b = suave(.28, .46, q), r = suave(.68, 1, q); if (seg) segura(); const m = (x, y1, z) => mix(mix(mix(x, y1, a), z, b), x, r); ligeiro = 24;
      bDx = m(-.62, -2.7, -1.62); bDz = m(-carga.pega, -.95, .12); cD = m(-1.02, -1.15, -.05); giro = m(0, -.55, .5); incl = m(0, -.17, .26); cy = -giro * .75; rbz = -giro * .8; rbx = m(0, .1, .4); cx = m(-.13, -.24, -.2); pE = m(0, -.42, -.3); jE = m(0, .5, .2); pD = m(0, .14, .34); jD = m(0, .06, .14); y = m(0, .03, -.03); squash = m(0, .04, -.03); cz = 0;
    }
    const novo = nasc, k = novo || dt > .25 ? 1 : 1 - Math.exp(-dt * ligeiro), pr = (n, v) => A[n] = novo ? v : mix(A[n], v, k), vivo = acao === 'corre' || acao === 'festa' || acao === 'vende'; nasc = false;
    cor.position.set(pr('tx', tx), (vivo ? (A.y = y) : pr('y', y)) + sobe, 0); cor.rotation.set(pr('incl', incl), pr('giro', giro), pr('lado', lado)); const q = 1 + pr('sq', squash); cor.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
    J.tronco.rotation.set(0, 0, pr('tz', tz)); J.cab.rotation.set(pr('cx', cx), pr('cy', cy), pr('cz', cz));
    J.bE.rotation.set(pr('bEx', bEx), 0, pr('bEz', bEz)); J.bD.rotation.set(pr('bDx', bDx), 0, pr('bDz', bDz)); J.cE.rotation.x = pr('cE', cE); J.cD.rotation.x = pr('cD', cD);
    J.pE.rotation.set(pr('pE', pE), 0, pr('ab', abre) + pr('zE', zE)); J.pD.rotation.set(pr('pD', pD), 0, -A.ab - pr('zD', zD)); J.jE.rotation.x = pr('jE', jE); J.jD.rotation.x = pr('jD', jD);
    if (J.rabo) J.rabo.rotation.set(pr('rbx', rbx), 0, pr('rbz', rbz));
    if (caixa) { caixa.rotation.x = pr('cxr', cxr) - (acao === 'escorrega' ? 0 : A.incl * .55); caixa.position.y = carga.y - (vis.caixa === 1 && d.caixa1 === 'cesta' ? .04 : 0) + cyb; const q_ = (ta % .85) / .85, x = acao === 'usa' && o.coisa && LOJA[o.coisa] && (o.coisa === 'buzina' || q_ < .42) ? o.coisa : ''; if (x !== naMao) { naMao = x; namao.geometry = x ? guarda('mao_' + x, () => obra(k => LOJA[x](k), .5)) : lista.length ? geoItem(lista[0]) : namao.geometry; namao.material = x ? mat : mestre('letras'); namao.scale.setScalar(x ? .72 : .62); } namao.visible = !!x || acao === 'vende' && lista.length > 0; }
    if (mega && vis.grito) { const m = acao === 'grita', f = vis.grito === 3; if (m && mega.parent !== J.cab) { J.cab.add(mega); mega.position.set(-.03, .14, .52); mega.rotation.set(-.06, -.05, 0); mega.scale.setScalar(f ? 1.45 : 1.2); if (f) { mega.position.set(-.05, .1, .46); mega.rotation.set(-.9, PI, 0); } } else if (!m && mega.parent !== J.tronco || mega.userData.g !== vis.grito) { if (!m) { J.tronco.add(mega); mega.position.set(-.31 - gordo * .08, f ? -.02 : 0, .02); mega.rotation.set(f ? -1.3 : 1.15, -.3, 0); mega.scale.setScalar(f ? 1.15 : 1.1); } } mega.userData.g = vis.grito; }
    const zonzo = !o.efeito && (acao === 'tonto' || acao === 'escorrega' && ta > .4); if (zonzo) { if (!estr) { estr = malha(guarda('estrelas', () => obra(estrelas, .5)), mat, false); g.add(estr); } estr.visible = true; estr.position.set(0, (acao === 'tonto' ? 2.18 : 1.68) + S(t * 4) * .03 + (joga && vis.cabeca === 3 ? .28 : joga && vis.cabeca === 2 ? .06 : 0), 0); estr.rotation.set(.12, t * 3.4, 0); } else if (estr) estr.visible = false;
    const pis = (t * .27 + semente * .37 + .4 + quem.length * .07) % 1 < .035; let h = humor;
    if (!povo) { if (acao === 'tonto') h = 'tonto'; else if (acao === 'escorrega') h = ta < .45 ? 'susto' : 'tonto'; else if (acao === 'usa') h = humor === 'normal' ? 'feliz' : humor; else if (acao === 'grita' && humor !== 'bravo') h = S(t * 9) > -.2 ? 'grita' : 'normal'; else if (acao === 'vende' && humor === 'normal') h = S(t * 6) > 0 ? 'grita' : 'feliz'; else if (acao === 'festa') h = 'feliz'; else if (humor === 'normal' && pis) h = 'pisca'; }
    else if (acao === 'festa' || acao === 'vende') h = 'feliz'; else if (acao === 'tonto' || acao === 'escorrega') h = 'susto';
    troca(o.efeito || h);
  };
  u.carga([]); u.anima(0, 1, {}); return g;
}
/* ------------------------------------------------------------ mercadoria */
/* os quatro produtos dos mundos novos entram na lista de dias.js; aqui basta estarem em DESENHO */
const NOVOS = ['morango', 'paoqueijo', 'amendoim', 'docedeleite'];
const ITENS = ['agua', 'bala', 'pano', 'picole', 'oculos', 'guarda', 'carreg', 'bandeira', 'flor'];
const _deg = (a, b, y0, y1) => { const A = new THREE.Color(a), B = new THREE.Color(b); return (x, y) => A.clone().lerp(B, suave(y0, y1, y)); };
function balinha(o, x, y, z, r, cor, rz = 0, ry = 0) { o.em({ x, y, z, rz, ry }, q => { q.esf([r * 1.15, r, r], 0, 0, 0, cor, { k: BRILHO, seg: 14, seg2: 10 }); par(s => { q.cone(r * .95, r * 1.25, s * r * 1.55, 0, 0, clareia(cor, .3), { rz: s * PI / 2, s: [1, 1, .55], k: BRILHO, seg: 8 }); }); q.toro(r * .8, r * .13, 0, 0, 0, '#fffaf0', { ry: PI / 2, rz: 0, s: [1, 1, 1], k: BRILHO, seg: 14, rad: 5 }); }); }
const DESENHO = {
  agua(o) {
    o.add(vaso([[-.275, .07], [-.27, .105], [-.24, .122], [-.13, .122], [-.115, .113], [-.1, .122], [.03, .122], [.045, .113], [.06, .122], [.1, .12], [.165, .062], [.185, .046], [.205, .044]], { n: o.sg(24, 9), sub: o.det > .7 ? 2 : 1 }), _deg('#1f8fe8', '#a9e2ff', -.27, .16), { k: BRILHO });
    o.add(new THREE.CylinderGeometry(.1232, .1232, .135, o.sg(24, 9), 1, true), '#fffdf4', { y: -.035, k: BRILHO }); for (const q of [1, -1]) o.cil(.1236, .1236, .012, 0, -.035 + q * .061, 0, VERM, { aberto: 1, seg: 24, k: BRILHO });
    o.add(new THREE.CylinderGeometry(.1246, .1246, .135, 8, 1, true, -.85, 1.7), '#fff', { y: -.035, cel: LETRAS.cel('gota'), k: BRILHO });
    o.cil(.055, .057, .06, 0, .235, 0, '#0b4fd0', { k: BRILHO, seg: 18 }); o.toro(.056, .009, 0, .212, 0, '#0a3fae', { rx: PI / 2, seg: 18, rad: 5 }); if (o.det > .7) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; o.caixa(.008, .045, .008, Math.cos(a) * .057, .238, Math.sin(a) * .057, '#3f86ff', { r: 0, ry: -a }); }
    o.esf([.012, .035, .008], -.07, .085, .09, '#ffffff', { k: BRILHO, seg: 8, seg2: 6, rz: -.25 }); o.esf([.012, .04, .008], -.075, -.17, .096, '#e6f7ff', { k: BRILHO, seg: 8, seg2: 6 });
  },
  bala(o) {
    o.add(vaso([[-.25, .13, .05], [-.235, .165, .075], [-.1, .185, .105], [.06, .175, .095], [.15, .15, .05], [.18, .155, .02]], { n: o.sg(24, 12), e: 2.6, sub: o.det > .7 ? 2 : 1 }), '#ff4f86', { k: BRILHO });
    for (let i = 0; i < 9; i++) o.caixa(.034, .05, .02, -.144 + i * .036, .195, 0, i % 2 ? '#ff4f86' : '#ff86ab', { r: 0, rz: PI / 4, s: [.75, .75, 1] });
    o.add(remendo((s, t) => { const x = (s - .5) * .31, y = -.19 + t * .235, r = mix(.1, .102, t); return V(x, y, r * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / .184, 2.6)), 1 / 2.6)); }, 8, 3, .008), '#fff', { cel: LETRAS.cel('balas'), k: BRILHO });
    balinha(o, -.12, -.21, .13, .055, '#12b5b0', .3, .2); balinha(o, .13, -.215, .12, .055, '#ffb300', -.25, -.3); balinha(o, .02, -.235, .175, .048, '#5fc23a', .1); balinha(o, .1, .2, .03, .05, '#8a5bd0', .6);
  },
  pano(o) {
    const onda = (s, t) => { const x = (s - .5) * .46, y = -.27 + t * .52; return V(x + Math.sin(t * 5) * .006, y, .035 + Math.sin(s * 9 + t * 2) * .012 * (1 - t * .6)); };
    const nx = o.det > .7 ? 16 : 6, ny = o.det > .7 ? 12 : 4; o.add(remendo(onda, nx, ny, 0), '#fffaf0', { cel: LETRAS.cel('galo') }); o.add(remendo((s, t) => { const p = onda(1 - s, t); p.z -= .05; return p; }, nx >> 1, ny >> 1, 0), '#f1e6cf');
    par(q => o.add(remendo((s, t) => { const p = onda(q > 0 ? 1 : 0, t); p.z -= (q > 0 ? s : 1 - s) * .05; return p; }, 1, ny, 0), '#fff3dc')); o.caixa(.485, .06, .1, 0, .25, .012, '#fffaf0', { r: .03 }); o.caixa(.488, .018, .104, 0, .235, .012, VERM, { r: .008, seg: 1 });
    if (o.det > .7) for (let i = 0; i < 13; i++) o.osso([-.21 + i * .035, -.265, .015], [-.21 + i * .035, -.292, .017], .008, i % 2 ? '#fffaf0' : VERM, { seg: 5, cap: 2 });
  },
  picole(o) {
    const f = new THREE.Shape(); f.moveTo(-.125, -.12); f.lineTo(-.125, .13); f.bezierCurveTo(-.125, .3, .06, .3, .075, .23); f.quadraticCurveTo(.045, .19, .085, .165); f.quadraticCurveTo(.085, .125, .125, .12); f.lineTo(.125, -.12); f.quadraticCurveTo(.125, -.145, .1, -.145); f.lineTo(-.1, -.145); f.quadraticCurveTo(-.125, -.145, -.125, -.12);
    const a = new THREE.Color('#ff3f6e'), b = new THREE.Color('#ffb02e'), c = new THREE.Color('#ffe25a'); o.add(chapa(f, .12, .034, o.det > .7 ? 8 : 3), (x, y) => y > .045 ? c : y > -.05 ? b : a, { k: BRILHO });
    par(s => { for (const x of [-.05, .045]) o.osso([x, -.09, s * .058], [x, x < 0 ? .19 : .1, s * .058], .014, '#fff0b0', { seg: 6, k: BRILHO }); }); o.caixa(.055, .19, .026, 0, -.2, 0, '#f0c98a', { r: .013 }); o.esf([.02, .034, .02], -.085, -.158, .03, '#ff3f6e', { k: BRILHO, seg: 8, seg2: 6 });
    o.esf([.02, .02, .01], .06, .2, .03, '#fff6c8', { seg: 8, seg2: 6 });
  },
  oculos(o) {
    const fino = o.det > .7, cv = fino ? 8 : 2, L = '#ff7a1a';
    par(s => {
      o.em({ x: s * .15, ry: s * .12, rz: -s * .06 }, q => {
        const lente = arred([[-.125, .085], [.125, .1], [.105, -.075], [.02, -.115], [-.09, -.09]].map(([x, y]) => [x * s, y]), .06), aro = arred([[-.155, .12], [.165, .138], [.138, -.098], [.03, -.15], [-.12, -.122]].map(([x, y]) => [x * s, y]), .075); aro.holes.push(arred([[-.12, .08], [.12, .095], [.1, -.07], [.02, -.11], [-.085, -.085]].map(([x, y]) => [x * s, y]), .055, THREE.Path));
        q.add(chapa(aro, .055, fino ? .014 : 0, cv), L, { k: BRILHO }); q.add(fino ? chapa(lente, .02, .004, cv) : new THREE.ShapeGeometry(lente, cv), _deg('#3a2a8a', '#12142e', -.1, .08), { k: BRILHO, z: fino ? 0 : .01 });
        q.vara([-.06, -.03, .018], [.0, .055, .018], .012, '#b9c6ff', { lados: 4, k: BRILHO }); q.vara([-.01, -.045, .018], [.03, .015, .018], .007, '#b9c6ff', { lados: 3, k: BRILHO });
      }); o.tubo([[s * .3, .085, .0], [s * .325, .08, -.12], [s * .315, .04, -.28], [s * .3, -.03, -.34]], .02, L, { k: BRILHO, rad: 6, seg: 14 }); if (fino) o.esf([.016, .016, .01], s * .285, .105, .035, '#fff3c4', { k: METAL, seg: 8, seg2: 6 });
    }); o.tubo([[-.05, .035, .01], [0, .065, .02], [.05, .035, .01]], .02, L, { k: BRILHO, rad: 6, seg: 8 });
  },
  guarda(o) {
    const cs = ['#e4002b', '#ffd400', '#0b8fe0', '#0a9f55', '#ff7a1a', '#8a4fd0', '#ff5c93', '#12b5b0'], R = .29, H = .19, fino = o.det > .5;
    for (let i = 0; i < 8; i++) { const f = (s, t) => { const a = (i + s) / 8 * TAU, m = Math.sin(s * PI), r = R * Math.sin(t * PI * .5) * (1 - .075 * m * t), y = .055 + H * Math.cos(t * PI * .5) + .028 * m * t * t; return V(Math.sin(a) * r, y, Math.cos(a) * r); }; o.add(remendo((s, t) => f(s, 1 - t), fino ? 5 : 2, fino ? 7 : 4, 0), cs[i], { k: BRILHO }); o.add(remendo((s, t) => f(1 - s, 1 - t), fino ? 3 : 2, fino ? 4 : 2, .004), escurece(cs[i], .7)); if (!fino) continue; o.tubo([0, .35, .7, 1].map(t => f(0, t)), .0065, '#fffaf0', { rad: 4, seg: 8 }); o.esf(.013, ...f(0, 1.02).toArray(), '#fffaf0', { seg: 6, seg2: 5 }); }
    o.cil(.011, .011, .47, 0, .02, 0, CROMO, { k: METAL, seg: 8 }); o.cone(.016, .05, 0, .27, 0, '#ffd400', { seg: 8 }); o.tubo([[0, -.17, 0], [0, -.235, 0], [.025, -.275, 0], [.065, -.27, 0], [.08, -.23, 0]], .02, '#b5541c', { rad: 7, seg: 14, k: BRILHO });
  },
  carreg(o) {
    o.caixa(.23, .25, .13, -.09, .12, 0, '#fffdf8', { r: .045, seg: 3, k: BRILHO }); par(s => o.caixa(.022, .07, .045, -.09 + s * .05, .27, 0, CROMO, { r: .008, k: METAL, seg: 1 })); o.perfil([[.02, .085], [-.052, -.012], [-.008, -.012], [-.024, -.085], [.052, .018], [.006, .018]], .014, '#0fb35c', { x: -.09, y: .125, z: .068, b: .003 }); o.caixa(.06, .012, .02, -.09, -.004, 0, '#39415a', { r: .004, seg: 1 });
    o.tubo([[-.09, .0, 0], [-.09, -.07, .0], [-.17, -.13, .03], [-.12, -.22, .05], [.02, -.21, .03], [.05, -.12, -.01], [-.02, -.08, .01], [-.05, -.15, .05], [.04, -.245, .05], [.16, -.2, .02], [.185, -.05, 0], [.185, .02, 0]], .0165, '#ff4f86', { rad: 7, seg: 70 }); o.caixa(.075, .11, .042, .185, .07, 0, '#fffdf8', { r: .018, k: BRILHO }); o.caixa(.046, .055, .02, .185, .145, 0, CROMO, { r: .006, k: METAL, seg: 1 }); o.caixa(.04, .02, .046, .185, .06, 0, '#ff4f86', { r: .006, seg: 1 });
  },
  bandeira(o) {
    const f = (s, t) => { const x = -.17 + s * .43; return V(x, -.02 + t * .27 + Math.sin(s * 5.2) * .022 * s, Math.sin(s * 6.4 + .4) * .038 * s); }, cel = LETRAS.cel('bandeira'); o.add(remendo(f, 10, 3, .003), '#fff', { cel }); o.add(remendo((s, t) => f(1 - s, t), 10, 3, .003), '#fff', { cel });
    o.cil(.014, .016, .56, -.178, 0, 0, '#f6e3b8', { seg: 10 }); o.esf(.026, -.178, .285, 0, '#ffd400', { k: BRILHO, seg: 12, seg2: 8 });
  },
  flor(o) {
    o.add(vaso([[-.275, .02], [-.27, .03], [-.05, .125], [.05, .165]], { n: 20, b: false }), _deg('#ffb3cb', '#fff3f6', -.25, .06), {}); o.em({}, q => { if (o.det > .5) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; q.esf([.055, .05, .012], Math.sin(a) * .162, .055, Math.cos(a) * .162, i % 2 ? '#fff3f6' : '#ffd3e0', { ry: a, rx: .35, seg: 9, seg2: 6 }); } });
    o.add(vaso([[-.145, .082], [-.115, .096]], { n: 18 }), VERM, { k: BRILHO }); par(s => { o.esf([.055, .034, .018], s * .05, -.125, .095, VERM, { rz: s * .45, k: BRILHO, seg: 10, seg2: 7 }); o.osso([s * .015, -.135, .1], [s * .045, -.215, .105], .011, VERM, { seg: 5 }); });
    par(s => o.esf([.1, .02, .05], s * .115, .075, .05, '#0f9a4a', { rz: s * .5, ry: -s * .5, seg: 10, seg2: 6 })); o.esf([.05, .02, .1], 0, .075, .13, '#13ad55', { rx: -.3, seg: 10, seg2: 6 });
    const c1 = '#e4002b', c2 = '#ff3355', c0 = '#b80022'; o.esf([.105, .1, .105], 0, .15, 0, c0, { k: BRILHO });
    for (const [n, r, y, e, cor, incl] of [[5, .098, .135, .088, c1, .55], [5, .072, .18, .072, c2, .28], [4, .044, .212, .054, c1, .12]].slice(0, o.det > .5 ? 3 : 2)) for (let i = 0; i < n; i++) { const a = i / n * TAU + y * 9; o.esf([e, e * .92, e * .3], Math.sin(a) * r, y, Math.cos(a) * r, cor, { ry: a, rx: incl, ordem: 'YXZ', k: BRILHO, seg: 12, seg2: 8 }); }
    o.tubo(Array.from({ length: 12 }, (_, i) => { const a = i * .85, r = .006 + i * .0032; return [Math.cos(a) * r, .262 - i * .0025, Math.sin(a) * r]; }), .009, '#ff7a90', { rad: 5, seg: 26 - (o.det < .5 ? 10 : 0) });
  },
};
/* morango maduro de ponta para baixo ou deitado, com folhinha e sementes */
function morangao(o, x, y, z, r, op = {}) {
  o.em({ x, y, z, ...op }, q => {
    if (o.det < .5) { q.add(vaso([[-r * 1.2, r * .2], [-r * .3, r * .94], [r * .35, r], [r * .8, r * .4]], { n: 8, sub: 1 }), '#f0152c', { k: BRILHO }); return q.add(new THREE.ConeGeometry(r * .8, r * .4, 5, 1, true), '#17a047', { y: r * .8 }); }
    q.add(vaso([[-r * 1.25, r * .12], [-r * .95, r * .52], [-r * .2, r * .96], [r * .35, r], [r * .72, r * .62], [r * .8, r * .2]], { n: o.sg(16, 7), sub: o.det > .7 ? 2 : 1 }), _deg('#e00022', '#ff3a3a', -r, r * .6), { k: BRILHO });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; q.esf([r * .2, r * .07, r * .5], Math.sin(a) * r * .42, r * .82, Math.cos(a) * r * .42, i % 2 ? '#1fae4e' : '#0c8a3c', { ry: a, rx: .25, seg: 8, seg2: 5 }); } q.vara([0, r * .8, 0], [r * .1, r * 1.25, 0], r * .08, '#0c8a3c', { lados: 4 });
    if (o.det > .5) for (let i = 0; i < 11; i++) { const h = .35 - (i / 11) * 1.15, a = i * 2.4, R = h > -.2 ? .97 : .97 + (h + .2) * .62; q.esf([r * .06, r * .1, r * .03], Math.sin(a) * r * R, r * h, Math.cos(a) * r * R, '#ffe27a', { ry: a, seg: 6, seg2: 4 }); }
  });
}
/* amendoim na casca: dois bojos com cintura */
function amendoinzao(o, x, y, z, r, rz, cor, ry = 0) { if (o.det < .5) return o.em({ x, y, z, rz, ry }, q => q.add(vaso([[-r * 1.8, r * .5], [-r * .8, r * 1.02], [0, r * .72], [r * .8, r * .92], [r * 1.65, r * .4]], { n: 8, sub: 1 }), cor)); o.em({ x, y, z, rz, ry }, q => { r *= 1.12; q.add(vaso([[-r * 1.6, r * .25], [-r * 1.35, r * .8], [-r * .72, r * 1.05], [0, r * .86], [r * .62, r * .97], [r * 1.12, r * .74], [r * 1.36, r * .22]], { n: 14, sub: 2 }), cor); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; q.tubo([[-1.2, .84], [-.72, 1.05], [0, .87], [.62, .97], [1.05, .72]].map(([h, w]) => [Math.sin(a) * r * w, h * r, Math.cos(a) * r * w]), r * .07, escurece(cor, .78), { rad: 3, seg: 7 }); } }); }
Object.assign(DESENHO, {
  /* caixinha verde transbordando */
  morango(o) {
    const w = .42, d = .27, f = o.det > .5; o.add(vaso([[-.26, .165, .1], [-.25, .175, .11], [-.06, .21, .135]], { n: o.sg(24, 12), e: 5, sub: 1, b: false }), _deg('#0b7f3a', '#25b45c', -.26, -.06), { k: BRILHO }); o.add(vaso([[-.085, .222, .147], [-.045, .226, .15]], { n: o.sg(24, 12), e: 5, sub: 1 }), '#8fe3a4', { k: BRILHO });
    for (const s of [-1, 0, 1]) o.caixa(.05, .11, .012, s * .115, -.16, .121, '#8fe3a4', { r: 0, rx: .13 });
    for (const [x, y, z, r, rz, rx] of [[-.13, .03, .045, .098, .5, .5], [.125, .03, .05, .1, -.55, .4], [0, .005, .085, .095, 2.6, -.2], [.0, .125, -.01, .115, .16, .25], [-.12, .05, -.075, .085, .9, -.4], [.13, .05, -.07, .085, -.9, -.4]].slice(0, f ? 6 : 4)) morangao(o, x, y, z, r, { rz, rx });
  },
  /* saquinho de papel pardo com pães redondos */
  paoqueijo(o) {
    const f = o.det > .5, P = '#d79a55', E = '#b9773a'; o.add(vaso([[-.27, .15, .095], [-.26, .16, .105], [-.05, .165, .11], [.06, .175, .115]], { n: o.sg(24, 10), e: 4.5, sub: 1, b: false }), _deg('#c2823f', '#e6b06c', -.27, .06)); o.add(vaso([[.056, .168, .108], [.02, .15, .09]], { n: o.sg(24, 10), e: 4.5, sub: 1, a: false }), '#8a5426');
    { const n = f ? 9 : 5; for (let i = 0; i < n; i++) for (const q of [1, -1]) { const x = -.165 + (i + .5) * .33 / n; o.add(new THREE.CircleGeometry(.165 / n * 1.04, 3, PI / 6), i % 2 ? P : '#eab873', { x, y: .075, z: q * .112, ry: q > 0 ? 0 : PI }); } }
    o.add(new THREE.PlaneGeometry(.25, .175), '#fff3d0', { y: -.115, z: .1125, cel: LETRAS.cel('rotPao') });
    for (const [x, y, z, r] of [[-.085, .11, .03, .088], [.085, .115, .025, .09], [0, .2, .0, .098], [0, .1, -.05, .08]].slice(0, f ? 4 : 3)) { o.esf([r, r * .84, r], x, y, z, _deg('#e79a2c', '#ffd873', -.5, .7), { seg: 16, seg2: 11 }); if (f) for (const [a, b] of [[.2, .3], [2.2, .2], [4, .35]]) o.esf([r * .2, r * .1, r * .16], x + Math.sin(a) * r * b * 1.6, y + r * .74, z + Math.cos(a) * r * b * 1.6 + r * .25, '#c9741c', { rx: .4, seg: 7, seg2: 5 }); }
  },
  /* cone de papel roxo listrado cheio de amendoim torrado */
  amendoim(o) {
    const f = o.det > .5, n = o.sg(20, 10); o.add(new THREE.CylinderGeometry(.165, .014, .4, n, f ? 8 : 5, true), (x, y, z) => '#7a3bd4', { y: -.09 });
    for (const [t, w] of [[.2, .1], [.52, .1], [.84, .1]]) { const y0 = -.29 + .4 * t, r = v => mix(.014, .165, (v + .29) / .4) + .004; o.add(new THREE.CylinderGeometry(r(y0 + .4 * w), r(y0), .4 * w, n, 1, true), '#fff0c8', { y: y0 + .2 * w }); }
    o.add(new THREE.CylinderGeometry(.15, .1, .05, n, 1, false), '#5a2a10', { y: .07 }); f ? o.toro(.166, .012, 0, .11, 0, '#fff0c8', { rx: PI / 2, seg: 20, rad: 5 }) : o.add(new THREE.CylinderGeometry(.174, .169, .03, n, 1, true), '#fff0c8', { y: .1 });
    const c = ['#e0a04e', '#eab363', '#cf8a38']; [[-.08, .15, .06, .5], [.075, .155, .065, -.6], [0, .235, .01, .15], [-.085, .16, -.06, 1.1], [.09, .15, -.055, -1.2], [0, .14, .11, 1.5]].slice(0, f ? 6 : 4).forEach(([x, y, z, a], i) => amendoinzao(o, x, y, z, .052, a, c[i % 3], i * .8));
  },
  /* potinho de doce com pano xadrez na tampa e colher de pau */
  docedeleite(o) {
    const f = o.det > .5, n = o.sg(26, 10); o.add(vaso([[-.25, .13], [-.24, .165], [-.2, .185], [.0, .185], [.045, .165], [.06, .145]], { n, sub: f ? 2 : 1 }), _deg('#8a3d0e', '#cf7a2a', -.25, .03), { k: BRILHO }); o.add(remendo((u, t) => { const a = (u - .5) * 1.3, y = -.185 + t * .165; return V(Math.sin(a) * .187, y, Math.cos(a) * .187); }, f ? 8 : 3, 1, .006), '#fff6df', { cel: LETRAS.cel('rotDoce') });
    o.cil(.155, .155, .07, 0, .09, 0, '#fff6df', { seg: 24 }); { const S = (u, t) => { const a = u * TAU, r = [.0, .1, .165, .235][Math.round(t * 3)], y = [.155, .15, .12, .045 + Math.abs(Math.sin(a * 4)) * .03][Math.round(t * 3)]; return V(Math.sin(a) * r, y, Math.cos(a) * r); }; const m = f ? 32 : 14; o.add(remendo((u, t) => S(u, 1 - t), m, 3, 0), '#12a79f', {}); o.add(remendo((u, t) => S(u, t * .34 + .66), m, 1, 0), '#0a726c'); if (f) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; o.vara([Math.sin(a) * .05, .157, Math.cos(a) * .05], [Math.sin(a) * .165, .127, Math.cos(a) * .165], .009, '#fffaf0', { lados: 3 }); } }
    o.toro(.162, .014, 0, .085, 0, '#ffd400', { rx: PI / 2, seg: 22, rad: 5 });
    o.em({ x: .16, y: .02, z: .1, rz: -.42, rx: -.1 }, q => { q.vara([0, -.18, .03], [0, .22, .0], .017, '#e2b06a', { lados: 6 }); q.esf([.045, .062, .02], 0, .25, 0, '#e2b06a', { seg: 12, seg2: 8 }); q.esf([.035, .045, .018], 0, .255, .012, '#b4621c', { seg: 10, seg2: 6, k: BRILHO }); });
  },
});
const geoItem = (n, det = .8) => guarda('item_' + n + det, () => { if (!DESENHO[n]) console.error('item desconhecido: ' + n); return obra(DESENHO[n] || DESENHO.agua, det); });
function item(nome) { const g = new THREE.Group(); g.add(malha(geoItem(nome), mestre('letras'))); g.userData.nome = nome; return g; }

/* o produto sozinho, para rolar no chão ou voar: maior lado com 45 cm e origem no centro.
   userData.raio = distância do centro ao chão quando está em pé */
function produto(nome) {
  if (!DESENHO[nome]) nome = 'agua'; const G = geoItem(nome, ['morango', 'amendoim'].includes(nome) ? .48 : .6), b = G.boundingBox || (G.computeBoundingBox(), G.boundingBox), t = b.getSize(V()), c = b.getCenter(V()), s = .45 / Math.max(t.x, t.y, t.z), g = new THREE.Group(), m = malha(G, mestre('letras'));
  m.scale.setScalar(s); m.position.copy(c).multiplyScalar(-s); g.add(m); Object.assign(g.userData, { nome, altura: t.y * s, raio: t.y * s / 2 }); return g;
}

/* ---------------------------------------------------------- gente que passa: feirante, freguês e torcida
   Uma malha só por pessoa, com seis ossos (corpo, braços, pernas, cabeça) e geometria dividida entre 14 tipos. */
const OSSOS = [[0, .72, 0], [-.255, 1.19, 0], [.255, 1.19, 0], [-.105, .70, 0], [.105, .70, 0], [0, 1.27, 0]], VERDE2 = '#12a24f', AMAR2 = '#ffd21a';
function geoPedestre(tipo, i) { // bloco = folião: gente da feira sem sacola nem carrinho, de mão livre
  const t = TURMA[(i * 5 + (tipo === 'torcida' ? 2 : 3)) % TURMA.length], r = sorteador(i * 311 + (tipo === 'torcida' ? 77 : 5)), jogo = tipo === 'torcida', marca = [], o = new Obra(FOSCO, .34), a = DET; DET = .34;
  const p = (osso, f) => { const n = o.n; f(o); marca.push([n, o.n, osso]); }, C1 = jogo ? (i % 3 === 1 ? VERDE2 : AMAR2) : t.camisa, C2 = jogo ? (i % 3 === 1 ? AMAR2 : VERDE2) : escurece(t.camisa, .8), calca = jogo ? ['#fffaf0', '#1c5fc4', '#2b4a86'][i % 3] : ['#2f5f9e', '#fff0cf', '#3b3f9c', '#c2562e', '#4a6a9a'][r() * 5 | 0], curta = r() < .5, kit = tipo === 'bloco' ? -1 : i % (jogo ? 4 : 3), pele_ = t.pele;
  p(0, q => {
    q.add(vaso([[.62, .185, .135], [.68, .215, .165], [.78, .205, .155]], { n: 8, e: 2.5, sub: 1 }), calca); q.add(vaso([[.735, .222, .17], [.96, .212, .158], [1.16, .226, .148], [1.25, .16, .12], [1.29, .08, .075]], { n: 9, e: 2.4, sub: 1, a: false }), C1);
    if (jogo) { q.add(vaso([[.735, .226, .174], [.80, .223, .171]], { n: 9, e: 2.4, sub: 1, a: false, b: false }), C2); q.add(remendo((u, v) => { const x = (.5 - u) * .2; return V(x, .92 + v * .19, -.166); }, 1, 1, 0), C2); q.toro(.1, .03, 0, 1.28, .0, C2, { rx: PI / 2, seg: 14, rad: 4 }); }
    else if (i % 2) { q.add(vaso([[.735, .225, .173], [.98, .216, .163]], { n: 9, e: 2.4, sub: 1, a: false, b: false }), i % 4 === 1 ? '#fffaf0' : '#e4002b'); }
    if (!jogo && kit === 1) q.em({ x: -.2, z: -.5 }, w => {                 // carrinho de feira, puxado atrás
      const K = ['#e4002b', '#0b8fc0', '#7a3bd4'][(i / 3 | 0) % 3]; w.em({ rx: .3, y: .1 }, k => { k.caixa(.36, .56, .26, 0, .36, 0, K, { r: 0 }); k.caixa(.37, .08, .27, 0, .42, 0, '#fffaf0', { r: 0 }); k.caixa(.37, .08, .27, 0, .22, 0, '#ffd400', { r: 0 }); par(s => k.vara([s * .13, .06, -.14], [s * .13, .98, -.1], .014, '#5b6684', { lados: 3 })); k.vara([-.14, .98, -.1], [.14, .98, -.1], .02, '#2b3046', { lados: 4 }); for (const [x, z, c] of [[-.1, .03, '#35b04a'], [.08, -.03, '#7fce3a'], [0, .06, '#ff7a1a']]) k.add(new THREE.OctahedronGeometry(.11, 0), c, { x, y: .68, z }); });
      par(s => w.cil(.11, .11, .04, s * .2, .11, -.04, '#2b3046', { eixo: 'x', seg: 20 }));
    });
  });
  p(5, q => {
    q.em({ y: 1.55, s: .262 }, w => {
      cranio(w, pele_, GENTE.cel(`povo${t.est}_${jogo ? 'feliz' : 'normal'}`)); w.add(new THREE.OctahedronGeometry(.14, 0), escurece(pele_, .9), { y: -.15, z: .97 }); const cc = t.corCab || '#2b1a14', liso = new THREE.SphereGeometry(1.07, 10, 4, 0, TAU, 0, 1.62);
      if (t.cab !== 'careca') w.add(liso, cc, { rx: -.6 }); if (['longo', 'chanel', 'rabo', 'trancas'].includes(t.cab)) w.add(new THREE.SphereGeometry(1, 7, 4), cc, { y: -.4, z: -.5, s: [.98, .95, .52] }); if (['black', 'cachos'].includes(t.cab) && (jogo || i % 4 !== 2)) w.add(new THREE.IcosahedronGeometry(1.2, 1), cc, { y: .4, z: -.28 }); if (t.cab === 'coque') w.add(new THREE.OctahedronGeometry(.42, 1), cc, { y: 1.12, z: -.36 });
      if (jogo) { if (kit === 2) { w.add(new THREE.CylinderGeometry(1.12, 1.0, .78, 10, 1, true), VERDE2, { y: .98 }); w.add(new THREE.CircleGeometry(1.12, 10), AMAR2, { y: 1.37, rx: -PI / 2 }); w.add(new THREE.CylinderGeometry(1.5, 1.6, .1, 12), AMAR2, { y: .56 }); w.add(new THREE.CylinderGeometry(1.06, 1.05, .2, 10, 1, true), AMAR2, { y: .72 }); } else w.add(new THREE.CylinderGeometry(1.13, 1.15, .28, 11, 1, true), C2 === VERDE2 ? VERDE2 : AMAR2, { rx: -.42, y: .28, z: -.06 }); }
      else if (i % 4 === 0) { w.add(new THREE.CylinderGeometry(.78, 1.06, .62, 10), '#f2cf83', { y: .86, z: -.04 }); w.add(new THREE.CylinderGeometry(1.62, 1.7, .09, 13), '#ffdf98', { y: .52, z: -.04 }); w.add(new THREE.CylinderGeometry(1.07, 1.1, .17, 10, 1, true), t.camisa, { y: .63, z: -.04 }); }
      else if (i % 4 === 2) { w.add(new THREE.SphereGeometry(1.14, 10, 3, 0, TAU, 0, 1.45), ['#e4002b', '#0b4da2'][(i >> 2) % 2], { rx: -.18 }); w.add(new THREE.CylinderGeometry(.8, .8, .1, 9, 1, false, -PI / 2, PI), '#fffaf0', { y: .5, z: .84, rx: -.02 }); }
    });
  });
  const braco_ = s => q => { q.vara([s * .235, 1.2, 0], [s * .30, .985, .01], .082, jogo ? C2 : C1, { lados: 6, r2: .068, tampa: 1 }); q.vara([s * .295, 1.0, .01], [s * .32, .79, .05], .05, pele_, { lados: 5 }); q.add(new THREE.OctahedronGeometry(.082, 1), pele_, { x: s * .325, y: .755, z: .055 }); };
  p(1, q => {
    braco_(-1)(q); if (!jogo) return; q.em({ x: -.325, y: .755, z: .055 }, w => {                                    // fica de cabeça para baixo: a mão aponta para o chão até o braço subir
      if (kit === 0 || kit === 2) { w.vara([0, .08, 0], [0, -.62, 0], .016, '#f6e3b8', { lados: 4 }); const f = (u, v) => V(u * .44, -.62 + v * .28, Math.sin(u * 5) * .04 * u); for (const q2 of [1, -1]) { w.add(remendo((u, v) => f(q2 > 0 ? u : 1 - u, v), 3, 1, .002), VERDE2); const m = f(.5, .5), d = [[.1, .5], [.5, .14], [.9, .5], [.5, .86]].map(([u, v]) => { const k = f(u, v); k.z = m.z + q2 * .03; return k; }), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute((q2 > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).flatMap(k => d[k].toArray()), 3)); g.computeVertexNormals(); w.add(g, AMAR2); } }
      else if (kit === 1) { w.vara([0, .16, .0], [0, -.30, .0], .028, AMAR2, { lados: 6, r2: .028 }); w.add(new THREE.CylinderGeometry(.034, .13, .24, 9, 1, true), VERDE2, { y: -.40 }); w.add(new THREE.CylinderGeometry(.03, .125, .23, 9, 1, true).scale(-1, 1, 1), '#0a6b32', { y: -.40 }); w.add(new THREE.CylinderGeometry(.045, .03, .05, 7), VERDE2, { y: .18 }); }
      else { w.caixa(.24, .26, .1, 0, -.12, 0, AMAR2, { r: .03 }); w.caixa(.085, .26, .09, -.02, -.36, 0, AMAR2, { r: 0 }); w.caixa(.07, .14, .09, .14, -.14, 0, AMAR2, { r: 0, rz: .5 }); w.caixa(.17, .03, .105, 0, -.16, 0, VERDE2, { r: 0 }); }
    });
  });
  p(2, q => {
    braco_(1)(q); if (jogo) return; q.em({ x: .33, y: .73, z: .055 }, w => {
      if (kit === 0) { const K = [['#e4002b', '#fffaf0'], ['#0b8fc0', '#ffd400'], ['#0a9f55', '#fffaf0']][(i / 3 | 0) % 3]; par(s => w.tubo([[-.09, -.12, s * .05], [-.05, .02, s * .03], [.05, .02, s * .03], [.09, -.12, s * .05]], .011, '#fffaf0', { rad: 3, seg: 5 })); for (let k = 0; k < 4; k++) w.caixa(.3, .075, .16, 0, -.15 - k * .075, 0, K[k % 2], { r: 0 }); w.add(new THREE.OctahedronGeometry(.1, 0), '#35b04a', { x: -.07, y: -.08, s: [1, 1.5, .7] }); w.add(new THREE.OctahedronGeometry(.075, 0), '#ff7a1a', { x: .06, y: -.09 }); w.vara([.02, -.1, 0], [.13, .1, .02], .03, '#e0a04e', { lados: 5, tampa: 1 }); }
      else if (kit === 2) { w.add(vaso([[-.36, .13, .1], [-.18, .19, .14]], { n: 9, sub: 1, b: false }), '#d9a04a'); w.toro(.17, .014, 0, -.14, 0, '#a8641c', { seg: 14, rad: 3, arco: PI }); for (const [x, z, c] of [[-.09, 0, '#e4002b'], [.02, .05, '#ffb300'], [.1, -.03, '#35b04a'], [0, -.06, '#7fce3a']]) w.add(new THREE.OctahedronGeometry(.085, 0), c, { x, y: -.17, z }); }
    });
  });
  for (const [osso, s] of [[3, -1], [4, 1]]) p(osso, q => { if (curta) { q.vara([s * .105, .72, 0], [s * .108, .44, 0], .1, calca, { lados: 6, r2: .1, tampa: 1 }); q.vara([s * .108, .46, 0], [s * .11, .1, 0], .058, pele_, { lados: 5 }); } else q.vara([s * .105, .72, 0], [s * .11, .07, 0], .092, calca, { lados: 6, r2: .086 }); q.caixa(.145, .1, .27, s * .11, .05, .05, ['#e4002b', '#fffaf0', '#12b5b0', '#ffb300'][(i + 1) % 4], { r: .035 }); });
  DET = a; const g = o.fecha(), n = g.attributes.position.count, ix = new Uint16Array(n * 4), w = new Float32Array(n * 4); for (const [x, y, k] of marca) for (let j = x; j < y; j++) { ix[j * 4] = k; w[j * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); return g;
}
function pedestre(semente = 0, tipo = 'feira') {
  if (tipo !== 'torcida' && tipo !== 'bloco') tipo = 'feira'; const i = Math.abs(semente | 0) % 14, g = new THREE.Group(), mat = mestre('gente', '#fffffe'), m = new THREE.SkinnedMesh(guarda(`ped_${tipo}_${i}`, () => geoPedestre(tipo, i)), mat), B = OSSOS.map(() => new THREE.Bone()), O = OSSOS, u = g.userData;
  B[0].position.set(...O[0]); for (let k = 1; k < 6; k++) { B[k].position.set(O[k][0], O[k][1] - O[0][1], O[k][2]); B[0].add(B[k]); } m.add(B[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B), new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(V(0, 1.15, 0), 1.7); g.add(m);
  const jogo = tipo === 'torcida', puxa = tipo === 'feira' && i % 3 === 1, A = {}, esc = .95 + (i * 37 % 10) * .011, f0 = i * 1.31; let fase = f0, novo = true; g.scale.setScalar(esc); u.tipo = tipo; u.altura = 1.9 * esc; u.quem = 'pedestre';
  u.anima = (t, dt = .016, o = {}) => {
    const vel = o.vel || 0, ac = o.acao || (vel > .05 ? 'anda' : 'parado'), S = Math.sin, T = t + f0; let y = 0, lx = 0, lz = 0, gy = 0, dx = 0, dz = -.08, ex = 0, ez = .08, pd = 0, pe = 0, cx = 0, cy = S(T * .7) * .35, cz = 0;
    if (ac === 'anda') { const v = vel || .6; fase += dt * (4.2 + v * 5); const s = S(fase); pd = s * .62; pe = -s * .62; dx = jogo ? -2.5 + S(fase * .5) * .2 : -s * .5; dz = jogo ? -.2 : -.1; ex = s * .5; y = Math.abs(Math.cos(fase)) * .05 - .02; lx = .07; lz = Math.cos(fase) * .035; gy = s * .08; cy = S(T * .5) * .2; if (puxa) { dx = .75; dz = -.05; } }
    else if (ac === 'chama') { dx = -2.95 + S(T * 9) * .1; dz = -.12 + S(T * 9) * .38; y = Math.abs(S(T * 4.5)) * .04; lz = S(T * 4.5) * .04; cx = -.22; cy = 0; ex = -.25; ez = .3; }
    else if (ac === 'pula') { const f = T * 7, b = Math.abs(S(f)); y = b * .34; dx = -2.9 + S(f * 2) * .16; ex = jogo ? -2.9 - S(f * 2) * .16 : -.5; dz = -.3; ez = .3; pd = b * .35; pe = -b * .3; cx = -.25; cy = 0; gy = S(f * .5) * .3; }
    else { y = S(T * 2.2) * .008; lz = S(T * 1.1) * .03; if (jogo) { dx = -.35; ex = -.1; } else if (puxa) dx = .5; }
    const k = novo || dt > .25 ? 1 : 1 - Math.exp(-dt * 14), pr = (n, v) => A[n] = novo ? v : mix(A[n], v, k); B[0].position.y = O[0][1] + (ac === 'pula' || ac === 'anda' ? (A.y = y) : pr('y', y)); B[0].rotation.set(pr('lx', lx), pr('gy', gy), pr('lz', lz)); B[1].rotation.set(pr('dx', dx), 0, pr('dz', dz)); B[2].rotation.set(pr('ex', ex), 0, pr('ez', ez)); B[3].rotation.x = pr('pd', pd); B[4].rotation.x = pr('pe', pe); B[5].rotation.set(pr('cx', cx), pr('cy', cy), pr('cz', cz)); novo = false;
  };
  u.anima(0, 1, {}); return g;
}

/* ---------------------------------------------------------- ciclistas da orla
   Pessoa e bicicleta numa malha só, com ossos: rodas, pedivela, tronco, cabeça e pernas que dobram conforme o pedal.
   São 11, cada um com a sua bicicleta: corrida, praia, prancha, cachorro na cesta, isopor, flores, criança na garupa, boia, caixa de som e barra-forte. */
const BICI = { y: .38, zf: .60, zt: -.58, mz: -.02, ped: .125, qx: .105, qy: .93, qz: -.27, coxa: .33, canela: .31 };
const CICLISTAS = [ // pessoa (índice da TURMA), jeito, cores da bicicleta, camisa, bermuda, capacete, o que leva
  { p: 6, corre: 1, c: ['#e4002b', '#fffaf0'], cam: '#ffd400', ber: '#1b2030', cap: ['#ffd400', '#0a8f4d'], peito: 'peitoRaio', oculos: ['#1b2030', 'escuro'], leva: 'placa' },
  { p: 3, c: ['#12b5b0', '#fffaf0'], cam: '#ff6f91', ber: '#fffaf0', cap: ['#ff4f86', '#fffaf0'], cel: 'estampa', leva: 'cocos' },
  { p: 4, c: ['#ff7a1a', '#ffd400'], cam: '#17a06a', ber: '#1c74e0', cap: ['#1c74e0', '#ffd400'], cel: 'havai', leva: 'prancha' },
  { p: 8, c: ['#ffd400', '#e4002b'], cam: '#fffaf0', ber: '#ff7a1a', cap: ['#e4002b', '#fffaf0'], peito: 'peitoSol', leva: 'cachorro' },
  { p: 9, c: ['#0b4da2', '#ffd400'], cam: '#fffaf0', ber: '#0b4da2', cap: ['#fffaf0', '#0b4da2'], peito: 'peitoSol', leva: 'isopor' },
  { p: 11, c: ['#ff9ec4', '#fffaf0'], cam: '#8a5bd0', ber: '#fffaf0', cap: ['#fffaf0', '#ff4f86'], cel: 'bolinhas', leva: 'flores' },
  { p: 14, corre: 1, c: ['#1b2030', '#c6f02e'], cam: '#c6f02e', ber: '#1b2030', cap: ['#1b2030', '#c6f02e'], oculos: ['#c6f02e', 'escuro'], leva: 'mochila' },
  { p: 13, c: ['#0a9f55', '#fffaf0'], cam: '#e4002b', ber: '#2b4a86', cap: ['#ffd400', '#e4002b'], cel: 'listras', leva: 'crianca' },
  { p: 0, c: ['#7a3bd4', '#ffb300'], cam: '#ff9a3c', ber: '#12b5b0', cap: ['#12b5b0', '#fffaf0'], leva: 'boia' },
  { p: 10, c: ['#e4002b', '#ffd400'], cam: '#1c74e0', ber: '#ffd400', cap: ['#7a3bd4', '#ffd400'], cel: 'bolinhas', leva: 'som' },
  { p: 2, c: ['#0a5c38', '#d9a04a'], cam: '#fffaf0', ber: '#7a5230', cap: ['#d9a04a', '#7a3f1c'], cel: 'xadrezCamisa', leva: 'feira' },
];
/* leva a peça desenhada para baixo (origem em cima, -y) de um ponto a outro */
const aponta = (a, b) => new THREE.Matrix4().compose(a.clone(), new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
function dobra(a, b, l1, l2, polo) { const d = b.clone().sub(a), D = Math.min(d.length(), l1 + l2 - .003); d.normalize(); const k = (l1 * l1 + D * D - l2 * l2) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); polo.addScaledVector(d, -polo.dot(d)).normalize(); return a.clone().addScaledVector(d, k).addScaledVector(polo, h); }
function rodaBici(o, z, corre, cor) {
  o.em({ y: BICI.y, z, ry: PI / 2 }, q => {
    const R = corre ? .35 : .34, t = corre ? .026 : .038; q.toro(R, t, 0, 0, 0, BORRACHA, { seg: 40, rad: 9, somb: true }); if (!corre) par(s => q.toro(R - .012, .012, 0, 0, s * .03, CREME, { seg: 38, rad: 5 })); q.toro(R - t - .004, .015, 0, 0, 0, corre ? cor : CROMO, { seg: 38, rad: 6, k: METAL });
    const n = 16; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = a + (i % 2 ? .5 : -.5), s = (i >> 1) % 2 ? 1 : -1; q.vara([Math.cos(b) * .035, Math.sin(b) * .035, s * .03], [Math.cos(a) * (R - t), Math.sin(a) * (R - t), 0], .0042, '#dfe6ef', { lados: 3, k: METAL }); }
    q.cil(.03, .03, .1, 0, 0, 0, CROMO, { eixo: 'z', seg: 12, k: METAL }); par(s => { q.cil(.042, .042, .012, 0, 0, s * .04, CROMO, { eixo: 'z', seg: 14, k: METAL }); q.esf(.018, 0, 0, s * .062, '#5b6684', { seg: 8, seg2: 6 }); });
    q.caixa(.075, .026, .014, R * .55, 0, .012, '#ff9a1f', { r: .006, k: REFLETE }); q.caixa(.075, .026, .014, -R * .55, 0, .012, '#ff9a1f', { r: .006, k: REFLETE }); q.vara([0, R - t, 0], [0, R - t - .05, 0], .006, PRETO, { lados: 4 });
  });
}
/* cesta de vime: fundo, ripas em pé e três voltas trançadas */
function cestaVime(o, y, z, w = .38, h = .23, d = .27) {
  o.em({ y, z }, q => { q.caixa(w * .84, .02, d * .84, 0, .01, 0, '#a8641c', { r: .008 }); const N = 22, em = (t, k, e = 0) => { const a = t * TAU, c = Math.cos(a), s = Math.sin(a), f = mix(.84, 1, k); return V(sgp(c, .5) * (w / 2 * f + e), k * h, sgp(s, .5) * (d / 2 * f + e)); };
    q.add(remendo((u, v) => em(1 - u, v), 20, 2, 0), '#b9762e'); q.add(remendo((u, v) => em(u, v, -.008), 20, 2, 0), '#8a4f18'); for (let i = 0; i < N; i++) q.vara(em(i / N, 0, .004), em(i / N, 1, .004), .007, i % 2 ? '#e8b867' : '#d9a04a', { lados: 4 });
    for (const [k, r, c] of [[.18, .009, '#e8b867'], [.42, .009, '#d9a04a'], [.66, .009, '#e8b867'], [1, .017, '#f0c67c']]) q.tubo(Array.from({ length: 16 }, (_, i) => em(i / 16, k, .006)), r, c, { fecha: 1, seg: 32, rad: 5 }); par(s => q.caixa(.035, .1, .012, s * w * .24, h * .8, -d / 2 - .012, '#7a3f1c', { r: .004 })); });
}
function garupa(o) { par(s => { o.vara([s * .1, .80, -.36], [s * .1, .80, -.88], .012, CROMO, { k: METAL, lados: 6 }); o.vara([s * .1, .80, -.84], [s * .06, .38, -.59], .010, CROMO, { k: METAL, lados: 5 }); o.vara([s * .1, .80, -.55], [s * .06, .38, -.58], .010, CROMO, { k: METAL, lados: 5 }); }); for (let i = 0; i < 5; i++) o.caixa(.2, .014, .035, 0, .806, -.42 - i * .1, '#c9853f', { r: .005 }); }
const LEVA = {
  placa(o) { o.em({ y: .86, z: .57, rx: -.12 }, q => { q.caixa(.25, .2, .016, 0, 0, 0, '#fffaf0', { r: .008, k: BRILHO }); q.caixa(.25, .045, .02, 0, .078, 0, VERM, { r: .006 }); q.vara([-.045, .02, .012], [.0, .045, .012], .011, PRETO, { lados: 4, tampa: 1 }); q.vara([0, .045, .012], [0, -.075, .012], .012, PRETO, { lados: 4, tampa: 1 }); q.vara([-.04, -.075, .012], [.04, -.075, .012], .011, PRETO, { lados: 4, tampa: 1 }); }); },
  cocos(o) { cestaVime(o, .82, .70); for (const [x, y, z, a] of [[-.085, 1.06, .69, .2], [.09, 1.07, .73, -.25], [.02, 1.09, .62, .1]]) o.em({ x, y, z, rz: a, rx: a * .6 }, q => { q.esf([.092, .098, .092], 0, 0, 0, '#3aa648', { seg: 16, seg2: 11 }); q.esf([.05, .02, .05], 0, .09, 0, '#fffaf0', { seg: 12, seg2: 6 }); q.cil(.028, .028, .012, 0, .106, 0, '#dff3ff', { seg: 10, k: BRILHO }); q.vara([.005, .1, 0], [.03, .21, .01], .009, a > 0 ? VERM : '#ffd400', { lados: 6, tampa: 1 }); }); },
  cachorro(o) { cestaVime(o, .82, .70, .42, .24, .3); o.caixa(.32, .06, .2, 0, 1.03, .7, '#1c9be8', { r: .03 }); o.em({ y: 1.14, z: .70, s: .86 }, q => { cabecaCao(q); par(s => q.osso([s * .1, -.12, .1], [s * .11, -.07, .2], .035, '#fffaf0', { seg: 9 })); }); },
  isopor(o) { garupa(o); o.em({ y: .82, z: -.68 }, q => { q.caixa(.44, .3, .38, 0, .16, 0, '#fdfefe', { r: .035, seg: 3 }); q.caixa(.47, .07, .41, 0, .335, 0, '#eef3f6', { r: .03, seg: 3 }); q.caixa(.14, .025, .05, 0, .38, 0, '#0b4da2', { r: .01 }); q.caixa(.45, .035, .39, 0, .06, 0, '#1c74e0', { r: .01 }); par(s => q.em({ x: s * .222, y: .17, ry: s * PI / 2 }, w => { w.caixa(.3, .15, .012, 0, 0, 0, '#0b6fd0', { r: .006, k: BRILHO }); w.add(new THREE.PlaneGeometry(.26, .14), '#0b6fd0', { z: .0075, cel: GENTE.cel('uniforme'), k: BRILHO }); })); q.em({ y: .17, z: -.192, ry: PI }, w => { w.caixa(.34, .16, .012, 0, 0, 0, VERM, { r: .006, k: BRILHO }); w.add(new THREE.PlaneGeometry(.28, .15), VERM, { z: .0075, cel: GENTE.cel('uniforme'), k: BRILHO }); }); par(s => q.tubo([[s * .16, .0, .2], [s * .16, .36, .205], [s * .16, .385, 0], [s * .16, .36, -.205], [s * .16, .0, -.2]], .01, PRETO, { rad: 4, seg: 16 })); }); },
  flores(o) { cestaVime(o, .82, .70); const c = ['#ff4f86', '#ffd400', '#fffaf0', '#ff7a1a', '#c9a0ff']; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .035 + (i % 3) * .05, x = Math.cos(a) * r, z = .7 + Math.sin(a) * r * .75, y = 1.12 + (2 - i % 3) * .035; o.vara([x * .5, .95, .7 + (z - .7) * .5], [x, y, z], .008, '#2f9a3c', { lados: 4 }); o.em({ x, y, z, rx: -.95 + Math.sin(a) * .5, ry: x * 3 }, q => florzinha3(q, .068, c[i % 5], i % 5 === 1 ? '#a8641c' : '#ffd400')); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; o.esf([.03, .012, .075], Math.cos(a) * .13, 1.07, .7 + Math.sin(a) * .09, i % 2 ? '#35b04a' : '#2f8a3c', { ry: -a + PI / 2, rx: -.35, seg: 8, seg2: 5 }); } o.em({ y: .98, z: .845 }, q => { par(s => q.esf([.06, .032, .015], s * .055, .01, 0, '#ff4f86', { rz: s * .4, seg: 10, seg2: 6 })); q.esf(.02, 0, .005, .008, '#ff86ab', { seg: 8, seg2: 6 }); }); },
  /* prancha presa na lateral de fora, com quilha e faixas */
  prancha(o) { garupa(o); const p = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * TAU; p.push([Math.sin(a) * .185 * (1 - .25 * Math.max(0, Math.cos(a)) ** 3), Math.cos(a) * .82]); } o.em({ x: .285, y: .92, z: -.22, rz: -.06, rx: 1.42 }, q => q.em({ ry: PI / 2 }, w => { w.perfil(p.slice(0, -1), .05, '#fffaf0', { canto: .08, b: .018, k: BRILHO }); for (const z of [1, -1]) { w.perfil(p.slice(0, -1).map(([x, y]) => [x * .3, y * .93]), .004, '#1c9be8', { z: z * .026, b: 0, canto: .03, k: BRILHO }); w.em({ y: .36, z: z * .031 }, k => florzinha3(k, .1, '#ff4f86', '#ffd400')); w.caixa(.3, .05, .004, 0, -.28, z * .027, '#ff7a1a', { r: 0 }); w.caixa(.28, .025, .004, 0, -.36, z * .027, '#ffd400', { r: 0 }); } w.caixa(.02, .13, .11, .0, -.68, .07, '#1b2030', { r: .008, rx: .3 }); })); for (const z of [-.42, .06]) o.tubo([[.06, .80, z], [.2, .72, z], [.33, .8, z], [.33, 1.06, z], [.22, 1.08, z], [.07, .84, z]], .013, '#1b2030', { rad: 5, seg: 18 }); },
  mochila() {}, boia() {},
  crianca(o) { garupa(o); o.em({ y: .83, z: -.70 }, q => { q.caixa(.3, .05, .26, 0, .02, 0, '#1c74e0', { r: .02 }); q.caixa(.3, .36, .045, 0, .2, -.14, '#1c74e0', { r: .03, rx: -.08 }); par(s => { q.caixa(.035, .12, .24, s * .15, .09, 0, '#1c74e0', { r: .015 }); q.caixa(.03, .2, .03, s * .13, -.08, .12, '#1b2030', { r: .01 }); }); q.caixa(.26, .03, .02, 0, .16, .115, '#1b2030', { r: .008 }); passageiro(q, TURMA[8], 'feliz', { y: .06, s: .52 }, { calca: '#ffd400', livre: -1, segura: 1 }); q.em({ y: .55, z: -.0, s: .15 }, w => capacete(w, '#ff4f86', '#ffd400')); q.vara([.19, .42, .02], [.215, .8, .04], .008, '#fffaf0', { lados: 5 }); q.em({ x: .217, y: .8, z: .055, rz: .4 }, w => { const c = [VERM, '#ffd400', '#1c9be8', '#35b04a']; for (let i = 0; i < 4; i++) w.em({ rz: i * PI / 2 }, k => { k.perfil([[0, 0], [.13, .015], [.09, .09]], .012, c[i], { b: 0, k: BRILHO }); }); w.esf(.018, 0, 0, .012, '#fffaf0', { seg: 8, seg2: 6 }); }); }); cestaVime(o, .82, .70, .34, .2, .25); o.em({ x: -.05, y: 1.05, z: .7 }, q => { q.add(vaso([[-.1, .06], [.05, .078]], { n: 14, sub: 1, b: false }), '#1c9be8', { k: BRILHO }); q.toro(.078, .009, 0, .05, 0, '#ffd400', { rx: PI / 2, seg: 16, rad: 5 }); q.esf([.07, .035, .07], 0, .045, 0, '#f3d79a', { seg: 12, seg2: 6 }); q.tubo([[-.075, .05, 0], [-.05, .13, 0], [.05, .13, 0], [.075, .05, 0]], .007, '#fffaf0', { rad: 4, seg: 10 }); }); o.em({ x: .09, y: 1.08, z: .71, rz: -.3 }, q => { q.vara([0, -.1, 0], [0, .08, 0], .011, '#ffd400', { lados: 6, tampa: 1 }); q.esf([.04, .055, .014], 0, .12, 0, '#ffd400', { seg: 10, seg2: 7, k: BRILHO }); }); },
  som(o) { garupa(o); o.em({ y: 1.02, z: -.68, ry: PI, s: .86 }, q => { caixaSom(q, '#ff4f86', '#ffd400'); q.caixa(.4, .44, .1, 0, 0, -.1, '#2b3046', { r: .04 }); }); const c = [VERM, '#ffd400', '#0a8f4d', '#1c74e0', '#ff7a1a', '#7a3bd4']; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .035; o.add(remendo((u, v) => V(x + (u - .5) * .026, .82 - v * .24, -.89 - Math.sin(v * 4 + i) * .018 - v * .03), 1, 5, 0), c[i]); o.add(remendo((u, v) => V(x + (.5 - u) * .026, .82 - v * .24, -.891 - Math.sin(v * 4 + i) * .018 - v * .03), 1, 5, 0), c[i]); } },
  feira(o) { garupa(o); par(s => o.em({ x: s * .19, y: .62, z: -.62 }, q => { q.caixa(.15, .34, .36, 0, 0, 0, s > 0 ? '#c2562e' : '#0b8fc0', { r: .04 }); q.caixa(.156, .05, .366, 0, .06, 0, '#fffaf0', { r: .01 }); q.caixa(.156, .05, .366, 0, -.05, 0, '#ffd400', { r: .01 }); q.tubo([[0, .16, -.1], [-s * .03, .24, -.06], [-s * .03, .24, .06], [0, .16, .1]], .011, '#7a3f1c', { rad: 5, seg: 10 }); })); for (const [x, z, a] of [[.17, -.55, .25], [.2, -.66, -.1], [.23, -.6, .5]]) o.osso([x, .74, z], [x + a * .1, 1.02, z + a * .06], .032, '#e0a04e', { seg: 9 }); for (let i = 0; i < 7; i++) { const a = i * .9; o.esf([.05, .1, .02], -.19 + Math.cos(a) * .045, .86, -.62 + Math.sin(a) * .07, i % 2 ? '#35b04a' : '#7fce3a', { rx: Math.sin(a) * .5, rz: -Math.cos(a) * .5, ry: a, seg: 8, seg2: 6 }); } for (const [x, z, c] of [[-.17, -.5, VERM], [-.21, -.74, '#ff7a1a']]) o.esf(.052, x, .81, z, c, { seg: 12, seg2: 9, k: BRILHO }); },
};
/* capacete aberto: casca, frisos, respiros, borda e tiras até o queixo. Raio 1 = cabeça */
function capacete(o, c, c2, corre) {
  const A = 1.15, B = 1.08, D = corre ? 1.42 : 1.24, pt = (a, b, e = 1) => V(Math.sin(a) * A * e, Math.cos(a) * Math.cos(b) * B * e, Math.cos(a) * Math.sin(b) * D * e);
  o.em({ rx: -.16, y: .12, z: corre ? -.12 : -.03 }, q => {
    q.add(new THREE.SphereGeometry(1, q.sg(28, 12), q.sg(14, 7), 0, TAU, 0, 1.52), c, { s: [A, B, D], k: BRILHO, somb: true }); q.toro(1, .055, 0, .06, 0, '#1b2030', { rx: PI / 2, s: [A, D, 1.1], seg: 30, rad: 7 }); q.toro(1.0, .03, 0, .16, 0, c2, { rx: PI / 2, s: [A, D, 1.1], seg: 30, rad: 5, k: BRILHO });
    for (const a of [-.62, 0, .62]) q.tubo([-1.15, -.6, 0, .6, 1.12].map(b => pt(a, b, 1.03)), a ? .055 : .075, c2, { rad: 6, seg: 18, k: BRILHO });
    for (const a of [-.32, .32]) for (const b of [-.72, -.08, .56]) { const p = pt(a, b, 1.0); q.esf([.095, .035, .22], p.x, p.y, p.z, '#1b2030', { rx: b, rz: -a, seg: 10, seg2: 6 }); }
    if (!corre) q.esf([.72, .05, .36], 0, .1, D * .95, c2, { rx: .18, seg: 18, seg2: 7, k: BRILHO });
  });
  par(s => { o.tubo([[s * 1.12, .14, .22], [s * 1.06, -.42, .2], [s * .62, -.88, .46], [0, -1.0, .56]], .035, '#2b3046', { rad: 5, seg: 12 }); o.tubo([[s * 1.12, .12, -.3], [s * 1.07, -.38, .14]], .032, '#2b3046', { rad: 4, seg: 5 }); o.caixa(.05, .1, .1, s * 1.08, -.40, .19, '#fffaf0', { r: .02 }); });
}
const OSSO_B = [[0, 0, 0], [0, BICI.y, BICI.zf], [0, BICI.y, BICI.zt], [0, BICI.y, BICI.mz], [0, .98, BICI.qz]]; for (const s of [-1, 1]) OSSO_B.push([s * BICI.qx, BICI.qy, BICI.qz], [s * BICI.qx, BICI.qy - BICI.coxa, BICI.qz], [s * BICI.qx, BICI.qy - BICI.coxa - BICI.canela, BICI.qz]); // 5 a 7 esquerda, 8 a 10 direita, 11 cabeça
function geoCiclista(i, det) {
  const F = CICLISTAS[i], T = TURMA[F.p], corre = !!F.corre, [c1, c2] = F.c, o = new Obra(FOSCO, det), marca = [], a0 = DET; DET = det; const p = (osso, f) => { const n = o.n; f(o); marca.push([n, o.n, osso]); };
  const curto = ['curto', 'topete', 'cachos', 'rabo', 'black'].includes(T.cab), d = { ...T, cab: curto ? 'careca' : T.cab, chapeu: null, oculos: F.oculos || (T.oculos && T.oculos[1] !== 'escuro' ? T.oculos : null), camisa: F.cam, cel: F.cel, peito: F.peito, calca: { tipo: 'bermuda', cor: F.ber, barra: corre ? c2 : escurece(F.ber, .82) }, meia: corre ? '#1b2030' : BRANCO, tenis: [VERM, '#fffaf0', '#1c74e0', '#ffd400', '#ff7a1a'][i % 5], cadarco: i % 5 === 1 ? VERM : BRANCO, saia: null, gordo: [0, .1, 0, .15, .45, .2, 0, .1, .3, 0, .5][i] }, P = pecas(d);
  const L = corre ? .82 : i === 10 ? .22 : .38, tronco = new THREE.Matrix4().makeRotationX(L).setPosition(0, .98, BICI.qz), M = corre ? [.19, .985, .40] : [.265, 1.065, .20];
  /* rodas e pedivela */
  p(1, q => rodaBici(q, BICI.zf, corre, c2)); p(2, q => rodaBici(q, BICI.zt, corre, c2));
  p(3, q => q.em({ y: BICI.y, z: BICI.mz }, w => { w.toro(.085, .012, .055, 0, 0, CROMO, { ry: PI / 2, seg: 24, rad: 5, k: METAL }); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; w.caixa(.012, .018, .018, .055, Math.cos(a) * .098, Math.sin(a) * .098, CROMO, { r: 0, rx: a, k: METAL }); } for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; w.vara([.055, 0, 0], [.055, Math.cos(a) * .08, Math.sin(a) * .08], .011, CROMO, { lados: 4, k: METAL }); } par(s => { w.osso([s * .072, 0, 0], [s * .076, s * BICI.ped, 0], .016, CROMO, { seg: 8, k: METAL }); w.vara([s * .07, s * BICI.ped, 0], [s * .1, s * BICI.ped, 0], .01, CROMO, { lados: 5, k: METAL }); }); w.cil(.026, .026, .13, 0, 0, 0, CROMO, { eixo: 'x', seg: 10, k: METAL }); }));
  /* quadro e tudo que não gira */
  p(0, q => {
    const bb = [0, BICI.y, BICI.mz], tb = [0, .77, -.28], ca = [0, .90, .43], cb = [0, .77, .475]; const tu = (pts, r, c, op = {}) => q.tubo(pts, r, c, { rad: 9, seg: 14, k: BRILHO, somb: true, ...op });
    if (corre) { tu([tb, ca], .026, c1, { seg: 4 }); tu([bb, cb], .033, c1, { seg: 4 }); q.caixa(.036, .05, .26, 0, .60, .23, c2, { r: .01, rx: -.67, k: BRILHO }); }
    else if (i === 10) { tu([tb, ca], .026, c1, { seg: 4 }); tu([[0, .70, -.27], [0, .81, .455]], .02, c1, { seg: 4 }); tu([bb, cb], .030, c1, { seg: 4 }); }
    else { tu([[0, .66, -.255], [0, .60, -.02], [0, .70, .27], ca], .028, c1); tu([bb, [0, .42, .16], [0, .58, .37], cb], .033, c1); tu([[0, .56, -.22], [0, .52, .02], [0, .62, .28], [0, .81, .455]], .014, c2); }
    tu([bb, tb], .028, c1, { seg: 4 }); q.vara(tb, [0, .85, -.305], .018, CROMO, { k: METAL, lados: 8 }); q.cil(.036, .036, .17, 0, .835, .452, c2, { seg: 12, rx: -.33, k: BRILHO }); q.esf([.03, .036, .006], 0, .845, .492, AMAR, { k: METAL, seg: 10, seg2: 6 });
    par(s => { q.vara([s * .03, .74, -.275], [s * .052, BICI.y, BICI.zt], .014, c1, { k: BRILHO, lados: 6 }); q.vara([s * .035, BICI.y, BICI.mz - .03], [s * .052, BICI.y, BICI.zt], .015, c1, { k: BRILHO, lados: 6 }); q.tubo([[s * .02, .745, .485], [s * .054, .70, .50], [s * .056, .52, .55], [s * .052, BICI.y, BICI.zf]], .016, corre ? c2 : CROMO, { k: corre ? BRILHO : METAL, rad: 7, seg: 9, somb: true }); });
    // corrente, coroa de trás e capa da corrente
    q.vara([.055, BICI.y + .085, BICI.mz], [.055, BICI.y + .036, BICI.zt], .007, '#5b6684', { lados: 4, k: METAL }); q.vara([.055, BICI.y - .085, BICI.mz], [.055, BICI.y - .036, BICI.zt], .007, '#5b6684', { lados: 4, k: METAL }); q.cil(.04, .04, .022, .055, BICI.y, BICI.zt, CROMO, { eixo: 'x', seg: 14, k: METAL }); if (!corre) q.em({ x: .078, y: BICI.y + .01, z: -.27, ry: -PI / 2 }, w => { w.perfil([[.32, -.035], [.33, .05], [-.16, .135], [-.30, .08], [-.31, -.0]], .014, c2, { canto: .05, b: .004, k: BRILHO }); w.caixa(.3, .022, .018, .0, .045, 0, c1, { r: .006, rz: -.13 }); });
    // para-lamas, farol, lanterna, campainha e descanso
    if (!corre) { q.toro(.40, .02, 0, BICI.y, BICI.zt, c1, { ry: PI / 2, rz: -.15, arco: 2.45, s: [1, 1, 2.1], seg: 26, rad: 5, k: BRILHO, somb: true }); q.toro(.40, .02, 0, BICI.y, BICI.zf, c1, { ry: PI / 2, rz: .25, arco: 2.2, s: [1, 1, 2.1], seg: 24, rad: 5, k: BRILHO, somb: true }); par(s => q.vara([s * .05, BICI.y, BICI.zt], [s * .035, .46, -.965], .006, CROMO, { lados: 4, k: METAL })); q.caixa(.07, .1, .014, 0, .36, -.985, '#1b2030', { r: .008 }); if (!['cocos', 'cachorro', 'flores', 'crianca'].includes(F.leva)) { q.cil(.05, .036, .075, 0, .93, .54, CROMO, { eixo: 'z', seg: 16, k: METAL }); q.esf([.045, .045, .02], 0, .93, .58, LUZ, { k: NEON, seg: 14, seg2: 7 }); } }
    q.esf([.036, .03, .02], 0, corre ? .74 : .54, corre ? -.345 : -.958, VERM, { k: NEON, seg: 10, seg2: 7 }); q.vara([-.045, .34, -.09], [-.12, .13, -.16], .011, CROMO, { k: METAL, lados: 5, tampa: 1 });
    // selim
    q.em({ y: .865, z: -.30 }, w => { w.esf([.105, .042, .1], 0, 0, -.06, corre ? '#1b2030' : '#8a4a20', { seg: 16, seg2: 9 }); w.esf([.05, .036, .16], 0, .004, .07, corre ? '#1b2030' : '#8a4a20', { seg: 12, seg2: 8 }); w.caixa(.014, .008, .2, 0, .042, -.0, corre ? c2 : '#d9a04a', { r: .003 }); if (!corre) par(s => { for (let k = 0; k < 3; k++) w.toro(.02, .006, s * .06, -.05 - k * .017, -.09, CROMO, { rx: PI / 2, seg: 10, rad: 4, k: METAL }); }); });
    // guidão, manoplas, freios e cabos
    q.vara([0, .90, .428], [0, corre ? .96 : 1.0, corre ? .43 : .40], .02, CROMO, { k: METAL, lados: 8 });
    if (corre) { q.vara([0, .96, .42], [0, .975, .46], .018, PRETO, { lados: 8 }); q.vara([-.18, .975, .42], [.18, .975, .42], .015, CROMO, { k: METAL, lados: 8 }); par(s => { q.tubo([[s * .15, .975, .42], [s * .19, .975, .43], [s * .195, .96, .52], [s * .2, .87, .535], [s * .2, .81, .46], [s * .2, .81, .38]], .02, c2, { rad: 7, seg: 16 }); q.tubo([[s * .195, 1.0, .50], [s * .197, .95, .56], [s * .197, .86, .565]], .011, '#1b2030', { rad: 5, seg: 8 }); q.esf([.024, .034, .04], s * .195, .99, .50, '#1b2030', { seg: 9, seg2: 7 }); }); q.em({ y: .60, z: .20, rx: .62 }, w => { w.cil(.036, .036, .17, 0, .055, 0, '#ff7a1a', { seg: 14, k: BRILHO }); w.cil(.037, .037, .04, 0, .06, 0, '#fffaf0', { seg: 14 }); w.cil(.026, .034, .03, 0, .155, 0, '#1b2030', { seg: 12 }); w.toro(.04, .006, 0, .02, 0, CROMO, { rx: PI / 2, seg: 14, rad: 4, k: METAL }); }); }
    else { q.tubo([[-.265, 1.065, .13], [-.262, 1.07, .24], [-.17, 1.045, .37], [0, 1.0, .40], [.17, 1.045, .37], [.262, 1.07, .24], [.265, 1.065, .13]], .0145, CROMO, { k: METAL, rad: 7, seg: 26 }); par(s => { q.vara([s * .265, 1.066, .09], [s * .263, 1.07, .23], .024, i === 10 ? '#7a3f1c' : c2, { lados: 9, tampa: 1 }); q.tubo([[s * .25, 1.06, .27], [s * .268, 1.035, .24], [s * .27, 1.03, .15]], .008, CROMO, { k: METAL, rad: 4, seg: 8 }); }); q.esf([.036, .03, .036], .13, 1.085, .37, i === 3 ? '#ffd400' : CROMO, { k: METAL, seg: 14, seg2: 9 }); q.caixa(.035, .008, .012, .165, 1.085, .36, CROMO, { r: 0, k: METAL }); par(s => q.tubo([[s * .25, 1.055, .27], [s * .15, .96, .52], [s * .04, .84, .56], [0, .77, .50]], .006, '#1b2030', { rad: 4, seg: 12 })); if (i === 7 || i === 5) par(s => { const cs = ['#ff4f86', '#ffd400', '#fffaf0', '#1c9be8']; for (let k = 0; k < 4; k++) q.tubo([[s * .265, 1.066, .09], [s * (.28 + k * .012), 1.0, .03], [s * (.27 + k * .02), .90 - k * .01, -.0 + k * .012]], .0065, cs[k], { rad: 3, seg: 7 }); }); }
    LEVA[F.leva](q);
  });
  /* pessoa: tronco, braços até a manopla */
  p(0, q => q.em({ y: 1.0, z: BICI.qz - .01, rx: .12 }, w => { w.somb = true; P.quadril(w); w.somb = false; }));
  let nuca; p(4, q => {
    q.somb = true; q.em({ m: tronco }, w => { P.tronco(w); w.somb = false; if (F.leva === 'mochila') w.em({ y: .23, z: -.30, s: .82 }, k => mochila(k, '#1c74e0', '#c6f02e')); if (F.leva === 'boia') { for (let k = 0; k < 10; k++) w.toro(.31, .092, 0, .03, .02, k % 2 ? '#fffaf0' : VERM, { rx: PI / 2, rz: k / 10 * TAU, arco: TAU / 10 + .01, seg: 34, rad: 11, k: BRILHO, somb: true }); w.toro(.31, .013, 0, .03, .02, '#ffd400', { rx: PI / 2, seg: 34, rad: 5, s: [1.29, 1.29, 1] }); } if (F.leva === 'prancha') for (let k = 0; k < 13; k++) { const a = k / 13 * TAU; w.em({ x: Math.sin(a) * .155, y: .49 + Math.cos(a) * -.075, z: .05 + Math.cos(a) * .145, ry: a }, m => florzinha3(m, .045, ['#ff4f86', '#ffd400', '#fffaf0'][k % 3], '#ff7a1a')); } if (corre) { par(s => w.caixa(.02, .3, .012, s * .09, .28, -.172, c2, { r: .004 })); w.em({ y: .22, z: -.186, ry: PI }, m => { m.caixa(.2, .16, .01, 0, 0, 0, '#fffaf0', { r: .006 }); m.vara([-.02, .05, .007], [.0, .06, .007], .009, PRETO, { lados: 4, tampa: 1 }); m.vara([0, .06, .007], [0, -.055, .007], .010, PRETO, { lados: 4, tampa: 1 }); }); } });
    q.somb = true; par(s => { const O = V(s * .235, .43, 0).applyMatrix4(tronco), H = V(s * M[0], M[1] + .035, M[2] - .02), C_ = dobra(O, H, .23, .235, V(s * .9, -.5, -.35)); q.em({ m: aponta(O, C_) }, w => P.braco(w, s)); q.em({ m: aponta(C_, H) }, w => { P.ante(w, s); w.somb = false; if (corre || i % 3 === 1) { w.esf([.091, .07, .086], 0, -.23, .005, corre ? c2 : '#1b2030', { seg: 12, seg2: 8 }); } if (s < 0) { w.toro(.062, .013, 0, -.13, 0, ['#1b2030', '#ffd400', '#ff4f86', '#0a8f4d'][i % 4], { rx: PI / 2, seg: 14, rad: 5 }); if (i % 2 === 0) w.caixa(.05, .045, .022, 0, -.13, .064, '#dff3ff', { r: .008, k: BRILHO }); } w.somb = true; }); }); q.somb = false; nuca = V(0, .56, -.005).applyMatrix4(tronco);
  });
  p(11, q => q.em({ x: nuca.x, y: nuca.y, z: nuca.z, rx: corre ? .06 : -.02 }, w => { d.naCabeca = k => { if (curto) { const cc = T.corCab || '#2b1a14'; calota(k, 1.05, 1.62, -.6, cc); if (T.cab === 'rabo') { k.toro(.15, .06, 0, -.12, -1.04, AMAR, { rx: .3, seg: 12, rad: 5 }); k.esf([.26, .3, .28], 0, -.28, -1.2, cc); k.esf([.2, .42, .2], 0, -.72, -1.24, cc, { rx: .1 }); } if (T.cab === 'cachos') tufos(k, cc, 46, [1.14, 1.1, 1.06], .33, v => !(v.z > .1 && v.y < .74) && v.y > -.86 && v.y < .1, { y: .02, z: -.12 }); } k.somb = true; capacete(k, F.cap[0], F.cap[1], corre); k.somb = false; if (F.leva === 'boia') { par(s => { k.esf([.3, .25, .1], s * .36, .62, 1.02, '#8fd8ff', { ry: s * .3, rx: -.35, seg: 14, seg2: 9, k: BRILHO }); k.toro(.29, .055, s * .36, .62, 1.05, '#ffd400', { ry: s * .3, rx: -.35, seg: 18, rad: 6, s: [1, .85, 1], k: BRILHO }); }); k.vara([1.12, -.4, .35], [1.2, 1.2, .1], .07, '#ffd400', { lados: 8, tampa: 1, k: BRILHO }); k.cil(.085, .085, .22, 1.21, 1.25, .1, VERM, { seg: 10, k: BRILHO }); } }; w.em({ y: -.03, s: .93 }, k => P.cabeca(k, GENTE.cel(`povo${T.est}_${i % 3 === 2 ? 'normal' : 'feliz'}`))); }));
  /* pernas paradas esticadas para baixo; quem dobra são os ossos */
  for (const [b, s] of [[5, -1], [8, 1]]) {
    p(b, q => q.em({ x: s * BICI.qx, y: BICI.qy, z: BICI.qz }, w => { w.somb = true; P.coxa(w, s); w.somb = false; w.esf([.072, .066, .072], 0, -BICI.coxa, .006, d.pele, { seg: 11, seg2: 8 }); }));
    p(b + 1, q => q.em({ x: s * BICI.qx, y: BICI.qy - BICI.coxa, z: BICI.qz }, w => { w.somb = true; w.osso([0, 0, 0], [0, -.27, 0], .06, d.pele, { seg: 11 }); w.esf([.066, .105, .066], 0, -.11, -.014, d.pele, { seg: 11, seg2: 8 }); w.somb = false; w.add(vaso([[-.32, .062, .064], [-.2, .068, .07], [-.17, .066, .068]], { n: 12 }), d.meia); w.cil(.072, .072, .02, 0, -.185, 0, corre ? c2 : VERM, { seg: 14 }); }));
    p(b + 2, q => q.em({ x: s * BICI.qx, y: BICI.qy - BICI.coxa - BICI.canela, z: BICI.qz }, w => { w.somb = true; tenis(w, -.1, d.tenis, d.cadarco); w.somb = false; w.caixa(.11, .028, .1, 0, -.118, .06, '#2b3046', { r: .008 }); par(k => w.caixa(.112, .016, .014, 0, -.118, .06 + k * .052, '#ff9a1f', { r: .003, k: REFLETE })); }));
  }
  DET = a0; const g = o.fecha(), n = g.attributes.position.count, ix = new Uint16Array(n * 4), w = new Float32Array(n * 4); for (const [x, y, k] of marca) for (let j = x; j < y; j++) { ix[j * 4] = k; w[j * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.userData.nuca = nuca; return g;
}
function ciclista(i = 0, det = .56) {
  i = Math.abs(i | 0) % CICLISTAS.length; const G = guarda('ciclista_' + i + '_' + det, () => geoCiclista(i, det)), g = new THREE.Group(), m = new THREE.SkinnedMesh(G, mestre('gente')), O = [...OSSO_B, G.userData.nuca.toArray()], B = O.map(() => new THREE.Bone()), pai = [-1, 0, 0, 0, 0, 0, 5, 6, 0, 8, 9, 4], S = Math.sin, C = Math.cos, { coxa: L1, canela: L2 } = BICI;
  B.forEach((b, k) => { const q = pai[k]; if (q < 0) return; b.position.set(...O[k].map((v, e) => v - O[q][e])); B[q].add(b); }); m.add(B[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B), new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(V(0, 1, 0), 1.6); if (G.userData.sombra) { m.onBeforeShadow = _soSombra; m.onAfterShadow = _tudo; } g.add(m);
  g.userData.anda = (d, t) => {
    const w = d * 1.5 + i * 1.7; B[1].rotation.x = B[2].rotation.x = d / .38; B[3].rotation.x = w; B[4].rotation.set(S(w * 2) * .008, 0, S(w) * .022); B[11].rotation.set(S(t * 1.7 + i) * .05, S(t * .9 + i * 2.1) * .28, -S(w) * .03); g.rotation.z = S(t * 5 + i) * .022;
    for (const [k, s] of [[5, -1], [8, 1]]) { const a = w + (s > 0 ? 0 : PI), y = BICI.y + C(a) * BICI.ped + .132 - BICI.qy, z = BICI.mz + S(a) * BICI.ped - .062 - BICI.qz, D = Math.min(Math.hypot(y, z), L1 + L2 - .002), q1 = Math.atan2(z, -y) + Math.acos(lim((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), jo = PI - Math.acos(lim((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1)); B[k].rotation.x = -q1; B[k + 1].rotation.x = jo; B[k + 2].rotation.x = q1 - jo + .08 + S(a) * .16; }
  };
  g.userData.anda(0, 0); return g;
}

/* ---------------------------------------------------------- bichos da rua */
function cachorro() {
  const g = new THREE.Group(), cor = new THREE.Group(), mat = mestre('gente'), C = '#d98a3a', C2 = '#f0b56a', E = '#a9601f'; g.add(cor);
  const mk = (n, f, pai, x, y, z) => { const m = malha(guarda('dog_' + n, () => obra(f, .75)), mat); m.position.set(x, y, z); pai.add(m); return m; };
  mk('corpo', o => {
    o.em({ rx: PI / 2 }, q => q.add(vaso([[-.36, .07, .08, 0, .0], [-.33, .13, .14], [-.1, .135, .15, 0, .01], [.14, .16, .18, 0, .015], [.28, .15, .16, 0, .0], [.36, .08, .09, 0, -.03]], { n: 18 }), (x, y, z) => z > .09 ? C2 : z < -.1 && y < .1 ? '#c97a2e' : C));
    o.esf([.12, .16, .13], 0, .1, .3, C, { rx: .5 }); o.esf([.09, .13, .06], 0, .02, .37, C2, { rx: .3, seg: 12, seg2: 8 }); o.em({ x: 0, y: .17, z: .34, rx: 1.05 }, q => { q.toro(.115, .026, 0, 0, 0, VERM, { seg: 20, rad: 6 }); }); o.disco(.03, 0, .1, .455, AMAR, { k: METAL }); o.esf([.032, .032, .012], 0, .095, .452, AMAR, { k: METAL, seg: 10, seg2: 6 });
  }, cor, 0, .47, 0);
  const cab = mk('cab', o => {
    o.esf([.175, .16, .165], 0, .05, .02, C); o.esf([.1, .08, .13], 0, .0, .165, C2); o.esf([.045, .036, .036], 0, .045, .285, '#2a1a18', { k: BRILHO, seg: 10, seg2: 7 }); o.esf([.014, .012, .01], -.012, .062, .312, '#fff', { seg: 6, seg2: 5 });
    par(s => { o.esf([.038, .048, .02], s * .075, .095, .152, '#fffdf8', { rx: -.3, ry: s * .3, seg: 12, seg2: 8 }); o.esf([.027, .036, .018], s * .071, .093, .164, '#26140e', { k: BRILHO, rx: -.3, ry: s * .3, seg: 10, seg2: 7 }); o.esf([.009, .011, .006], s * .071 - .01, .108, .18, '#fff', { seg: 6, seg2: 5 }); o.esf([.034, .012, .014], s * .078, .155, .14, E, { rz: s * -.25, seg: 8, seg2: 6 }); o.em({ x: s * .13, y: .15, z: -.01, rz: -s * .5 }, q => { q.esf([.05, .12, .075], s * .02, .06, 0, E, { seg: 12, seg2: 8 }); q.esf([.05, .07, .07], s * .06, .13, .055, '#8f4f18', { rz: -s * .9, seg: 10, seg2: 7 }); }); });
    o.tubo([[-.06, -.03, .245], [-.03, -.055, .265], [0, -.035, .28], [.03, -.055, .265], [.06, -.03, .245]], .009, '#6b3412', { rad: 5, seg: 14 }); o.esf([.036, .014, .07], 0, -.075, .235, '#ff7f93', { rx: .75, seg: 10, seg2: 7 }); o.esf([.055, .025, .06], 0, -.055, .2, C, { seg: 10, seg2: 7 }); o.esf([.03, .1, .02], 0, .16, .15, C2, { rx: -.5, seg: 8, seg2: 7 });
  }, cor, 0, .7, .4);
  const rabo = mk('rabo', o => { o.tubo([[0, -.02, .03], [0, .1, -.06], [0, .24, -.07], [.0, .33, .01], [0, .33, .08]], .036, C, { rad: 8, seg: 14 }); o.esf(.045, 0, .325, .09, C2, { seg: 10, seg2: 7 }); }, cor, 0, .52, -.34);
  const pt = []; for (const [n, x, z] of [['pf', .095, .25], ['pf', -.095, .25], ['pt', .095, -.24], ['pt', -.095, -.24]]) pt.push(mk(n, o => { o.osso([0, 0, 0], [0, -.33, n === 'pt' ? .02 : 0], .05, C, { seg: 9 }); if (n === 'pt') o.esf([.065, .12, .1], 0, -.03, 0, C, { seg: 12, seg2: 8 }); o.esf([.06, .045, .085], 0, -.38, .03, BRANCO, { seg: 12, seg2: 8 }); o.cil(.052, .054, .08, 0, -.32, .008, BRANCO, { seg: 9 }); }, cor, x, .425, z));
  let f = 0, ant = 0;
  g.userData.anima = (t, o = {}) => { const v = o.vel || 0, dt = lim(t - ant, 0, .1); ant = t; f += dt * mix(5, 15, v); const S = Math.sin; pt.forEach((p, i) => p.rotation.x = S(f + (i === 0 || i === 3 ? 0 : PI)) * .75 * Math.min(1, v * 1.6)); cor.position.y = Math.abs(Math.cos(f)) * .05 * v + S(t * 5) * .004; cor.rotation.x = v * -.03; rabo.rotation.set(0, S(t * (9 + v * 6)) * .5, S(t * (9 + v * 6)) * .45); cab.rotation.set(-.12 + S(t * 1.3) * .08 - v * .06, S(t * .7) * .35 * (1 - v), S(t * .9) * .16 * (1 - v)); };
  g.userData.anima(0); g.userData.altura = 1.05; return g;
}
function pombo() {
  const g = new THREE.Group(), mat = mestre('gente'), mk = (n, f, pai, x, y, z) => { const m = malha(guarda('pombo_' + n, () => obra(f, .6)), mat); m.position.set(x, y, z); pai.add(m); return m; };
  const c = mk('corpo', o => {
    o.esf([.095, .09, .15], 0, 0, 0, '#aebad0', { rx: -.18 }); o.esf([.08, .075, .085], 0, .03, .085, '#5a8f8a', { k: BRILHO }); o.esf([.07, .035, .07], 0, .055, .1, '#8a5fa8', { k: BRILHO }); o.caixa(.085, .018, .16, 0, .0, -.18, '#5b6680', { r: .009, rx: .16 }); o.caixa(.086, .02, .03, 0, -.005, -.25, '#3a4258', { r: .009, rx: .16, seg: 1 });
    par(s => { o.esf([.022, .068, .135], s * .088, .015, -.03, '#c5cfe0', { rx: -.12, seg: 12, seg2: 8 }); o.caixa(.018, .1, .02, s * .102, .005, -.07, '#4a546c', { rx: .4, r: .007, seg: 1 }); o.caixa(.018, .085, .02, s * .096, .0, -.11, '#4a546c', { rx: .4, r: .007, seg: 1 }); o.osso([s * .035, -.07, .01], [s * .035, -.145, .015], .01, '#ff7a6a', { seg: 6 }); for (const a of [-.5, 0, .5]) o.osso([s * .035, -.148, .015], [s * .035 + Math.sin(a) * .045, -.152, .015 + Math.cos(a) * .045], .007, '#ff7a6a', { seg: 5, cap: 2 }); });
  }, g, 0, .16, 0);
  const cab = mk('cab', o => { o.osso([0, -.05, -.01], [0, .045, .01], .04, '#5a8f8a', { k: BRILHO, seg: 10 }); o.esf([.048, .046, .052], 0, .075, .018, '#8f9dba'); o.cone(.016, .05, 0, .066, .085, '#3a3f4d', { rx: PI / 2, seg: 8 }); o.esf([.016, .012, .012], 0, .08, .068, '#fffaf0', { seg: 8, seg2: 6 }); par(s => { o.esf([.008, .017, .017], s * .044, .085, .032, '#ff9a1f', { seg: 10, seg2: 7 }); o.esf([.007, .009, .009], s * .049, .085, .034, '#1a1210', { k: BRILHO, seg: 8, seg2: 6 }); }); }, g, 0, .22, .12);
  const fase = (g.id * 1.37) % 5; g.userData.anima = t => { t += fase; const k = t % 4, p = k < 1.4 ? Math.max(0, Math.sin(k * 13)) : 0; cab.rotation.x = p * 1.15; cab.position.set(0, .22 - p * .07, .12 + p * .05 + Math.sin(t * 6) * .012); c.rotation.x = p * .22; cab.rotation.y = k > 1.6 ? Math.round(Math.sin(t * 2.1) * 2) * .4 : 0; }; g.userData.anima(0); return g;
}

/* ------------------------------------------------------------- barracas */
function gelo(o, n, w, d, y, sem) { const r = sorteador(sem); for (let i = 0; i < n; i++) o.caixa(.11, .1, .11, (r() - .5) * w, y + r() * .05, (r() - .5) * d, r() < .5 ? '#eefaff' : '#bfe7fb', { r: .022, rx: r() * 3, ry: r() * 3, k: BRILHO, seg: 1 }); }
function isopor() {
  const g = new THREE.Group(), w = 1.3, h = .62, d = .82, t = .09, y0 = .06, c = '#fdfefe';
  g.add(malha(guarda('isopor', () => obra(o => {
    par(s => par(q => o.cil(.05, .045, .07, s * .5, .035, q * .3, '#0b4da2', { seg: 10 }))); o.caixa(w - .04, .1, d - .04, 0, y0 + .05, 0, '#eef3f6', { r: .04 });
    par(s => { o.caixa(w, h, t, 0, y0 + h / 2, s * (d - t) / 2, c, { r: .04, seg: 3 }); o.caixa(t, h, d, s * (w - t) / 2, y0 + h / 2, 0, c, { r: .04, seg: 3 }); }); o.caixa(w + .05, .09, .07, 0, y0 + h - .03, d / 2 - .01, c, { r: .03 }); o.caixa(w + .05, .09, .07, 0, y0 + h - .03, -d / 2 + .01, c, { r: .03 }); par(s => o.caixa(.07, .09, d + .05, s * (w / 2 - .01), y0 + h - .03, 0, c, { r: .03 }));
    o.caixa(w - .15, .3, d - .15, 0, y0 + h - .26, 0, '#9ad8f7', { r: 0, k: BRILHO }); gelo(o, 34, w - .3, d - .3, y0 + h - .09, 7);
    const b = geoItem('agua', .5); for (const [x, z, ry, rx, rz, a] of [[-.42, -.12, .3, -.2, .12, .14], [-.2, .1, -.2, .1, .1, .13], [.02, -.16, .1, -.1, -.08, .15], [.22, .1, .4, .16, -.18, .13], [.44, -.08, -.3, -.1, -.2, .14], [-.44, .17, .1, .22, .25, .1]]) o.cola(b, { x, y: y0 + h + a - .03, z, ry, rx, rz, s: .95 });
    o.add(new THREE.PlaneGeometry(1.12, .36), '#fff', { y: y0 + .28, z: d / 2 + .008, cel: LETRAS.cel('aguaGelada') });
    par(s => { o.tubo([[s * (w / 2 + .005), y0 + .42, -.16], [s * (w / 2 + .09), y0 + .34, -.08], [s * (w / 2 + .09), y0 + .34, .08], [s * (w / 2 + .005), y0 + .42, .16]], .022, VERM, { rad: 6, seg: 16 }); par(q => o.esf(.036, s * (w / 2), y0 + .42, q * .16, AMAR, { seg: 8, seg2: 6 })); });
    o.em({ x: .0, y: .42, z: -d / 2 - .2, rx: -.34 }, q => { q.caixa(w + .06, .8, .1, 0, 0, 0, c, { r: .045, seg: 3 }); q.caixa(w - .16, .58, .05, 0, 0, .055, '#e9f0f4', { r: .02 }); q.add(new THREE.PlaneGeometry(.36, .36), '#fff', { x: -.36, y: .02, z: .086, cel: LETRAS.cel('sol') }); q.add(new THREE.PlaneGeometry(.3, .3), '#fff', { x: .4, y: -.03, z: .086, rz: .2, cel: LETRAS.cel('margarida') }); });
  }, .6)), mestre('letras'))); g.userData.altura = 1; return g;
}
/* mercadoria de vitrine: mesma cara dos produtos, com poucos triângulos */
const MINI = {
  agua(o) { o.add(vaso([[-.27, .1], [-.22, .12], [.05, .12], [.165, .06], [.2, .045]], { n: 9, sub: 1 }), _deg('#1f8fe8', '#a9e2ff', -.27, .16), { k: BRILHO }); o.add(new THREE.CylinderGeometry(.124, .124, .135, 9, 1, true), '#fffdf4', { y: -.035, k: BRILHO }); o.add(new THREE.PlaneGeometry(.2, .13), '#fff', { y: -.035, z: .126, cel: LETRAS.cel('gota'), k: BRILHO }); o.cil(.055, .057, .07, 0, .23, 0, '#0b4fd0', { k: BRILHO, seg: 12 }); },
  bala(o) { o.caixa(.34, .42, .15, 0, -.02, 0, '#ff4f86', { r: .06, k: BRILHO }); o.caixa(.31, .05, .04, 0, .2, 0, '#ff86ab', { r: 0 }); o.add(new THREE.PlaneGeometry(.29, .22), '#ff4f86', { y: -.05, z: .077, cel: LETRAS.cel('balas'), k: BRILHO }); },
  picole(o) { o.caixa(.25, .15, .11, 0, -.07, 0, '#ff3f6e', { r: 0, k: BRILHO }); o.caixa(.25, .1, .11, 0, .05, 0, '#ffb02e', { r: 0, k: BRILHO }); o.caixa(.25, .15, .11, 0, .16, 0, '#ffe25a', { r: .05, k: BRILHO }); o.caixa(.055, .17, .03, 0, -.21, 0, '#f0c98a', { r: 0 }); },
  pano(o) { o.caixa(.45, .5, .06, 0, 0, 0, '#fffaf0', { r: .03 }); o.add(new THREE.PlaneGeometry(.44, .48), '#fff', { z: .032, cel: LETRAS.cel('galo') }); },
  carreg(o) { o.caixa(.23, .25, .13, 0, .08, 0, '#fffdf8', { r: .045, k: BRILHO }); par(s => o.caixa(.022, .07, .045, s * .05, .23, 0, CROMO, { r: 0, k: METAL })); o.toro(.13, .02, 0, -.13, 0, '#ff4f86', { seg: 16, rad: 4 }); },
};
function carrinho(quem = 'keila') {
  if (!ELENCO[quem] || !ELENCO[quem].jogo) quem = 'keila'; const E = ELENCO[quem], F = E.toldo || E.cor, F2 = quem === 'keila' ? AMAR : viva(E), tem = quem + 'Tem', g = new THREE.Group(), w = 2.1, d = 1.05;
  g.add(malha(guarda('carrinho_' + quem, () => obra(o => {
    const cel = LETRAS.cel(tem); o.caixa(w, .62, d, 0, .82, 0, F, { r: .09, k: BRILHO }); o.caixa(w + .012, .08, d + .012, 0, .62, 0, F2, { r: .03 }); o.caixa(w + .14, .07, d + .14, 0, 1.15, 0, '#fff6e3', { r: .03 }); o.add(new THREE.PlaneGeometry(1.5, .42), '#fff', { y: .885, z: d / 2 + .009, cel });
    par(s => { o.em({ x: s * .9, y: .9, z: d / 2 + .012 }, q => florzinha3(q, .085, F2, BRANCO)); o.add(new THREE.PlaneGeometry(.6, .168), '#fff', { x: s * (w / 2 + .008), y: .88, ry: s * PI / 2, cel }); });
    par(s => { for (const q of [1, -1]) { const x = s * (w / 2 - .28), z = q * (d / 2 + .06); o.toro(.36, .045, x, .38, z, BORRACHA, { seg: 32, rad: 7 }); if (q < 0) continue; o.toro(.31, .02, x, .38, z, CROMO, { seg: 28, rad: 6, k: METAL }); for (let i = 0; i < 4; i++) { const a = i * PI / 4; o.vara([x + Math.cos(a) * .31, .38 + Math.sin(a) * .31, z], [x - Math.cos(a) * .31, .38 - Math.sin(a) * .31, z], .011, CROMO, { k: METAL, lados: 4 }); } o.esf([.07, .07, .05], x, .38, z + .02, F2, { k: BRILHO, seg: 14 }); } });
    o.caixa(.09, .5, .09, 0, .28, .1, '#0b4da2', { r: .03 }); o.caixa(.34, .06, .24, 0, .04, .1, '#0b4da2', { r: .03 }); par(s => par(q => { o.vara([s * (w / 2 - .06), 1.15, q * (d / 2 - .07)], [s * (w / 2 - .06), 2.57, q * (d / 2 - .07)], .03, '#fff6e3', { lados: 8 }); o.esf(.045, s * (w / 2 - .06), 1.2, q * (d / 2 - .07), F2, { seg: 10, seg2: 7 }); }));
    const n = 12, W = w + .5, D = d + .62, cs = [F, '#fff6e3'], arco = t => 2.42 + .36 * Math.sin(Math.min(1, t * 1.18 + .02) * PI * .5);   // toldo listrado com babado
    for (let i = 0; i < n; i++) { const x0 = -W / 2 + i * W / n, x1 = x0 + W / n, cor = cs[i % 2], f = (s, t) => V(mix(x0, x1, s), arco(t) + .012 * Math.sin(s * PI), mix(D / 2, -D / 2, t)); o.add(remendo(f, 1, 8, 0), cor); o.add(remendo((s, t) => f(1 - s, t), 1, 4, .012), escurece(cor, .72)); o.em({ x: (x0 + x1) / 2, y: 2.35, z: D / 2 }, q => { q.caixa(W / n, .15, .025, 0, .02, 0, cor, { r: 0 }); q.add(new THREE.CylinderGeometry(W / n / 2, W / n / 2, .025, 12, 1, false, -PI / 2, PI), cor, { rx: PI / 2, y: -.05 }); }); }
    par(s => { const p = [], N = 9; for (let i = 0; i <= N; i++) p.push([mix(D / 2, -D / 2, i / N), arco(i / N)]); p.push([-D / 2, 2.36], [D / 2, 2.36]); o.add(chapa(arred(p, 0), .03, 0), F, { ry: -PI / 2, x: s * W / 2 }); }); o.caixa(W, .3, .03, 0, 2.6, -D / 2, F, { r: 0 });
    o.em({ y: 2.93, z: .2, rx: -.08 }, q => { q.caixa(1.86, .56, .09, 0, 0, 0, F2, { r: .04, k: BRILHO }); q.add(new THREE.PlaneGeometry(1.74, .49), '#fff', { z: .052, cel }); q.add(new THREE.PlaneGeometry(1.74, .49), '#fff', { z: -.052, ry: PI, cel }); par(s => q.vara([s * .7, -.26, -.02], [s * .7, -.42, -.05], .025, '#0b4da2')); for (let i = 0; i < 13; i++) q.esf(.034, -.9 + i * .15, .29, .02, i % 2 ? '#fff6d2' : '#ff9a1f', { seg: 7, seg2: 5, k: BRILHO }); });
    const B = [[-.68, '#12b5b0', ['bala', 'picole', 'bala']], [0, '#ffd400', ['pano', 'agua', 'agua']], [.68, '#ff4f86', ['carreg', 'agua', 'picole']]];
    for (const [x, cor, it] of B) o.em({ x, y: 1.25, z: .05, rx: .2 }, q => { q.caixa(.6, .05, .8, 0, 0, 0, cor, { r: 0 }); par(s => { q.caixa(.6, .13, .035, 0, .05, s * .4, cor, { r: .014 }); q.caixa(.035, .13, .8, s * .3, .05, 0, cor, { r: .014 }); }); it.forEach((nm, j) => { for (let i = 0; i < 2; i++) q.em({ x: -.13 + i * .26, y: .2, z: -.26 + j * .26, s: .55, rx: -.35, ry: (i - .5) * .3 }, MINI[nm]); }); });
    o.em({ x: w / 2 - .06, y: 1.52, z: d / 2 + .02, rx: -.1, rz: -.04 }, q => { q.caixa(.36, .48, .02, 0, .02, 0, '#fff', { r: 0 }); q.add(new THREE.PlaneGeometry(.345, .46), '#fff', { y: .02, z: .012, cel: LETRAS.cel('oferta') }); }); o.em({ x: -w / 2 + .04, y: 1.46, z: d / 2 + .02, rz: .05 }, q => { q.caixa(.4, .3, .02, 0, 0, 0, '#fff', { r: 0 }); q.add(new THREE.PlaneGeometry(.39, .28), '#fff', { z: .012, cel: LETRAS.cel('fiado') }); });
    const bs = ['#ffd400', '#0a9f55', '#ff4f86', '#0b8fe0', '#ff7a1a']; for (let i = 0; i < 11; i++) { const s = i / 10, x = mix(-W / 2, W / 2, s), y = 2.2 - Math.sin(s * PI) * .13; o.perfil([[-.07, 0], [.07, 0], [0, -.14]], .012, bs[i % 5], { x, y, z: D / 2 - .06, b: 0 }); }
    o.tubo([[-W / 2, 2.2, D / 2 - .06], [0, 2.06, D / 2 - .06], [W / 2, 2.2, D / 2 - .06]], .008, '#fffaf0', { rad: 3, seg: 14 });
    o.em({ x: w / 2 + .1, y: 1.75, z: -.15 }, q => { q.vara([0, -.55, 0], [.08, .3, .05], .014, '#fff6e3'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; q.esf([.1, .05, .02], .08 + Math.cos(a) * .12, .32 + Math.sin(a) * .12, .09, bs[i % 5], { rz: a + .5, ry: .5, seg: 9, seg2: 5 }); } q.esf(.03, .08, .32, .11, AMAR, { seg: 8, seg2: 5 }); });
    par(s => o.vara([s * .6, .98, -d / 2], [s * .6, 1.08, -d / 2 - .38], .028, '#0b4da2')); o.osso([-.62, 1.08, -d / 2 - .38], [.62, 1.08, -d / 2 - .38], .034, '#0b4da2');
  }, .5)), mestre('letras'))); g.userData.altura = 3.2; g.userData.quem = quem; return g;
}
/* ------------------------------------------------------------- peças de chão */
/* gomo de banana: tubo achatado que afina na ponta */
function _cascaObra(o) {
  const A = '#ffd21a', I = '#fff3b8', M = '#6b4318', n = 5;
  for (let i = 0; i < n; i++) { const L = [.40, .34, .38, .33, .37][i], cv = [.16, -.12, .1, -.18, .06][i]; o.em({ ry: i / n * TAU + .3 }, q => {
    const eixo = t => V(cv * t * t, .15 * Math.pow(1 - t, 1.6) + .012 + .05 * Math.max(0, t - .78) * 2.4, L * t), larg = t => .098 * Math.pow(Math.sin(PI * (.2 + t * .8)), .62) + .004, cor = (x, y, z) => z > L * .93 ? M : A;
    q.add(remendo((u, t) => { const p = eixo(1 - t), k = (u - .5) * 2; return V(p.x + k * larg(1 - t), p.y + .034 * (1 - k * k) + .006, p.z); }, 5, 9, 0), cor, { k: BRILHO }); q.add(remendo((u, t) => { const p = eixo(t), k = (u - .5) * 2; return V(p.x + k * larg(t), p.y, p.z); }, 2, 6, 0), I);
    for (const k of [-.45, .45]) q.tubo([.12, .45, .85].map(t => { const p = eixo(t); return V(p.x + k * larg(t), p.y + .034 * (1 - k * k) + .008, p.z); }), .006, '#d99a10', { rad: 3, seg: 6 }); q.esf([.03, .016, .035], cv * .98, .034, L * .985, M, { seg: 7, seg2: 5 });
  }); }
  o.esf([.075, .06, .075], 0, .155, 0, A, { k: BRILHO, seg: 12, seg2: 8 }); o.tubo([[0, .17, 0], [.015, .25, .01], [.05, .315, .02]], .026, '#e8b514', { rad: 6, seg: 7 }); o.esf([.032, .026, .032], .055, .325, .022, M, { seg: 8, seg2: 6 }); for (const [x, z] of [[.1, .16], [-.13, .1], [.05, -.2]]) o.esf([.018, .006, .012], x, .102, z, M, { seg: 6, seg2: 4 });
}
function casca() { const g = new THREE.Group(); g.add(malha(guarda('casca', () => obra(_cascaObra, 1)), mestre('letras'))); g.userData.altura = .33; return g; }
/* chiclete pisado: poça cor-de-rosa brilhante com a marca da sola, bolha e respingos */
function _pocaObra(o) {
  const R = '#ff5fa8', E = '#e23a86', M = '#d92f7d', raio = a => .60 + .11 * Math.sin(a * 3 + .5) + .08 * Math.sin(a * 5 + 2) + .035 * Math.sin(a * 9), alt = (x, z) => { const t = 1 - Math.hypot(x, z) / raio(Math.atan2(x, z)); return .008 + .055 * Math.pow(lim(t * 2.6), .6); };
  for (const [a, b, c] of [[0, .09, E], [.09, .24, R], [.24, 1, '#ff74b5']]) o.add(remendo((u, t) => { const q = u * TAU, r = raio(q) * (1 - mix(a, b, t)), x = Math.sin(q) * r, z = Math.cos(q) * r; return V(x, alt(x, z), z); }, 44, b < .1 ? 1 : b < .3 ? 2 : 3, 0), c, { k: BRILHO });
  const sola = (cx, cz, rx, rz, dz) => o.em({ ry: .5 }, q => { const f = (u, t) => { const a = u * TAU, x = cx + Math.sin(a) * rx * (1 - t), z = cz + Math.cos(a) * rz * (1 - t) + (dz || 0); return V(x, .071, z); }; q.add(remendo(f, 20, 1, 0), M, { k: BRILHO }); }); sola(-.03, .13, .13, .2); sola(-.03, -.2, .1, .115);
  o.em({ ry: .5 }, q => { for (let i = 0; i < 5; i++) q.caixa(.2 - Math.abs(i - 2) * .025, .006, .026, -.03, .074, .015 + i * .06, '#ff9fcb', { r: 0, k: BRILHO }); for (let i = 0; i < 2; i++) q.caixa(.14, .006, .026, -.03, .074, -.235 + i * .065, '#ff9fcb', { r: 0, k: BRILHO }); });
  for (const [a, r, s] of [[.5, .80, .07], [2.1, .84, .055], [3.6, .78, .08], [5.2, .82, .05], [1.3, .85, .038], [4.4, .84, .042]]) o.esf([s, .035, s], Math.sin(a) * r, .012, Math.cos(a) * r, R, { k: BRILHO, seg: 12, seg2: 6 });
  o.esf([.17, .16, .17], .33, .1, .1, '#ff8cc4', { k: BRILHO, seg: 18, seg2: 11 }); o.esf([.05, .03, .025], .28, .235, .15, '#fff0f8', { k: BRILHO, rx: -.5, rz: .4, seg: 8, seg2: 5 }); o.esf([.09, .08, .09], .34, .08, -.14, '#ff8cc4', { k: BRILHO, seg: 12, seg2: 8 });
  for (const [x, z, a, w] of [[-.36, .2, .9, .1], [-.40, -.08, 1.4, .06], [.12, -.44, .1, .1], [-.14, .5, .2, .07]]) o.esf([w, .008, .024], x, alt(x, z) + .003, z, '#ffe3f1', { ry: a, k: BRILHO, seg: 8, seg2: 4 });
}
/* caixote de feira cheio, 2,3 x 1 x 1 m, para fechar uma passagem */
function caixote() {
  const g = new THREE.Group(); g.add(malha(guarda('caixote', () => obra(o => {
    const w = 2.3, l = 1.0, h = .66, M = '#e2ab66', E = '#b9773a', rip = LETRAS.cel('ripas'); o.somb = true; o.caixa(w - .1, h - .12, l - .1, 0, h / 2, 0, '#5f8a2c', { r: 0 }); o.somb = false;
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { o.caixa(w, .17, .04, 0, .12 + i * .215, s * (l / 2 - .02), i % 2 ? '#edbd80' : M, { r: 0 }); o.caixa(.04, .17, l - .06, s * (w / 2 - .02), .12 + i * .215, 0, i % 2 ? '#d99f58' : M, { r: 0 }); } for (const x of [-w / 2 + .07, 0, w / 2 - .07]) { o.caixa(.12, h, .035, x, h / 2, s * (l / 2 + .012), E, { r: 0 }); if (x) for (const y of [.13, .55]) o.add(new THREE.OctahedronGeometry(.02, 0), '#6b4318', { x, y, z: s * (l / 2 + .035) }); } o.caixa(.12, h, .035, s * (w / 2 + .0), h / 2, 0, E, { r: 0, ry: PI / 2 }); for (const x of [-.56, .56]) o.add(new THREE.PlaneGeometry(.78, .29), '#fff1d2', { x, y: .335, z: s * (l / 2 + .006), ry: s > 0 ? 0 : PI, cel: LETRAS.cel('caixoteLetra') }); }
    const mel = (x, y, z, r, rz, ry = 0) => o.em({ x, y, z, rz, ry }, q => q.add(new THREE.SphereGeometry(r, 10, 7), (a, b, c) => Math.cos(Math.atan2(c, a) * 5) > 0 ? '#0a6b2c' : '#7ed04a', { s: [1, 1.2, 1], k: BRILHO })), r = sorteador(9);
    mel(-.86, .70, -.2, .24, 1.2, .3); mel(-.88, .68, .24, .22, 1.4, -.5); mel(-.5, .66, .26, .2, 1.1, .9); mel(-.46, .64, -.24, .2, 1.5, 0);
    o.em({ x: -.62, y: .78, z: .02, rx: -.42, ry: .2 }, q => { q.add(new THREE.CylinderGeometry(.21, .21, .08, 14, 1, false, PI / 2, PI), '#0f8a3c', { rx: PI / 2 }); for (const e of [1, -1]) { q.add(new THREE.CircleGeometry(.188, 12, 0, PI), '#fffaf0', { z: e * .042, ry: e > 0 ? 0 : PI }); q.add(new THREE.CircleGeometry(.172, 12, 0, PI), '#ff3b4e', { z: e * .045, ry: e > 0 ? 0 : PI }); } for (const [x, y] of [[-.09, .05], [0, .1], [.09, .05]]) q.add(new THREE.OctahedronGeometry(.016, 0), '#2a1410', { x, y, z: .046 }); });
    for (let i = 0; i < 23; i++) { const alto = i > 15, a = alto ? i - 16 : i, x = alto ? -.12 + (a % 4) * .17 + (a > 3 ? .08 : 0) : -.24 + (a % 4) * .2 + (a >> 2) % 2 * .06, z = alto ? -.12 + (a >> 2) * .2 : -.36 + (a >> 2) * .24, y = alto ? .83 : .69; o.add(new THREE.SphereGeometry(.114, 7, 4), ['#ff8a1a', '#ffa22e', '#ff7a10'][i % 3], { x: x + r() * .03, y: y + r() * .03, z: z + r() * .03, ry: r() * 3, k: BRILHO }); if (alto && a % 2) o.add(new THREE.OctahedronGeometry(.06, 0), '#17a047', { x, y: y + .13, z, s: [1.3, .35, .7] }); }
    for (const [x, z, e] of [[.68, .22, 1], [.98, .2, .92], [.70, -.24, .96], [.99, -.22, 1]]) o.em({ x, y: .66, z, s: e * .235 }, q => { q.add(new THREE.IcosahedronGeometry(.78, 1), '#d3f58a', { y: .25 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + x; q.esf([.6, .66, .14], Math.sin(a) * .7, .2, Math.cos(a) * .7, i % 2 ? '#3fb548' : '#74d64e', { ry: a, rx: .45, seg: 10, seg2: 6, ordem: 'YXZ' }); } });
    for (let i = 0; i < 4; i++) o.tubo([[.34 + i * .06, .80, .47], [.30 + i * .065, .93, .34], [.33 + i * .06, .96, .18], [.42 + i * .03, .93, .06]], .04, i % 2 ? '#ffd21a' : '#ffbe00', { rad: 5, seg: 8, k: BRILHO }); o.esf(.05, .47, .93, .04, '#6b4318', { seg: 8, seg2: 5 });
  }, .5)), mestre('letras'))); g.userData.altura = 1; return g;
}
function poca() { const g = new THREE.Group(); g.add(malha(guarda('poca', () => obra(_pocaObra, 1)), mestre('letras'))); g.userData.altura = .26; return g; }
function florPeca(o, x, y, z, r, cor) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + PI / 2; o.esf([r * .5, r * .5, .012], x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, z, cor, { seg: 9, seg2: 6 }); } o.esf([r * .38, r * .38, .018], x, y, z + .004, BRANCO, { seg: 9, seg2: 6 }); }
/* ---------------------------------------------------------------- carros
   Orçamento: carro comum <= 4.500 triângulos com motorista e rodas; ônibus e caminhão <= 7.000; moto <= 3.000. */
const TIPOS = { hatch: { len: 4.0, w: 1.95, h: 1.6 }, sedan: { len: 4.6, w: 1.95, h: 1.55 }, suv: { len: 4.7, w: 2.1, h: 1.95 }, taxi: { len: 4.5, w: 1.95, h: 1.75 }, fusquinha: { len: 3.8, w: 1.85, h: 1.6 }, van: { len: 5.0, w: 2.15, h: 2.35 }, onibus: { len: 9.6, w: 2.45, h: 3.1 }, caminhao: { len: 8.4, w: 2.35, h: 3.1 }, picape: { len: 5.0, w: 2.0, h: 1.75 }, bonde: { len: 14.5, w: 2.4, h: 3.2 }, moto: { len: 2.1, w: .75, h: 1.75 } };
const ESTOFADO = '#d8b38a', PAINEL = '#46506e', VIDRO = '#123c5c', PISCA = 'lantA', CINZA = '#3f4860';
/* roda com a face de fora em +x: pneu torneado + calota pintada */
function geoRoda(r, w, est) {
  return guarda(`roda${r}_${w}_${est}`, () => obra(o => {
    const P = (a, b) => new THREE.Vector2(a * r, b * w / 2); o.add(new THREE.LatheGeometry([P(.97, -.9), P(1, .5), P(.93, .9), P(.74, 1)], 16), BORRACHA, { rz: -PI / 2 });
    o.add(new THREE.CircleGeometry(r * .78, 16), '#fff', { ry: PI / 2, x: w / 2 + .004, cel: LETRAS.cel(est), k: BRILHO }); if (est === 'rodaMoto') o.add(new THREE.CircleGeometry(r * .78, 16), '#fff', { ry: -PI / 2, x: -w / 2 - .004, cel: LETRAS.cel(est), k: BRILHO });
    if (est === 'rodaCaminhao') o.cone(r * .24, .12, w / 2 + .05, 0, 0, VERM, { rz: -PI / 2, k: BRILHO, seg: 8 });
  }));
}
/* ---- peças que se moldam à lataria ---- */
const squa = (s, t, k = .4) => [s * Math.sqrt(1 - t * t * k), t * Math.sqrt(1 - s * s * k)];
let CASCO = null; function corpo(o, B, cor = TINTA, op = {}) { CASCO = B; const y0 = B.c.reduce((m, s) => Math.min(m, s[1]), 9); o.add(B.geo(), cor, { degrade: B.pe = [y0, y0 + .42, .62], somb: true, ...op }); }
const _parte = (pts, m) => pts.flatMap((p, i) => { if (!i) return [p]; const a = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / m)); return Array.from({ length: n }, (_, k) => [mix(a[0], p[0], (k + 1) / n), mix(a[1], p[1], (k + 1) / n)]); });
const vaoTopo = (o, B, pts, op = {}) => fita(o, _parte(pts, .3).map(([x, z]) => V(x, B.topo(x, z), z)), V(0, 1, 0), op.larg || .02, op.cor || TINTA, { tom: .36, ...op });
const vaoLado = (o, B, s, pts, op = {}) => fita(o, _parte(pts, op.passo || .22).map(([z, y]) => V(s * B.lado(y, z), y, z)), V(s, 0, 0), op.larg || .02, op.cor || TINTA, { tom: .36, ...op });
function faixaFrente(o, B, y, xm, r, cor, op = {}) { const n = op.n || 8, p = []; for (let i = 0; i <= n; i++) { const x = mix(-xm, xm, i / n); p.push(V(x, y, op.tras ? B.cauda(x, y) - (op.sai ?? .012) : B.nariz(x, y) + (op.sai ?? .012))); } o.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n + 1, r, op.rad || 5), cor, { k: op.k ?? BRILHO, tom: op.tom }); }
/* figura do atlas moldada no nariz (grade, sorriso, emblema) */
function nariz(o, B, x0, w, y0, y1, cel, op = {}) { o.add(remendo((u, t) => { const x = x0 + (u - .5) * w * (op.tras ? -1 : 1), y = mix(y0, y1, t); return V(x, y, op.tras ? B.cauda(x, y) : B.nariz(x, y)); }, op.nx || 6, op.ny || 2, op.e ?? .012), op.cor || TINTA, { cel: LETRAS.cel(cel), k: op.cor ? BRILHO : PINTURA, degrade: B.pe }); }
/* cúpula pintada: farol, lanterna, botão */
const _cup = {}; function cupula(n) { if (_cup[n]) return _cup[n]; const p = [0, 0, 1], u = [.5, .5], N = [0, 0, 1], ix = []; for (const [r, z, k] of [[.62, .78, .42], [1, 0, .95]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); p.push(c * r, s * r, z); u.push(.5 + c * r * .5, .5 + s * r * .5); N.push(c * k, s * k, Math.sqrt(1 - k * k)); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(0, 1 + i, 1 + j, 1 + i, 1 + n + i, 1 + n + j, 1 + i, 1 + n + j, 1 + j); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return _cup[n] = g; }
function farol(o, l, x, y, z, a, b, op = {}) {
  const cel = op.cel || 'farol', n = op.n || (cel === 'farol' ? 12 : 7), e = { x, y, z, rx: op.rx || 0, ry: op.ry || 0, rz: op.rz || 0, s: [a, b, op.alt ?? Math.min(a, b) * .42] }; o.add(cupula(n), '#fff', { ...e, cel: LETRAS.cel(cel), k: BRILHO });
  l.add(cupula(n), cel === 'farol' ? (X, Y) => Math.hypot(X, Y) < .3 ? '#ffffff' : '#fff0b8' : cel === 'lantV' ? '#ff4b3c' : '#ffb347', { ...e, s: [a * .86, b * .86, e.s[2] + .02], z: z + (op.tras ? -.004 : .004) });
}
const lanterna = (o, l, x, y, z, a, b, op = {}) => farol(o, l, x, y, z, a, b, { cel: 'lantV', ...op });
function placa(o, n, x, y, z, op = {}) { o.add(new THREE.PlaneGeometry(.46, .165), '#fff', { x, y, z, ry: op.tras ? PI : 0, rx: op.rx || 0, cel: LETRAS.cel('placa' + n % PLACAS.length), k: BRILHO }); }
const _colaLado = (B, s, z0, z1, y0, y1) => (u, t) => { const z = s > 0 ? mix(z0, z1, u) : mix(z1, z0, u), y = mix(y0, y1, t); return V(s * B.lado(y, z), y, z); };
function colaLado(o, B, z0, z1, y0, y1, cel, op = {}) { for (const s of op.lados || [1, -1]) o.add(remendo(_colaLado(B, s, z0, z1, y0, y1), op.nx || 5, op.ny || 3, op.e || .007), op.cor || TINTA, { cel: cel && LETRAS.cel(cel), k: op.k ?? (op.cor ? BRILHO : PINTURA), tom: op.tom, degrade: B.pe }); }
function colaTopo(o, B, x0, x1, z0, z1, cel, op = {}) { o.add(remendo((u, t) => { const x = mix(x0, x1, u), z = mix(z0, z1, t); return V(x, B.topo(x, z), z); }, op.nx || 4, op.ny || 5, op.e || .013), op.cor || TINTA, { cel: cel && LETRAS.cel(cel), k: op.k ?? (op.cor ? BRILHO : PINTURA), tom: op.tom }); }
function pintaBola(o, B, x, z, r, cor) { o.add(remendo((u, t) => { const a = u * TAU, q = r * t, X = x + Math.cos(a) * q, Z = z - Math.sin(a) * q; return V(X, B.topo(X, Z), Z); }, 10, 1, .012), cor, { k: BRILHO }); }
/* caixa de roda escura + paralama estufado que abraça o pneu */
function rodado(o, B, R) {
  const L = Math.abs(R.zr - R.zf) + R.r * 1.4; o.caixa(B.lado(R.r, R.zf) * 1.7, .2, L, 0, .26, (R.zf + R.zr) / 2, '#23262f', { r: 0, somb: true });
  for (const z of [R.zf, R.zr]) par(s => {
    let m = 0; for (const [a, b] of [[0, 0], [.8, 0], [-.8, 0], [0, .9], [.6, .6], [-.6, .6]]) m = Math.max(m, B.lado(R.r + b * R.r, z + a * R.r)); const x = m + .006, n = 9, q = R.r + .065, a0 = -Math.asin(lim((R.r - .27) / q)), a1 = PI - a0, p = [], ix = [], fan = [0, 0, 0];
    for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n), c = Math.cos(a), t = Math.sin(a); const f = Math.min(1, .35 + Math.min(i, n - i) * .45); for (const [r, d] of [[q, 0], [q + .035 * f, .04 * f], [q + .115 * f, -.045]]) { const Z = z + c * r, tp = B.em(Z)[2], Y = Math.min(R.r + t * r, tp - (d < 0 ? .05 : .04)); p.push(s * (d < 0 ? Math.min(d, B.lado(Y, Z) - x - .012) : d), Y - R.r, c * r); } if (i) { const k = i * 3; for (const j of [0, 1]) ix.push(k - 3 + j, k + j, k - 2 + j, k - 2 + j, k + j, k + 1 + j); } }
    const f = ix.slice(); if (s < 0) for (let i = 0; i < f.length; i += 3) { const t = f[i]; f[i] = f[i + 1]; f[i + 1] = t; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(f); g.computeVertexNormals(); if (g.attributes.normal.getX(4) * s < 0) { for (let i = 0; i < f.length; i += 3) { const t = f[i]; f[i] = f[i + 1]; f[i + 1] = t; } g.setIndex(f); g.computeVertexNormals(); }
    if (R.para !== false) o.add(g, R.para || TINTA, { x: s * x, y: R.r, z, k: R.para ? BRILHO : PINTURA, somb: true });
    o.add(new THREE.CircleGeometry(q + .01, 12, a0, a1 - a0), '#1d202a', { x: s * (x + .003), y: R.r, z, ry: s * PI / 2, somb: true }); R.x = x;
  });
}
/* capota: laterais, para-brisa e vidro traseiro com moldura de verdade; devolve os vidros que abrem */
function capota(o, v, c) {
  const X = y => mix(c.xb, c.xt, (y - c.yb) / (c.yt - c.yb)), P = (s, y, z) => V(s * X(y), y, z), y0 = c.yb + (c.m0 ?? .05), y1 = c.yt - (c.m1 ?? .06), esp = c.esp || .07, abre = [], qo = { esp, r: c.r ?? .1, cor: c.cor, k: c.cor ? BRILHO : undefined, vedacao: c.vedacao };
  const vidro = q => v.add(q.geo, VIDRO, { m: q.m, k: c.alfa ?? .2 });
  par(s => {
    const q = s > 0 ? [P(1, c.yb, c.fb), P(1, c.yb, c.rb), P(1, c.yt, c.rt), P(1, c.yt, c.ft)] : [P(-1, c.yb, c.rb), P(-1, c.yb, c.fb), P(-1, c.yt, c.ft), P(-1, c.yt, c.rt)];
    for (const g of quadro(o, q, c.lat.map(w => { const a = w.y0 ?? y0, b = w.y1 ?? y1, L = [[w.b0, a], [w.b1, a], [w.t1 ?? w.b1, b], [w.t0 ?? w.b0, b]]; return { r: w.r, w, pts: (s > 0 ? L : [L[1], L[0], L[3], L[2]]).map(([z, y]) => P(s, y, z)) }; }), qo)) {
      if (s > 0 && g.f.w.abre) { const p = g.f.pts, ct = p.reduce((a, b) => a.add(b), V()).multiplyScalar(.25); abre.push({ ...g, centro: ct, alt: p[3].distanceTo(p[0]), nome: g.f.w.abre }); } else vidro(g);
    }
  });
  const pano = (q, mx, m0, m1, brilho) => { const B2 = (a, b, k) => a.clone().lerp(b, k), em = (s, t) => B2(B2(q[0], q[1], s), B2(q[3], q[2], s), t); for (const g of quadro(o, q, [{ r: c.rp ?? .13, pts: [em(mx, m0), em(1 - mx, m0), em(1 - mx, 1 - m1), em(mx, 1 - m1)] }], qo)) { vidro(g); if (brilho) for (const [a, b] of [[.12, .22], [.26, .3]]) { const w = mix(mx, 1 - mx, a), z = mix(mx, 1 - mx, b), L = [em(w, m0 + .07), em(z, m0 + .07), em(z + .1, 1 - m1 - .06), em(w + .1, 1 - m1 - .06)].map(p => { const d = p.clone().sub(q[0]), U = q[1].clone().sub(q[0]).normalize(); return [d.dot(U), d.dot(g.W)]; }); const f = new THREE.ShapeGeometry(arred(L, 0)); f.translate(0, 0, -esp * .4 + .006); v.add(f, '#ffffff', { m: g.m, k: .24 }); } } };
  pano([V(-c.xb, c.yb, c.fb), V(c.xb, c.yb, c.fb), V(c.xt, c.yt, c.ft), V(-c.xt, c.yt, c.ft)], c.pmx ?? .055, c.pm0 ?? .05, c.pm1 ?? .09, true);
  pano([V(c.xb, c.yb, c.rb), V(-c.xb, c.yb, c.rb), V(-c.xt, c.yt, c.rt), V(c.xt, c.yt, c.rt)], c.tmx ?? .09, c.tm0 ?? .12, c.tm1 ?? .14, false);
  const r = c.col ?? .035, d = r * .72, cc = c.cor || TINTA, k = c.cor ? BRILHO : PINTURA; par(s => { o.vara([s * (c.xb - d), c.yb, c.fb - d], [s * (c.xt - d), c.yt, c.ft - d], r, cc, { k, lados: 7 }); o.vara([s * (c.xb - d), c.yb, c.rb + d], [s * (c.xt - d), c.yt, c.rt + d], r, cc, { k, lados: 7 }); });
  return abre;
}
function limpador(o, c, pares) { const U = V(0, c.yt - c.yb, c.ft - c.fb).normalize(), N = V(0, -U.z, U.y), p = (x, t) => V(x, c.yb, c.fb).addScaledVector(U, t).addScaledVector(N, .03); for (const [x, dx, L] of pares) { o.vara(p(x, .02), p(x + dx * .7, L * .7), .012, PRETO, { lados: 3 }); o.vara(p(x + dx * .35, L * .35), p(x + dx * 1.3, L * 1.15), .017, PRETO, { lados: 3 }); } }
function dentro(o, c) {                                                 // bancos, volante e painel
  const y = c.yb, w = c.xb * 1.86, z0 = c.fb, z1 = c.rb, e = c.estofado || ESTOFADO, zs = c.banco; { const p = Math.max(...[.15, .5, .85].map(k => CASCO.topo(0, mix(z0, z1, k)))) + .008; o.caixa(w, .1, z0 - z1 - .16, 0, p - .05, (z0 + z1) / 2, PAINEL, { r: 0 }); } o.caixa(w * .96, .1, .3, 0, y + .06, z0 - .22, '#5b678c', { r: .04 });
  par(s => o.caixa(.42, .54, .14, s * c.bx, y + .22, zs - .26, e, { r: .05, rx: -.12 })); if (c.atras) o.caixa(w * .8, .36, .14, 0, y + .17, c.atras, e, { r: .05, rx: -.15 }); o.toro(.145, .021, c.bx, y + .16, zs + .33, PRETO, { rx: -.5, seg: 20, rad: 8 }); o.vara([c.bx - .13, y + .16, zs + .33], [c.bx + .13, y + .16, zs + .33], .018, PRETO, { lados: 3 });
}
function retrovisor(o, x, y, z, op = {}) { par(s => { o.esf([.085, .07, .055], s * (x + .075), y + .015, z, op.cor || TINTA, { k: op.k ?? (op.cor ? BRILHO : PINTURA), seg: 14, seg2: 10 }); o.vara([s * (x - .06), y - .03, z], [s * (x + .05), y, z], .02, PRETO, { lados: 3 }); }); }
function macaneta(o, B, zs, y) { for (const z of zs) par(s => o.caixa(.025, .03, .13, s * (B.lado(y, z) + .008), y, z, CROMO, { k: METAL, r: 0 })); }
function portas(o, B, zs, y0, y1) { par(s => { for (const z of zs) vaoLado(o, B, s, [[z, y1], [z, (y0 + y1) / 2], [z, y0]]); vaoLado(o, B, s, zs.map(z => [z, y0])); }); }
function capo(o, B, xf, zf, xr, zr) { const m = (mix(xr, xf, .5)); vaoTopo(o, B, [[-xr, zr], [-m, mix(zr, zf, .5)], [-xf, zf - .05], [-xf * .75, zf], [0, zf + .02], [xf * .75, zf], [xf, zf - .05], [m, mix(zr, zf, .5)], [xr, zr]]); }

/* ---- enfeites de teto (só em parte dos carros) ---- */
const TETO = {
  rack(o, T, z0, z1, x, travas = 2) { const y = T.topo(x, (z0 + z1) / 2) + .07; par(s => { o.vara([s * x, y, z0], [s * x, y, z1], .024, CROMO, { k: METAL }); for (const z of [z0 - .05, z1 + .05]) o.vara([s * x, y - .12, z], [s * x, y, z], .02, PRETO, { lados: 3 }); }); for (let i = 0; i < travas; i++) { const z = mix(z0, z1, (i + .5) / travas); o.vara([-x, y, z], [x, y, z], .02, CROMO, { k: METAL, lados: 4 }); } return y; },
  malas(o, T, z) { const y = TETO.rack(o, T, z + .5, z - .52, .56) - .02, m = (x, zz, w, h, d, c, c2, ry) => o.em({ x, y: y + .03 + h / 2, z: zz, ry }, k => { k.caixa(w, h, d, 0, 0, 0, c, { r: .05, k: BRILHO, somb: true }); for (const a of [-.28, .28]) k.caixa(.045, h + .012, d + .014, a * w, 0, 0, c2, { r: 0 }); }); m(-.24, z + .1, .54, .2, .42, '#c4672c', '#ffe0a8', .06); m(.3, z + .02, .44, .26, .5, '#12b5b0', '#fff6e3', -.12); m(-.22, z - .34, .5, .24, .3, '#ffd400', '#e4002b', .02); o.vara([.04, y + .14, z - .4], [.56, y + .14, z - .4], .09, '#ff5c93', { lados: 8, tampa: 1 }); },
  prancha(o, T, z) { const y = TETO.rack(o, T, z + .42, z - .48, .55) + .05, f = (w, l, h, c, zz = 0) => { const g = new THREE.SphereGeometry(1, 14, 5); o.add(g, c, { s: [w, .034 + h, l], x: .04, y, z: z - .06 + zz, k: BRILHO, somb: !h }); }; f(.27, 1.05, 0, '#fff6e3'); f(.055, 1.0, .004, VERM); f(.2, .3, .003, '#12b5b0', .55); },
  gato(o, T, x, z) { const y = T.topo(x, z), c = '#ff9f3f', b = '#fff0d8'; o.em({ x, y, z, ry: .5 }, q => { q.esf([.18, .11, .25], 0, .085, 0, c, { seg: 20 }); for (let i = 0; i < 3; i++) q.esf([.14, .03, .025], 0, .178 - Math.abs(i - 1) * .02, -.1 + i * .08, '#d8701c', { seg: 10, seg2: 8 }); q.esf([.11, .095, .1], .03, .13, .25, c, { seg: 18 }); q.esf([.05, .035, .03], .03, .1, .34, b, { seg: 10, seg2: 8 }); par(s => q.cone(.04, .08, .03 + s * .065, .225, .24, c, { rz: -s * .25, seg: 8 })); q.tubo([[.1, .06, -.2], [.25, .05, -.12], [.26, .05, .08], [.16, .05, .2]], .036, c, { rad: 9, seg: 12 }); }); },
  bici(o, T, z) { const y = TETO.rack(o, T, z + .42, z - .48, .55); o.em({ y: y + .03, z }, q => { for (const a of [.46, -.46]) { q.toro(.3, .028, 0, .3, a, BORRACHA, { ry: PI / 2, seg: 20, rad: 7, somb: true }); for (let i = 0; i < 3; i++) { const g = i * PI / 3; q.vara([0, .3 + Math.sin(g) * .28, a + Math.cos(g) * .28], [0, .3 - Math.sin(g) * .28, a - Math.cos(g) * .28], .008, CROMO, { k: METAL, lados: 3 }); } } const L = (a, b) => q.vara(a, b, .025, '#ff4f86', { k: BRILHO }); L([0, .3, .46], [0, .74, .34]); L([0, .62, .35], [0, .3, -.02]); L([0, .62, .35], [0, .62, -.16]); L([0, .66, -.17], [0, .3, -.02]); L([0, .3, -.02], [0, .3, -.46]); L([0, .3, -.46], [0, .6, -.16]); q.vara([-.2, .75, .34], [.2, .75, .34], .022, PRETO); q.caixa(.12, .05, .2, 0, .67, -.18, PRETO, { r: 0 }); q.caixa(.18, .13, .14, 0, .68, .48, '#ffd400', { r: .03, k: BRILHO }); }); },
  solar(o, T, z0, z1, w = .42) { o.add(remendo((u, t) => { const [a, b] = squa(u * 2 - 1, t * 2 - 1, .3), x = a * w * 1.08, z = mix(z0 + .03, z1 - .03, (b + 1) / 2); return V(x, T.topo(x, z), z); }, 4, 4, .006), PRETO); o.add(remendo((u, t) => { const [a, b] = squa(u * 2 - 1, t * 2 - 1, .3), x = a * w, z = mix(z0, z1, (b + 1) / 2); return V(x, T.topo(x, z), z); }, 4, 4, .012), '#1d3b56', { k: METAL }); },
  listras(o, T, B, z0, z1, h0, h1, cor, x = .16, w = .09) { for (const s of [-x, x]) { colaTopo(o, T, s - w, s + w, z0, z1, null, { cor, nx: 1, ny: 5 }); colaTopo(o, B, s - w, s + w, h0, h1, null, { cor, nx: 1, ny: 5 }); } },
};
/* capota + teto; c.corTeto pinta o teto de outra cor (capota de vinil, saia e blusa) */
function habitaculo(o, v, c, te) { const abre = capota(o, v, c), T = new Casco(te, { e: c.eTeto || 3.4, n: 18, afina: .1 }); o.add(T.geo(), c.corTeto || TINTA, { k: c.corTeto ? BRILHO : PINTURA, somb: true }); dentro(o, c); if (c.frisos !== false && !c.cor) { const a = te[2][0], b = te[te.length - 3][0], x = te[2][3] * .74; for (const s of [-x, x]) vaoTopo(o, T, [[s, a], [s, b]], { tom: .72, larg: .03, sai: .008 }); } return [abre, T]; }

/* cada tipo desenha em o (lataria), v (vidro), l (luz acesa) e diz onde ficam rodas e motorista */
const MONTA = {
  /* dois volumes: nariz curto, teto comprido e traseira em pé */
  hatch(o, v, l, n) {
    const B = new Casco([[0, .40, .74, .76], [-.05, .30, .85, .87], [-.18, .25, .92, .94], [-.5, .22, .965, .965], [-1.2, .21, 1.0, .97], [-3.0, .21, 1.02, .97], [-3.7, .23, 1.01, .95], [-3.92, .29, .96, .88], [-4, .40, .86, .78]], { n: 24 }); corpo(o, B);
    const c = { xb: .89, xt: .74, yb: .95, yt: 1.52, fb: -.82, ft: -1.36, rt: -3.66, rb: -3.92, corTeto: n === 1 ? '#2b3244' : n === 2 ? '#fff6e3' : null, lat: [{ b0: -1.16, b1: -2.2, t0: -1.52, abre: 'mot', r: .11 }, { b0: -2.34, b1: -3.68, t1: -3.52, r: .14 }], banco: -1.56, bx: .41, atras: -3.1 };
    const [abre, T] = habitaculo(o, v, c, [[-1.24, 1.45, 1.52, .62], [-1.34, 1.44, 1.575, .735], [-1.8, 1.44, 1.615, .785], [-3.2, 1.44, 1.615, .785], [-3.72, 1.44, 1.59, .76], [-3.92, 1.46, 1.55, .66]]), R = { r: .37, w: .26, zf: -.74, zr: -3.24, est: n === 1 || n === 4 ? 'rodaRaios' : 'rodaCalota' }; rodado(o, B, R);
    par(s => { farol(o, l, s * .63, .735, B.nariz(s * .63, .735) - .012, .17, .16, { ry: s * .42, rx: -.18 }); farol(o, l, s * .66, .47, B.nariz(s * .66, .47) - .005, .075, .045, { cel: PISCA, ry: s * .4 }); lanterna(o, l, s * .78, .8, B.cauda(s * .78, .8) + .01, .09, .17, { ry: PI - s * .4, tras: 1 }); });
    nariz(o, B, 0, .66, .55, .76, 'grSorriso'); nariz(o, B, 0, 1.0, .33, .43, 'grFavo', { nx: 4, ny: 1 }); faixaFrente(o, B, .30, .82, .04, CINZA, { k: FOSCO }); faixaFrente(o, B, .42, .84, .06, CINZA, { tras: 1, k: FOSCO, n: 5, rad: 4 }); placa(o, n, 0, .385, B.nariz(0, .385) + .03); placa(o, n, 0, .66, B.cauda(0, .66) - .012, { tras: 1 });
    capo(o, B, .6, -.16, .82, -.82); portas(o, B, [-1.04, -2.27, -2.86], .34, .94); macaneta(o, B, [-2.12, -2.42], .85); retrovisor(o, .89, 1.05, -1.22, { cor: c.corTeto }); limpador(o, c, [[.12, .28, .34], [-.42, .28, .34]]); o.vara([.5, T.topo(.5, -3.4), -3.4], [.55, 1.86, -3.68], .011, PRETO, { lados: 3 }); o.caixa(1.24, .05, .22, 0, 1.555, -3.88, c.corTeto || TINTA, { r: .02, tom: .94, k: c.corTeto ? BRILHO : PINTURA });
    if (n === 1) TETO.solar(o, T, -1.7, -2.9, .5); if (n === 3) TETO.prancha(o, T, -2.6);
    if (n === 4) { o.em({ y: T.topo(0, -2.3) + .1, z: -2.3 }, q => { q.caixa(1.06, .27, .16, 0, .05, 0, AMAR, { r: .04, k: BRILHO }); q.add(new THREE.PlaneGeometry(.99, .235), '#fff', { y: .05, z: .083, cel: LETRAS.cel('aprendiz') }); }); colaLado(o, B, -.95, -3.3, .56, .7, null, { cor: AMAR, nx: 6, ny: 1 }); }
    if (n === 5) TETO.gato(o, T, -.25, -2.3); return { R, abre, mot: [c.bx, c.yb - .02, c.banco, 1.06] };
  },
  /* três volumes: capô comprido, cabine curta e porta-malas de verdade */
  sedan(o, v, l, n) {
    const B = new Casco([[0, .40, .66, .78], [-.05, .30, .77, .89], [-.2, .25, .84, .95], [-.7, .22, .89, .965], [-1.5, .21, .93, .97], [-3.4, .21, .955, .97], [-4.2, .23, .95, .955], [-4.5, .28, .92, .9], [-4.6, .38, .82, .8]], { n: 24, e: 5.4 }); corpo(o, B);
    const c = { xb: .87, xt: .66, yb: .89, yt: 1.42, fb: -1.42, ft: -2.02, rt: -2.96, rb: -3.52, corTeto: n === 1 ? '#fff0cf' : n === 2 ? '#30384c' : null, lat: [{ b0: -1.82, b1: -2.44, t0: -2.2, abre: 'mot' }, { b0: -2.56, b1: -3.2, t1: -2.86, r: .11 }], banco: -2.2, bx: .4, atras: -2.96, estofado: '#ecdcc0' };
    const [abre, T] = habitaculo(o, v, c, [[-1.88, 1.36, 1.42, .55], [-1.98, 1.35, 1.475, .66], [-2.3, 1.35, 1.525, .715], [-2.75, 1.35, 1.525, .715], [-3.04, 1.35, 1.48, .66], [-3.16, 1.36, 1.43, .56]]), R = { r: .36, w: .25, zf: -.86, zr: -3.74, est: 'rodaRaios' }; rodado(o, B, R);
    par(s => { farol(o, l, s * .66, .675, B.nariz(s * .66, .675) - .01, .2, .09, { ry: s * .42, rx: -.2, rz: s * .08 }); farol(o, l, s * .68, .45, B.nariz(s * .68, .45) - .004, .07, .045, { cel: PISCA, ry: s * .4 }); lanterna(o, l, s * .64, .76, B.cauda(s * .64, .76) + .01, .2, .085, { ry: PI - s * .3, tras: 1 }); });
    nariz(o, B, 0, .8, .50, .70, 'grBarras'); faixaFrente(o, B, .36, .87, .06, CROMO, { k: METAL, sai: .02 }); faixaFrente(o, B, .38, .87, .06, CROMO, { tras: 1, k: METAL, n: 5, rad: 4 }); placa(o, n + 1, 0, .37, B.nariz(0, .37) + .088); placa(o, n + 1, 0, .60, B.cauda(0, .60) - .012, { tras: 1 });
    capo(o, B, .64, -.18, .8, -1.38); vaoTopo(o, B, [[-.8, -3.6], [-.8, -4.2], [-.72, -4.38], [0, -4.42], [.72, -4.38], [.8, -4.2], [.8, -3.6]]); portas(o, B, [-1.62, -2.5, -3.16], .33, .89); macaneta(o, B, [-2.36, -2.66], .8); retrovisor(o, .87, .98, -1.86, { cor: CROMO, k: METAL }); limpador(o, c, [[.12, .28, .36], [-.42, .28, .36]]);
    par(s => vaoLado(o, B, s, [[-.12, .56], [-.7, .585], [-2.6, .6], [-4.4, .6]], { tom: 1, cor: CROMO, k: METAL, larg: .035 })); vaoTopo(o, B, [[0, -.2], [0, -.7], [0, -1.38]], { cor: CROMO, k: METAL, tom: 1, larg: .03 });
    if (n === 3) TETO.malas(o, T, -2.52); if (n === 4) { colaTopo(o, B, -.55, .55, -.24, -1.2, 'chamas'); colaLado(o, B, -.52, -2.4, .34, .8, 'chamas', { nx: 7 }); par(s => o.caixa(.05, .16, .07, s * .55, 1.0, -4.34, TINTA, { r: 0 })); o.caixa(1.6, .045, .28, 0, 1.09, -4.36, TINTA, { r: .02 }); }
    return { R, abre, mot: [c.bx, c.yb - .05, c.banco, 1] };
  },
  suv(o, v, l, n) {
    const B = new Casco([[0, .52, .98, .85], [-.05, .40, 1.07, .96], [-.18, .34, 1.12, 1.01], [-.9, .3, 1.16, 1.035], [-2.4, .29, 1.18, 1.04], [-3.9, .29, 1.19, 1.035], [-4.45, .32, 1.18, 1.0], [-4.64, .40, 1.12, .93], [-4.7, .54, 1.0, .82]], { e: 6, n: 24 }); corpo(o, B);
    const c = { xb: .95, xt: .82, yb: 1.12, yt: 1.78, fb: -1.24, ft: -1.68, rt: -4.3, rb: -4.56, corTeto: n === 1 ? '#fff6e3' : null, lat: [{ b0: -1.54, b1: -2.46, t0: -1.8, abre: 'mot', r: .11 }, { b0: -2.6, b1: -3.5, r: .1 }, { b0: -3.63, b1: -4.38, t1: -4.24, r: .1 }], banco: -1.9, bx: .45, atras: -3.3 };
    const [abre, T] = habitaculo(o, v, c, [[-1.54, 1.70, 1.77, .7], [-1.66, 1.69, 1.83, .82], [-2.1, 1.69, 1.875, .87], [-3.8, 1.69, 1.875, .87], [-4.3, 1.69, 1.85, .84], [-4.5, 1.70, 1.79, .72]]), R = { r: .44, w: .31, zf: -.94, zr: -3.74, est: 'rodaRaios', para: CINZA }; rodado(o, B, R);
    colaLado(o, B, -1.46, -3.24, .33, .5, null, { cor: CINZA, k: FOSCO, nx: 4, ny: 1 }); faixaFrente(o, B, .5, .95, .085, CINZA, { k: FOSCO }); faixaFrente(o, B, .52, .95, .085, CINZA, { k: FOSCO, tras: 1, n: 5, rad: 4 }); faixaFrente(o, B, .43, .5, .045, CROMO, { k: METAL, sai: .075, n: 4 });
    par(s => { farol(o, l, s * .73, .91, B.nariz(s * .73, .91) - .008, .165, .14, { ry: s * .32, rx: -.08 }); farol(o, l, s * .76, .68, B.nariz(s * .76, .68) - .004, .065, .06, { cel: PISCA, ry: s * .3 }); lanterna(o, l, s * .87, 1.0, B.cauda(s * .87, 1.0) + .01, .075, .2, { ry: PI - s * .4, tras: 1 }); });
    nariz(o, B, 0, .92, .72, 1.02, 'grDentes'); placa(o, n + 2, 0, .58, B.nariz(0, .58) + .085); placa(o, n + 2, .3, .72, B.cauda(.3, .72) - .012, { tras: 1 }); capo(o, B, .76, -.18, .88, -1.2); portas(o, B, [-1.4, -2.53, -3.3], .54, 1.11); macaneta(o, B, [-2.38, -2.68], 1.0); retrovisor(o, .96, 1.26, -1.58, { cor: CINZA }); limpador(o, c, [[.14, .3, .38], [-.44, .3, .38]]);
    if (n !== 3) par(s => { o.vara([s * .76, 1.92, -1.95], [s * .76, 1.92, -4.1], .026, CROMO, { k: METAL }); for (const z of [-2.0, -4.05]) o.vara([s * .76, 1.8, z], [s * .76, 1.92, z], .024, PRETO, { lados: 3 }); });
    if (n === 2) TETO.malas(o, T, -2.9); if (n === 3) TETO.bici(o, T, -2.95); if (n === 1) TETO.solar(o, T, -2.0, -3.2, .5); { const z = B.cauda(0, .95) - .1; o.vara([-.28, 1.0, z + .1], [-.28, 1.0, z - .1], .33, BORRACHA, { lados: 12, tampa: 1 }); o.add(new THREE.CircleGeometry(.26, 12), '#fff', { x: -.28, y: 1.0, z: z - .105, ry: PI, cel: LETRAS.cel('rodaRaios'), k: BRILHO }); }
    return { R, abre, mot: [c.bx, c.yb, c.banco, 1.14] };
  },
  taxi(o, v, l, n) {                                                      // táxi: alto e bojudo, cara de avô simpático
    const B = new Casco([[0, .42, .74, .74], [-.05, .31, .85, .87], [-.2, .26, .91, .945], [-.8, .22, .965, .965], [-1.6, .21, .99, .97], [-3.2, .21, 1.0, .97], [-4.05, .24, .985, .945], [-4.4, .31, .93, .87], [-4.5, .42, .82, .76]], { n: 24, e: 4.2 }); corpo(o, B);
    const c = { xb: .88, xt: .73, yb: .94, yt: 1.46, fb: -1.14, ft: -1.66, rt: -3.2, rb: -3.7, lat: [{ b0: -1.48, b1: -2.36, t0: -1.86, abre: 'mot' }, { b0: -2.5, b1: -3.4, t1: -3.14, r: .12 }], banco: -1.86, bx: .4, atras: -3.05 };
    const [abre, T] = habitaculo(o, v, c, [[-1.54, 1.40, 1.46, .62], [-1.64, 1.39, 1.51, .72], [-2.1, 1.39, 1.56, .775], [-2.8, 1.39, 1.56, .775], [-3.22, 1.39, 1.52, .73], [-3.4, 1.40, 1.47, .62]]), R = { r: .365, w: .25, zf: -.82, zr: -3.56, est: 'rodaCalota' }; rodado(o, B, R);
    par(s => { farol(o, l, s * .64, .735, B.nariz(s * .64, .735) - .008, .15, .15, { ry: s * .32, rx: -.12 }); farol(o, l, s * .8, .52, B.nariz(s * .8, .52) - .004, .05, .06, { cel: PISCA, ry: s * .7 }); lanterna(o, l, s * .72, .8, B.cauda(s * .72, .8) + .01, .11, .11, { ry: PI - s * .4, tras: 1 }); });
    nariz(o, B, 0, .78, .58, .82, 'grBarras'); faixaFrente(o, B, .41, .88, .065, CROMO, { k: METAL, sai: .025 }); faixaFrente(o, B, .45, .88, .06, CROMO, { k: METAL, sai: .02, tras: 1, n: 5, rad: 4 }); placa(o, n + 3, 0, .42, B.nariz(0, .42) + .1); placa(o, n + 3, 0, .66, B.cauda(0, .66) - .012, { tras: 1 }); capo(o, B, .62, -.18, .8, -1.12); portas(o, B, [-1.32, -2.43, -3.12], .34, .93); macaneta(o, B, [-2.28, -2.58], .86); retrovisor(o, .88, 1.04, -1.54); limpador(o, c, [[.12, .28, .36], [-.42, .28, .36]]);
    colaLado(o, B, -.35, -4.2, .62, .75, 'xadrez', { cor: AMAR, nx: 8, ny: 1 }); colaTopo(o, B, -.3, .3, -.22, -1.06, null, { cor: AMAR, nx: 2 }); colaTopo(o, T, -.3, .3, -1.6, -3.3, null, { cor: AMAR, nx: 2 }); colaTopo(o, B, -.24, .24, -.38, -.86, 'taxi', { cor: AMAR, nx: 3, ny: 3, e: .014 });
    o.em({ y: 1.66, z: -2.3 }, q => { q.caixa(.74, .06, .3, 0, -.1, 0, PRETO, { r: 0 }); q.caixa(.66, .22, .2, 0, .02, 0, AMAR, { r: .05, k: BRILHO, somb: true }); for (const f of [0, 1]) q.add(new THREE.PlaneGeometry(.5, .19), '#fff', { y: .02, z: f ? -.102 : .102, ry: f * PI, cel: LETRAS.cel('taxi') }); });
    l.em({ y: 1.66, z: -2.3 }, q => { q.caixa(.67, .23, .204, 0, .02, 0, '#ffd21a', { r: .05 }); q.add(new THREE.PlaneGeometry(.5, .19), '#fff', { y: .02, z: .106, cel: LETRAS.cel('taxi') }); }); return { R, abre, mot: [c.bx, c.yb - .05, c.banco, 1] };
  },
  /* besouro inventado: corpo de feijão estreito, quatro paralamas gordos e estribo */
  fusquinha(o, v, l, n) {
    const B = new Casco([[0, .42, .60, .30], [-.05, .34, .73, .43], [-.2, .29, .86, .55], [-.5, .27, .96, .63], [-1.0, .26, 1.01, .69], [-2.0, .26, 1.03, .73], [-2.7, .26, 1.03, .71], [-3.2, .27, .95, .62], [-3.55, .32, .79, .48], [-3.74, .42, .62, .30]], { e: 2.9, afina: .08, n: 22 }), saia = n === 2 ? '#fff3dc' : null, kS = saia ? BRILHO : PINTURA; corpo(o, B);
    const c = { xb: .70, xt: .52, yb: .92, yt: 1.42, fb: -1.0, ft: -1.36, rt: -2.42, rb: -3.0, corTeto: null, lat: [{ b0: -1.3, b1: -2.06, t0: -1.5, abre: 'mot', r: .15 }, { b0: -2.2, b1: -2.76, t1: -2.42, r: .17 }], banco: -1.56, bx: .32, atras: -2.5, r: .13, rp: .2, col: .05, eTeto: 2.3, frisos: false, estofado: '#ffe6bd' };
    const [abre, T] = habitaculo(o, v, c, [[-1.2, 1.35, 1.40, .38], [-1.29, 1.34, 1.47, .53], [-1.6, 1.34, 1.57, .62], [-2.0, 1.34, 1.6, .63], [-2.32, 1.34, 1.55, .58], [-2.55, 1.35, 1.45, .46]]), R = { r: .38, w: .23, zf: -.74, zr: -3.0, est: 'rodaFaixa', x: .885 };
    o.caixa(1.24, .14, 2.8, 0, .27, -1.88, '#23262f', { r: 0 }); for (const z of [R.zf, R.zr]) par(s => { o.esf([.27, .36, .60], s * .665, .50, z, saia || TINTA, { seg: 20, seg2: 13, k: kS, somb: true }); o.add(new THREE.CircleGeometry(.43, 12), '#1d202a', { x: s * .893, y: .39, z, ry: s * PI / 2 }); o.add(new THREE.RingGeometry(.42, .475, 10, 1, -.1, PI + .2), saia || TINTA, { x: s * .897, y: .39, z, ry: s * PI / 2, k: kS, tom: 1.06 }); });
    par(s => { o.caixa(.24, .07, 1.5, s * .80, .33, -1.87, CINZA, { r: .025 }); o.caixa(.2, .02, 1.42, s * .81, .37, -1.87, CROMO, { r: 0, k: METAL }); farol(o, l, s * .68, .70, -.20, .165, .165, { ry: s * .1, rx: -.12, alt: .09 }); farol(o, l, s * .68, .85, -.52, .05, .04, { cel: PISCA, rx: -.6 }); lanterna(o, l, s * .70, .62, -3.54, .08, .11, { ry: PI - s * .2, tras: 1 }); });
    nariz(o, B, 0, .52, .40, .62, 'grSorriso', { nx: 6, ny: 3 }); farol(o, l, 0, .73, B.nariz(0, .73), .06, .05, { rx: -.7, n: 8, alt: .02 });
    for (const t of [0, 1]) { const z = t ? -3.74 : .0, f = t ? -1 : 1; o.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.9, -.26], [-.74, -.07], [0, 0], [.74, -.07], [.9, -.26]].map(([x, d]) => V(x, .35, z + f * d))), 10, .05, 5), CROMO, { k: METAL }); par(s => o.vara([s * .34, .27, z + f * .0], [s * .34, .47, z + f * .0], .036, CROMO, { k: METAL, tampa: 1 })); }
    placa(o, n + 4, 0, .35, .058); placa(o, n + 4, 0, .58, B.cauda(0, .58) - .03, { tras: 1, rx: .3 }); vaoTopo(o, B, [[-.5, -.98], [-.4, -.5], [-.2, -.2], [0, -.13], [.2, -.2], [.4, -.5], [.5, -.98]]); vaoTopo(o, B, [[0, -.17], [0, -.5], [0, -.96]], { cor: CROMO, k: METAL, tom: 1, larg: .03 }); portas(o, B, [-1.16, -2.13], .38, .92); macaneta(o, B, [-1.98], .84); retrovisor(o, .72, 1.0, -1.26, { cor: CROMO, k: METAL }); limpador(o, c, [[.08, .2, .3], [-.32, .2, .3]]);
    if (n === 1) { for (const [x, z, r] of [[-.28, -1.62, .12], [.28, -1.66, .12], [-.2, -2.16, .13], [.26, -2.2, .12]]) pintaBola(o, T, x, z, r, '#1d202a'); for (const x of [-.27, .27]) pintaBola(o, B, x, -.52, .1, '#1d202a'); par(s => { o.vara([s * .2, 1.48, -1.4], [s * .26, 1.72, -1.24], .014, '#1d202a', { lados: 3 }); o.esf(.05, s * .27, 1.75, -1.22, '#1d202a', { seg: 12, seg2: 8, k: BRILHO }); }); } // joaninha
    if (n === 3) TETO.listras(o, T, B, -1.28, -2.5, -.14, -.98, '#fffaf0', .13, .065); if (n === 4) { colaTopo(o, T, -.32, .32, -1.5, -2.2, 'margarida'); colaTopo(o, B, -.2, .06, -.34, -.62, 'margarida', { nx: 3, ny: 3 }); } if (n === 5) TETO.malas(o, T, -1.94);
    return { R, abre, mot: [c.bx, c.yb - .05, c.banco, 1] };
  },
  picape(o, v, l, n) {
    const B = new Casco([[0, .46, .88, .82], [-.05, .36, .97, .92], [-.18, .31, 1.0, .965], [-.9, .27, 1.03, .98], [-2.6, .26, 1.03, .985], [-4.4, .26, 1.03, .98], [-4.86, .29, 1.01, .95], [-4.96, .38, .92, .9]], { e: 6, n: 24 }); corpo(o, B);
    const c = { xb: .89, xt: .74, yb: .98, yt: 1.58, fb: -1.12, ft: -1.58, rt: -2.6, rb: -2.78, corTeto: n === 1 ? '#fff6e3' : null, lat: [{ b0: -1.44, b1: -2.44, t0: -1.72, abre: 'mot', r: .11 }], banco: -1.78, bx: .42 };
    const [abre, T] = habitaculo(o, v, c, [[-1.44, 1.51, 1.57, .64], [-1.55, 1.5, 1.63, .75], [-1.95, 1.5, 1.68, .79], [-2.45, 1.5, 1.675, .785], [-2.72, 1.51, 1.61, .68]]), R = { r: .42, w: .29, zf: -.88, zr: -3.9, est: n ? 'rodaCalota' : 'rodaRaios' }; rodado(o, B, R);
    par(s => { o.caixa(.09, .34, 2.0, s * .9, 1.13, -3.88, TINTA, { r: .035, somb: true }); o.vara([s * .9, 1.32, -2.94], [s * .9, 1.32, -4.82], .034, CROMO, { k: METAL }); }); o.caixa(1.86, .34, .09, 0, 1.13, -4.88, TINTA, { r: .035, somb: true }); o.caixa(1.8, .3, .07, 0, 1.12, -2.9, TINTA, { r: 0, tom: .9 }); o.caixa(1.72, .05, 1.92, 0, 1.03, -3.88, '#4a5474', { r: 0 });
    par(s => { farol(o, l, s * .70, .81, B.nariz(s * .70, .81) - .008, .16, .135, { ry: s * .26, rx: -.08 }); farol(o, l, s * .82, .62, B.nariz(s * .82, .62) - .004, .06, .05, { cel: PISCA, ry: s * .5 }); lanterna(o, l, s * .84, .82, B.cauda(s * .84, .82) + .01, .08, .16, { ry: PI - s * .2, tras: 1 }); });
    nariz(o, B, 0, .92, .63, .93, 'grCaminhao'); faixaFrente(o, B, .46, .92, .085, CROMO, { k: METAL, sai: .03 }); faixaFrente(o, B, .45, .9, .075, CROMO, { k: METAL, sai: .02, tras: 1, n: 5, rad: 4 }); placa(o, n + 5, 0, .46, B.nariz(0, .46) + .125); placa(o, n + 5, 0, .68, B.cauda(0, .68) - .012, { tras: 1 }); capo(o, B, .74, -.16, .84, -1.08); portas(o, B, [-1.28, -2.6], .42, .98); macaneta(o, B, [-2.42], .89); retrovisor(o, .9, 1.12, -1.46, { cor: c.corTeto }); limpador(o, c, [[.12, .28, .38], [-.42, .28, .38]]); par(s => o.add(new THREE.PlaneGeometry(1.3, .3), TINTA, { x: s * .948, y: 1.13, z: -3.88, ry: s * PI / 2, cel: LETRAS.cel('hortifruti') }));
    par(s => o.vara([s * .66, 1.3, -2.86], [s * .66, 1.75, -2.86], .034, CROMO, { k: METAL })); o.vara([-.69, 1.74, -2.86], [.69, 1.74, -2.86], .034, CROMO, { k: METAL });
    const cx = (x, z, w, d, f, ry = 0) => o.em({ x, y: 1.06, z, ry }, q => { const cel = LETRAS.cel('ripas'), P = (W, X, Z, r) => { q.add(new THREE.PlaneGeometry(W, .3), '#fff', { x: X, y: .15, z: Z, ry: r, cel }); }; for (const e of [0, .03]) { par(s => { P(w - e * 2, 0, s * (d / 2 - e), e ? (s > 0 ? PI : 0) : (s > 0 ? 0 : PI)); P(d - e * 2, s * (w / 2 - e), 0, (e ? -s : s) * PI / 2); }); } q.caixa(w, .03, .035, 0, .3, d / 2 - .015, '#ecbd72', { r: 0 }); q.caixa(w - .04, .1, d - .04, 0, .14, 0, '#7a4f28', { r: 0 }); f(q, w, d); });
    const meia = new THREE.SphereGeometry(1, 7, 2, 0, TAU, 0, PI * .6), bolas = (cor, r, nx, nz) => (q, w, d) => { const k = sorteador(nx * 9 + nz); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) q.add(meia, Array.isArray(cor) ? cor[(i * 3 + j * 2) % cor.length] : cor, { s: r * (.94 + k() * .14), x: (i + .5 - nx / 2) * (w - .06) / nx, y: .25 + k() * .06 + (i % 2 && j % 2 ? .05 : 0), z: (j + .5 - nz / 2) * (d - .06) / nz, ry: k() * 6, k: BRILHO }); };
    const banana = (q, w, d) => { for (let i = 0; i < 5; i++) q.tubo([[-.28, .25, -d / 2 + .1 + i * .135], [-.1, .37, -d / 2 + .08 + i * .135], [.1, .38, -d / 2 + .1 + i * .135], [.28, .27, -d / 2 + .12 + i * .135]], .064, i % 2 ? '#ffd92e' : '#ffc414', { rad: 8, seg: 9 }); };
    const melancia = (q) => { for (const [x, z, r] of [[-.13, -.16, 0], [.14, .08, .4], [-.12, .22, -.3]]) q.em({ x, y: .33, z, ry: r }, m => { m.add(new THREE.SphereGeometry(1, 12, 4), (X, Y, Z) => Math.round(Math.atan2(Z, X) / PI * 6 + 6) % 2 ? '#0c6a34' : '#35b85c', { s: [.17, .21, .17], rz: PI / 2, k: BRILHO }); }); };
    cx(-.46, -3.32, .76, .76, bolas(['#ff8a1a', '#ff9a2a'], .128, 3, 4)); cx(.42, -3.3, .76, .74, banana, .04); cx(-.45, -4.2, .76, .8, melancia, -.04); cx(.44, -4.2, .76, .8, n ? bolas(['#7fd34a', '#5fc23a', '#b8ec7a'], .13, 3, 4) : bolas(['#e4002b', '#ff3d3d'], .128, 3, 4), .03);
    return { R, abre, mot: [c.bx, c.yb, c.banco, 1.1] };
  },
  van(o, v, l, n) {                                                       // pão de forma de duas cores, focinho curto
    const B = new Casco([[0, .46, .90, .82], [-.05, .36, 1.02, .95], [-.18, .30, 1.10, 1.02], [-.6, .26, 1.2, 1.05], [-1.3, .24, 1.27, 1.055], [-4.3, .24, 1.27, 1.055], [-4.82, .28, 1.24, 1.02], [-4.95, .37, 1.16, .95], [-5, .5, 1.0, .85]], { e: 5.6, n: 24 }); corpo(o, B); const S = '#fff3dc';
    const c = { xb: .985, xt: .87, yb: 1.2, yt: 2.06, fb: -.56, ft: -1.04, rt: -4.74, rb: -4.9, cor: S, corTeto: S, lat: [{ b0: -.94, b1: -1.98, t0: -1.18, abre: 'mot', r: .13 }, { b0: -2.18, b1: -3.32, r: .14 }, { b0: -3.5, b1: -4.64, t1: -4.56, r: .14 }], banco: -1.3, bx: .47, atras: -3.1, r: .13, rp: .17, m1: .1, pm1: .1, col: .06, tm0: .12 };
    const [abre, T] = habitaculo(o, v, c, [[-.9, 1.99, 2.05, .76], [-1.0, 1.98, 2.13, .885], [-1.4, 1.98, 2.23, .94], [-3.0, 1.98, 2.27, .95], [-4.4, 1.98, 2.24, .94], [-4.74, 1.98, 2.17, .89], [-4.9, 1.99, 2.08, .76]]), R = { r: .41, w: .28, zf: -.94, zr: -3.98, est: 'rodaFaixa' }; rodado(o, B, R);
    par(s => { const p = []; for (let i = 0; i <= 8; i++) { const z = [-.1, -.3, -.6, -1, -1.6, -2.4, -3.2, -4, -4.85][i], y = mix(.98, 1.13, suave(0, 4, i)); p.push([z, y]); } vaoLado(o, B, s, p, { cor: CROMO, k: METAL, tom: 1, larg: .045 }); farol(o, l, s * .68, .77, B.nariz(s * .68, .77) - .004, .18, .18, { ry: s * .22, rx: -.06 }); farol(o, l, s * .84, .53, B.nariz(s * .84, .53) - .004, .055, .055, { cel: PISCA, ry: s * .6 }); lanterna(o, l, s * .86, .84, B.cauda(s * .86, .84) + .01, .08, .16, { ry: PI - s * .3, tras: 1 }); });
    nariz(o, B, 0, .68, .60, .82, 'grSorriso'); farol(o, l, 0, .94, B.nariz(0, .94), .085, .085, { rx: -.2, n: 10, alt: .025 }); faixaFrente(o, B, .40, .96, .075, S, { sai: .02 }); faixaFrente(o, B, .43, .96, .07, S, { sai: .015, tras: 1, n: 5, rad: 4 }); placa(o, n + 1, 0, .42, B.nariz(0, .42) + .105); placa(o, n + 1, 0, .78, B.cauda(0, .78) - .012, { tras: 1 }); portas(o, B, [-.82, -2.08, -3.4], .36, 1.0); macaneta(o, B, [-1.92, -2.24], .92); retrovisor(o, 1.0, 1.4, -.82, { cor: S }); limpador(o, c, [[.14, .36, .5], [-.52, .36, .5]]);
    if (n === 0) { colaLado(o, B, -2.12, -3.38, .40, .98, 'pao'); const y = TETO.rack(o, T, -1.6, -4.3, .72, 4); o.caixa(1.1, .16, 1.0, 0, y + .1, -2.6, '#e9b970', { r: 0, somb: true }); for (let i = 0; i < 12; i++) o.esf([.14, .1, .11], -.4 + (i % 4) * .27, y + .2, -2.94 + Math.floor(i / 4) * .33, i % 2 ? '#e8a04a' : '#d98a34', { ry: i, seg: 12, seg2: 8 }); }
    if (n === 1) { colaLado(o, B, -2.12, -3.38, .40, .98, 'flores'); colaTopo(o, T, -.5, .5, -2.2, -3.2, 'margarida', { cor: S }); colaTopo(o, T, -.62, -.1, -3.5, -4.02, 'margarida', { cor: S, nx: 3, ny: 3 }); }
    if (n === 2) { par(s => o.add(remendo(_colaLado(B, s, -2.1, -3.4, .66, .88), 4, 1, .008), AMAR, { cel: LETRAS.cel('escolar'), k: BRILHO })); o.em({ y: 2.12, z: -.94, rx: -.35 }, q => { q.caixa(1.12, .24, .07, 0, .1, 0, AMAR, { r: .025, k: BRILHO }); q.add(new THREE.PlaneGeometry(1.02, .19), '#fff', { y: .1, z: .037, cel: LETRAS.cel('escolar') }); }); }
    if (n === 3) TETO.solar(o, T, -1.9, -3.0, .5); if (n === 4) TETO.prancha(o, T, -2.7);
    return { R, abre, mot: [c.bx, c.yb + .1, c.banco, 1.24], carona: n === 2 };
  },
  onibus(o, v, l, n) {
    const B = new Casco([[0, .42, 1.42, 1.06], [-.05, .34, 1.52, 1.155], [-.2, .30, 1.56, 1.2], [-1, .28, 1.58, 1.215], [-8.8, .28, 1.58, 1.215], [-9.42, .30, 1.56, 1.2], [-9.55, .36, 1.5, 1.14], [-9.6, .46, 1.4, 1.04]], { e: 9, afina: .012, n: 24 }); corpo(o, B); const S = '#fff6e3';
    const J = [[-1.66, -2.96], [-3.12, -4.42], [-4.58, -5.88], [-6.04, -7.34], [-7.5, -9.1]], c = { xb: 1.19, xt: 1.12, yb: 1.5, yt: 2.72, fb: -.06, ft: -.26, rt: -9.4, rb: -9.54, cor: S, lat: [{ b0: -.42, b1: -1.42, t0: -.52, abre: 'mot', r: .12 }, ...J.map(([a, b], i) => ({ b0: a, b1: b, r: .1, abre: i < 3 ? 'pass' + i : null }))], banco: -.86, bx: .55, r: .1, rp: .14, m0: .06, m1: .22, pmx: .045, pm0: .03, pm1: .26, col: .06, esp: .08, tm0: .3, tm1: .25, vedacao: .03, alfa: .18 };
    const abre = capota(o, v, c), T = new Casco([[-.12, 2.64, 2.84, .92], [-.18, 2.62, 2.93, 1.08], [-.42, 2.62, 2.97, 1.155], [-9.0, 2.62, 2.97, 1.155], [-9.4, 2.62, 2.92, 1.08], [-9.5, 2.64, 2.84, .92]], { e: 4.4, n: 18, afina: .06 }); o.add(T.geo(), '#fffaf0', { k: BRILHO, somb: true });
    o.caixa(2.3, .06, 9.2, 0, 1.5, -4.8, '#66718f', { r: 0 }); o.caixa(2.1, .18, .5, 0, 1.6, -.42, PAINEL, { r: .05 }); o.toro(.2, .026, .55, 1.72, -.52, PRETO, { rx: -.9, seg: 20, rad: 8 }); o.caixa(.5, .75, .14, .55, 1.78, -1.16, '#0b8fc0', { r: .05 });
    for (let i = 0; i < 8; i++) par(s => o.caixa(.92, .44, .12, s * .62, 1.72, -2.62 - i * .92, i % 2 ? '#1c74e0' : '#ffb300', { r: 0 })); o.vara([.12, 2.6, -1.5], [.12, 2.6, -9], .022, AMAR, { lados: 4 }); for (const z of [-1.6, -3.6, -5.6, -7.6]) o.vara([.12, 1.5, z], [.12, 2.6, z], .024, AMAR, { lados: 4 });
    const R = { r: .5, w: .3, zf: -1.75, zr: -7.3, est: 'rodaCaminhao' }; rodado(o, B, R);
    o.em({ y: 2.63, z: -.17, rx: -.13 }, q => { q.caixa(1.86, .34, .16, 0, 0, 0, '#12141d', { r: .05, k: BRILHO }); q.add(new THREE.PlaneGeometry(1.74, .275), '#fff', { z: .083, cel: LETRAS.cel('destino') }); }); l.em({ y: 2.63, z: -.17, rx: -.13 }, q => q.add(new THREE.PlaneGeometry(1.74, .275), '#fff', { z: .088, cel: LETRAS.cel('destino') }));
    par(s => { farol(o, l, s * .80, .82, B.nariz(s * .80, .82) - .004, .2, .17, { ry: s * .12 }); farol(o, l, s * .42, .80, B.nariz(s * .42, .80) - .002, .12, .12, { n: 10 }); farol(o, l, s * .98, .62, B.nariz(s * .98, .62) - .002, .07, .05, { cel: PISCA, ry: s * .3 }); lanterna(o, l, s * .98, 1.0, B.cauda(s * .98, 1.0) + .01, .085, .24, { ry: PI, tras: 1 }); farol(o, l, s * .8, 2.88, -.2, .07, .035, { cel: PISCA, rx: -.4 }); });
    nariz(o, B, 0, 1.4, 1.0, 1.26, 'grBarras', { nx: 4 }); faixaFrente(o, B, .46, 1.1, .1, CINZA, { sai: 0 }); faixaFrente(o, B, .58, 1.08, .025, AMAR, { sai: .06, rad: 4 }); placa(o, n, 0, .47, B.nariz(0, .47) + .105); placa(o, n, 0, .8, B.cauda(0, .8) - .012, { tras: 1 }); faixaFrente(o, B, 1.36, 1.1, .035, S, { sai: 0, rad: 4 }); limpador(o, c, [[.1, .52, .55], [-.75, .52, .55]]);
    par(s => { o.tubo([[s * 1.02, 2.72, -.12], [s * 1.2, 2.78, .12], [s * 1.3, 2.62, .17], [s * 1.3, 2.46, .16]], .03, PRETO, { rad: 8, seg: 14 }); o.caixa(.16, .42, .11, s * 1.3, 2.3, .15, TINTA, { r: .045 }); o.caixa(.115, .33, .02, s * 1.3, 2.3, .092, '#9fd0ee', { r: 0, k: METAL }); }); // orelhas de espelho
    colaLado(o, B, -2.4, -6.6, .72, 1.36, 'onibusLado', { nx: 4, ny: 2 }); colaLado(o, B, -.25, -9.35, .33, .42, null, { cor: S, nx: 3, ny: 1 }); par(s => vaoLado(o, B, s, [[-.2, 1.49], [-3, 1.49], [-9.4, 1.49]], { cor: CROMO, k: METAL, tom: 1, larg: .05, passo: 5 }));
    for (const z of [-.98, -5.2]) { o.add(remendo((u, t) => { const y = mix(.42, 1.46, t), zz = mix(z - .46, z + .46, u); return V(-B.lado(y, zz), y, zz); }, 1, 1, .01), '#2a4a66', { k: METAL }); vaoLado(o, B, -1, [[z, 1.46], [z, .42]], { cor: S, tom: 1, k: BRILHO, larg: .05 }); par(q => vaoLado(o, B, -1, [[z + q * .47, 1.48], [z + q * .47, .4]], { cor: PRETO, k: FOSCO, tom: 1, larg: .035 })); }
    o.caixa(1.4, .2, 1.7, 0, 3.02, -3.0, '#e7edf2', { r: .07, k: BRILHO, somb: true }); for (let i = 0; i < 6; i++) o.caixa(1.1, .02, .1, 0, 3.125, -2.4 - i * .24, '#a9b8c8', { r: 0 }); colaTopo(o, T, -.84, .84, -4.55, -6.95, null, { cor: '#fffaf0', nx: 4, ny: 4, k: PINTURA }); o.add(remendo((u, t) => { const x = mix(.78, -.78, t), z = mix(-4.62, -6.88, u); return V(x, T.topo(x, z), z); }, 5, 4, .022), TINTA, { cel: LETRAS.cel('brasil'), k: PINTURA }); for (const z of [-8.2]) { o.caixa(.74, .08, .74, 0, 2.99, z, '#ffd400', { r: .035, k: BRILHO }); o.caixa(.5, .03, .5, 0, 3.035, z, '#ffb300', { r: 0 }); } for (const x of [-.94, .94]) colaTopo(o, T, x - .05, x + .05, -.5, -9.1, null, { cor: TINTA, nx: 1, ny: 2, k: PINTURA }); o.caixa(1.0, .4, .06, 0, 1.2, -9.59, '#2a3040', { r: 0 });
    return { R, abre, mot: [c.bx, 1.62, c.banco, 1.22], pass: J.slice(0, 3).map(([a, b]) => [.84, 1.90, (a + b) / 2 + .12, 1.2]) };
  },
  caminhao(o, v, l, n) {
    const B = new Casco([[0, .62, 1.28, .96], [-.05, .5, 1.39, 1.06], [-.2, .46, 1.44, 1.1], [-1.0, .45, 1.47, 1.12], [-1.9, .45, 1.47, 1.11], [-2.06, .48, 1.44, 1.05]], { e: 6, afina: .03, n: 24 }); corpo(o, B); const M = '#fff6e3';
    const c = { xb: 1.05, xt: .92, yb: 1.4, yt: 2.24, fb: -.1, ft: -.42, rt: -1.94, rb: -2.0, lat: [{ b0: -.44, b1: -1.42, t0: -.62, abre: 'mot', r: .13 }], banco: -.76, bx: .5, r: .12, rp: .16, m1: .1, pm1: .1, col: .06, tmx: .3, tm0: .3 };
    const [abre, T] = habitaculo(o, v, c, [[-.3, 2.18, 2.24, .8], [-.38, 2.17, 2.33, .95], [-.75, 2.17, 2.43, 1.0], [-1.5, 2.17, 2.45, 1.0], [-1.92, 2.17, 2.4, .97], [-2.02, 2.18, 2.3, .86]]), R = { r: .5, w: .32, zf: -1.02, zr: -6.35, est: 'rodaCaminhao', zm: -7.4 }, R2 = { r: .5, zf: -1.02, zr: -1.0201 }; rodado(o, B, R2); R.x = R2.x;
    par(s => { farol(o, l, s * .74, .90, B.nariz(s * .74, .90) - .002, .18, .18, { ry: s * .14 }); farol(o, l, s * .95, 1.18, B.nariz(s * .95, 1.18) - .002, .055, .08, { cel: PISCA, ry: s * .5 }); for (const x of [.2, .55]) farol(o, l, s * x, 2.41, -.54, .055, .035, { cel: PISCA, rx: -.6 }); });
    nariz(o, B, 0, 1.06, .78, 1.28, 'grCaminhao'); o.perfil(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .055 : .125; return [Math.sin(i * PI / 5) * r, Math.cos(i * PI / 5) * r]; }), .03, AMAR, { y: 1.03, z: B.nariz(0, 1.03) + .03, b: 0, k: METAL });
    o.caixa(2.24, .3, .2, 0, .58, -.03, CROMO, { r: .07, k: METAL, somb: true }); par(s => { o.caixa(.5, .1, .02, s * .76, .57, .072, VERM, { r: 0 }); o.caixa(.16, .1, .024, s * .76, .57, .073, '#fffaf0', { r: 0 }); }); placa(o, n, 0, .57, .075); faixaFrente(o, B, 1.36, 1.04, .03, M, { sai: .002, rad: 4 });
    o.em({ y: 2.33, z: -.33, rx: .36 }, q => { q.caixa(1.86, .035, .28, 0, 0, .06, M, { r: 0 }); for (let i = 0; i < 9; i++) q.caixa(.1, .04, .285, -.8 + i * .2, .001, .06, VERM, { r: 0 }); }); portas(o, B, [-.34, -1.56], .72, 1.42); macaneta(o, B, [-1.36], 1.28); limpador(o, c, [[.14, .38, .5], [-.55, .38, .5]]);
    par(s => { o.tubo([[s * .98, 2.12, -.42], [s * 1.2, 2.16, -.26], [s * 1.26, 2.0, -.24]], .024, CROMO, { k: METAL, rad: 8, seg: 8 }); o.caixa(.13, .36, .09, s * 1.26, 1.82, -.24, PRETO, { r: .035 }); o.caixa(.1, .3, .02, s * 1.26, 1.82, -.29, '#9fd0ee', { r: 0, k: METAL }); o.caixa(.24, .06, .5, s * 1.0, .47, -1.72, CROMO, { r: 0, k: METAL }); });
    par(s => { o.vara([s * .92, 1.2, -2.17], [s * .92, 2.72, -2.17], .055, CROMO, { k: METAL, lados: 8 }); o.vara([s * .92, 1.3, -2.17], [s * .92, 2.0, -2.17], .075, '#b9c4d2', { k: METAL, lados: 8 }); o.vara([s * .92, 2.68, -2.165], [s * .94, 2.86, -2.27], .052, CROMO, { k: METAL, lados: 8 }); }); o.caixa(.9, .16, 6.2, 0, .74, -5.1, '#2c3242', { r: 0 });
    const y0 = .98, y1 = 3.06, w = 2.3, z0 = -2.36, z1 = -8.34, zc = (z0 + z1) / 2, L = z0 - z1; o.caixa(w, y1 - y0, L, 0, (y0 + y1) / 2, zc, M, { r: .07, k: BRILHO, degrade: [-1.04, -.4, .82], somb: true });
    par(s => { for (const y of [y0 + .04, y1 - .05]) o.caixa(.07, .1, L + .03, s * (w / 2 - .02), y, zc, TINTA, { r: .025 }); for (const z of [z0 - .02, z1 + .02]) o.caixa(.1, y1 - y0, .1, s * (w / 2 - .035), (y0 + y1) / 2, z, TINTA, { r: .035 }); }); for (const z of [z0 - .01, z1 + .01]) for (const y of [y0 + .04, y1 - .05]) o.caixa(w - .06, .1, .07, 0, y, z, TINTA, { r: 0 });
    par(s => o.add(new THREE.PlaneGeometry(5.6, 1.68), M, { x: s * (w / 2 + .006), y: 2.0, z: zc, ry: s * PI / 2, cel: LETRAS.cel('bau'), k: BRILHO }));
    o.add(new THREE.PlaneGeometry(2.08, .32), '#fff', { y: 2.80, z: z0 + .03, cel: LETRAS.cel('frase'), k: BRILHO }); o.add(new THREE.PlaneGeometry(2.1, .24), '#fff', { y: .82, z: z1 - .034, ry: PI, cel: LETRAS.cel('frase') }); o.caixa(2.2, .28, .06, 0, .82, z1, '#0b4da2', { r: 0 });
    for (let i = 0; i < 7; i++) o.caixa(w - .24, .035, .07, 0, y1 + .01, z0 - .5 - i * .83, '#ffe3a8', { r: 0 }); for (const x of [-.8, .8]) o.caixa(.05, .03, L - .3, x, y1 + .006, zc, TINTA, { r: 0 }); par(s => { o.vara([s * .16, 1.1, z1 - .02], [s * .16, 2.9, z1 - .02], .02, CROMO, { k: METAL, lados: 4 }); lanterna(o, l, s * .98, .82, z1 - .035, .1, .08, { ry: PI, tras: 1 }); });
    par(s => { o.vara([s * .82, .68, -2.78], [s * .82, .68, -3.72], .26, CROMO, { k: METAL, lados: 12, tampa: 1 }); for (const [y, cr] of [[.72, M], [.52, VERM]]) o.caixa(.05, .1, 1.7, s * 1.08, y, -4.7, cr, { r: 0 }); for (const z of [-4.1, -5.3]) o.caixa(.05, .4, .06, s * 1.06, .75, z, PRETO, { r: 0 }); o.caixa(.42, .52, .03, s * .86, .44, -8.02, '#2c3242', { r: 0 }); });
    return { R, abre, mot: [c.bx, c.yb + .14, c.banco, 1.24], alt: 2.6 };
  },
};
/* moto de entrega: a peça "motorista" é o piloto inteiro */
function montaMoto(o, l, n) {
  o.tubo([[0, .62, -.62], [0, .5, -.9], [0, .42, -1.2], [0, .52, -1.5]], .06, PRETO, { rad: 8, seg: 12, somb: true }); par(s => { o.vara([s * .085, .34, -.36], [s * .085, .9, -.57], .032, CROMO, { k: METAL }); o.vara([s * .1, .34, -1.72], [s * .1, .72, -1.46], .035, PRETO); o.vara([s * .1, .34, -1.72], [s * .09, .42, -1.15], .032, CROMO, { k: METAL }); });
  o.esf([.115, .12, .34], 0, .74, -.36, TINTA, { rx: .1, seg: 16, seg2: 12 }); o.esf([.17, .18, .3], 0, .84, -.86, TINTA, { rx: .2, seg: 20, seg2: 14, somb: true }); o.caixa(.24, .12, .72, 0, .84, -1.36, CINZA, { r: .05, rx: -.04 }); o.esf([.15, .13, .3], 0, .7, -1.5, TINTA, { rx: .1, seg: 16, seg2: 12, somb: true }); par(s => o.esf([.05, .1, .24], s * .15, .64, -.98, TINTA, { tom: .85, seg: 12, seg2: 8 }));
  o.caixa(.26, .28, .3, 0, .44, -1.02, '#a5b0c4', { r: .05, k: METAL }); for (let i = 0; i < 3; i++) o.caixa(.3, .02, .24, 0, .5 + i * .045, -1.0, '#5a6484', { r: 0 }); o.tubo([[.1, .38, -.95], [.17, .28, -1.1], [.19, .32, -1.5], [.2, .4, -1.9]], .048, CROMO, { k: METAL, rad: 10, seg: 12 });
  o.tubo([[-.36, 1.06, -.72], [-.2, 1.1, -.62], [0, 1.0, -.58], [.2, 1.1, -.62], [.36, 1.06, -.72]], .024, CROMO, { k: METAL, rad: 8, seg: 16 }); par(s => { o.vara([s * .27, 1.085, -.66], [s * .39, 1.05, -.74], .034, PRETO, { tampa: 1 }); o.vara([s * .24, 1.1, -.62], [s * .3, 1.3, -.58], .013, PRETO, { lados: 3 }); o.esf([.075, .05, .02], s * .32, 1.33, -.58, '#9fd0ee', { k: METAL, seg: 14, seg2: 8 }); farol(o, l, s * .2, .92, -.47, .045, .04, { cel: PISCA }); });
  o.esf([.15, .16, .12], 0, .97, -.46, TINTA, { seg: 16, seg2: 12 }); farol(o, l, 0, .97, -.37, .12, .12, { rx: -.08, alt: .05 }); o.perfil([[-.13, 0], [.13, 0], [.1, .2], [-.1, .2]], .02, '#bfe6fb', { y: 1.1, z: -.47, rx: -.45, b: 0, k: BRILHO }); lanterna(o, l, 0, .74, -1.82, .08, .05, { ry: PI, tras: 1 });
  const cb = ['#e4002b', '#0a8f4d', '#7b3fd0', '#ff7a1a'][n % 4]; o.caixa(.56, .5, .54, 0, 1.2, -1.76, cb, { r: .05, k: BRILHO, somb: true }); o.caixa(.585, .09, .565, 0, 1.42, -1.76, AMAR, { r: .03, k: BRILHO }); for (const [x, z, r] of [[.284, -1.76, PI / 2], [-.284, -1.76, -PI / 2], [0, -2.034, PI], [0, -1.486, 0]]) o.add(new THREE.PlaneGeometry(.44, .44), cb, { x, y: 1.17, z, ry: r, cel: LETRAS.cel(n % 2 ? 'pizza' : 'fogaca'), k: BRILHO }); o.add(new THREE.PlaneGeometry(.42, .42), AMAR, { y: 1.467, z: -1.76, rx: -PI / 2, cel: LETRAS.cel(n % 2 ? 'coracao' : 'raio'), k: BRILHO });
  return { R: { r: .345, w: .13, zf: -.36, zr: -1.72, est: 'rodaMoto', n: 2 }, abre: [], mot: [0, .9, -1.18, 1], alt: 1.8 };
}
function piloto(o, d, h) {
  o.somb = true; const cj = ['#ff7a1a', '#1c74e0', '#0a8f4d', '#e4002b'][d.i % 4], P = d.pele; o.em({ rx: .16 }, q => { q.add(vaso([[-.02, .17, .14], [.1, .185, .15], [.32, .21, .15], [.42, .15, .12], [.46, .08, .08]], { e: 2.4, n: 12, sub: 1 }), cj); q.add(vaso([[.16, .200, .162], [.24, .210, .166]], { e: 2.4, n: 12, sub: 1, a: false, b: false }), '#f4ffc0', { k: BRILHO }); });
  par(s => { o.osso([s * .2, .36, .06], [s * .3, .2, .24], .062, cj, { seg: 12 }); o.osso([s * .3, .2, .24], [s * .33, .19, .42], .05, cj, { seg: 12 }); o.esf([.055, .05, .06], s * .33, .19, .46, PRETO, { seg: 12, seg2: 8 }); o.osso([s * .1, .02, .02], [s * .2, -.02, .36], .085, '#33518f', { seg: 12 }); o.osso([s * .2, -.02, .36], [s * .19, -.42, .22], .066, '#33518f', { seg: 12 }); o.esf([.07, .055, .13], s * .19, -.5, .28, '#fffaf0', { seg: 12, seg2: 10 }); });
  const cap = ['#ffd400', '#ff4f86', '#fffaf0', '#12b5b0'][(d.i + 1) % 4]; o.em({ y: .72, z: .1, s: .235 }, q => { cranio(q, P, GENTE.cel(`povo${d.est}_${h}`)); q.esf([.13, .11, .13], 0, -.16, .95, escurece(P, .9), { seg: 10, seg2: 7 }); q.add(new THREE.SphereGeometry(1.2, 16, 7, 0, TAU, 0, 1.85), cap, { rx: -.78, k: BRILHO }); q.tubo([[-1.08, .12, .32], [-1.0, -.62, .55], [-.5, -.88, .92], [0, -.95, 1.03], [.5, -.88, .92], [1.0, -.62, .55], [1.08, .12, .32]], .2, cap, { k: BRILHO, rad: 10, seg: 22 }); q.add(new THREE.SphereGeometry(1.27, 10, 2, PI * .16, PI * .68, .62, .5), '#24507c', { k: METAL, rx: -.55 }); q.add(new THREE.TorusGeometry(1.2, .09, 4, 10, PI * .8), '#fff', { ry: PI / 2, k: BRILHO, rz: .0 }); });
}
/* busto no banco: origem na altura do cinto */
function busto(o, d, h, carona) {
  const det = o.det; if (carona) o.det = .36;
  o.add(vaso([[-.16, .17, .11], [0, .2, .13], [.09, .195, .12], [.13, .1, .09]], { n: 12, e: 2.4, sub: 1 }), d.camisa, { cel: d.cel && GENTE.cel(d.cel) }); o.vara([0, .1, 0], [0, .2, 0], .058, escurece(d.pele, .86), { lados: 7 });
  if (!carona) par(s => { o.vara([s * .185, .07, 0], [s * .2, -.06, .15], .055, d.camisa, { lados: 6 }); o.vara([s * .2, -.06, .15], [s * .12, .07, .3], .042, d.pele, { lados: 5 }); o.esf(.052, s * .115, .085, .32, d.pele, { seg: 12, seg2: 8 }); }); const alto = ['black', 'cachos', 'coque', 'topete'].includes(d.cab) || (d.chapeu && d.chapeu[0] === 'palha'); o.em({ y: alto ? .305 : .33, z: .015, s: alto ? .172 : .19 }, q => cabeca(q, d, GENTE.cel(`povo${d.est}_${h}`))); o.det = det;
}
function bracoFora(o, d, x = 0, y = 0, z = 0, e = 1) {                       // origem no centro da janela, estica para +x
  o.em({ x, y, z, s: e }, q => { const P = d.pele; q.osso([-.34, -.2, -.02], [-.06, -.13, .0], .066, d.camisa, { seg: 9 }); q.osso([-.08, -.135, 0], [.2, -.08, .03], .05, P, { seg: 9 }); q.osso([.2, -.08, .03], [.37, .02, .05], .045, P, { seg: 9 }); q.em({ x: .42, y: .06, z: .055, rz: -.55 }, m => { m.esf([.058, .072, .036], 0, .02, 0, P, { seg: 12, seg2: 8 }); [-.042, -.014, .014, .042].forEach((k, i) => m.osso([k, .06, 0], [k * 1.35, .13 - Math.abs(i - 1.5) * .012, .012], .0165, P, { seg: 7, cap: 2 })); m.osso([-.045, .0, .015], [-.095, .045, .035], .018, P, { seg: 7, cap: 2 }); }); });
}
function cabecaCao(o) {
  const c = '#d98a3a', b = '#f0b56a', e = '#a9601f'; o.add(vaso([[-.25, .12, .1], [0, .11, .1], [.12, .07, .07]], { n: 10, sub: 1 }), c); o.esf([.15, .14, .145], 0, .2, .02, c, { seg: 18, seg2: 12 }); o.esf([.085, .07, .11], 0, .16, .15, b); o.esf([.038, .03, .03], 0, .2, .25, '#2a1a18', { k: BRILHO, seg: 9, seg2: 8 }); o.esf([.03, .012, .06], 0, .1, .21, '#ff7f93', { rx: .7, seg: 9, seg2: 8 }); o.toro(.1, .02, 0, .07, .01, VERM, { rx: PI / 2, seg: 16, rad: 5 });
  par(s => { o.esf([.03, .04, .018], s * .065, .245, .135, '#26140e', { k: BRILHO, seg: 10, seg2: 8 }); o.esf([.04, .12, .07], s * .15, .22, -.01, e, { rz: s * .35, seg: 10, seg2: 8 }); });
}
const C = { verm: '#e81a34', azul: '#1a6fd8', amar: '#ffc60a', verde: '#12a359', lara: '#ff7a1a', branco: '#fff7ea', turq: '#13b6b4', rosa: '#ff6d9d', roxo: '#7d52d8', prata: '#c3d2e2', graf: '#46506b', menta: '#8fdcc0', ceu: '#6fc1f2', creme: '#ffe3ae', vinho: '#a81f45', lima: '#a5d63a', mar: '#0b4da2' };
/* [variante, peso, cores]: ~60% sai de fábrica sem enfeite; o resto varia bastante */
const FICHA = {
  hatch: [[0, 6, [C.turq, C.lara, C.azul, C.lima, C.verm, C.ceu, C.branco]], [1, 2, [C.amar, C.verm, C.branco, C.lima]], [2, 2, [C.ceu, C.verm, C.verde]], [3, 1, [C.turq, C.amar]], [4, 1, [C.branco]], [5, 1, [C.roxo, C.mar]]],
  sedan: [[0, 6, [C.prata, C.graf, C.vinho, C.mar, C.branco, C.verde, C.prata]], [1, 2, [C.vinho, C.verde, C.turq, C.ceu]], [2, 2, [C.prata, C.amar, C.creme]], [3, 1, [C.menta, C.azul]], [4, 1, [C.graf, C.roxo]]],
  suv: [[0, 5, [C.graf, C.verm, C.branco, C.verde, C.mar]], [1, 2, [C.turq, C.lara, C.verm]], [2, 1, [C.verde, C.prata]], [3, 1, [C.amar, C.ceu]]],
  taxi: [[0, 1, [C.branco]]], fusquinha: [[0, 6, [C.rosa, C.menta, C.creme, C.ceu, C.lara, C.amar]], [1, 1, [C.verm]], [2, 2, [C.ceu, C.rosa, C.verde, C.verm]], [3, 1, [C.azul, C.lara]], [4, 1, [C.roxo, C.menta]], [5, 1, [C.creme, C.turq]]],
  picape: [[0, 1, [C.verm, C.verde, C.lara]], [1, 1, [C.turq, C.azul, C.amar]]], van: [[0, 1, [C.lara, C.verm]], [1, 1, [C.turq, C.roxo, C.rosa]], [2, 1, [C.branco]], [3, 2, [C.menta, C.azul, C.verm]], [4, 1, [C.ceu, C.amar]]],
  onibus: [[0, 1, [C.verm, C.azul, C.verde, C.lara]]], caminhao: [[0, 1, [C.azul, C.verm, C.verde, C.turq]]], moto: [[0, 1, [C.verm, C.azul]], [1, 1, [C.amar, C.turq]], [2, 1, [C.branco, C.lara]], [3, 1, [C.verde, C.rosa]]],
};
const _carro = {}, _ultimas = [];
function moldeCarro(tipo, n) {
  const k = tipo + n; if (_carro[k]) return _carro[k];
  DET = .5; const o = new Obra(FOSCO, .5), v = new Obra(), l = new Obra(FOSCO, .5), I = tipo === 'moto' ? montaMoto(o, l, n) : MONTA[tipo](o, v, l, n), G = { ...I, corpo: o.fecha(), luz: l.fecha() }; DET = 1; if (!v.p.length) return _carro[k] = G;
  const p = new Obra(), j = new Obra(); for (const a of I.abre) p.add(a.geo, VIDRO, { m: a.m, k: .2 }); G.vidroAberto = v.fecha(); j.cola(G.vidroAberto); for (const a of I.abre) j.add(a.geo, VIDRO, { m: a.m, k: .2 }); G.vidro = j.fecha(); G.painel = p.fecha();
  const a = I.abre.find(a => a.nome === 'mot'); G.desce = a.W.clone().multiplyScalar(-a.alt * .9); G.desceMax = tipo === 'onibus' ? .62 : .94; G.jan = a.centro; G.janAlt = a.alt; return _carro[k] = G;
}
const COPILOTO = [null, null, null, 'gente', 'cao', 'gente', null, null];
/* ---- bonde aberto: motorneiro na frente, gente sentada e pingentes nos quatro pontos de venda de cada lado */
const PONTOS_BONDE = [2.2, 5.4, 8.6, 11.8];
/* passageiro de poucas peças. de = altura do pé (em pé) ou null (sentado, origem no assento); braco = lado que segura o balaústre */
function passageiro(o, t, h, em_, op = {}) {
  o.em(em_, q => {
    const pe = op.pe, y = pe ? 0 : -.72; if (pe) for (const s of [-1, 1]) { q.vara([s * .1, .72, 0], [s * .1, .08, 0], .09, op.calca || '#2f5f9e', { lados: 5 }); q.caixa(.14, .1, .26, s * .1, .05, .05, op.sapato || '#fffaf0', { r: 0 }); }
    else for (const s of [-1, 1]) q.vara([s * .1, .04, 0], [s * .11, .02, .36], .09, op.calca || '#2f5f9e', { lados: 5 });
    q.add(vaso([[.70 + y, .2, .155], [.96 + y, .212, .158], [1.16 + y, .226, .148], [1.25 + y, .16, .12], [1.29 + y, .08, .075]], { n: 8, e: 2.4, sub: 1 }), t.camisa);
    for (const s of [-1, 1]) { const alto = op.segura === s; q.vara([s * .235, 1.2 + y, 0], alto ? [s * .36, 1.42 + y, .04] : [s * .3, .98 + y, .06], .078, t.camisa, { lados: 5 }); if (alto) q.vara([s * .35, 1.4 + y, .04], [s * .37, 1.64 + y, .04], .05, t.pele, { lados: 5, tampa: 1 }); else if (!(op.livre === s)) q.vara([s * .295, 1.0 + y, .05], [s * .22, .9 + y, .26], .05, t.pele, { lados: 5, tampa: 1 }); }
    q.em({ y: 1.55 + y, s: .262, ry: op.olha || 0 }, w => {
      cranio(w, t.pele, GENTE.cel(`povo${t.est}_${h}`)); w.add(new THREE.OctahedronGeometry(.14, 0), escurece(t.pele, .9), { y: -.15, z: .97 }); const cc = t.corCab || '#2b1a14'; if (t.cab !== 'careca') w.add(new THREE.SphereGeometry(1.07, 10, 4, 0, TAU, 0, 1.62), cc, { rx: -.6 });
      if (['longo', 'chanel', 'rabo', 'trancas'].includes(t.cab)) w.add(new THREE.SphereGeometry(1, 7, 4), cc, { y: -.4, z: -.5, s: [.98, .95, .52] }); if (['black', 'cachos'].includes(t.cab)) w.add(new THREE.IcosahedronGeometry(1.2, 1), cc, { y: .4, z: -.28 }); if (t.cab === 'coque') w.add(new THREE.OctahedronGeometry(.42, 1), cc, { y: 1.12, z: -.36 });
      if (op.quepe) { w.add(new THREE.CylinderGeometry(1.2, 1.08, .42, 12), '#14306e', { y: .78, rx: -.06 }); w.add(new THREE.CylinderGeometry(1.1, 1.1, .16, 12, 1, true), '#ffd400', { y: .56, rx: -.06 }); w.add(new THREE.CylinderGeometry(.85, .85, .1, 9, 1, false, -PI / 2, PI), '#1b2030', { y: .5, z: .7, rx: .2 }); }
    });
  });
}
/* braço estendido de poucas peças: ombro na origem, estica para +x, mão aberta */
function bracinho(o, t) { o.vara([0, 0, 0], [.27, -.05, .02], .078, t.camisa, { lados: 5, r2: .07 }); o.vara([.25, -.05, .02], [.5, .06, .05], .052, t.pele, { lados: 5 }); o.add(new THREE.OctahedronGeometry(.075, 1), t.pele, { x: .54, y: .08, z: .055, s: [1, 1, .6] }); for (const [a, l] of [[.9, .1], [.45, .13], [.0, .13], [-.45, .11]]) o.vara([.55, .08, .055], [.55 + Math.cos(a) * l * 1.1, .08 + Math.sin(a) * l * 1.1, .06], .02, t.pele, { lados: 4, tampa: 1 }); }
function geoBonde() {
  return guarda('bonde', () => { const l = new Obra(FOSCO, .5), sf = new Obra(FOSCO, .5), S = '#fff6e3', V_ = '#0a7a42', M = '#c9853f', corpo_ = obra(o => {
    o.somb = true; const ponta = z => { o.add(vaso([[.40, .84, .52], [.5, .95, .62], [1.44, .97, .64], [1.52, .94, .61]], { n: 26, e: 3.2, sub: 1 }), TINTA, { z }); o.add(vaso([[1.17, .982, .652], [1.33, .984, .654]], { n: 26, e: 3.2, sub: 1, a: false, b: false }), S, { z, k: BRILHO }); o.add(vaso([[.46, .945, .615], [.60, .972, .642]], { n: 26, e: 3.2, sub: 1, a: false, b: false }), V_, { z }); o.add(vaso([[1.49, .985, .655], [1.545, .985, .655]], { n: 26, e: 3.2, sub: 1 }), M, { z }); };
    ponta(-.68); ponta(-13.82); o.caixa(1.86, .14, 13.0, 0, .74, -7.25, '#8a5a2c', { r: 0 }); o.caixa(1.8, .34, 12.2, 0, .56, -7.25, TINTA, { r: 0 }); o.add(new Casco([[-.02, 2.62, 2.72, .62], [-.2, 2.6, 2.8, .84], [-.9, 2.59, 2.87, .91], [-13.6, 2.59, 2.87, .91], [-14.3, 2.6, 2.8, .84], [-14.48, 2.62, 2.72, .62]], { e: 3.4, n: 16 }).geo(), S, { k: BRILHO }); o.add(new Casco([[-1.5, 2.8, 2.96, .34], [-1.8, 2.8, 3.06, .46], [-12.7, 2.8, 3.06, .46], [-13.0, 2.8, 2.96, .34]], { e: 5, n: 14 }).geo(), TINTA);
    for (const s of [-1, 1]) o.caixa(.32, .07, 12.0, s * 1.03, .40, -7.25, M, { r: 0 }); o.somb = false;
    for (const s of [-1, 1]) { o.caixa(.05, .075, 12.0, s * 1.185, .40, -7.25, '#ffd400', { r: 0 }); for (let i = 0; i < 6; i++) o.vara([s * .88, .62, -1.9 - i * 2.14], [s * 1.1, .42, -1.9 - i * 2.14], .025, '#39435c', { lados: 3 }); for (const z of [-4.0, -10.4]) o.add(new THREE.PlaneGeometry(2.5, .30), '#fff', { x: s * .912, y: .575, z, ry: s * PI / 2, cel: LETRAS.cel('bondeLetra') }); for (const z of [-2.2, -7.2, -12.2]) o.add(new THREE.CircleGeometry(.15, 14), '#fff', { x: s * .912, y: .575, z, ry: s * PI / 2, cel: LETRAS.cel('bondeNum') }); }
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const z = -1.62 - i * 1.126; o.vara([s * .85, .8, z], [s * .85, 2.62, z], .034, i % 2 ? '#ffd400' : S, { lados: 5, k: BRILHO }); } for (const z of [-.24, -14.26]) for (const s of [-1, 1]) o.vara([s * .74, 1.5, z], [s * .74, 2.64, z], .034, S, { lados: 5 });
    for (let i = 0; i < 10; i++) { const z = -2.02 - i * 1.126; o.caixa(1.62, .08, .42, 0, 1.13, z, '#e0a35c', { r: 0 }); o.caixa(1.62, .46, .06, 0, 1.4, z - .24, i % 2 ? '#d9964c' : M, { r: 0 }); }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -1.0 - i * 1.56; o.add(new THREE.OctahedronGeometry(.05, 0), '#fff3b8', { x: s * .9, y: 2.66, z, k: BRILHO }); l.add(new THREE.OctahedronGeometry(.062, 0), '#ffe08a', { x: s * .9, y: 2.66, z }); }
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) o.caixa(.02, .1, .7, s * .458, 2.93, -2.7 - i * 1.14, '#bfe6fb', { r: 0, k: BRILHO });
    farol(o, l, 0, 1.0, -.03, .21, .21); for (const s of [-1, 1]) { farol(o, l, s * .62, .78, -.10, .075, .075, { ry: s * .4, n: 10 }); lanterna(o, l, s * .5, .9, -14.46, .08, .08, { ry: PI, tras: 1 }); } o.add(new THREE.CircleGeometry(.2, 16), '#fff', { x: -.52, y: 1.02, z: -.055, ry: -.22, cel: LETRAS.cel('bondeNum') }); o.add(new THREE.CircleGeometry(.2, 16), '#fff', { x: .52, y: 1.02, z: -.055, ry: .22, cel: LETRAS.cel('bondeNum') });
    o.caixa(1.5, .14, .16, 0, .40, -.06, CROMO, { r: .05, k: METAL }); for (let i = 0; i < 7; i++) o.vara([-.6 + i * .2, .38, .0], [-.66 + i * .22, .12, .12], .022, '#e4002b', { lados: 3 }); o.vara([-.68, .13, .12], [.68, .13, .12], .028, '#e4002b', { lados: 4 });
    for (const q of [o, l]) q.em({ y: 3.0, z: -.42, rx: -.1 }, k => { if (q === o) k.caixa(1.66, .42, .09, 0, 0, 0, V_, { r: .03 }); k.add(new THREE.PlaneGeometry(1.56, .34), '#fff', { z: q === o ? .048 : .053, cel: LETRAS.cel('bondeLetra') }); }); o.esf([.13, .11, .13], 0, 3.3, -.42, '#ffcf3a', { k: METAL, seg: 14, seg2: 8 }); for (const s of [-1, 1]) o.vara([s * .6, 2.84, -.5], [s * .6, 2.95, -.46], .03, V_, { lados: 4 });
    o.caixa(.5, .12, .8, 0, 3.1, -7.2, '#39435c', { r: 0 }); o.vara([0, 3.14, -7.1], [0, 3.42, -11.9], .024, '#39435c', { lados: 4 }); o.cil(.07, .07, .05, 0, 3.44, -12.0, '#ffcf3a', { eixo: 'x', seg: 14, k: METAL });
    o.vara([.18, 1.5, -.36], [.18, 1.82, -.36], .03, '#39435c', { lados: 5 }); o.toro(.13, .022, .18, 1.84, -.36, '#ffcf3a', { rx: PI / 2, k: METAL, seg: 18, rad: 5 });
  }, .5);
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const z = -1.1 - i * .5645, c = i % 2 ? S : TINTA; sf.add(new THREE.PlaneGeometry(.5645, .22), c, { x: s * .915, y: -.11, z: z - .28, ry: s * PI / 2 }); sf.add(new THREE.CircleGeometry(.282, 6, PI, PI), c, { x: s * .915, y: -.22, z: z - .28, ry: s * PI / 2, s: [1, .42, 1] }); }
  return { corpo: corpo_, luz: l.fecha(), sanefa: sf.fecha() }; });
}
function bonde(semente = 0) {
  const sb = Math.abs(semente | 0), G = geoBonde(), cor = ['#ffc21a', '#e8432c', '#1d8fd6', '#18a45c'][sb % 4], mat = mestre('letras', cor), gente = mestre('gente'), g = new THREE.Group(), u = g.userData, v = sb % 5, quem = i => TURMA[(v * 3 + i * 5 + 1) % TURMA.length];
  g.add(malha(G.corpo, mat)); const sanefa = malha(G.sanefa, mat, false); sanefa.position.y = 2.6; g.add(sanefa);
  const gr = geoRoda(.36, .16, 'rodaCalota'), pos = []; for (const z of [-3.1, -4.7, -9.8, -11.4]) par(s => pos.push([s * .80, z, s])); const rodas = new THREE.InstancedMesh(gr, mestre('letras'), pos.length), mm = new THREE.Matrix4(), mr = new THREE.Matrix4(); let ang = 0; const poe = () => { pos.forEach(([x, z, s], i) => { mm.makeRotationX(ang); if (s < 0) mm.multiply(mr.makeRotationY(PI)); mm.setPosition(x, .36, z); rodas.setMatrixAt(i, mm); }); rodas.instanceMatrix.needsUpdate = true; }; poe(); rodas.computeBoundingSphere(); g.add(rodas);
  const cs = ['#2f5f9e', '#fff0cf', '#3b3f9c', '#c2562e'], geo = h => guarda(`bonde_g${v}_${h}`, () => obra(o => {
    passageiro(o, { ...quem(0), camisa: '#1f4fa8' }, h, { y: .8, z: -.72 }, { pe: 1, calca: '#14306e', quepe: 1 });
    PONTOS_BONDE.forEach((p, i) => { for (const s of [1, -1]) passageiro(o, quem(1 + i * 2 + (s > 0 ? 0 : 1)), h, { x: s * 1.0, y: .435, z: -p, ry: s * 1.0, s: .97 }, { pe: 1, segura: -s, livre: s, olha: s * .2, calca: cs[(i + (s > 0 ? 0 : 2)) % 4], sapato: ['#e4002b', '#fffaf0', '#12b5b0'][(i + (s > 0 ? 1 : 0)) % 3] }); });
    [[-.42, 1], [.42, 3], [-.3, 5], [.45, 7], [-.45, 8]].forEach(([x, b], i) => passageiro(o, quem(10 + i), h === 'susto' ? h : i % 2 ? h : 'feliz', { x, y: 1.18, z: -2.02 - b * 1.126, ry: x > 0 ? .3 : -.3 }, { calca: cs[i % 4] }));
  }, .36));
  const pess = malha(geo('normal'), gente, true); g.add(pess); let maos = [], luz, humor = 'normal', km = 0;
  const T = TIPOS.bonde; Object.assign(u, { tipo: 'bonde', cor, altura: T.h, len: T.len, pontos: PONTOS_BONDE, janelasPos: PONTOS_BONDE.map(p => V(1.24, 1.62, -p)), janelasPosE: PONTOS_BONDE.map(p => V(-1.24, 1.62, -p)) }); u.janelaPos = u.janelasPos[0].clone();
  u.anda = d => { ang = (ang + d / .36) % TAU; poe(); };
  u.janela = k => { sanefa.scale.y = mix(1, .3, lim(k)); };                       // não tem vidro: a sanefa de lona sobe
  /* lado: 1 = só a direita da tela, -1 = só a esquerda, sem nada = os dois */
  u.mao = (k, lado = 0) => { km = lim(k); if (km > .02 && !maos.length) maos = [1, -1].map(s => { const m = malha(guarda(`bonde_m${v}_${s}`, () => obra(o => PONTOS_BONDE.forEach((p, i) => o.em({ z: -p, ry: s > 0 ? 0 : PI }, q => bracinho(q, quem(1 + i * 2 + (s > 0 ? 0 : 1))))), .34)), gente, false); m.userData.s = s; g.add(m); return m; }); for (const m of maos) { const s = m.userData.s, e = 1 - (1 - km) * (1 - km); m.visible = km > .02 && (!lado || lado === s); m.position.set(s * 1.13, 1.58, .06); m.scale.set(Math.max(.05, e), 1, 1); } };
  u.farois = on => { if (on && !luz) { luz = new THREE.Mesh(G.luz, matLuz()); g.add(luz); } if (luz) luz.visible = !!on; };
  u.humor = h => { humor = h; pess.geometry = geo(['feliz', 'bravo', 'susto'].includes(h) ? h : 'normal'); };
  u.anima = t => { const S = Math.sin, a = t + sb; pess.position.y = humor === 'feliz' ? Math.abs(S(a * 5)) * .03 : Math.abs(S(a * 1.7)) * .006; pess.rotation.z = S(a * 1.3) * .004; for (const m of maos) if (km > .5) m.rotation.z = S(a * 6) * .05 * m.userData.s; };
  return g;
}
function carro(tipo = 'hatch', semente = 0, qual) { // qual: força uma das variantes da ficha (a van escolar)
  if (tipo === 'bonde') return bonde(semente);
  const T = TIPOS[tipo], r = sorteador((semente | 0) * 9973 + tipo.length * 131 + tipo.charCodeAt(0) * 17 + 5), F = FICHA[tipo]; r(); let q = r() * F.reduce((s, f) => s + f[1], 0), fi = 0; while (fi < F.length - 1 && (q -= F[fi][1]) >= 0) fi++; if (qual !== undefined) fi = F.findIndex(f => f[0] === qual);
  const [n, , cores] = F[fi]; let ic = Math.floor(r() * cores.length); for (let k = 1; k < cores.length && _ultimas.includes(cores[ic]); k++) ic = (ic + 1) % cores.length;   // não repete cor dos últimos carros
  const cor = cores[ic]; _ultimas.unshift(cor); _ultimas.length = Math.min(4, _ultimas.length); const G = moldeCarro(tipo, n), g = new THREE.Group(), u = g.userData;
  const iM = Math.floor(r() * TURMA.length), peso = G.corpo.index.count / 3; let copi = COPILOTO[Math.floor(r() * COPILOTO.length)]; if (copi === 'gente' && peso > 2420 && tipo !== 'caminhao') copi = 'cao'; if (copi && peso > 2800 && tipo !== 'caminhao' || tipo === 'onibus') copi = null; const iC = (iM + (r() < .5 ? 5 : 9)) % TURMA.length, d = { ...TURMA[iM], i: iM }, mat = mestre('letras', cor), gente = mestre('gente');
  g.add(malha(G.corpo, mat)); let vidro, painel, braco, luz, humor = 'normal', kj = 0;
  if (G.vidro) { vidro = malha(G.vidro, matVidro(), false); vidro.receiveShadow = false; vidro.renderOrder = 2; g.add(vidro); }
  /* rodas: uma malha instanciada */
  const R = G.R, gr = geoRoda(R.r, R.w, R.est), pos = []; if (R.n === 2) pos.push([0, R.zf, 1], [0, R.zr, 1]); else for (const z of [R.zf, R.zr, ...(R.zm ? [R.zm] : [])]) par(s => pos.push([s * ((z === R.zf || tipo !== 'caminhao' ? R.x : 1.06) + .05 - R.w / 2), z, s]));
  const rodas = new THREE.InstancedMesh(gr, mestre('letras'), pos.length), mm = new THREE.Matrix4(), mr = new THREE.Matrix4(); rodas.castShadow = tipo === 'moto'; rodas.receiveShadow = true; let ang = 0;
  const poeRodas = () => { pos.forEach(([x, z, s], i) => { mm.makeRotationX(ang); if (s < 0) mm.multiply(mr.makeRotationY(PI)); mm.setPosition(x, R.r, z); rodas.setMatrixAt(i, mm); }); rodas.instanceMatrix.needsUpdate = true; }; poeRodas(); rodas.computeBoundingSphere(); g.add(rodas);
  /* motorista (e copiloto ou passageiros) numa malha; humor troca a geometria */
  const [mx, my, mz, me] = G.mot, bus = tipo === 'onibus', moto = tipo === 'moto', sb = Math.abs(semente | 0) % 5, chave = `mot_${tipo}_${n}_${iM}_${copi ? copi + iC : ''}_${bus ? sb : ''}_`, pass = (G.pass || []).map((p, i) => ({ p, d: TURMA[(iM + 3 + i * 5 + sb) % TURMA.length] }));
  const geoMot = h => guarda(chave + h, () => obra(o => {
    if (moto) return piloto(o, d, h); busto(o, d, h);
    if (bus) pass.forEach(({ p, d: q }) => o.em({ x: (p[0] - mx) / me, y: (p[1] - my) / me, z: (p[2] - mz) / me, ry: .5, s: p[3] / me }, k => { busto(k, q, h, 1); }));
    else if (G.carona || copi === 'gente') o.em({ x: -2 * mx / me, ry: .12 }, k => busto(k, TURMA[iC], h === 'bravo' ? 'normal' : h, 1)); else if (copi === 'cao') o.em({ x: -2 * mx / me, y: .12, z: .1 }, k => cabecaCao(k));
  }, moto ? .5 : .44));
  const mot = malha(geoMot('normal'), gente, moto); mot.position.set(mx, my, mz); mot.scale.setScalar(me); g.add(mot);
  const jp = G.jan ? G.jan.clone() : V(.24, 1.12, -1.05); u.tipo = tipo; u.cor = cor; u.altura = G.alt || T.h; u.janelaPos = jp; u.janelasPos = G.abre.length > 1 ? G.abre.map(a => a.centro.clone()) : [jp.clone()]; u.len = T.len;
  u.anda = dist => { ang = (ang + dist / R.r) % TAU; poeRodas(); };
  u.janela = k => { kj = lim(k); if (!G.painel) return; if (kj > 0 && !painel) { painel = malha(G.painel, matVidro(), false); painel.receiveShadow = false; painel.renderOrder = 2; g.add(painel); } vidro.geometry = kj > 0 ? G.vidroAberto : G.vidro; if (painel) { painel.visible = kj > 0 && (bus || kj < .999); painel.position.copy(G.desce).multiplyScalar(kj * G.desceMax); } };
  let km = 0; u.mao = k => {
    km = lim(k); if (km > .02 && !braco) { braco = malha(guarda('fora_' + (bus ? 'bus' + sb + '_' : '') + iM, () => obra(o => { bracoFora(o, d); pass.forEach(({ d: q }, i) => { const c = u.janelasPos[i + 1]; bracoFora(o, q, c.x - jp.x, c.y - jp.y - .1, c.z - jp.z + .1 * (i - 1)); }); }, .6)), gente, false); g.add(braco); }
    if (braco) { braco.visible = km > .02; const s = 1 - (1 - km) * (1 - km), baixa = moto ? 0 : Math.min(0, .13 - (G.janAlt || .4) / 2) * .6; braco.position.set(jp.x - (1 - s) * .55, jp.y + baixa + .04, jp.z + .04); braco.scale.setScalar(moto ? 1 : 1.18); braco.rotation.z = (1 - s) * -.3; }
  };
  u.farois = on => { if (on && !luz) { luz = new THREE.Mesh(G.luz, matLuz()); g.add(luz); } if (luz) luz.visible = !!on; };
  const poeHumor = () => { mot.position.y = my; mot.rotation.set(humor === 'bravo' ? .1 : humor === 'feliz' ? -.04 : 0, humor === 'feliz' ? .1 : 0, humor === 'feliz' ? -.07 : 0); };
  u.humor = h => { humor = h; mot.geometry = geoMot(['feliz', 'bravo', 'susto'].includes(h) ? h : 'normal'); poeHumor(); };
  /* opcional: motorista vivo no banco e mão acenando */
  u.anima = t => { const s = Math.sin, a = t + semente; poeHumor(); if (humor === 'bravo') { mot.rotation.y = s(a * 15) * .06; mot.rotation.x = .08 + Math.abs(s(a * 7)) * .07; } else if (humor === 'feliz') { mot.rotation.z = s(a * 5) * .08; mot.position.y = my + Math.abs(s(a * 5)) * .015; } else { mot.rotation.y = s(a * .7) * .12; mot.rotation.z = s(a * 1.1) * .02; } if (braco && km > .5) braco.rotation.x = s(a * 6) * .16; };
  return g;
}
/* ------------------------------------------------------ Seu Semá, o semáforo falante */
const LUZES = { vermelho: ['#ff1a2e', '#ff9a86', '#4a1424', .52], amarelo: ['#ffb800', '#fff0a0', '#4e3a14', -.47], verde: ['#08d05c', '#b4ffc0', '#0d4030', -1.09] };
const OLHO_Y = 1.14, OLHO_Z = .27;
/* mão fechada na asa da xícara: palma, quatro dedos dobrados e o polegar por cima */
function punho(o, s, P = '#ffffff') { o.esf([.115, .125, .085], 0, -.62, 0, P, { seg: 14, seg2: 10 }); o.toro(.075, .034, 0, -.49, 0, '#ffd400', { rx: PI / 2, seg: 16, rad: 7 }); [-.078, -.026, .026, .078].forEach((k, i) => { o.osso([k, -.69, .05], [k * .96, -.735 + Math.abs(i - 1.5) * .012, -.01], .033, P, { seg: 10 }); o.osso([k * .96, -.73, -.015], [k * .9, -.67, -.07], .031, P, { seg: 9, cap: 3 }); }); o.osso([-s * .09, -.60, .04], [-s * .07, -.69, .10], .035, P, { seg: 9, cap: 3 }); }
function luvinha(o, s, P = '#ffffff') { o.esf([.115, .13, .075], 0, -.62, 0, P, { seg: 14, seg2: 10 }); o.toro(.075, .034, 0, -.49, 0, '#ffd400', { rx: PI / 2, seg: 16, rad: 7 }); [-.078, -.026, .026, .078].forEach((k, i) => o.osso([k * .9, -.70, 0], [k * 1.25, -.83 + Math.abs(i - 1.5) * .018, .01], .031, P, { seg: 10 })); o.osso([-s * .08, -.60, .02], [-s * .17, -.68, .05], .034, P, { seg: 8, cap: 3 });  }
function sema() {
  const g = new THREE.Group(), u = g.userData, mat = mestre('letras'), S = Math.sin; let cabec;
  const mk = (n, f, pai, x = 0, y = 0, z = 0, sombra = true) => { const m = malha(guarda('sema_' + n, () => obra(f, .52)), mat, sombra); m.position.set(x, y, z); pai.add(m); return m; };
  mk('poste', o => {
    o.caixa(.62, .2, .62, 0, .1, 0, '#e9dcc0', { r: .05 }); o.cil(.15, .22, .3, 0, .33, 0, '#0a7a44', { seg: 20 }); o.cil(.095, .12, 5.0, 0, 2.8, 0, '#0a8f4d', { seg: 18, k: BRILHO }); for (const y of [.62, .82, 1.02]) o.cil(.128, .13, .1, 0, y, 0, AMAR, { seg: 18, k: BRILHO }); for (const y of [2.6, 4.6]) o.toro(.112, .028, 0, y, 0, '#ffd400', { rx: PI / 2, seg: 18, rad: 6, k: BRILHO });
    o.tubo([[0, 5.2, 0], [0, 5.8, -.04], [-.22, 6.16, -.14], [-.9, 6.24, -.28], [-1.6, 6.08, -.36], [-2.1, 5.62, -.38]], .085, '#0a8f4d', { rad: 11, seg: 30, k: BRILHO }); o.toro(.098, .03, -.9, 6.24, -.28, AMAR, { ry: PI / 2, seg: 16, rad: 6, k: BRILHO }); o.vara([0, 4.9, 0], [-.62, 6.2, -.24], .032, '#0a7a44');
    o.em({ y: 1.75, z: .14 }, q => { q.caixa(.66, .44, .035, 0, 0, 0, '#fff', { r: .016, seg: 1 }); q.add(new THREE.PlaneGeometry(.65, .425), '#fff', { z: .0195, cel: LETRAS.cel('sinal') }); }); o.caixa(.34, .5, .2, 0, 3.35, .06, '#ffd400', { r: .05, k: BRILHO }); o.esf([.05, .05, .02], 0, 3.42, .165, VERM, { k: BRILHO, seg: 12, seg2: 7 }); o.caixa(.2, .05, .01, 0, 3.26, .162, PRETO, { r: 0 });
  }, g);
  cabec = new THREE.Group(); cabec.position.set(-2.1, 5.02, 0); g.add(cabec);
  mk('caixa', o => {
    o.caixa(1.16, 3.04, .5, 0, 0, 0, '#ffc60a', { r: .2, seg: 4, k: BRILHO, degrade: [-1.5, -.6, .82] }); o.caixa(.96, 2.84, .1, 0, 0, .235, '#1f2c47', { r: .16, seg: 4, k: BRILHO, s: [1, 1, 1] }); o.caixa(.5, .7, .2, 0, .5, -.3, '#e0a400', { r: .06 });
    for (const [, , , y] of Object.values(LUZES)) { o.toro(.285, .035, 0, y, .295, '#0f1728', { seg: 30, rad: 8, k: BRILHO }); o.toro(.315, .036, 0, y + .012, .33, '#0f1728', { arco: PI, seg: 24, rad: 7, s: [1, 1, 3.0], k: BRILHO }); }
    par(s => { o.esf([.232, .25, .19], s * .245, OLHO_Y, OLHO_Z, '#ffffff', { k: BRILHO, seg: 24, seg2: 16 }); tufos(o, '#f1efec', 14, [.13, .24, .2], .085, v => v.x * s > -.35, { x: s * .575, y: 1.12, z: -.02 }); o.cil(.09, .1, .1, s * .6, -.08, .02, '#e0a400', { eixo: 'x', seg: 16, k: BRILHO }); });
    o.em({ y: 1.50, z: -.06, rx: -.3 }, q => { q.cil(.66, .69, .045, 0, 0, 0, '#fff3d6', { seg: 40, s: [1, 1, .84] }); q.toro(.675, .028, 0, .004, 0, '#ffe9bd', { rx: PI / 2, seg: 36, rad: 6, s: [1, .84, 1] }); q.add(vaso([[0, .43, .37], [.06, .43, .37], [.3, .37, .31], [.36, .31, .25, 0, 0], [.375, .15, .12], [.33, .02, .02]], { n: 18, sub: 1 }), '#fff3d6'); q.add(vaso([[.02, .438, .378], [.14, .418, .358]], { n: 18, sub: 1, a: false, b: false }), '#c4152f'); q.esf([.05, .1, .02], .33, .13, .22, '#0a8f4d', { ry: .9, rz: -.4, seg: 10, seg2: 7 }); q.esf([.04, .085, .02], .36, .15, .16, AMAR, { ry: 1.1, rz: -.1, seg: 10, seg2: 7 }); });
    o.osso([0, -1.5, .0], [0, -1.62, .0], .05, '#e0a400', { seg: 8 }); o.caixa(.92, .5, .26, 0, -1.8, 0, '#ffc60a', { r: .09, seg: 3, k: BRILHO }); o.caixa(.8, .38, .06, 0, -1.8, .115, '#101626', { r: .05, k: BRILHO });
  }, cabec);
  /* luzes */
  const lente = (cor, miolo) => obra(o => o.add(cupula(20), (x, y) => new THREE.Color(cor).lerp(new THREE.Color(miolo), Math.hypot(x, y) < .1 ? .95 : Math.hypot(x, y) < .8 ? .42 : 0), { s: [.262, .262, .13], k: BRILHO }));
  const apag = {}, L = {}; for (const [n, [a, b, e, y]] of Object.entries(LUZES)) { L[n] = [guarda('sema_on_' + n, () => lente(a, b)), guarda('sema_off_' + n, () => lente(e, '#' + new THREE.Color(e).lerp(new THREE.Color(a), .38).getHexString()))]; const m = malha(L[n][1], mat, false); m.position.set(0, y, .29); cabec.add(m); apag[n] = m; }
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: guarda('sema_halo', () => pintar(128, 128, c => { const q = c.createRadialGradient(64, 64, 8, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(.35, 'rgba(255,255,255,.26)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); })), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.visible = false; halo.renderOrder = 3; cabec.add(halo);
  /* rosto */
  const pup = mk('pupilas', o => par(s => { o.esf([.118, .14, .04], s * .225, 0, .178, '#5a3218', { k: BRILHO, seg: 18, seg2: 9 }); o.esf([.08, .1, .04], s * .225, 0, .19, '#160e0c', { k: BRILHO, seg: 16, seg2: 8 }); o.esf([.034, .04, .02], s * .225 - .04, .05, .222, '#fff', { k: BRILHO, seg: 9, seg2: 6 }); }), cabec, 0, OLHO_Y - .005, OLHO_Z, false);
  const palp = mk('palpebras', o => par(s => { o.add(new THREE.SphereGeometry(1, 14, 4, 0, TAU, 0, PI * .5), '#f2b200', { x: s * .245, s: [.257, .276, .218], k: BRILHO }); o.toro(1, .07, s * .245, 0, 0, '#c98a00', { rx: PI / 2, s: [.254, .214, .24], seg: 26, rad: 6, k: BRILHO }); }), cabec, 0, OLHO_Y, OLHO_Z, false);
  const sob = [1, -1].map(s => mk('sobr' + s, o => { for (let i = 0; i < 6; i++) { const k = i / 5 - .5; o.esf([.085, .066, .06], s * k * .34, .035 * Math.cos(k * 3) - .02, .02 * Math.cos(k * 3), i % 2 ? '#ffffff' : '#e3e0dd', { rz: -s * (k * .9 - .25), seg: 10, seg2: 7 }); } }, cabec, s * .27, 1.435, .30, false));
  const big = mk('bigode', o => { par(s => { for (const [x, y, a, b, r] of [[.085, 0, .13, .085, -.15], [.2, -.03, .13, .078, -.35], [.31, -.055, .1, .06, -.1], [.385, -.03, .065, .042, .6]]) o.esf([a, b, .085], s * x, y, .02 - x * .06, '#efedea', { rz: s * r, seg: 15, seg2: 10 }); for (const x of [.09, .2]) o.vara([s * x, .045, .092], [s * (x + .06), -.06, .09], .009, '#c4beb9', { lados: 3 }); }); }, cabec, 0, .135, .33, false);
  const bocas = { normal: o => o.tubo([[-.17, .03, 0], [-.08, -.045, .012], [.08, -.045, .012], [.17, .03, 0]], .021, '#ff8f7a', { rad: 6, seg: 16 }), bravo: o => o.tubo([[-.17, -.05, 0], [-.07, .02, .012], [.07, .02, .012], [.17, -.05, 0]], .024, '#ff8f7a', { rad: 6, seg: 16 }), sono: o => { o.esf([.05, .04, .03], 0, -.02, 0, '#7a1420'); o.toro(.05, .015, 0, -.02, .01, '#ff8f7a', { seg: 14, rad: 5 }); } };
  const aberta = (w, h) => o => { o.esf([w, h, .05], 0, -.03, 0, '#7a1420', { seg: 20, seg2: 12 }); o.esf([w * .66, h * .42, .04], 0, -.03 - h * .46, .022, '#ff6b72', { seg: 14, seg2: 8 }); o.caixa(w * 1.25, h * .34, .03, 0, -.03 + h * .56, .035, '#fffdf6', { r: .014 }); }; bocas.feliz = aberta(.17, .1); bocas.susto = o => { o.esf([.085, .085, .05], 0, -.03, .02, '#7a1420', { seg: 20, seg2: 14 }); o.toro(.08, .014, 0, -.03, .04, '#ff8f7a', { seg: 24, rad: 7 }); o.esf([.045, .03, .03], 0, -.075, .05, '#ff6b72', { seg: 10, seg2: 8 }); }; bocas.falaA = aberta(.15, .105); bocas.falaB = aberta(.125, .055);
  const gBoca = n => guarda('sema_boca_' + n, () => obra(bocas[n], .6)), boca = malha(gBoca('normal'), mat, false); boca.position.set(0, -.035, .305); cabec.add(boca);
  /* braço em duas partes: a bola do ombro mora na lateral da caixa e o cotovelo dobra, então nada solta do corpo */
  const BR1 = .38, BR2 = .38, bra = [1, -1].map(s => mk('braco' + s, o => { o.esf(.098, 0, 0, 0, '#e0a400', { seg: 16, seg2: 12, k: BRILHO }); o.toro(.088, .02, s * -.03, 0, 0, '#0f1728', { ry: PI / 2, seg: 20, rad: 6, k: BRILHO }); o.osso([0, -.05, 0], [0, -BR1, 0], .066, '#1f2c47', { seg: 14 }); o.toro(.068, .012, 0, -.16, 0, '#ffd400', { rx: PI / 2, seg: 18, rad: 6 }); }, cabec, s * .63, -.08, .03));
  const ante = bra.map((b, i) => mk('ante' + i, o => { o.esf(.074, 0, 0, 0, '#2b3a5c', { seg: 14, seg2: 10 }); o.osso([0, 0, 0], [0, -BR2 + .16, 0], .06, '#1f2c47', { seg: 14 }); o.em({ y: .62 - BR2 }, q => luvinha(q, i ? -1 : 1)); }, b, 0, -BR1, 0)), geoAnte = ante[0].geometry, geoPunho = guarda('sema_ante_cafe', () => obra(o => { o.esf(.074, 0, 0, 0, '#2b3a5c', { seg: 14, seg2: 10 }); o.osso([0, 0, 0], [0, -BR2 + .16, 0], .06, '#1f2c47', { seg: 14 }); o.em({ y: .62 - BR2 }, q => punho(q, 1)); }, .52));
  /* leva a mão direita até um ponto, com o cotovelo para fora */
  const _a = V(0, 0, 0), _b = V(0, 0, 0), _c = V(0, 0, 0), _p = V(0, 0, 0), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), BAIXO = V(0, -1, 0);
  const alcanca = (x, y, z) => { const S0 = bra[0].position; _a.set(x, y, z).sub(S0); const D = Math.min(_a.length(), BR1 + BR2 - .004); _a.normalize(); const k = (BR1 * BR1 + D * D - BR2 * BR2) / (2 * D), h = Math.sqrt(Math.max(0, BR1 * BR1 - k * k)); _p.set(1, -.9, -.25); _p.addScaledVector(_a, -_p.dot(_a)).normalize(); _b.copy(_a).multiplyScalar(k).addScaledVector(_p, h); _c.copy(_a).multiplyScalar(D).sub(_b).normalize(); _q1.setFromUnitVectors(BAIXO, _b.normalize()); _q2.setFromUnitVectors(BAIXO, _c); bra[0].quaternion.copy(_q1); ante[0].quaternion.copy(_q1.invert().multiply(_q2)); };
  /* cafezinho: xícara grande na mão, com fumaça. Só aparece para quem levou o jeitinho */
  const xic = new THREE.Group(); xic.visible = false; cabec.add(xic); mk('xicara', o => { o.add(vaso([[-.2, .1, .1], [-.17, .15, .15], [0, .205, .205], [.17, .225, .225]], { n: 24, sub: 1 }), '#fffaf0', { k: BRILHO }); o.toro(.222, .017, 0, .17, 0, '#fffaf0', { rx: PI / 2, seg: 26, rad: 6, k: BRILHO }); o.cil(.205, .2, .02, 0, .125, 0, '#4a2410', { seg: 24, k: BRILHO }); o.cil(.218, .212, .06, 0, .06, 0, VERM, { seg: 26, k: BRILHO, aberto: 1 }); o.toro(.095, .03, .25, 0, 0, '#fffaf0', { seg: 18, rad: 7, k: BRILHO }); }, xic);
  const fum = [0, 1, 2].map(() => { const m = new THREE.Mesh(guarda('sema_fumaca', () => new THREE.SphereGeometry(.085, 9, 7)), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false })); xic.add(m); return m; }); let cafe = false, gole = 0, desde = null; xic.scale.setScalar(.92); u.cafe = b => { if (cafe === !!b) return; cafe = !!b; xic.visible = cafe; ante[0].geometry = cafe ? geoPunho : geoAnte; }; u.gole = () => gole;
  /* mostrador */
  const cv = document.createElement('canvas'); cv.width = 112; cv.height = 52; const cx = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const vis = new THREE.Mesh(new THREE.PlaneGeometry(.74, .344), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); vis.position.set(0, -1.8, .148); cabec.add(vis);
  const D = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111'];
  let estado = 'apagado', cara = 'normal', fala = false, nivel, num;
  const escreve = n => { if (n === num) return; num = n; cx.fillStyle = '#101626'; cx.fillRect(0, 0, 112, 52); const s = n == null ? '--' : String(Math.max(0, Math.min(99, Math.ceil(n)))), cor = estado === 'verde' ? '#3dff8c' : estado === 'amarelo' ? '#ffd23a' : '#ff5a4a', P = 8, T = s.length * 4 - 1, x0 = 56 - T * P / 2; for (let y = 0; y < 5; y++) for (let x = -9; x < 9; x++) { const X = x0 + (x + .5) * P; if (X > 2 && X < 110) { cx.fillStyle = 'rgba(255,255,255,.06)'; cx.beginPath(); cx.arc(X, 10 + y * P, 3, 0, TAU); cx.fill(); } } [...s].forEach((c, k) => { const m = c === '-' ? '000000111000000' : D[+c]; for (let i = 0; i < 15; i++) if (m[i] === '1') { cx.fillStyle = n == null ? 'rgba(255,255,255,.28)' : cor; cx.beginPath(); cx.arc(x0 + (k * 4 + i % 3 + .5) * P, 10 + Math.floor(i / 3) * P, 3.7, 0, TAU); cx.fill(); } }); tx.needsUpdate = true; };
  u.luz = n => { estado = n; for (const k in L) { apag[k].geometry = L[k][k === n ? 0 : 1]; apag[k].material = k === n ? matLuz() : mat; } halo.visible = !!LUZES[n]; if (LUZES[n]) { halo.material.color.set(LUZES[n][0]); halo.position.set(0, LUZES[n][3], .45); } const v = num; num = undefined; escreve(v); };
  u.cara = c => { cara = c; }; u.fala = (b, n) => { fala = !!b; nivel = n; }; /* n = quanto a voz está forte agora: a boca abre com a sílaba */ u.contagem = n => escreve(n == null ? null : n);
  const A = {}; let ant = null; const CARA = { normal: { p: -.95, sy: 0, sr: 0 }, feliz: { p: -.8, sy: .05, sr: -.12 }, bravo: { p: -.42, sy: -.07, sr: .5 }, sono: { p: .28, sy: -.03, sr: -.22 }, susto: { p: -1.5, sy: .11, sr: -.2 } };
  u.anima = (t = 0) => {
    const dt = ant === null ? 9 : lim(t - ant, 0, 9), k = dt > .3 ? 1 : 1 - Math.exp(-dt * 12), pr = (n, v) => A[n] = A[n] === undefined ? v : mix(A[n], v, k); ant = t; const F = CARA[cara] || CARA.normal, pis = cara !== 'sono' && t % 4.1 > 3.98;
    palp.rotation.x = pis || gole > .6 ? .75 : pr('p', F.p + (cara === 'sono' ? S(t * 1.4) * .16 : 0)); const px = cara === 'susto' ? S(t * 22) * .008 : S(t * .6) * .05 + S(t * .23) * .035, py = cara === 'sono' ? -.05 : -.035 + S(t * .43) * .03; pup.position.set(pr('px', px), OLHO_Y + pr('py', py), OLHO_Z); pup.scale.setScalar(pr('ps', cara === 'susto' ? .8 : 1));
    pup.position.z += (1 - A.ps) * .21; sob.forEach((m, i) => { const s = i ? -1 : 1; m.position.y = 1.435 + pr('sy' + i, F.sy + (i ? 0 : (cara === 'normal' ? Math.max(0, S(t * .9)) * .05 : 0))) + (fala ? S(t * 11) * .012 : 0); m.rotation.z = pr('sr' + i, s * F.sr); m.position.z = .30 + pr('sz', cara === 'bravo' ? .15 : 0); m.position.x = s * (.27 - pr('sx', cara === 'bravo' ? .025 : 0)); });
    const ab = !fala ? -2 : nivel === undefined ? S(t * 17) + S(t * 11.3) * .6 : nivel * 2.1 - .8; boca.geometry = gBoca(fala ? (ab > .35 ? 'falaA' : ab > -.6 ? 'falaB' : cara === 'bravo' ? 'bravo' : 'normal') : cara === 'normal' ? 'normal' : cara); big.position.y = .135 + (fala ? Math.max(0, ab) * .013 : 0); big.rotation.z = S(t * 1.1) * .03 + (fala ? S(t * 13) * .03 : 0);
    cabec.rotation.set(-.17 + (cara === 'sono' ? .1 + S(t * 1.4) * .03 : 0) + (fala ? S(t * 8) * .02 : 0), S(t * .5) * .05, S(t * 1.05) * .028 + (cara === 'susto' ? S(t * 30) * .012 : 0)); cabec.position.y = 5.02 + S(t * 1.4) * .015;
    let e1 = .32, e2 = -.32, f1 = 0, f2 = 0; if (estado === 'vermelho') { e2 = -2.35; f2 = -.35 + S(t * 2.2) * .05; if (cara === 'bravo') { e1 = 2.35 + S(t * 12) * .1; e2 = -2.35 - S(t * 12) * .1; } } else if (estado === 'verde') { e1 = 2.2 + S(t * 7) * .34; f1 = -.2; e2 = -.5; } else if (estado === 'amarelo') { e1 = 1.9 + S(t * 14) * .14; e2 = -1.9 + S(t * 14) * .14; f1 = f2 = -.3; } if (cara === 'sono') { e1 = .2; e2 = -.2; f1 = f2 = 0; } if (cara === 'susto') { e1 = 2.6; e2 = -2.6; }
    /* café só no vermelho: no verde a xícara fica parada na mão e quem acena é o outro braço */
    gole = 0; if (estado !== 'vermelho') desde = null; else if (desde === null) desde = t; if (cafe) { if (desde !== null && cara !== 'susto' && !fala) { const q = (t - desde) % 7; gole = suave(1.4, 2.2, q) * (1 - suave(4.1, 4.8, q)); } if (estado === 'verde') { e2 = -2.2 - S(t * 7) * .34; f2 = -.2; } }
    ante[1].rotation.set(pr('c2x', -.16), 0, pr('c2', Math.abs(e2) > 1.2 ? -.22 : .1)); if (!cafe) { bra[0].rotation.set(pr('f1', f1), 0, pr('e1', e1)); ante[0].rotation.set(pr('c1x', -.16), 0, pr('c1', Math.abs(e1) > 1.2 ? .22 : -.1)); }
    else { const w = pr('gl', gole), arco = S(w * PI) * .1, X = mix(.66, 0, w), Y = mix(-.46 + S(t * 1.6) * .012, -.045, w), Z = mix(.52, .66, w) + arco; alcanca(X + .32, Y - .015, Z); xic.position.set(X, Y, Z); xic.rotation.set(-w * .72, 0, S(t * 1.6) * .02 * (1 - w)); fum.forEach((m, i) => { const k = (t * .55 + i / 3) % 1; m.position.set(S(k * 5 + i) * .06, .22 + k * .55, 0); m.scale.setScalar(.6 + k * 1.3); m.material.opacity = .55 * S(k * PI) * (1 - w); }); }
    bra[1].rotation.set(pr('f2', f2), 0, pr('e2', e2)); if (halo.visible) halo.scale.setScalar(1.18 + S(t * 5) * .06);
  };
  u.altura = 6.9; u.cabeca = cabec; u.halo = halo; u.bracos = bra; escreve(null); u.luz('apagado'); u.anima(0); return g;
}
/* ------------------------------------------------- estúdio: ícones e retratos em adesivo */
let _est = null, _fecha = 0; const _foto = {};
function estudio() {
  const fecha = () => { if (typeof JG !== 'undefined' && JG.tela === 'dia') { _fecha = setTimeout(fecha, 5000); return; } if (_est) { _est.r.dispose(); _est.r.forceContextLoss(); _est = null; } }; clearTimeout(_fecha); _fecha = setTimeout(fecha, 12000); if (_est) return _est; // fechar trava a tela por um instante: espera a fase acabar
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const c = new THREE.Scene(), sol = new THREE.DirectionalLight('#fff2dc', 2.7), hemi = new THREE.HemisphereLight('#e6f3ff', '#d8b59a', 1.75), contra = new THREE.DirectionalLight('#bfe0ff', 1.1), cam = new THREE.PerspectiveCamera(20, 1, .05, 60); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0006; sol.shadow.normalBias = .02; sol.shadow.radius = 4; contra.position.set(-3, 2, -4); c.add(sol, sol.target, hemi, contra); return _est = { r, c, sol, cam };
}
function clica(obj, S, olho, alvo, raio, fov, mapa = 1024) {
  const e = estudio(); if (e.S !== S) { e.r.setSize(S, S, false); e.S = S; } if (e.mapa !== mapa) { e.mapa = mapa; e.sol.shadow.mapSize.set(mapa, mapa); if (e.sol.shadow.map) { e.sol.shadow.map.dispose(); e.sol.shadow.map = null; } } e.c.add(obj); obj.updateMatrixWorld(true); e.cam.fov = fov; e.cam.position.copy(olho); e.cam.lookAt(alvo); e.cam.updateProjectionMatrix(); const s = e.sol.shadow.camera; s.left = s.bottom = -raio; s.right = s.top = raio; s.near = .1; s.far = raio * 8; s.updateProjectionMatrix(); e.sol.target.position.copy(alvo); e.sol.position.copy(alvo).add(V(1.5, 2.6, 2.3).normalize().multiplyScalar(raio * 4));
  const n = NOITE.k; NOITE.k = 0; e.r.render(e.c, e.cam); NOITE.k = n; e.c.remove(obj);
  const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').drawImage(e.r.domElement, 0, 0); return c;
}
function limites(c) { const S = c.width, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, S, S).data; let a = S, b = S, e = 0, f = 0; for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) if (d[(y * S + x) * 4 + 3] > 24) { a = Math.min(a, x); e = Math.max(e, x); b = Math.min(b, y); f = Math.max(f, y); } return [a, b, Math.max(2, e - a + 2), Math.max(2, f - b + 2)]; }
/* contorno branco grosso com sombra, como adesivo recortado. px = altura; op.prop = largura/altura (padrão quadrado); op.folga = margem total */
function adesivo(src, px, op = {}) {
  const [x, y, w, h] = limites(src), larg = Math.round(px * (op.prop || 1)), bo = px * (op.borda ?? .05), fo = px * (op.folga ?? .05), q = px - bo * 2 - fo, ql = larg - bo * 2 - fo, k = Math.min(ql / w, (op.base ? q + bo + px * .025 : q) / h), W = w * k, H = h * k, X = (larg - W) / 2, Y = op.base ? px - H : (px - H) / 2 - px * (op.prop ? .002 : .008), mk = (a = larg, b = px) => { const c = document.createElement('canvas'); c.width = Math.ceil(a); c.height = Math.ceil(b); return c; };
  const p = mk(W, H), r = p.getContext('2d'); r.imageSmoothingQuality = 'high'; r.drawImage(src, x, y, w, h, 0, 0, W, H); const s = mk(), a = s.getContext('2d'), n = Math.round(lim(bo * 4.2, 18, 46)); for (let i = 0; i < n; i++) { const g = i / n * TAU; a.drawImage(p, X + Math.cos(g) * bo, Y + Math.sin(g) * bo); } for (let i = 0; i < n / 2.5; i++) { const g = i / n * 2.5 * TAU; a.drawImage(p, X + Math.cos(g) * bo * .5, Y + Math.sin(g) * bo * .5); } a.globalCompositeOperation = 'source-in'; a.fillStyle = '#fff'; a.fillRect(0, 0, larg, px);
  const c = mk(), z = c.getContext('2d'); z.shadowColor = 'rgba(22,30,60,.38)'; z.shadowBlur = px * (op.prop ? .009 : .03); z.shadowOffsetY = px * (op.prop ? .004 : .014); z.drawImage(s, 0, 0); z.shadowColor = 'transparent'; z.drawImage(p, X, Y); return c.toDataURL('image/png');
}
const POSE = { agua: [.1, -.35, .12], bala: [.05, -.25, .06], pano: [0, -.35, .04], picole: [.05, -.45, .22], oculos: [.16, -.42, .06], guarda: [.12, .3, .32], carreg: [.05, -.25, .05], bandeira: [.0, -.12, -.08], flor: [.16, -.2, -.2], morango: [.28, -.28, .03], paoqueijo: [.12, -.3, -.08], amendoim: [.14, -.25, -.22], docedeleite: [.2, -.22, .04] };
/* ---- desenhos da loja: cada um é [cola na malha 'gente', cola na malha 'letras', giro] */
const PAU = '#ecc894';
function manequim(o) { o.esf([.96, 1, .94], 0, 0, 0, PAU, { seg: 26, seg2: 18 }); o.cil(.34, .42, .5, 0, -1.1, 0, escurece(PAU, .82), { seg: 16 }); o.cil(.6, .66, .1, 0, -1.38, 0, '#8a5a2c', { seg: 20 }); }
function raio(o, x, y, z, s, cor, op = {}) { o.perfil([[.1, .5], [-.3, -.06], [-.04, -.06], [-.12, -.5], [.3, .1], [.04, .1]], .14, cor, { x, y, z, s, b: .025, k: BRILHO, canto: .02, ...op }); }
const LOJA = {
  pes(o, n, d) { par(s => o.em({ x: s * .15, y: s < 0 ? 0 : .02, z: s < 0 ? .06 : -.08, ry: s * .1 }, q => calcado(q, { ...d, vazio: 1 }, s))); },
  roupa(o, n, d) { const P = pecasV({ ...d, pele: PAU, noPulso: null, noPescoco: null }); o.em({ y: .74 }, q => { P.tronco(q, { nu: 1 }); q.esf([.055, .05, .055], 0, .61, 0, '#8a5a2c', { seg: 12, seg2: 8 }); par(s => q.em({ x: s * .235, y: .43, rz: s * .42 }, w => { P.braco(w, s); if (n === 3) w.em({ y: -ALT.braco, rx: -.2 }, k => { k.osso([0, 0, 0], [0, -.15, 0], .078, d.camisa, { seg: 12 }); k.cil(.08, .08, .04, 0, -.2, 0, '#ffcf3a', { k: METAL }); k.osso([0, -.2, 0], [0, -.24, 0], .05, PAU); }); })); }); o.em({ y: .74 }, q => { P.quadril(q); par(s => q.em({ x: s * .125, rz: s * .03 }, w => P.coxa(w, s))); }); },
  colete(o, n, d) { o.add(vaso([[-.055, .215, .168], [.14, .218, .168], [.3, .222, .155], [.42, .222, .138], [.47, .16, .105], [.48, .1, .08]], { n: 30, e: 2.35 }), '#3a4468'); coleteNeon(o, sobre(0), 0); },
  cabeca(o, n, d) { manequim(o); if (d.faixa) o.em({ rx: -.42 }, q => { q.cil(1.13, 1.15, .24, 0, .3, 0, d.faixa, { aberto: 1, seg: 30, s: [1, 1, .97] }); par(s => q.esf([.2, .12, .09], .72 + s * .14, .46, .92, d.faixa, { rz: s * .55, ry: .6, seg: 10, seg2: 7 })); }); else CHAPEUS[d.chapeu[0]](o, d.chapeu[1], d.chapeu[2], d.chapeu[3], { ...d, corCab: PAU }); },
  caixa(o, n, d, l) { const c = CARGA[n]; if (n === 3) o.em({ x: .12, y: .3, z: -.42, ry: .12, s: 1.35 }, q => q.em({ ry: PI }, w => mochila(w, d.toldo || d.cor, viva(d)))); caixinha(o, d); ['agua', 'bala', 'picole', 'agua', 'oculos', 'agua'].slice(0, n === 0 ? 3 : 6).forEach((nm, i, L) => { const lin = L.length > 3 ? 2 : 1, a = i / 3 | 0; l.cola(geoItem(nm, .8), { x: (i % 3 - 1) * c.passo, y: .17 + c.topo + (lin - 1 - a) * .035, z: (a - (lin - 1) / 2) * .17, s: .6, ry: (i * 1.7 % 1 - .5) * .7, rx: -.12 }); }); },
  grito(o, n, d) { if (n < 3) return MEGA[n](o); caixaSom(o, d.toldo || d.cor, d.cor2); o.em({ x: .27, y: -.05, z: .2, rx: -1.15, rz: -.35, s: 1.25 }, microfone); },
  pix(o) { placaPix(o, .5); },
  pique(o, n, d, l) { o.em({ y: .04, z: .02, ry: -.95, rx: -.12, rz: .18 }, q => tenisCorrida(q, '#ff3b30', '#ffe11a', '#1c74e0')); raio(o, -.13, -.17, -.24, [.62, .74, .7], '#ffd400', { rz: .12 }); for (const [x, y, w] of [[-.34, -.33, .14], [-.38, -.25, .1], [-.33, -.41, .09]]) o.caixa(w, .022, .03, x, y, .02, '#ffffff', { r: .01 }); },
  banana(o) { o.em({ rx: .35 }, _cascaObra); },
  buzina(o) { o.cil(.13, .13, .36, 0, -.18, 0, '#e4002b', { seg: 26, k: BRILHO }); o.cil(.135, .135, .1, 0, -.18, 0, '#ffd400', { seg: 26, k: BRILHO }); o.esf([.13, .06, .13], 0, 0, 0, '#dfe7f2', { k: METAL }); o.cil(.05, .06, .08, 0, .06, 0, '#fffaf0', { seg: 16 }); o.cil(.085, .085, .05, 0, .115, 0, '#1c74e0', { seg: 18, k: BRILHO }); o.add(new THREE.CylinderGeometry(.16, .035, .34, 26, 5, false).translate(0, .17, 0), '#1c74e0', { x: .05, y: .12, rz: -PI / 2 + .12, k: BRILHO }); o.toro(.16, .02, .385, .16, 0, '#ffd400', { ry: PI / 2, rx: 0, seg: 26, k: BRILHO }); o.disco(.15, .40, .162, 0, '#0a3274', { ry: PI / 2 }); for (const [a, r] of [[.5, .6], [0, .64], [-.5, .6]]) o.em({ x: .1, y: .14 }, q => q.osso([Math.cos(a) * r * .72, Math.sin(a) * r * .72, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], .024, '#ff9a1f', { k: BRILHO })); },
  chiclete(o) { o.em({ x: -.06, y: -.1, rz: .22, rx: -.1 }, q => { for (let i = 0; i < 3; i++) q.caixa(.15, .5, .05, -.17 + i * .17, i * .05, -i * .01, i === 1 ? '#ffa3cf' : '#ff5fa8', { r: .02, k: BRILHO }); q.caixa(.56, .3, .12, 0, -.13, 0, '#8a4fd0', { r: .03, k: BRILHO }); q.caixa(.57, .07, .125, 0, -.05, 0, '#ffd400', { r: .02, k: BRILHO }); q.add(new THREE.PlaneGeometry(.17, .17), '#8a4fd0', { x: -.13, y: -.18, z: .063, cel: _figu(2) }); q.add(new THREE.PlaneGeometry(.17, .17), '#8a4fd0', { x: .12, y: -.18, z: .063, cel: _figu(0) }); }); o.esf([.2, .2, .2], .2, .24, .12, '#ff7dbb', { k: BRILHO, seg: 26, seg2: 18 }); o.esf([.05, .07, .02], .14, .33, .28, '#fff0f8', { k: BRILHO, rz: .5, rx: -.4 }); },
  /* mão leve: mão aberta e três moedas saltando */
  mao(o) {
    const P = '#e8a06a', S = '#d98a52', M = '#ffc61a'; o.em({ y: -.12, rx: -.1, rz: .06 }, q => {
      q.add(vaso([[-.36, .1, .06], [-.2, .115, .066], [-.1, .16, .07], [.06, .18, .068], [.12, .165, .055]], { n: 22, e: 2.6 }), P); for (const [x, L, a] of [[-.135, .19, .2], [-.045, .25, .05], [.05, .235, -.08], [.135, .17, -.24]]) q.osso([x, .1, 0], [x - Math.sin(a) * L, .1 + Math.cos(a) * L, .015], .043, P, { seg: 12 });
      q.osso([-.13, -.06, .02], [-.29, .07, .07], .047, P, { seg: 12 }); q.esf([.1, .1, .03], .02, -.02, .058, S, { seg: 14, seg2: 9 }); q.add(vaso([[-.44, .135, .1], [-.3, .13, .095]], { n: 22, e: 2.6, sub: 1 }), '#e4002b'); q.add(vaso([[-.32, .14, .105], [-.285, .14, .105]], { n: 22, e: 2.6, sub: 1 }), '#ffd400');
    });
    for (const [x, y, z, r, a, b] of [[-.22, .33, .12, .115, .5, .3], [.12, .43, .1, .125, -.3, -.25], [.37, .16, .14, .11, -.6, .2]]) o.em({ x, y, z, ry: a, rx: b }, q => { q.cil(r, r, .045, 0, 0, 0, M, { eixo: 'z', seg: 26, k: BRILHO }); q.toro(r * .92, r * .1, 0, 0, .02, '#ffe27a', { seg: 26, rad: 5, k: BRILHO }); q.perfil(Array.from({ length: 10 }, (_, i) => { const R = i % 2 ? r * .26 : r * .58; return [Math.sin(i * PI / 5) * R, Math.cos(i * PI / 5) * R]; }), .014, '#fff3b0', { z: .026, b: 0, k: BRILHO }); });
  },
  figa(o) {
    const A = '#b5652a', B = '#cd7f3d', E = '#7d3f16'; o.add(vaso([[-.46, .085, .075], [-.42, .1, .09], [-.2, .092, .082], [-.1, .12, .1]], { n: 22 }), A, { k: BRILHO }); o.toro(.098, .022, 0, -.38, 0, '#ffd400', { rx: PI / 2, k: METAL, s: [1, .9, 1] }); o.toro(.05, .016, 0, -.51, 0, '#ffd400', { k: METAL }); o.esf([.19, .19, .125], 0, .04, -.02, A, { k: BRILHO, seg: 20, seg2: 14 });
    [-.135, -.045, .05, .14].forEach((x, i) => { const L = [.0, .02, .012, -.02][i]; o.osso([x, .1, -.02], [x, .2 + L, .05], .05, B, { k: BRILHO, seg: 12 }); o.osso([x, .2 + L, .06], [x, .07, .135], .049, B, { k: BRILHO, seg: 12 }); o.osso([x, .07, .13], [x * .95, .0, .09], .046, A, { k: BRILHO, seg: 12 }); }); o.osso([-.15, -.06, .09], [-.02, .1, .17], .05, A, { k: BRILHO, seg: 12 }); o.osso([-.02, .1, .165], [.003, .2, .2], .043, B, { k: BRILHO, seg: 12 }); o.esf([.026, .032, .012], .006, .222, .238, '#f6d3a4', { k: BRILHO, rx: -.3 }); for (const [x, y] of [[-.06, -.1], [.05, -.12], [.0, -.2]]) o.tubo([[x - .05, y, .09], [x, y + .01, .1], [x + .04, y - .005, .092]], .005, E, { rad: 4 });
  },
  simpatia(o) {
    const f = new THREE.Shape(); f.moveTo(0, -.42); f.bezierCurveTo(-.62, -.02, -.5, .44, -.22, .42); f.bezierCurveTo(-.08, .41, 0, .3, 0, .24); f.bezierCurveTo(0, .3, .08, .41, .22, .42); f.bezierCurveTo(.5, .44, .62, -.02, 0, -.42); const g = new THREE.ExtrudeGeometry(f, { depth: .08, bevelEnabled: true, bevelSize: .06, bevelOffset: -.06, bevelThickness: .08, bevelSegments: 5, curveSegments: 14 }); o.add(g, '#ff3d6e', { z: -.04, k: BRILHO });
    par(s => { o.esf([.045, .065, .02], s * .14, .12, .125, '#3a0f1c', { k: BRILHO }); o.esf([.014, .018, .01], s * .14 - .012, .145, .144, '#fff'); o.esf([.055, .032, .01], s * .24, .0, .118, '#ff9ab4'); }); o.tubo([[-.12, .02, .125], [-.07, -.05, .13], [0, -.075, .132], [.07, -.05, .13], [.12, .02, .125]], .02, '#3a0f1c', { rad: 6 }); o.esf([.05, .09, .02], -.3, .24, .1, '#ffd3e0', { rz: -.55, k: BRILHO }); for (const [x, y, r] of [[.42, .36, .06], [-.44, .42, .045], [.46, -.2, .045]]) o.add(new THREE.OctahedronGeometry(1, 0), '#ffd400', { x, y, z: .05, s: [r, r * 1.5, r * .5], k: BRILHO });
  },
};
/* especiais: o mesmo desenho serve de ícone no botão e de peça 3D no atordoamento */
Object.assign(LOJA, {
  esp_gelo(o) { o.caixa(.62, .62, .62, 0, 0, 0, '#8fdcff', { r: .1, k: BRILHO }); o.caixa(.4, .1, .02, -.02, .2, .312, '#e6f9ff', { r: .01, k: BRILHO, rz: .12 }); for (let i = 0; i < 3; i++) o.caixa(.42, .06, .04, 0, -.04, .32, '#ffffff', { r: .02, rz: i * PI / 3, k: BRILHO }); for (const [x, y, z, r] of [[-.42, -.26, .2, .1], [.42, .3, .1, .08], [.38, -.34, .26, .07]]) o.caixa(r * 2, r * 2, r * 2, x, y, z, '#c4efff', { r: .03, k: BRILHO, rz: x * 3, rx: y * 3 }); },
  esp_raio(o) { raio(o, 0, 0, 0, [1, 1, 1], '#ffd400', { rz: .1 }); raio(o, .36, -.2, -.1, [.42, .5, .6], '#ffffff', { rz: -.3 }); raio(o, -.36, .22, -.1, [.42, .5, .6], '#ff9d00', { rz: .35 }); },
  esp_vento(o) { for (let i = 0; i < 6; i++) o.toro(.1 + i * .068, .036 + i * .004, S6(i) * .04, -.42 + i * .16, 0, i % 2 ? '#ffffff' : '#9a63f0', { rx: PI / 2, rz: i * .4, seg: 26, rad: 7, k: BRILHO, ry: .12 }); },
  esp_sono(o) { const p = []; for (let i = 0; i <= 16; i++) { const a = -1.9 + i / 16 * 3.8; p.push([-Math.cos(a) * .4, Math.sin(a) * .4]); } for (let i = 16; i >= 0; i--) { const a = -1.75 + i / 16 * 3.5; p.push([-Math.cos(a) * .3 + .17, Math.sin(a) * .33]); } o.perfil(p, .16, '#ffd84a', { b: .03, k: BRILHO, x: .02 }); const z = [[-.1, .12], [.1, .12], [.1, .06], [-.01, -.06], [.1, -.06], [.1, -.12], [-.1, -.12], [-.1, -.06], [.01, .06], [-.1, .06]]; for (const [x, y, s] of [[.12, -.06, 1], [.32, .2, .75], [.45, .4, .5]]) o.perfil(z.map(q => [q[0] * s * 1.3, q[1] * s * 1.3]), .07, '#5f7cff', { x, y, z: .08, b: .012, k: BRILHO }); },
  esp_chinelo(o) { o.em({ rx: .1 }, q => { const p = [[-.13, -.46], [.1, -.47], [.16, -.3], [.13, -.05], [.2, .2], [.17, .42], [.02, .5], [-.14, .44], [-.2, .22], [-.14, -.05], [-.18, -.3]]; q.em({ rx: -PI / 2 }, w => { w.perfil(p, .07, '#ff7a2f', { b: .02, canto: .07, curva: 6 }); w.perfil(p.map(v => [v[0] * .86, v[1] * .92]), .05, '#ffe9c4', { b: .012, canto: .06, curva: 6, z: .035 }); }); q.tubo([[-.17, .04, -.02], [-.11, .15, -.14], [0, .09, -.29]], .032, '#0a8f4d', { rad: 7, seg: 14, k: BRILHO }); q.tubo([[.16, .04, -.02], [.11, .15, -.14], [0, .09, -.29]], .032, '#0a8f4d', { rad: 7, seg: 14, k: BRILHO }); q.esf(.045, 0, .07, -.3, '#ffd400', { k: BRILHO }); }); },
  esp_som(o) { o.caixa(.62, .8, .4, 0, 0, 0, '#2b2438', { r: .07 }); o.caixa(.66, .08, .42, 0, .39, 0, '#ffc400', { r: .03, k: BRILHO }); for (const [y, r] of [[-.13, .23], [.23, .11]]) { o.cil(r, r, .06, 0, y, .2, '#ff3d6e', { eixo: 'z', seg: 26, k: BRILHO }); o.cil(r * .78, r * .78, .07, 0, y, .205, '#17121f', { eixo: 'z', seg: 24 }); o.esf([r * .36, r * .36, .05], 0, y, .24, '#ffd400', { k: BRILHO }); } },
  esp_conta(o) { o.caixa(.58, .84, .14, 0, 0, 0, '#0d8c9c', { r: .06, k: BRILHO }); o.caixa(.46, .2, .03, 0, .26, .07, '#d6ffe9', { r: .02, k: BRILHO }); for (const [x, h] of [[-.12, .12], [0, .12], [.13, .12]]) o.caixa(.05, h, .02, x, .26, .09, '#0b4d56', { r: .01 }); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) o.caixa(.12, .11, .06, (x - 1) * .16, .05 - y * .155, .08, x === 2 ? '#ffd400' : y === 2 && !x ? '#e4002b' : '#ffffff', { r: .025, k: BRILHO }); },
  esp_bola(o) { o.esf(.42, 0, 0, 0, '#ffffff', { seg: 26, seg2: 18, k: BRILHO }); const f = (1 + Math.sqrt(5)) / 2; for (const a of [-1, 1]) for (const b of [-f, f]) for (const v of [[0, a, b], [a, b, 0], [b, 0, a]]) { const d = V(...v).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d)); o.disco(.145, d.x * .407, d.y * .407, d.z * .407, '#23222c', { seg: 5, rx: e.x, ry: e.y, rz: e.z }); } },
});
const S6 = i => Math.sin(i * 1.9), ESPS = ['gelo', 'raio', 'vento', 'sono', 'chinelo', 'som', 'conta', 'bola'].map(x => 'esp_' + x);
const GIRO = { pes: [.42, -.62, 0], roupa: [.04, -.3, 0], colete: [.12, -.4, 0], cabeca: [.12, -.42, .04], caixa: [.34, -.42, 0], grito: [.08, -.7, .12], grito3: [.08, -.35, 0], pix: [0, -.22, .05], pique: [0, 0, 0], banana: [.34, .2, 0], buzina: [0, -.35, .06], chiclete: [.05, -.3, 0], mao: [0, -.18, 0], figa: [.02, -.3, -.12], simpatia: [.02, -.2, -.05], esp_gelo: [.45, -.6, 0], esp_raio: [0, -.2, 0], esp_vento: [.3, 0, .1], esp_sono: [0, -.2, 0], esp_chinelo: [1.1, 0, .35], esp_som: [.15, -.5, 0], esp_conta: [0, -.35, .08], esp_bola: [.3, .4, 0] };
const SOLTOS = ['pique', 'banana', 'buzina', 'chiclete', 'figa', 'simpatia', 'mao', ...ESPS];
/* ícone da loja: 'pes2', 'roupa3', 'pique'...; quem = de qual personagem é a peça (padrão: dinho) */
function _icoLoja(nome, quem, reto) {
  const m = /^(pes|roupa|colete|cabeca|caixa|grito|pix)(\d)$/.exec(nome), t = m ? m[1] : nome, n = m ? +m[2] : 0; if (!m && !SOLTOS.includes(nome)) return null; if (!ELENCO[quem] || !ELENCO[quem].jogo) quem = 'dinho';
  const d = traje(quem, m ? { [t]: n } : {}), l = new Obra(FOSCO, 1), g1 = obra(o => LOJA[t](o, n, d, l), 1), g = new THREE.Group(), e = new THREE.Group(), r = GIRO[nome] || GIRO[t]; e.add(malha(g1, mestre('gente'))); if (l.n) e.add(malha(l.fecha(), mestre('letras')));
  if (!reto || !nome.startsWith('esp_')) e.rotation.set(...r); g.add(e); g.updateMatrixWorld(true); const b = new THREE.Box3(); e.children.forEach(x => b.union(new THREE.Box3().setFromObject(x))); const c = b.getCenter(V()), s = .5 / b.getSize(V()).length() * 1.62; g.scale.setScalar(s); g.position.copy(c).multiplyScalar(-s); const q = new THREE.Group(); q.add(g); q.userData.solta = () => e.children.forEach(x => x.geometry.dispose()); return q;
}
function icone(nome, px = 128, quem = 'dinho') {
  const loja = !DESENHO[nome], k = nome + px + (loja && !SOLTOS.includes(nome) ? quem : ''); if (_foto[k]) return _foto[k];
  if (nome.startsWith('selo_') && ELENCO[nome.slice(5)] && ELENCO[nome.slice(5)].jogo) return _foto[k] = selo(nome.slice(5), px);
  if (loja) { const g = _icoLoja(nome, quem); if (g) { _foto[k] = adesivo(clica(g, Math.max(256, px * 2), V(.35, .8, 2.4), V(0, 0, 0), .6, 24), px); g.userData.solta(); return _foto[k]; } }
  const lista = ITENS.includes(nome) ? ITENS : [nome];                                     // já aproveita e faz todos
  for (const n of lista) if (!_foto[n + px]) { const g = new THREE.Group(), i = item(n), p = POSE[n] || [0, 0, 0]; i.rotation.set(...p); g.add(i); _foto[n + px] = adesivo(clica(g, Math.max(256, px * 2), V(.55, .75, 2.3), V(0, 0, 0), .5, 24), px); } return _foto[k];
}
/* um ator por personagem, reaproveitado em todas as fotos: trocar de roupa custa pouco */
const _ator = {}; function ator(quem, visual) { const a = _ator[quem] || (_ator[quem] = pessoa(quem, { visual, det: 1, busto: 1 })); a.userData.veste(visual); return a; }
/* na foto o rabo de cavalo vem para o lado, para aparecer de frente */
function ladeia(J, v) { if (!J.rabo) return; if (v.cabeca < 2) return J.rabo.rotation.set(.3, 0, 1.0); J.rabo.position.set(.74 * ALT.cab, .3 - .12 * ALT.cab, -.62 * ALT.cab); J.rabo.rotation.set(-.25, 0, .5); }
const _fila = []; function guardaFoto(k, f) { _foto[k] = f; _fila.push(k); if (_fila.length > 90) delete _foto[_fila.shift()]; return f; }
/* busto cru do elenco, sem contorno (serve ao retrato e ao selo) */
function fotoBusto(quem, humor, v, S) {
  const joga = !!(ELENCO[quem] || {}).jogo, g = joga ? ator(quem, v) : pessoa(quem, 0, 1), J = g.userData.juntas, u = g.userData; u.anima(1.0, 1, { acao: 'parado' }); u.rosto(humor); if (u.caixa) u.caixa.visible = false; if (u.mega) u.mega.visible = false;
  J.bE.rotation.set(0, 0, .2); J.bD.rotation.set(0, 0, -.2); J.cE.rotation.x = J.cD.rotation.x = -.2; J.cab.rotation.set(-.03, quem === 'dinho' ? -.08 : .1, humor === 'feliz' ? -.08 : .06); ladeia(J, v); g.rotation.y = quem === 'dinho' ? -.3 : .24; g.position.y = v && v.pes === 3 ? -.1 : 0; const a = u.altura / 2.05, h = v ? v.cabeca : 0; g.scale.setScalar(1); const c = clica(g, S, V(.1, 1.95, 6.2), V(.0, h === 3 ? 1.72 : 1.62, 0), 1.3, h === 3 ? 14.6 : h === 2 ? 12.4 : 11.7); g.scale.setScalar(a); if (u.caixa) u.caixa.visible = true; return c;
}
/* selo de vitória: medalhão dourado com o rosto, os raios na cor de cada um, fita e nome */
function selo(quem, px) {
  const E = ELENCO[quem], F = E.toldo || E.cor, C2 = viva(E), S = Math.max(256, px * 2), k = S / 256, foto = fotoBusto(quem, 'feliz', visualDe(PADRAO(quem)), Math.min(512, S)), [bx, by, bw, bh] = limites(foto), cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); c.scale(k, k); c.lineJoin = c.lineCap = 'round'; c.imageSmoothingQuality = 'high';
  for (const s of [-1, 1]) { c.save(); c.translate(128 + s * 46, 176); c.rotate(-s * .32); c.fillStyle = s > 0 ? escurece(F, .72) : F; c.beginPath(); c.moveTo(-23, 0); c.lineTo(23, 0); c.lineTo(23, 72); c.lineTo(0, 56); c.lineTo(-23, 72); c.fill(); c.fillStyle = C2; c.fillRect(-5, 0, 10, 60); c.restore(); }
  const gr = c.createLinearGradient(40, 10, 210, 220); gr.addColorStop(0, '#fff3a0'); gr.addColorStop(.45, '#ffc61a'); gr.addColorStop(1, '#d98a00'); c.fillStyle = gr; c.beginPath(); for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU, r = 101 + 6.5 * Math.cos(a * 20); c.lineTo(128 + Math.cos(a) * r, 116 + Math.sin(a) * r); } c.fill(); bola(c, 128, 116, 91, '#a85f00'); bola(c, 128, 116, 88, F);
  c.save(); c.beginPath(); c.arc(128, 116, 79, 0, TAU); c.clip(); bola(c, 128, 116, 80, clareia(F, .45)); c.fillStyle = clareia(F, .8); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(128, 124); c.arc(128, 124, 120, a, a + TAU / 24); c.fill(); } c.restore();
  c.save(); c.beginPath(); c.moveTo(20, -10); c.lineTo(236, -10); c.lineTo(236, 116); c.lineTo(207, 116); c.arc(128, 116, 79, 0, PI); c.lineTo(20, 116); c.closePath(); c.clip(); const h = 172, w = bw * h / bh, l = Math.min(1, 196 / w); c.drawImage(foto, bx, by, bw, bh, 128 - w * l / 2, 196 - h * l, w * l, h * l); c.restore();
  c.fillStyle = '#8f0019'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128 + s * 84, 184); c.lineTo(128 + s * 118, 180); c.lineTo(128 + s * 106, 197); c.lineTo(128 + s * 118, 214); c.lineTo(128 + s * 84, 214); c.fill(); } ret(c, 34, 172, 188, 40, 5, '#e4002b'); c.fillStyle = '#ffd400'; c.fillRect(34, 176, 188, 3); c.fillRect(34, 205, 188, 3); letra(c, E.nome, 128, 194, 35, { cor: '#fffaf0', sombra: '#7d0018', ds: 2.5, larg: 160 });
  return adesivo(cv, px, { borda: .028, folga: .03 });
}
function retrato(quem, humor = 'normal', px = 160, visual) {
  const joga = !!(ELENCO[quem] || {}).jogo, v = joga ? visualDe(visual || PADRAO(quem)) : null; if (v) { v.pes = v.pix = 0; if (v.grito < 3) v.grito = 0; }
  const k = quem + humor + px + (v ? Object.values(v).join('') : ''); if (_foto[k]) return _foto[k]; const S = Math.max(320, Math.min(px * 2, 640)); let c;
  if (quem === 'sema') { const g = sema(); g.userData.luz(humor === 'feliz' ? 'verde' : humor === 'susto' ? 'amarelo' : 'vermelho'); g.userData.cara({ cansado: 'sono' }[humor] || humor); g.userData.anima(2.2); g.userData.cabeca.rotation.set(-.04, .22, .05); g.userData.cabeca.position.set(0, 0, 0); g.children[0].visible = g.userData.halo.visible = false; g.userData.bracos.forEach(b => b.visible = false); c = clica(g, S, V(.0, 1.35, 7.4), V(0, .78, 0), 2, 18); return _foto[k] = adesivo(c, px, { base: 1 }); }
  c = fotoBusto(quem, humor, v, S); return joga ? guardaFoto(k, adesivo(c, px, { base: 1 })) : (_foto[k] = adesivo(c, px, { base: 1 }));
}
/* corpo inteiro para as telas de escolha e de loja: px é a altura, a largura é 0,74 dela e a pessoa enche o quadro */
function corpoInteiro(quem, visual, px = 320, humor = 'feliz') {
  if (!ELENCO[quem] || !ELENCO[quem].jogo) quem = 'dinho'; const v = visualDe(visual || PADRAO(quem)), k = 'corpo' + quem + humor + px + Object.values(v).join(''); if (_foto[k]) return _foto[k];
  const g = ator(quem, v), u = g.userData, J = u.juntas, c = u.caixa, gd = ELENCO[quem].gordo || 0, w = [.46, .48, .52, .5][v.caixa]; g.position.set(0, 0, 0); g.rotation.y = -.3; u.anima(1.0, 1, { acao: 'parado' }); u.rosto(humor);
  J.cab.rotation.set(-.05, .12, -.07); ladeia(J, v); J.tronco.rotation.z = -.02; J.bE.rotation.set(-.1, 0, 1.0); J.cE.rotation.x = -.55; J.bD.rotation.set(-.5, 0, -.62); J.cD.rotation.x = -1.75; J.pE.rotation.set(-.06, 0, .1); J.pD.rotation.set(.05, 0, -.07); c.position.set(w + gd * .06, -.06, .02); c.rotation.set(0, PI / 2 - .12, 0);
  /* enquadra a altura real do visual: chapéu guarda-sol e patins ganham mais céu */
  const a = u.altura / 2.05, topo = ([2.02, 2.06, 2.1, 2.28][v.cabeca] + (v.pes === 3 ? .1 : 0) + (quem === 'zeca' && v.cabeca < 2 ? .1 : 0)) * a, S = Math.min(1100, Math.round(px * 1.18)), m = topo / 2, t = clica(g, S, V(.3, m + .85, 8), V(.08, m, 0), 1.5, 2 * Math.atan((topo * .5 + .22) / 8.05) * 180 / PI, 512);
  c.rotation.set(0, 0, 0); return guardaFoto(k, adesivo(t, px, { prop: .74, borda: .012, folga: .018 }));
}
/* ficha pública do elenco: nome, cor-assinatura e segunda cor */
const FICHAS = Object.fromEntries(JOGAVEIS.map(q => [q, { nome: ELENCO[q].nome, cor: ELENCO[q].toldo || ELENCO[q].cor, cor2: ELENCO[q].cor2 }]));
/* a habilidade em 3D, para girar em volta de quem está usando */
const habilidade = n => SOLTOS.includes(n) ? _icoLoja(n, 'dinho', 1) : null;
return { habilidade, TIPOS, ITENS, NOVOS, JOGAVEIS, FICHAS, PECAS_VISUAL, carro, pessoa, pedestre, ciclista, sema, item, produto, icone, retrato, corpo: corpoInteiro, cachorro, pombo, isopor, carrinho, caixote, casca, poca, noite, _: { mestre, LETRAS, GENTE, PALCO, Obra, TURMA, busto, obra, moldeCarro, malha, vaso, dobra, cabecaCao, remendo, escurece, florzinha3, letra, florzinha, bola, ret, risca, voluta } };
})();
