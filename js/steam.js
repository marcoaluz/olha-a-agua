'use strict';
/* OLHA A ÁGUA! · steam.js — o online do programa de Windows: criar sala, convidar, achar sala e começar.
   A sala em si vive em pc/sala.js; aqui ficam as telas e a SalaSteam, que fala com js/rede.js do mesmo jeito que a SalaLocal. */

/* o retrato da rua e o direcional vão no modo rápido: se um se perder, o seguinte corrige. Todo o resto vai garantido e em ordem */
class SalaSteam {
  constructor(eu, outro) { this.eu = eu; this.outro = outro; this.pr = {}; this.dele = {}; this.fn = []; this.n = 0; this.ult = 0; this.vez = 0; this.vezDele = 0; this.vi = Date.now(); this.viva = true; this.k = 0; this.bat = setInterval(() => this.bate(), 33); }
  peers() { const l = [{ peer: this.eu, presence: this.pr, sameTab: true, kind: 'viewer' }]; if (this.viva) l.push({ peer: this.outro, presence: this.dele, sameTab: false, kind: 'viewer' }); return l; }
  avisa() { const p = this.peers(); for (const f of this.fn) f({ peers: p }); }
  onPeers(f) { this.fn.push(f); setTimeout(() => f({ peers: this.peers() }), 0); return () => { this.fn = this.fn.filter(q => q !== f); }; }
  async presence(x) {
    if (!this.viva) return; const g = {}; let firme = false; for (const k in x) { if (x[k] === null) delete this.pr[k]; else this.pr[k] = x[k]; if (k === 'e' && x.e && !x.e.fim) this.rapido({ e: x.e }); else if (k === 's') this.mudouS = true; else { g[k] = x[k]; firme = true; } }
    if (g.ini) this.vez++; if (firme) NATIVO.steam.manda(JSON.stringify({ v: this.vez, x: g }), true);
  }
  rapido(x) { NATIVO.steam.manda(JSON.stringify({ v: this.vez, n: ++this.n, x }), false); }
  /* repete o direcional: se o último se perder, o vendedor não fica andando sozinho. Serve também de sinal de vida */
  bate() { this.k++; if (this.pr.s && (this.mudouS || this.k % 4 === 0)) { this.mudouS = false; this.rapido({ s: this.pr.s }); } const dia = JG.tela === 'dia'; if (!dia || !this.dia) this.vi = Date.now(); this.dia = dia; if (dia && Date.now() - this.vi > 12000) this.cai('queda'); }
  recebe(m) {
    if (!this.viva || !m.x || typeof m.x !== 'object') return; this.vi = Date.now();
    if (m.n) { if (m.v !== this.vezDele || !(m.n > this.ult)) return; this.ult = m.n; } else this.vezDele = m.v; // retrato de outra rodada ou fora de ordem não vale
    const d = { ...this.dele }; for (const k of Object.keys(m.x)) if (/^(e|s|c|mn|pf|pr|ini|rv)$/.test(k)) { if (m.x[k] === null) delete d[k]; else d[k] = m.x[k]; } this.dele = d; this.avisa();
  }
  cai(por) { if (!this.viva) return; this.viva = false; clearInterval(this.bat); const f = Rede.aoCair; if (f) f(por); else this.fn = []; }
  async leave() { this.viva = false; clearInterval(this.bat); this.fn = []; if (Steam.sala === this) Steam.sala = null; NATIVO.steam.pede('sair'); }
}

