'use strict';
/* Sala de dois jogadores pela Steam. Aqui ficam só as regras da sala; quem fala com a Steam é steam.js, que entrega "api".
   Assim testes/online.js roda estas mesmas regras com uma Steam de mentira, com atraso, perda e queda.
   Quem cria a sala é o anfitrião. A sala (lobby) serve para se achar; a partida corre por uma ligação P2P da Steam.

   api: eu() nome(id) criar(tipo) entrar(id) deixar(id) dado(id,k) poeDado(id,k,v) dono(id) membros(id) aberta(id,sim) escutar() calar(l)
        ligar(id) aceitar(c) fechar(c,motivo,texto) enviar(c,texto,garantido) receber(c) ping(c) convidar(sala,amigo)
   avisa(x): { t: 'estado', ... } mudou alguma coisa · { t: 'msg', x } chegou da outra pessoa · { t: 'fora', por } acabou */
const MOTIVO = { saiu: 1000, versao: 1001, cheia: 1002, invalido: 1003, tempo: 1004 }, DE_MOTIVO = Object.fromEntries(Object.entries(MOTIVO).map(([k, v]) => [v, k]));
const LIMITE = { criar: 15000, entrar: 15000, ligar: 25000, ola: 8000, membro: 6000 }, MAIOR = 16384, POR_SEGUNDO = 600;
const prazo = (p, ms) => new Promise(ok => { const t = setTimeout(() => ok(null), ms); Promise.resolve(p).then(x => { clearTimeout(t); ok(x); }, () => { clearTimeout(t); ok(null); }); });

class Sala {
  constructor(api, avisa, op) { this.api = api; this.avisa = avisa; this.proto = String(op.proto); this.versao = String(op.versao); this.agora = op.agora || Date.now; this.lim = { ...LIMITE, ...op.limites }; this.vez = 0; this.zera(); }
  zera() { this.estado = 'fora'; this.papel = null; this.id = null; this.modo = 'duelo'; this.sessao = ''; this.c = null; this.outro = null; this.ate = 0; this.batendo = []; this.conta = 0; this.contaT = 0; this.proxVe = 0; this.jogando = false; }
  retrato() { return { t: 'estado', estado: this.estado, papel: this.papel, sala: this.id, modo: this.modo, eu: { id: this.api.eu(), nome: this.api.nome(this.api.eu()) }, outro: this.outro && { id: this.outro, nome: this.api.nome(this.outro) }, jogando: this.jogando }; }
  muda(e) { this.estado = e; this.avisa(this.retrato()); }

  async criar(modo, tipo) {
    this.sair(); const vez = ++this.vez; this.modo = modo === 'dupla' ? 'dupla' : 'duelo'; this.papel = 'anfitriao'; this.muda('criando');
    const pedido = this.api.criar(tipo === 'todos' ? 'todos' : 'amigos'), id = await prazo(pedido, this.lim.criar);
    if (vez !== this.vez) { this.solta(pedido, id); return; } if (!id) { this.solta(pedido, id); return this.acaba('steam'); }
    this.id = id; this.sessao = Math.random().toString(36).slice(2, 12); this.escuta = this.api.escutar(); if (this.escuta === null) return this.acaba('steam');
    for (const [k, v] of Object.entries({ jogo: 'olha-a-agua', modo: this.modo, proto: this.proto, versao: this.versao, sessao: this.sessao, nome: this.api.nome(this.api.eu()), estado: 'esperando' })) this.api.poeDado(id, k, v);
    this.muda('esperando');
  }
  async entrar(id) {
    if (!/^\d{5,20}$/.test(String(id))) return this.avisa({ t: 'fora', por: 'sumiu' }); if (this.id === String(id)) return; this.sair(); const vez = ++this.vez; this.papel = 'visita'; this.muda('entrando');
    const pedido = this.api.entrar(String(id)), r = await prazo(pedido, this.lim.entrar); if (vez !== this.vez) { this.solta(pedido, r); return; }
    if (!r || !r.ok) { if (!r) this.solta(pedido, r); return this.acaba(!r ? 'tempo' : r.por || 'sumiu'); }
    this.id = String(id); const d = k => this.api.dado(this.id, k); if (d('jogo') !== 'olha-a-agua') return this.acaba('sumiu'); if (d('proto') !== this.proto || d('versao') !== this.versao) return this.acaba('versao'); if (d('estado') !== 'esperando') return this.acaba('comecou');
    this.modo = d('modo') === 'dupla' ? 'dupla' : 'duelo'; this.sessao = d('sessao'); const dono = this.api.dono(this.id); if (!dono || dono === '0' || dono === this.api.eu()) return this.acaba('sumiu');
    this.outro = dono; this.c = this.api.ligar(dono); if (!this.c) return this.acaba('ligar'); this.ate = this.agora() + this.lim.ligar; this.muda('ligando');
  }
  /* o pedido demorou e a pessoa já desistiu: se a sala abrir depois, sai dela */
  solta(pedido, r) { const larga = x => { const id = x && (x.id || (typeof x === 'string' ? x : null)); if (id && id !== this.id) this.api.deixar(id); }; r ? larga(r) : Promise.resolve(pedido).then(larga, () => {}); }

