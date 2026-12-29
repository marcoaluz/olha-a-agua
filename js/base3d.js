'use strict';
/* OLHA A ÁGUA! · base3d.js
   Montador de maquete: junta várias peças coloridas numa malha só (uma chamada de desenho). */
const MAT = {
  tinta: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .02 }),
  brilho: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .12 }),
  fosco: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }),
};
class Malha {
  constructor() { this.g = []; }
  /* geometria qualquer com cor; op = {x,y,z,rx,ry,rz,s:[sx,sy,sz]} */
  add(geo, cor, op = {}) {
    let q = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(op.x || 0, op.y || 0, op.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(op.rx || 0, op.ry || 0, op.rz || 0)), new THREE.Vector3(...(op.s || [1, 1, 1])));
    q.applyMatrix4(m);
    const c = new THREE.Color(cor), n = q.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    q.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.g.push(q); return this;
  }
  /* caixa com canto arredondado, centrada em x,y,z */
  caixa(w, h, d, x, y, z, cor, op = {}) { const r = Math.min(op.r ?? .06, w / 2.01, h / 2.01, d / 2.01); return this.add(r > 0 ? new THREE.RoundedBoxGeometry(w, h, d, op.seg ?? 2, r) : new THREE.BoxGeometry(w, h, d), cor, { ...op, x, y, z }); }
  /* cilindro: r1 em cima, r2 embaixo; eixo 'y' (padrão), 'x' ou 'z' */
  cil(r1, r2, h, x, y, z, cor, op = {}) { const e = op.eixo; return this.add(new THREE.CylinderGeometry(r1, r2, h, op.seg ?? 14), cor, { ...op, x, y, z, rz: (op.rz || 0) + (e === 'x' ? Math.PI / 2 : 0), rx: (op.rx || 0) + (e === 'z' ? Math.PI / 2 : 0) }); }
  esfera(r, x, y, z, cor, op = {}) { return this.add(new THREE.SphereGeometry(r, op.seg ?? 14, op.seg2 ?? 10), cor, { ...op, x, y, z }); }
  /* contorno 2D [[x,y],...] com espessura d, centrado em z */
  perfil(pts, d, cor, op = {}) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), b = op.b ?? .05; const e = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 }); e.translate(0, 0, -(d - 2 * b) / 2); return this.add(e, cor, op); }
  vazia() { return !this.g.length; }
  pronto(mat = MAT.tinta, sombra = true) { const m = new THREE.Mesh(THREE.mergeGeometries(this.g), mat); m.castShadow = sombra; m.receiveShadow = true; this.g = []; return m; }
}
/* textura pintada em canvas: fn(ctx, w, h) */
function pintar(w, h, fn, op = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (op.repete) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...op.repete); } return t;
}
function sorteador(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* bandeira do Brasil pintada num canvas, com faixa, lema e estrelas; usada nos ônibus, no muro do estádio e nos mastros */
function pintaBrasil(c, x, y, w, h) {
  const u = h / 14, X = w / 2, Y = h / 2, R = 3.5 * u; c.save(); c.translate(x, y); c.fillStyle = '#0b9a47'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd91a'; c.beginPath(); c.moveTo(X, 1.3 * u); c.lineTo(w - 1.3 * u, Y); c.lineTo(X, h - 1.3 * u); c.lineTo(1.3 * u, Y); c.closePath(); c.fill();
  c.beginPath(); c.arc(X, Y, R, 0, Math.PI * 2); c.fillStyle = '#143f9f'; c.fill(); c.clip(); c.strokeStyle = '#fff'; c.lineWidth = .8 * u; c.beginPath(); c.arc(X - 2 * u, h, 8.1 * u, Math.PI, Math.PI * 2); c.stroke();
  c.fillStyle = '#fff'; for (const [a, b, r] of [[1.6, -1.7, .16], [-2.4, .2, .15], [-1.5, 1.1, .2], [-2.1, 1.8, .13], [-.6, .7, .13], [.2, 1.3, .2], [.1, 2.3, .16], [-.7, 2.1, .12], [1.1, .9, .14], [1.3, 1.9, .18], [2.2, 1.2, .15], [.8, 2.8, .12], [-1.1, 2.9, .13], [2, 2.2, .11]]) { c.beginPath(); c.arc(X + a * u, Y + b * u, r * u, 0, 7); c.fill(); }
  if (h > 90) { const t = 'ORDEM E PROGRESSO'; c.fillStyle = '#0b8a3e'; c.font = `800 ${.62 * u}px "Barlow Condensed",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < t.length; i++) { c.save(); c.translate(X - 2 * u, h); c.rotate((15 + (i - 8) * 2.75) * Math.PI / 180); c.fillText(t[i], 0, -8.08 * u); c.restore(); } }
  c.restore();
}