const Steam = {
  sala: null, est: null, pendente: false, modo: 'duelo', quem: null, dele: null, tipo: 'amigos', el: null,
  AVISO: {
    fechada: 'Abra a Steam, entre na sua conta e abra o jogo de novo. A campanha e o jogo de dois no mesmo computador funcionam sem ela.', semnumero: 'O online ainda não está ligado nesta versão do jogo.', semdll: 'O online ainda não está ligado nesta versão do jogo.', steam: 'A Steam não respondeu. Confira a internet e tente de novo.', sumiu: 'Essa sala não existe mais. Peça um convite novo.', cheia: 'Essa sala já está cheia.', comecou: 'Essa partida já começou.', versao: 'As versões do jogo são diferentes. Atualizem o jogo nos dois computadores.',
    entrar: 'Não deu para entrar nessa sala.', ligar: 'Não foi possível estabelecer conexão.', tempo: 'A outra pessoa não respondeu a tempo.', queda: 'A conexão foi interrompida.', anfitriao: 'O anfitrião fechou a sala.', saiu: 'O jogador saiu da sala.', invalido: 'A conexão foi interrompida.' },
  ligar() { NATIVO.steam.ouvir(x => this.chegou(x)); NATIVO.steam.pede('como').then(c => { this.eu = c.eu; if (c.convite) this.convite(); }); },
  chegou(x) {
    if (x.t === 'convite') return this.convite();
    if (x.t === 'msg') { const m = x.x; if (this.sala) return this.sala.recebe(m); if (m.sala) return this.daSala(m.sala); return; }
    if (x.t === 'aviso') { this.dele = null; this.nota = this.AVISO[x.por] || this.AVISO.queda; return this.pinta(); }
    if (x.t === 'fora') { this.est = null; if (this.sala) return this.sala.cai(x.por); if (this.naTela) this.tela(this.modo, x.por); return; }
    if (x.t === 'estado') { const antes = this.est && this.est.estado; this.est = x; this.modo = x.modo; if (x.estado === 'ligada' && antes !== 'ligada') { this.nota = ''; this.falaSala(); som.efeito('ganhou'); } if (!this.sala) this.pinta(); }
  },
  /* antes de começar, um conta para o outro quem escolheu; o anfitrião dá a largada */
  falaSala(mais) { NATIVO.steam.manda(JSON.stringify({ sala: { q: this.quem, ...mais } }), true); },
  daSala(s) {
    if (ELENCO_JOGO[s.q]) this.dele = s.q; const E = this.est; if (!E) return;
    if (E.papel === 'visita' && Array.isArray(s.vai) && s.vai.length === 2 && s.vai.every(q => ELENCO_JOGO[q])) return this.comeca(s.vai); this.pinta();
  },
  larga() { const E = this.est; if (!E || E.papel !== 'anfitriao' || E.estado !== 'ligada' || !this.dele) return; const vai = separa(this.quem, this.dele); this.falaSala({ vai }); this.comeca(vai); },
  comeca(quem) {
    const E = this.est, sou = E.papel === 'anfitriao', nome = p => p.nome || _('Alguém'); this.naTela = false; NATIVO.steam.pede('comecou'); const s = this.sala = new SalaSteam(E.eu.id, E.outro.id);
    Rede.tipo = 'steam'; Rede.lobby = { peers: () => s.peers(), join: async () => s, presence: async () => {}, onPeers: () => () => {} };
    Rede.entrar(sou ? E.eu.id : E.outro.id, E.outro.id).then(() => { if (this.sala === s && s.viva) partidaOnline(E.modo, quem, sou ? [nome(E.eu), nome(E.outro)] : [nome(E.outro), nome(E.eu)]); });
  },

  /* convite aceito na Steam: no menu entra direto; no meio de uma fase pergunta antes */
  convite() {
    if (espera) entrar(); // o convite não fica escondido atrás da marca do estúdio
    const vai = () => { this.pendente = false; irMenu(); this.prepara(); this.naTela = true; this.est = { estado: 'entrando' }; this.moldura(); NATIVO.steam.pede('aceitar'); }, fora = ['menu', 'painel', 'mapa'].includes(JG.tela) && !JG.partida; if (fora) return vai();
    const t = JG.tela; if (JG.modo === 'online') { this.pendente = true; if (t === 'dia') Telas.dizer('sema', _('Chegou um convite. Ele abre quando esta partida acabar.'), 6); return; } if (t === 'dia') pausar();
    const q = JG.tela, cobre = ['pausa', 'camelo', 'escolha', 'melhoria', 'balanco', 'deposito', 'conversa'].filter(i => !$(i).hidden); Telas.confirmar('Convite da Steam', 'Um amigo chamou você para jogar. Se entrar agora, a fase de hoje volta para o começo.', 'Entrar', vai, () => { NATIVO.steam.pede('recusar'); JG.tela = q; Telas.mostrar(...cobre); });
  },
  prepara() { JG.modo = 'online'; this.quem = P.ultimo; this.dele = null; this.nota = ''; this.lista = null; },
  sai() { this.naTela = false; this.est = null; clearInterval(this.t); NATIVO.steam.pede('sair'); },

  /* primeira tela: escolher o personagem, criar a sala ou entrar numa que já existe */
  tela(modo, por) {
    this.prepara(); this.modo = modo; this.est = null; this.naTela = true; this.nota = por ? this.AVISO[por] || this.AVISO.queda : ''; this.moldura();
    NATIVO.steam.pede('como').then(c => { if (!this.naTela || this.est) return; this.eu = c.eu; if (!c.ok) { this.semSteam = c.por; this.nota = this.AVISO[c.por] || this.AVISO.fechada; } else this.semSteam = ''; this.pinta(); this.procura(); });
  },
  moldura() { Telas.painel(this.modo === 'dupla' ? 'Online, em dupla' : 'Online, um contra o outro', (c, b) => { this.el = c; this.bt = b; }, () => { const naSala = !!this.est; this.sai(); naSala ? this.tela(this.modo) : doisJogadores(); }); this.pinta(); clearInterval(this.t); this.t = setInterval(() => { if (!this.naTela || JG.tela !== 'painel') return clearInterval(this.t); this.procura(); }, 5000); },
  async procura() {
    if (this.semSteam || !this.naTela) return; const E = this.est; if (!E) { const l = await NATIVO.steam.pede('salas', this.modo); if (this.est || !this.naTela) return; this.lista = l || []; }
    else if (E.papel === 'anfitriao' && E.estado === 'esperando') { const l = await NATIVO.steam.pede('amigos'); if (!this.est) return; this.amigos = l || []; } else if (E.estado === 'ligada') { const l = await NATIVO.steam.pede('ligacao'); if (!this.est) return; this.ping = l ? Math.round(l.ping) : null; } else return;
    const s = JSON.stringify([this.lista, this.amigos, this.ping]); if (s !== this.antes) { this.antes = s; this.pinta(); }
  },
  bota(txt, fn, cl = 'b', off) { const b = document.createElement('button'); b.className = cl; b.textContent = _(txt); b.disabled = !!off; b.onclick = () => { som.efeito('papel'); fn(b); }; return b; },
  linha(q, nome, sub, b) { const d = document.createElement('div'), s = document.createElement('span'); if (q) { const i = document.createElement('img'); i.alt = ''; i.src = Telas.retrato(q, 'feliz'); d.append(i); } s.textContent = nome; if (sub) { const m = document.createElement('small'); m.style.cssText = 'display:block;font-size:16px'; m.textContent = sub; s.append(m); } d.append(s); if (b) d.append(b); return d; },
  bloco(titulo) { const d = document.createElement('div'), b = document.createElement('b'), f = document.createElement('div'); d.className = 'op'; b.textContent = _(titulo); f.className = 'fila'; f.style.margin = 0; d.append(b, f); this.el.append(d); return f; },
  pinta() {
    if (!this.naTela || JG.tela !== 'painel' || !this.el || !this.el.isConnected) return; const { el, bt, est: E } = this, foco = document.activeElement, qual = foco && $('painel').contains(foco) ? foco.textContent : null, rola = $('painel').scrollTop; el.innerHTML = bt.innerHTML = '';
    if (this.nota) { const p = document.createElement('p'); p.style.cssText = 'font-size:20px;margin:0 0 14px'; p.setAttribute('role', 'status'); p.textContent = _(this.nota); el.append(p); }
    if (!this.semSteam && (!E || E.estado !== 'entrando')) { const d = document.createElement('div'); d.className = 'op'; d.innerHTML = '<b></b><div class="chips"></div>'; d.firstChild.textContent = _('Seu personagem'); el.append(d); Telas.chips(d.lastChild, Object.entries(ELENCO_JOGO).map(([k, e]) => [k, e.nome]), this.quem, k => { this.quem = P.ultimo = k; salvar(); if (E && E.estado === 'ligada') this.falaSala(); this.pinta(); }); }
    if (this.semSteam) { bt.append(this.bota('Voltar', () => { this.sai(); doisJogadores(); })); }
    else if (!E) {
      const d = document.createElement('div'); d.className = 'op'; d.innerHTML = '<b></b><div class="chips"></div>'; d.firstChild.textContent = _('Quem pode entrar?'); el.append(d); Telas.chips(d.lastChild, [['amigos', 'Só amigos'], ['todos', 'Qualquer pessoa']], this.tipo, k => { this.tipo = k; });
      const f = this.bloco('Salas abertas'); if (!this.lista) f.append(this.linha(null, _('Procurando a sala...'))); else if (!this.lista.length) f.append(this.linha(null, _('Nenhuma sala agora. Crie uma e convide um amigo.'))); for (const s of this.lista || []) f.append(this.linha(null, s.nome || _('Alguém'), null, this.bota('Entrar', () => { this.nota = ''; NATIVO.steam.pede('entrar', s.id); })));
      bt.append(this.bota('Criar sala', () => { this.nota = ''; NATIVO.steam.pede('criar', this.modo, this.tipo); }));
    } else {
      const FASE = { criando: 'Criando a sala...', esperando: 'Esperando a outra pessoa', entrando: 'Entrando na sala...', ligando: 'Conectando ao jogador...', conferindo: 'Aguardando resposta...', ligada: 'Conectado' };
      if (E.eu) { const f = this.bloco('Na sala'), sou = E.papel === 'anfitriao', eu = this.linha(this.quem, E.eu.nome, _(sou ? 'Anfitrião' : 'Convidado')), ele = E.outro ? this.linha(this.dele, E.outro.nome || _('Alguém'), _(sou ? 'Convidado' : 'Anfitrião') + ', ' + _(FASE[E.estado]) + (E.estado === 'ligada' && this.ping != null ? `, ${this.ping} ms` : '')) : this.linha(null, _(FASE[E.estado])); sou ? f.append(eu, ele) : f.append(ele, eu); } else { const f = this.bloco('Na sala'); f.append(this.linha(null, _(FASE[E.estado]))); }
      if (E.papel === 'anfitriao' && E.estado === 'esperando') { const f = this.bloco('Convidar amigo'); if (!this.amigos) f.append(this.linha(null, _('Procurando seus amigos...'))); else if (!this.amigos.length) f.append(this.linha(null, _('Nenhum amigo com a Steam aberta agora.'))); for (const a of this.amigos || []) f.append(this.linha(null, a.nome, a.aqui ? _('Está no jogo') : null, this.bota(this.chamei?.[a.id] > Date.now() ? 'Chamado' : 'Convidar', async b => { b.disabled = true; const ok = await NATIVO.steam.pede('convidar', a.id); (this.chamei = this.chamei || {})[a.id] = ok ? Date.now() + 20000 : 0; b.textContent = _(ok ? 'Chamado' : 'Não deu'); }))); this.procurou || (this.procurou = 1, this.procura()); }
      bt.append(this.bota('Sair da sala', () => { this.sai(); this.tela(this.modo); }, 'sim')); if (E.papel === 'anfitriao') bt.append(this.bota('Começar', () => this.larga(), 'b', E.estado !== 'ligada' || !this.dele)); else if (E.estado === 'ligada') { const p = document.createElement('p'); p.textContent = _('O anfitrião dá a largada.'); el.append(p); }
    }
    if (E && E.estado !== 'esperando') this.procurou = 0; $('painel').scrollTop = rola; if (qual) { const b = [...$('painel').querySelectorAll('button')].find(x => x.textContent === qual && !x.disabled); if (b) b.focus({ preventScroll: true }); }
  },
};