  /* a Steam avisou que uma ligação mudou: 'indo', 'ligada' ou 'fim' */
  ligacao({ c, de, estado, entrou, motivo }) {
    if (estado === 'indo' && entrou) { if (this.papel === 'anfitriao' && this.id && c !== this.c && !this.batendo.some(b => b.c === c)) this.batendo.push({ c, de, ate: this.agora() + this.lim.membro }); this.porta(); return; }
    if (c !== this.c) { if (estado === 'fim') { this.batendo = this.batendo.filter(b => b.c !== c); this.api.fechar(c, 0, ''); } return; }
    if (estado === 'ligada' && this.estado === 'ligando') { this.ate = this.agora() + this.lim.ola; this.muda('conferindo'); if (this.papel === 'visita') this.controle({ ola: { proto: this.proto, versao: this.versao, sessao: this.sessao } }); }
    else if (estado === 'fim') this.caiu(DE_MOTIVO[motivo] || (this.estado === 'ligando' ? 'ligar' : 'queda'));
  }
  /* só entra quem está na sala, um de cada vez. O nome de quem liga vem conferido pela Steam */
  porta() {
    for (const b of [...this.batendo]) { const tira = () => { this.batendo = this.batendo.filter(x => x !== b); };
      if (this.c || this.jogando) { tira(); this.api.fechar(b.c, MOTIVO.cheia, 'cheia'); continue; }
      if (this.api.membros(this.id).includes(b.de) && b.de !== this.api.eu()) { tira(); if (this.api.aceitar(b.c)) { this.c = b.c; this.outro = b.de; this.ate = this.agora() + this.lim.ligar; this.muda('ligando'); } else this.api.fechar(b.c, MOTIVO.invalido, ''); }
      else if (this.agora() > b.ate) { tira(); this.api.fechar(b.c, MOTIVO.invalido, 'fora da sala'); } }
  }
  controle(x) { return this.api.enviar(this.c, 'c' + JSON.stringify(x), true); }
  chegou(de, txt) {
    if (de && de !== this.outro) return; const t = this.agora(); if (t - this.contaT > 1000) { this.contaT = t; this.conta = 0; } if (++this.conta > POR_SEGUNDO || typeof txt !== 'string' || txt.length > MAIOR) return this.caiu('invalido', MOTIVO.invalido);
    let x; try { x = JSON.parse(txt.slice(1)); } catch (e) { return; } if (!x || typeof x !== 'object' || Array.isArray(x)) return;
    if (txt[0] === 'g') { if (this.estado === 'ligada') this.avisa({ t: 'msg', x }); return; } if (txt[0] !== 'c' || this.estado !== 'conferindo' || !x.ola) return;
    const o = x.ola; if (this.papel === 'anfitriao') { if (o.proto !== this.proto || o.versao !== this.versao) return this.caiu('versao', MOTIVO.versao); if (o.sessao !== this.sessao) return this.caiu('invalido', MOTIVO.invalido); this.controle({ ola: { proto: this.proto, versao: this.versao, sessao: this.sessao } }); this.api.aberta(this.id, false); }
    else if (o.proto !== this.proto || o.versao !== this.versao || o.sessao !== this.sessao) return this.caiu('versao', MOTIVO.versao);
    this.ate = 0; this.muda('ligada');
  }
  /* chamado o tempo todo por steam.js */
  passo() {
    if (!this.id) return; const t = this.agora(); this.porta();
    for (let k = 0; this.c && k < 8; k++) { const L = this.api.receber(this.c); for (const m of L) { if (!this.c) break; this.chegou(m.de, m.txt); } if (L.length < 32) break; }
    if (this.ate && t > this.ate) return this.caiu('tempo', MOTIVO.tempo);
    if (t > this.proxVe) { this.proxVe = t + 1000; if (this.papel === 'visita' && !this.jogando && this.id && this.api.dono(this.id) !== this.outro) return this.caiu('anfitriao', MOTIVO.saiu); }
  }
  /* antes de a partida começar, o anfitrião só volta a esperar; com a partida andando, acaba para os dois */
  caiu(por, motivo = 0) {
    const c = this.c; this.c = null; this.ate = 0; if (c) this.api.fechar(c, motivo, por); if (this.papel === 'anfitriao' && this.id && !this.jogando) { this.outro = null; this.api.aberta(this.id, true); this.muda('esperando'); this.avisa({ t: 'aviso', por }); return; }
    this.acaba(this.papel === 'visita' && por === 'saiu' ? 'anfitriao' : por);
  }
  acaba(por) { this.vez++; const id = this.id; this.fecha(); if (id) this.api.deixar(id); this.zera(); this.avisa({ t: 'fora', por }); }
  fecha() { if (this.c) this.api.fechar(this.c, MOTIVO.saiu, 'saiu'); for (const b of this.batendo) this.api.fechar(b.c, MOTIVO.saiu, 'saiu'); if (this.escuta) this.api.calar(this.escuta); this.escuta = null; }

  comecou() { if (this.estado !== 'ligada') return false; this.jogando = true; if (this.papel === 'anfitriao') { this.api.poeDado(this.id, 'estado', 'jogando'); this.api.aberta(this.id, false); } return true; }
  manda(texto, garantido) { return this.estado === 'ligada' && typeof texto === 'string' && texto.length < MAIOR && this.api.enviar(this.c, 'g' + texto, !!garantido); }
  convidar(amigo) { return !!this.id && this.papel === 'anfitriao' && !this.outro && /^\d{5,20}$/.test(String(amigo)) && this.api.convidar(this.id, String(amigo)); }
  sair() { this.vez++; const id = this.id; this.fecha(); if (id) this.api.deixar(id); this.zera(); }
}
module.exports = { Sala, MOTIVO, LIMITE };
