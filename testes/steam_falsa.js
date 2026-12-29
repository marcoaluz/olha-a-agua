'use strict';
/* Uma Steam de mentira para testar o online num computador só: salas, convites e ligação com atraso, perda e mensagem fora de ordem.
   Imita o que a Steam promete: garantida chega sempre e em ordem; rápida pode sumir, repetir ou trocar de lugar. NÃO prova que o online real funciona. */
class SteamFalsa {
  constructor(op = {}) { this.op = { atraso: 40, varia: 30, perda: .05, ...op }; this.salas = new Map(); this.gente = new Map(); this.n = 109775240000000000n; this.h = 1; this.foi = { rapidas: 0, perdidas: 0, garantidas: 0, bytes: 0, maior: 0 }; }
  api(id, nome) {
    const M = this, eu = { id, nome, sala: null, cs: new Map(), escuta: 0, fora: false, convite: null }; M.gente.set(id, eu); const pausa = ms => new Promise(r => setTimeout(r, ms)), at = () => M.op.atraso + Math.random() * M.op.varia;
    const conta = (c, x) => setTimeout(() => { if (!eu.fora || x.estado === 'fim') eu.sala && eu.sala.ligacao({ c, ...x }); }, 0);
    eu.api = {
      eu: () => id, nome: q => M.gente.get(q)?.nome || '',
      criar: async tipo => { await pausa(at()); if (eu.fora || M.op.semSala) return null; const s = String(++M.n); M.salas.set(s, { id: s, tipo, dono: id, m: [id], d: {}, aberta: true }); return s; },
      entrar: async s => { await pausa(at()); if (M.op.mudo) return new Promise(() => {}); const q = M.salas.get(s); if (!q) return { ok: false, por: 'sumiu' }; if (q.m.length >= 2 || !q.aberta) return { ok: false, por: 'cheia' }; q.m.push(id); return { ok: true, id: s }; },
      deixar: s => { const q = M.salas.get(s); if (!q) return; q.m = q.m.filter(x => x !== id); if (!q.m.length) M.salas.delete(s); else if (q.dono === id) q.dono = q.m[0]; }, dado: (s, k) => M.salas.get(s)?.d[k] || '', poeDado: (s, k, v) => { const q = M.salas.get(s); if (q && q.dono === id) q.d[k] = v; }, dono: s => M.salas.get(s)?.dono || '0', membros: s => [...(M.salas.get(s)?.m || [])], aberta: (s, v) => { const q = M.salas.get(s); if (q) q.aberta = v; },
      convidar: (s, q) => { const o = M.gente.get(q); if (!o) return false; setTimeout(() => o.convite && o.convite(s), at()); return true; }, escutar: () => (eu.escuta = M.h++), calar: () => { eu.escuta = 0; },
      ligar: q => { const a = M.h++, b = M.h++, L = { a: { c: a, de: eu, q: [], pr: 0 }, b: { c: b, q: [], pr: 0 }, viva: true }; const o = M.gente.get(q); eu.cs.set(a, { L, eu: L.a, ele: L.b }); setTimeout(() => { if (!o || !o.escuta || o.fora || M.op.surdo) return; L.b.de = o; o.cs.set(b, { L, eu: L.b, ele: L.a }); o.sala.ligacao({ c: b, de: id, estado: 'indo', entrou: true }); }, at()); return a; },
      aceitar: c => { const x = eu.cs.get(c); if (!x || !x.L.viva) return false; conta(c, { de: x.ele.de.id, estado: 'ligada', entrou: true }); setTimeout(() => x.L.viva && x.ele.de.sala.ligacao({ c: x.ele.c, de: id, estado: 'ligada' }), at()); return true; },
      fechar: (c, motivo) => { const x = eu.cs.get(c); if (!x) return; eu.cs.delete(c); const L = x.L; if (!L.viva) return; L.viva = false; const o = x.ele.de; if (o && !eu.fora) setTimeout(() => { if (!o.fora) { o.sala.passo(); o.sala.ligacao({ c: x.ele.c, de: id, estado: 'fim', motivo }); } }, Math.max(at(), x.ele.pr - Date.now() + 5)); },
      enviar: (c, txt, g) => { const x = eu.cs.get(c); if (!x || !x.L.viva) return false; const F = M.foi, bota = t => { x.ele.q.push([t, txt]); }; F.bytes += txt.length; F.maior = Math.max(F.maior, txt.length); if (eu.fora || x.ele.de?.fora) return true;
        if (g) { F.garantidas++; const t = Math.max(x.ele.pr, Date.now() + at() + (Math.random() < M.op.perda ? 200 : 0)); x.ele.pr = t; bota(t); } else { F.rapidas++; if (Math.random() < M.op.perda) { F.perdidas++; return true; } bota(Date.now() + at()); if (Math.random() < .01) bota(Date.now() + at() + 60); } return true; },
      receber: c => { const x = eu.cs.get(c); if (!x) return []; const t = Date.now(), L = x.eu.q.filter(m => m[0] <= t).sort((a, b) => a[0] - b[0]); x.eu.q = x.eu.q.filter(m => m[0] > t); return L.map(m => ({ de: x.ele.de ? x.ele.de.id : '', txt: m[1] })); }, ping: () => ({ ping: M.op.atraso * 2 }),
    };
    /* internet caiu: ninguém avisa; depois de um tempo, cada lado percebe sozinho */
    eu.cai = (ms = 300) => { eu.fora = true; for (const [c, x] of eu.cs) { x.L.viva = false; setTimeout(() => { eu.sala.ligacao({ c, estado: 'fim', motivo: 4001 }); const o = x.ele.de; if (o) o.sala.ligacao({ c: x.ele.c, estado: 'fim', motivo: 4001 }); }, ms); } };
    return eu;
  }
}
if (typeof module !== 'undefined') module.exports = { SteamFalsa };
