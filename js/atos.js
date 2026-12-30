'use strict';
/* OLHA A ÁGUA! · atos.js — o que acontece no meio de uma fase da campanha: a excursão que desce, o bloco que atravessa, o tempo que vira.
   Os dados ficam em cada fase (`atos`, em dias.js) e o desenho em cena.js e perigos.js; aqui só as regras e as falas. Partidas de dois, festas e o modo sem fim não têm ato.
   Todo ato segue o mesmo caminho: o Seu Semá avisa no verde anterior ('avisa'), uma faixa com som marca a hora ('comeca') e outra fala diz que passou. Nunca cai junto com golpe de chefe.
   t = tipo · k = nome das falas, quando não é o tipo · s = sinais em que acontece · um = cai em um destes, sorteado · n = quantos em cada sinal
   vem = pedidos a mais, que entram no "Vem aí" e na sugestão de compra · mais = só na sugestão de compra · menos = pedidos de carro que saem para dar lugar */
const CASAL_PAGA = 10, PRESSA_PAGA = 1.5, PRESO_PAGA = 1.2, OURO_PAGA = 2.2, VISTA = 9.5; // prêmio de quem fecha o par · quanto pagam a mais o apressado, quem está na cancela emperrada e o dourado · de que distância se vê o pedido na neblina
/* [quem fala, texto, segundos]. {0} é o prêmio do ato, quando tem */
const ATOS_FALA = {
  mansa: ['sema', 'Lá vem a primeira onda, sem pressa. Ela molha o corredor da praia. Encoste num carro ou fique no meio.', 7],
  excursao_avisa: ['sema', 'Ônibus de excursão chegando! Eles descem com sede: leve água e picolé.', 6],
  excursao_acaba: ['sema', 'A excursão subiu de volta. Um deles entrou no ônibus errado.', 5],
  casais_avisa: ['sema', 'Casal à vista! Dois balões com coração, no mesmo carro. Entregue os dois e ganhe mais {0}.', 7],
  casais_meio: ['rival', 'Casal é comigo: flor numa mão, água na outra.', 4],
  virada_cedo: ['sema', 'Esse vento mudou de lado. Eu não gosto de vento que muda de lado.', 5],
  virada_avisa: ['sema', 'Fechou o tempo! Quem trouxe guarda-chuva e pano, é agora.', 6],
  bloco_avisa: ['sema', 'O bloco vem aí, pelos dois corredores do meio! Encoste num carro e deixe passar.', 7],
  bloco_sede: ['sema', 'Folião parado na calçada é folião com sede. Vai lá!', 5],
  bloco_volta: ['sema', 'O bloco está voltando, e maior. Você já sabe: deixe passar e venda atrás.', 6],
  ensaio_avisa: ['rival', 'Vou ensaiar uma coisa pra amanhã. Fica de olho!', 5],
  fogos_avisa: ['sema', 'Falta pouco pra meia-noite! Na virada, todo mundo quer flor. Guarde lugar na caixa.', 7],
  fogos_comeca: ['rival', 'Feliz ano novo! Agora sai da frente.', 4],
  pressa_avisa: ['sema', 'Hora do rush! Balão tremendo é gente atrasada: espera pouco e paga bem mais.', 7],
  pressa_fim: ['sema', 'Agora atrasou todo mundo de uma vez. Escolha bem quem atender primeiro!', 6],
  greve_avisa: ['sema', 'Sem ônibus, o ponto lota. Quem espera na calçada compra até com o sinal aberto.', 7],
  greve_fim: ['sema', 'Acabou a greve! Os ônibus estão voltando e o pessoal do ponto vai embarcar com pressa.', 7],
  greve_acaba: ['sema', 'Embarcou todo mundo. Teve gente que subiu só pelo ar-condicionado.', 5],
  muda_avisa: ['sema', 'Criança na van muda de ideia. Quando o balão piscar, espere: ele vai trocar.', 7],
  muda_meio: ['rival', 'Eu escuto o que a criança quer antes de ela saber!', 4],
  atrasado_avisa: ['sema', 'Namorado atrasado é o melhor freguês: balão tremendo paga mais. E casal fechado dá {0}.', 7],
  atrasado_meio: ['rival', 'Eu vendo flor no rádio desde menino, rapaz!', 4],
  cheia_avisa: ['sema', 'A água está subindo na faixa do meio! Ali não passa carro, e andar na água é devagar.', 7],
  cheia_volta: ['sema', 'Encheu de novo! Olha o pessoal do bote: eles compram dos dois lados.', 6],
  cheia_acaba: ['sema', 'A água baixou. Levaram meu tapete.', 4],
  encomenda_avisa: ['sema', 'O Gilmar fez uma encomenda! Quem vender primeiro a quantidade do cartaz leva mais {0}.', 7],
  encomenda_volta: ['rival', 'Essa encomenda é minha. Promoção de quem chega primeiro!', 5],
  rainha_avisa: ['sema', 'Concurso da rainha! A cada sinal, um produto. Quem vender primeiro a conta do cartaz leva {0}.', 7],
  rainha_volta: ['rival', 'Coroa de rainha fica melhor em mim, meu bem.', 4],
  estreia_avisa: ['sema', 'Os feirantes estão se olhando torto. Círculo vermelho no chão é tomate caindo: saia de cima!', 7],
  seca_cedo: ['sema', 'Está clareando ali atrás da caixa-d\'água. Guarda-chuva vende agora, depois não.', 6],
  seca_avisa: ['sema', 'A chuva parou! Agora o povo quer morango e água.', 6],
  pegou_cedo: ['sema', 'O caminhão tossiu. Quando caminhão tosse, ou morre de vez ou pega.', 6],
  pegou_avisa: ['sema', 'Pegou! O caminhão pegou! A faixa do meio vai abrir e vem carro por ali.', 7],
  tres_avisa: ['sema', 'De noite a turma compra para a mesa toda. Balão com x3 quer três iguais: guarde lugar na caixa.', 7],
  tres_meio: ['rival', 'Três de uma vez? Aqui é braço forte!', 4],
  xepa_avisa: ['sema', 'Vai começar a xepa! Todo mundo leva três e paga menos em cada um. Encha a caixa!', 7],
  xepa_comeca: ['rival', 'Olha a xepa! É agora ou só na semana que vem!', 5],
  calma_avisa: ['sema', 'Quem saiu cedo pega a cancela com sono: por enquanto elas abrem devagar. Aproveite!', 7],
  calma_comeca: ['sema', 'A cidade inteira chegou! Agora as cancelas abrem na pressa de sempre.', 6],
  calma_fim: ['sema', 'Última leva! Depois dessa, só se vê gente na volta.', 5],
  emperra_avisa: ['sema', 'O técnico consertou a do meio... e acho que ele encostou em outra. Quem fica preso paga mais!', 7],
  emperra_volta: ['sema', 'Ele está indo mexer na do outro lado. Alguém segure esse rapaz.', 6],
  comboio_avisa: ['sema', 'Comboio da safra na serra! Vai encher a faixa do meio, e caminhoneiro leva três de uma vez. Encha a caixa!', 8],
  comboio_acaba: ['sema', 'Lá se vai o comboio. Deixou saudade e cheiro de laranja.', 5],
  nevoa_avisa: ['sema', 'Vai fechar a neblina! De longe só se ouve a buzina. Chegue perto para ver o pedido, ou grite que todo mundo responde.', 8],
  nevoa_volta: ['sema', 'Lá vem ela de novo! Guarde o grito para quando fechar.', 6],
  nevoa_abre: ['sema', 'Abriu! Dá para ver até quem está de pijama.', 4],
  familia_avisa: ['sema', 'Família na van pede dois de uma vez, um na frente e um atrás. Entregue os dois antes da cancela e ganhe mais {0}.', 8],
  familia_meio: ['rival', 'Família é cliente fiel. Hoje, fiel a mim!', 4],
  ouro_avisa: ['sema', 'Caiu o pagamento! De vez em quando, três chamam em dourado, um em cada faixa. Não dá para pegar todos: escolha!', 8],
  ouro_meio: ['rival', 'Dourado, para mim, é troco.', 4],
  radio_avisa: ['sema', 'O rádio garante: no próximo sinal sai gol. Na hora do gol todo mundo pede junto. Guarde bandeira na caixa!', 8],
  portoes_avisa: ['sema', 'Vão abrir os portões! A torcida desce pelos dois cantos da rua. Fique no meio, ou encoste num carro.', 7],
  portoes_sede: ['sema', 'Quem ficou na calçada quer comprar antes do jogo. Vai lá!', 5],
  portoes_volta: ['sema', 'Acabou o ingresso e a torcida está voltando, maior ainda. Beirada da rua, nem pensar.', 6],
  refrao_avisa: ['sema', 'Olhe o telão: ele mostra o que a plateia vai pedir no refrão. Encha a caixa com aquilo!', 8],
  refrao_volta: ['rival', 'Essa música eu sei de cor. E o refrão também!', 4],
  placar_avisa: ['sema', 'Gol da casa, todo mundo quer bandeira. Gol da visita, querem amendoim e pano para a lágrima. O telão diz quem está atacando.', 9],
  empate_avisa: ['sema', 'Prorrogação! O telão mostra quem está em cima. Gol da casa pede bandeira, gol deles pede água e amendoim.', 8],
  empate_penaltis: ['sema', 'Vai para os pênaltis! Cinco cobranças, uma atrás da outra, e cada uma traz freguês. Caixa cheia!', 8],
  final_avisa: ['sema', 'Final é final. Gol da casa pede bandeira, gol deles pede água e amendoim. Olho no telão!', 7],
  final_volta: ['rival', 'Eu treino para isso desde os seis anos. Quer dizer, para vender.', 4],
  volta_avisa: ['sema', 'Se continuar assim, a casa é campeã! O time vai descer pelo meio da rua com a taça. Deixe passar, e venda bandeira atrás.', 8],
  volta_sede: ['sema', 'É campeão! Todo mundo quer bandeira. Corre!', 5],
  turistas_avisa: ['sema', 'Desceu um grupo de turistas lá no alto. Suba primeiro com a caixa cheia e venda descendo!', 7],
  turistas_volta: ['sema', 'Mais turista lá em cima! O guia se perdeu, mas eles estão felizes.', 6],
  turistas_acaba: ['sema', 'O guia chamou. Metade foi, metade ainda está tirando foto.', 4],
  quadrilha_avisa: ['sema', 'A quadrilha vai descer pelo meio! Se gritarem "olha a cobra", ela sobe de volta. Encoste num carro.', 7],
  quadrilha_volta: ['sema', 'Mais uma volta da quadrilha! Você já sabe: cobra sobe, mentira desce.', 6],
  procissao_avisa: ['sema', 'A procissão vai passar por um corredor. Ela não empurra ninguém, só não corra no meio dela. Hoje ninguém tem pressa.', 8],
  procissao_volta: ['sema', 'Agora ela volta pelo outro corredor. Com todo respeito, e com freguês atrás.', 6],
  musica_avisa: ['sema', 'Cada banda traz o seu público! A placa no palco diz qual é a próxima, e o que o povo dela compra.', 8],
  manha_avisa: ['sema', 'Neblina na ladeira toda! Lá em cima só se ouve a buzina. A cada sinal ela sobe mais um pouco.', 8],
  manha_acaba: ['sema', 'Limpou! A cidade continua no mesmo lugar.', 4],
  sino_avisa: ['sema', 'Está quase na hora. Quando o sino bater seis horas, todo mundo fica atrasado e paga mais. Dá para virar o jogo!', 8],
  sino_comeca: ['rival', 'Seis horas! Agora é que são elas!', 4],
  vorla_avisa: ['sema', 'Olha quem veio da orla! A excursão errou o caminho e vai descer aqui, com sede.', 6],
  vcentro_avisa: ['sema', 'O pessoal do Centro veio também, e veio atrasado. Balão tremendo, lembra?', 6],
  vfeira_avisa: ['sema', 'E os fregueses da feira! Esses levam três, você já sabe.', 6],
  vbloco_avisa: ['sema', 'Escuta... é o bloco! Atravessou a cidade para ver você. Encoste num carro!', 6],
  vbloco_sede: ['sema', 'Olhe esta rua. No primeiro dia eram sete carros.', 6],
  pisca_avisa: ['sema', 'Tem uma coceira no meu fio... O próximo vermelho vai sair curtinho. Desculpe!', 7],
  pisca_volta: ['sema', 'Travou! Travou no vermelho! Esse vai ser comprido. Aproveite, que eu aguento!', 7],
  pisca_acaba: ['sema', 'Pronto. Passou. Acho que passou.', 4],
  farois_avisa: ['sema', '{0} anos nesta esquina e eu nunca vi isto... Olhe em volta.', 5],
  farois_comeca: ['sema', 'A rua inteira acendeu o farol para ajudar você. Vai lá, que hoje a luz é deles!', 8],
};
const ATOS_FAIXA = { excursao: ['Excursão!', '#0b4da2'], virada: ['Temporal!', '#0b4da2'], bloco: ['Olha o bloco!', '#e4002b'], fogos: ['Feliz ano novo!', '#ff9d00'],
  greve: ['Ponto lotado!', '#0b4da2'], cheia: ['Alagou o meio!', '#0b4da2'], estreia: ['Guerra de tomate!', '#e4002b'], seca: ['Abriu o sol!', '#ff9d00'], pegou: ['O caminhão pegou!', '#0a8f4d'], xepa: ['Olha a xepa!', '#e4002b'],
  calma: ['Chegou todo mundo!', '#e4002b'], emperra: ['Emperrou outra!', '#e4002b'], comboio: ['Comboio da safra!', '#0a8f4d'], nevoa: ['Fechou a neblina!', '#6b7f99'], ouro: ['Caiu o pagamento!', '#ff9d00'], portoes: ['Portões abertos!', '#0a8f4d'], volta: ['É campeão!', '#ff9d00'],
  turistas: ['Turistas no alto!', '#0b4da2'], quadrilha: ['Olha a quadrilha!', '#e4002b'], procissao: ['Procissão!', '#7a3bd4'], sino: ['Seis horas!', '#ff9d00'], vorla: ['Visita da orla!', '#0b8fc0'], vbloco: ['Olha o bloco!', '#e4002b'], farois: ['A rua acendeu!', '#ff9d00'] };
/* na hora do gol: a faixa e a cor. 'errou' é pênalti perdido */
const GOL_FAIXA = { casa: ['Gol!', '#0a8f4d'], visita: ['Gol deles!', '#e4002b'], refrao: ['Refrão!', '#7a3bd4'], errou: ['Defendeu!', '#0b4da2'] };

class Atos {
  constructor(r) { this.r = r; this.agua = 0; this.mudam = []; this.placar = [0, 0]; this.lim = 99; this.l = r.dia.atos.map(a => ({ ...a, est: '', s: a.um ? [a.um[Math.floor(r.r() * a.um.length)]] : a.s || [] })); if (this.l.some(a => a.t === 'mansa')) r.mar.mansa = 1; if (this.l.some(a => a.t === 'estreia')) r.peri.mansa = 1; const N = this.l.find(a => a.t === 'nevoa'); if (N) this.lim = N.lim[0]; }
  tem(t, s) { return this.l.find(a => a.t === t && a.s.includes(s)); }
  de(a, s = this.r.farol) { return a.n ? a.n[a.s.indexOf(s)] || 0 : 0; }
  diz(a, q, o) { this.r.diz('ato', { k: a.k || a.t, q, ...o }); }
  /* faixas por onde passa carro no sinal s: a do meio alaga, ou abre quando o caminhão pega */
  vias(s) { let l = this.r.abertas; if (this.tem('cheia', s)) l = l.filter(f => f !== 1); const a = this.l.find(x => x.t === 'pegou'); if (a && s >= a.s[0] && !l.includes(1)) l = [...l, 1].sort(); return l; }
  bonde() { return this.l.some(a => a.t === 'greve'); } // com os ônibus parados, o bonde vem em todos os sinais
  /* andar dentro da água é mais devagar, igual para todos */
  naAgua(x, z) { return this.agua > .5 && Math.abs(x) < 1.35 && z < -.7 && z > -31; }
  /* ---------- pedágio ---------- */
  calma() { const a = this.l.find(x => x.t === 'calma'); return a && this.r.ft < a.ate ? a.vapt : 1; }
  /* carro que entra na fila do pedágio: família pede dois na van, e quem cai na faixa emperrada paga mais */
  fila(c) {
    const { r } = this, a = this.l.find(x => x.k === 'familia'); if (c.f === r.presa) for (const p of c.ped) this.presoPaga(p);
    if (a && c.tipo === 'van' && r.farol + 1 >= a.s[0]) { const quer = { ...r.dia.quer }, em = 1 + r.r() * 3, max = 19 + r.r() * 5, um = dz => { const item = sorteia(r.r, quer); delete quer[item]; return { item, paga: this.preco(item, c), max, est: 'nasce', em, dz, fam: 1 }; }, A = um(DZ.van[0]), B = um(DZ.van[1]); A.par = B; B.par = A; c.ped = [A, B]; }
  }
  presoPaga(p) { if (p.mais || p.est === 'feito') return; p.mais = 1; p.paga = Math.round(p.paga * PRESO_PAGA); }
  emperra(a, f) { const { r } = this, k = r.canc[f], era = r.presa; r.presa = f; if (era >= 0 && !r.canc[era].ab) r.canc[era].t = Math.min(r.canc[era].t, 2.5); if (!k.ab) k.t = Math.max(k.t, 20 + r.r() * 6); for (const c of r.carros[f]) if (c.z < 0) for (const p of c.ped) this.presoPaga(p); for (const c of r.filaP[f]) for (const p of c.ped) this.presoPaga(p); this.diz(a, 'comeca', { f, era }); }
  /* o comboio entra pela faixa do meio, que abre antes para esvaziar e depois segura os caminhões por meio minuto */
  comboio(a, dt) {
    const { r } = this, k = r.canc[1]; if (a.est === 'chama') { if ((a.t0 -= dt) > 0) return; a.est = 'abre'; a.t0 = 9; k.ab = true; k.t = 9; r.diz('cancela', { f: 1, ab: 1 }); r.filaP[1] = Array.from({ length: a.n }, (x, i) => { const c = { f: 1, tipo: 'caminhao', safra: 1, ped: [], q: 6 }, p = r.encomenda(c); p.em = 1 + r.r() * 5; p.max = 24 + r.r() * 5; this.tres(p, a); c.ped.push(p); return c; }); r.reporP(); return; }
    if (a.est === 'abre') { if (!r.carros[1].some(c => c.safra && c.z > -24) && (a.t0 -= dt) > 0) { k.ab = true; k.t = 1; return; } a.est = 'para'; k.ab = false; k.t = a.dura || 30; r.diz('cancela', { f: 1, ab: 0 }); this.diz(a, 'comeca'); return; }
    if (a.est === 'para' && k.ab) { a.est = 'vai'; k.t = 11; } if (a.est === 'vai' && !r.carros[1].some(c => c.safra && c.z < 0)) { a.est = 'foi'; k.t = Math.min(k.t, .5); this.diz(a, 'acaba'); }
  }
  /* três dourados ao mesmo tempo, um em cada faixa e perto da mesma altura: dá para pegar um, com sorte dois. Quem já estava pedindo só muda de cor e de preço */
  ouro(a, dt) {
    const { r } = this, tr = r.turnoT; if (a.est === 'arma' && tr > 12 && !r.golpe) { a.est = 'soa'; a.t0 = 1.6; r.gq = Math.max(r.gq, tr + 12); r.diz('ouro', { q: 'avisa' }); if (!a.i) this.diz(a, 'comeca'); } if (a.est === 'arma' && tr > 26) a.est = 'foi'; if (a.est !== 'soa' || (a.t0 -= dt) > 0) return; if (r.resta() < 9) { a.est = 'foi'; return; }
    const z0 = -6 - r.r() * 9, serve = c => c.z < -1 && c.z > -25 && c.v < .3 && !c.ped.some(p => p.est === 'atende' || p.x || p.par), L = [0, 1, 2].map(f => r.canc[f].ab ? null : r.carros[f].filter(serve).sort((x, y) => Math.abs(x.z - z0) - Math.abs(y.z - z0))[0]).filter(Boolean); if (L.length < (tr > 20 ? 2 : 3)) { a.t0 = .3; if (tr > 28) a.est = 'foi'; return; }
    a.est = 'foi'; const quer = { ...r.dia.quer }; for (const c of L) { const k = r.canc[c.f]; k.t = Math.max(k.t, 10); const t = 10 + r.r() * 1.5, era = c.ped.find(p => p.est === 'espera'), item = era ? era.item : sorteia(r.r, quer); delete quer[item]; if (era) { era.ouro = 1; era.max = era.t = t; era.paga = Math.max(era.paga, this.preco(item, c, OURO_PAGA)); continue; } const p = { id: r.id++, item, paga: this.preco(item, c, OURO_PAGA), max: t, t, est: 'espera', dz: CABE[c.tipo] ? DZ[c.tipo][0] : JANELA[c.tipo], car: c, ouro: 1 }; c.ped.push(p); r.diz('pedido', { p }); }
    r.diz('ouro', { q: 'comeca', n: L.length });
  }

  /* ---------- neblina: o que está longe só buzina ---------- */
  coberto(p) { return this.lim < 90 && p.car.z - (p.car.pe ? 0 : p.dz) < -this.lim; }
  escondido(v, p) { return this.lim < 90 && !(p.vis >> v.i & 1) && this.coberto(p); }
  /* tocou num balão que só buzina: vai até lá para ver o que é */
  espiar(v, p) {
    if (v.acao && v.acao.ver === p) { v.acao = null; v.rota = []; v.est = 'parado'; return 'tirou'; } if (v.fila.some(a => a.ver === p)) { v.fila = v.fila.filter(a => a.ver !== p); return 'tirou'; } if (p.est !== 'espera') return 'nao'; if (v.fila.length >= 6) return 'cheio';
    v.mexeu = 9; const al = this.r.alvoDe({ car: p.car, p }, v); v.fila.push({ ponto: { c: al.c, x: al.x, z: al.z }, ver: p }); if (v.acao && (v.acao.ponto && !v.acao.ver || v.acao.base && !v.acao.item)) { v.acao = null; v.rota = []; v.est = 'parado'; } return 'ok';
  }
  olhar() {
    const { r } = this; if (this.lim < 90) for (const p of r.todosPedidos()) for (const v of r.v) if (!(p.vis >> v.i & 1) && (!this.coberto(p) || Math.hypot(v.x - p.car.x, v.z - p.car.z + (p.car.pe ? 0 : p.dz)) < VISTA)) p.vis = p.vis | 1 << v.i;
    /* quem ia espiar e já enxergou: se tem o produto na mão, vende; se não tem, escolhe de novo */
    for (const v of r.v) for (const a of [v.acao, ...v.fila]) if (a && a.ver && (a.ver.est !== 'espera' || !this.escondido(v, a.ver))) { const p = a.ver, tem = p.est === 'espera' && v.j.mao.filter(i => i === p.item).length > r.reservado(v, p.item); if (tem) { delete a.ponto; delete a.ver; a.car = p.car; a.p = p; } else { v.fila = v.fila.filter(q => q !== a); if (v.acao === a) v.acao = null; } if (v.acao === a || !v.acao) { v.rota = []; v.est = 'parado'; } if (p.est === 'espera') r.diz('viu', { p, i: v.i, tem }); }
  }

  /* ---------- estádio: quem ataca e quando sai o gol ---------- */
  jogo(s) { const a = this.l.find(x => x.t === 'gols'); return a && (a.visita || a.s.includes(s) || s < a.s[0]) ? a : null; }
  /* [quem, produto, quantos carros] de cada lance do sinal s */
  lances(a, s) { return (a.l[a.s.indexOf(s)] || []).map(q => q === 'casa' ? { q, item: 'bandeira', n: a.pen ? 3 : 6 } : q === 'visita' ? { q, item: a.visita, n: a.pen === s ? 2 : 6 } : q === 'errou' ? { q, item: 'agua', n: 3 } : { q: 'refrao', item: q, n: 7 }); }
  /* o recado do telão, também no canto da tela: o que o próximo gol vai pedir */
  recado() { const { r } = this, a = this.l.find(x => x.t === 'gols'), s = r.fase === 'vermelho' ? r.farol : r.farol + 1; if (!a || !a.s.includes(s) || r.fase === 'fim') return null; const L = this.lances(a, s), n = r.fase === 'vermelho' && a.est ? a.feitos || 0 : 0; return { k: a.k, pen: a.pen === s, L, n, placar: this.placar, agora: r.fase === 'vermelho', perigo: a.est === 'perigo' }; }
  gols(a, solto, ft) {
    const { r } = this; if (!solto || a.est === 'foi') return; const s = r.farol, q = a.fila[0], pen = a.pen === s; if (!q) { a.est = 'foi'; return; }
    if (a.est === 'arma' && ft > q.em - (pen ? 1.5 : 3)) { a.est = 'perigo'; this.diz(a, 'perigo', { quem: q.q, item: q.item, pen, n: a.feitos + 1 }); } if (a.est !== 'perigo' || ft < q.em) return;
    a.fila.shift(); a.feitos++; a.est = 'arma'; if (q.q === 'casa') this.placar[0]++; else if (q.q === 'visita') this.placar[1]++; r.diz('gol', { n: r.todosPedem(q.item, 1, q.n), quem: q.q, pen, placar: [...this.placar] });
  }

  /* ---------- o que muda em quem chega ---------- */
  /* quanto dura o vermelho do sinal s, no dia em que o Seu Semá falha ou na hora dos pênaltis */
  dura(s) { const a = this.tem('pisca', s), p = this.l.find(x => x.pen === s); return a ? a.dura[a.s.indexOf(s)] : p ? p.dura : 0; }
  quer(s) { const m = this.l.find(x => x.t === 'musica'); if (m) return this.banda(m, s).quer; const a = this.l.find(x => x.t === 'virada'); return !a ? this.r.dia.quer : s < a.s[0] ? this.r.dia.antes : a.quer; }
  vem(s) { const o = {}, soma = (k, n) => o[k] = (o[k] || 0) + n; for (const a of this.l) { if (a.vem && a.s.includes(s)) for (const k in a.vem) soma(k, a.vem[k]); if (a.t === 'gols' && a.s.includes(s)) for (const q of this.lances(a, s)) { const m = typeof q.item === 'string' ? { [q.item]: 1 } : q.item, t = Object.values(m).reduce((x, y) => x + y, 0); for (const k in m) soma(k, Math.round(q.n * .8 * m[k] / t)); } } return o; }
  falta() { const o = {}; for (const a of this.l) if (a.vem && a.s.includes(this.r.farol) && !a.foi && a.t !== 'greve') for (const k in a.vem) o[k] = (o[k] || 0) + a.vem[k]; return o; }
  /* mexe na fila do sinal s antes de os pedidos serem sorteados; devolve quantos pedidos já gastou */
  leva(s, l) {
    let n = 0; const { r } = this; for (const a of this.l) if (a.t !== 'excursao' && a.menos && a.s.includes(s)) n += a.menos[a.s.indexOf(s)] ?? a.menos;
    { const g = this.tem('greve', s), a = this.tem('excursao', s) || g && s === g.s[g.s.length - 1] && g; if (a) { if (a.t === 'excursao') n += a.menos || 0; for (const f of r.v.length > 1 ? [0, 2] : [2]) { const longo = t => t === 'onibus' || t === 'caminhao', da = l.filter(c => c.f === f && !longo(c.tipo)), fila = [], bus = { f, tipo: 'onibus', ped: [], q: 0, exc: 1 }; let q = 0; for (const c of [da[0] || { f, tipo: 'hatch', ped: [], q: 0 }, bus, ...da.slice(1)]) { if (q >= 19) break; c.q = q; q += TAM[c.tipo][0] + 1.9; fila.push(c); } l.splice(0, l.length, ...l.filter(c => c.f !== f), ...fila); } } }
    { const a = this.tem('casais', s); if (a) { const quer = a.com ? { [a.com]: 1 } : { ...this.quer(s) }; delete quer.flor; const L = l.filter(c => !CABE[c.tipo] && TAM[c.tipo][0] >= 4 && c.tipo !== 'caminhao' && c.q < 14); for (let i = 0; i < a.n[a.s.indexOf(s)] && L.length; i++) { const c = L.splice(Math.floor(r.r() * L.length), 1)[0], max = 18 + r.r() * 7, em = .8 + i * 3 + r.r() * 3, p = (item, dz) => ({ item, paga: this.preco(item, c), max, est: 'nasce', em, dz }), A = p('flor', 1), B = p(sorteia(r.r, quer), TAM[c.tipo][0] - 1.1); A.par = B; B.par = A; c.ped.push(A, B); n += 2; } } }
    return n;
  }
  preco(item, c, m = 1) { return Math.max(2, Math.round(ITENS[item].preco * (.95 + this.r.r() * .3) * (c.tipo === 'suv' ? 1.35 : 1) * m)); }
  /* mexe nos pedidos de carro já sorteados do sinal s: quem tem pressa, quem vai mudar de ideia, quem leva três e o produto da encomenda. Não cria pedido */
  marca(s, l) {
    { const a = this.tem('bloco', s); if (a && a.calma) for (const c of l) for (const p of c.ped) p.max *= a.calma; } const { r } = this, soltos = f => { const q = l.flatMap(c => c.ped.map(p => ({ p, c }))).filter(({ p, c }) => !p.par && !p.pressa && !p.muda && !p.x && (!f || f(p, c))); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(r.r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } return q; };
    for (const a of this.l) { if (!a.s.includes(s)) continue; const n = this.de(a, s);
      if (a.t === 'pressa') soltos(p => !a.item || p.item === a.item).slice(0, n).forEach(({ p }, i) => this.apressa(p, .8 + i * 13 / n + r.r() * 2));
      else if (a.t === 'muda') soltos().sort((x, y) => (y.c.tipo === 'van') - (x.c.tipo === 'van')).slice(0, n).forEach(({ p, c }) => { const q = { ...this.quer(s) }; delete q[p.item]; const item = sorteia(r.r, q); p.muda = { item, t: 4.5 + r.r() * 2.5, paga: this.preco(item, c, 1.1) }; p.max = Math.max(p.max, 17); this.mudam.push(p); });
      else if (a.t === 'tres' && !a.pe) soltos().slice(0, a.todos ? 99 : n).forEach(({ p }) => this.tres(p, a));
      else if (a.t === 'encomenda') { const item = a.item[a.s.indexOf(s)], L = soltos(), tem = L.filter(q => q.p.item === item).length; L.filter(q => q.p.item !== item).slice(0, Math.max(0, Math.ceil(n * 1.7) - tem)).forEach(({ p, c }) => { p.item = item; p.paga = this.preco(item, c); }); }
    }
  }
  apressa(p, em) { p.pressa = 1; p.max = 9.5 + this.r.r() * 2.5; p.paga = Math.round(p.paga * PRESSA_PAGA); if (em !== undefined) p.em = em; }
  tres(p, a) { p.x = 3; p.paga = Math.max(1, Math.round(p.paga * (a.por || 1))); p.max += 3; if (p.est !== 'nasce') p.t = p.max; }
  /* chegou alguém a pé */
  pe(e) { const s = this.r.fase === 'vermelho' ? this.r.farol : this.r.farol + 1, a = this.tem('tres', s), p = e.ped[0]; if (!a || !(a.pe || a.todos)) return; if (a.todos || (a.deu = a.deuS === s ? a.deu : 0) < this.de(a, s)) { a.deuS = s; a.deu++; this.tres(p, a); p.t = p.max; } }
  /* a encomenda que está no cartaz: anunciada no verde, vale até o sinal abrir */
  cartaz() { return this.l.find(a => a.t === 'encomenda' && (a.est === 'diz' || a.est === 'vale')) || null; }
  vendeu(v, p, n, c) {
    if (p.par) this.casal(v, p, c); const a = this.cartaz(); if (!a || a.est !== 'vale' || p.item !== a.qual) return; a.pl[v.i] += n; if (a.pl[v.i] < a.meta) return;
    a.est = 'feita'; a.prontas = (a.prontas || 0) + 1; v.tot.fat += a.premio; this.r.diz('encomenda', { i: v.i, v: a.premio, x: c.x, z: c.z });
  }
  /* vendeu metade de um casal: a outra metade espera mais um pouco; vendeu a segunda, quem fechou leva o prêmio */
  casal(v, p, c) { const o = p.par; if (o.est !== 'feito') { o.t = Math.min(o.max, o.t + 5); return; } v.tot.casal++; v.tot.fat += CASAL_PAGA; this.r.diz('casal', { v: CASAL_PAGA, i: v.i, x: c.x, z: c.z }); }
  /* ---------- a hora de cada um ---------- */
  /* abriu o verde: s é o sinal que vem */
  verde(s) {
    const { r } = this; for (const a of this.l) if (a.s.includes(s)) { const i = a.s.indexOf(s), diz = q => r.agenda.push({ t: r.t + 2, fn: () => this.diz(a, q) });
      if (a.t === 'virada') { if (!i) { r.clima = a.entra || 'chuva'; r.diz('clima', { c: r.clima }); diz('avisa'); } }
      else if (a.t === 'encomenda') { Object.assign(a, { est: 'diz', qual: a.item[i], meta: a.n[i], premio: a.vale[i], pl: [0, 0] }); if (i < 2 && (!i || r.outra)) r.agenda.push({ t: r.t + 2, fn: () => this.diz(a, i ? 'volta' : 'avisa', { v: a.premio }) }); }
      else if (a.t === 'pressa') { if (!i) diz('avisa'); else if (i === a.s.length - 1 && a.n[i] > a.n[0]) diz('fim'); }
      else if (a.t === 'greve') { const fim = i === a.s.length - 1; if (!i || fim) diz(fim ? 'fim' : 'avisa'); this.ponto(a, s, 4.5, 0); }
      else if (a.t === 'cheia') { a.est = 'enche'; a.t0 = 4; if (i < 2) diz(i ? 'volta' : 'avisa'); }
      else if (a.t === 'pegou') { a.est = 'liga'; a.t0 = 2.6; diz('avisa'); }
      else if (a.t === 'casais' || a.t === 'muda' || a.t === 'tres' || a.t === 'pressa') { if (!i) diz('avisa'); else if (i === 2 && r.outra) diz('meio'); }
      else if (a.t === 'bloco' || a.t === 'quadrilha' || a.t === 'emperra' || a.t === 'nevoa' || a.t === 'turistas' || a.t === 'pisca') diz(i ? 'volta' : 'avisa');
      else if (a.t === 'gols') { if (!i) diz('avisa'); else if (a.pen === s) diz('penaltis'); else if (i === 1 && r.outra) diz('volta'); r.diz('telao'); } else if (a.t === 'ouro') { if (!i) diz('avisa'); else if (i === 2 && r.outra) diz('meio'); }
      else if (a.t === 'musica') { if (!i) diz('avisa'); this.diz(a, 'troca', { b: this.banda(a, s) }); } else if (a.t === 'comboio') { diz('avisa'); a.est = 'chama'; a.t0 = 4; }
      else if (a.t !== 'ensaio' || r.ens && r.outra) diz('avisa'); }
  }
  /* fechou o vermelho do sinal s */
  sinal(s) {
    const { r } = this, ja = a => r.agenda.push({ t: r.t + 1.9, fn: () => this.diz(a, 'comeca') }); // depois da faixa "Fechou! Vende!"
    for (const a of this.l) { if (a.t === 'virada' && s === a.s[0] - 1) r.agenda.push({ t: r.t + 9, fn: () => { r.diz('clima', { c: a.cedo || 'nublado' }); this.diz(a, 'cedo'); } }); if (a.t === 'pegou' && s === a.s[0] - 1) r.agenda.push({ t: r.t + 12, fn: () => this.diz(a, 'cedo') });
      if (a.t === 'comboio') continue; if (a.t === 'ensaio' && r.ensaia && !a.s.includes(s)) { r.ensaia = 0; if (!r.golpe) r.gt = null; }
      if (a.t === 'nevoa') { const era = this.lim; this.lim = a.lim[s - 1] ?? 99; if (a.s.includes(s)) ja(a); else if (this.lim > 90 && era < 90) this.diz(a, a.k ? 'acaba' : 'abre'); continue; }
      if (a.t === 'calma') { if (r.dur - r.ft < TURNO + 8 && s > 1) this.diz(a, 'fim'); continue; } if (a.t === 'pisca' && a.i !== undefined && a.s.indexOf(s) < 0) { if (a.i === a.s.length - 1) this.diz(a, 'acaba'); a.i = undefined; }
      if (a.t === 'cheia' && a.est === 'enche') { a.i = a.s.indexOf(s); if (!a.i) ja(a); a.est = 'cheia'; continue; } a.est = ''; if (!a.s.includes(s)) continue; a.est = 'arma'; a.foi = 0; a.i = a.s.indexOf(s);
      if (a.t === 'emperra') { const f = a.i ? 2 - a.f : a.f = r.r() < .5 ? 0 : 2; this.emperra(a, f); } else if (a.t === 'turistas') { ja(a); this.grupo(a); } else if (a.t === 'gols') { const pen = a.pen === s; a.feitos = 0; a.fila = this.lances(a, s).map((q, i) => ({ ...q, em: pen ? 3.4 + i * 3.3 : 10 + r.r() * 3 })); } else if (a.t === 'pisca') r.diz('pisca', { q: a.i ? 'longo' : 'curto' }); else if (a.t === 'casais' && /^v/.test(a.k || '') || a.t === 'pressa' && a.k === 'vcentro' || a.t === 'tres' && a.k === 'vfeira') a.est = '';
      if (a.t === 'encomenda') a.est = 'vale'; else if (a.t === 'greve') { if (!a.i) ja(a); this.ponto(a, s, 1.5, 1); } else if (a.k === 'xepa') ja(a); else if (a.t === 'estreia') r.peri.t = 5;
      if (a.t === 'virada') { if (!a.i) { r.clima = a.clima; r.ondaT = a.ondaT; r.diz('clima', { c: r.clima }); ja(a); } }
      else if (a.t === 'ensaio' && r.ens && r.outra) { r.gt = r.ens; r.gi = 1; r.gn = 0; r.ensaia = 1; }
      else if (a.t === 'fogos') { r.gq = 17; a.conta = 6; } }
  }
  /* enquanto o ato ocupa a rua, e um pouco depois do bloco, a onda espera a vez */
  segura() { return this.l.some(a => a.t === 'estreia' && this.r.farol < a.s[0] || a.t === 'cheia' && a.est === 'cheia' && this.r.ft < 6 || a.t === 'bloco' && (a.est === 'arma' || a.est === 'marca' || a.est === 'passa' || a.est === 'sede' && this.r.t < a.ate) || a.t === 'excursao' && a.est === 'desce' || a.t === 'fogos' && a.est === 'conta'); }
  /* turistas no alto da ladeira: o mesmo grupo dos dois lados, na mesma altura e querendo as mesmas coisas */
  grupo(a) {
    const { r } = this, L = mistura(a.vem, 2); a.gente = []; L.forEach((item, i) => { const z = -19 - i * 3.1 - r.r() * .8, max = 22 + r.r() * 4; for (const lado of [1, -1]) r.agenda.push({ t: r.t + .8 + i * .9, fn: () => { if (r.fase !== 'vermelho') return; const e = r.poePe({ c: lado > 0 ? 3 : 0, x: lado * 6.45, z, item, mult: 1.3, max, de: { x: lado * 7.1, z: -34 }, rota: [{ x: lado * 6.9, z: z - 1.5 }, { x: lado * 6.45, z }], volta: [{ x: lado * 7.1, z: -35 }] }); e.tur = 1 + a.gente.length % 8; a.gente.push(e); } }); });
  }
  /* quadrilha: desce pelos dois corredores do meio; "olha a cobra" e todo mundo sobe de volta; "é mentira" e desce até o fim. Para um instante antes de cada virada, que é o aviso */
  quadrilha(a, solto, ft, dt) {
    const { r } = this; r.motosN = 0; if (a.est === 'arma') { if (!solto || ft < 2.6) return; a.est = 'marca'; a.t0 = 1.8; this.diz(a, 'comeca'); return; } const vel = v => { for (const g of a.g) { g.vel = v; g.sobe = v < 0 ? 1 : 0; } }, f = () => a.g[0].s - 34;
    if (a.est === 'marca') { if ((a.t0 -= dt) > 0) return; const sem = Math.floor(r.r() * 1e6); a.est = 'desce'; a.g = [1, 2].map(c => ({ id: r.id++, c, s: 1, n: 7, semente: sem + c * 7, bloco: 'quadrilha', vel: 3.5 })); r.turma.push(...a.g); return; }
    if (!a.g || !solto && a.est !== 'fim') { if (a.g) { vel(6.5); for (const g of a.g) g.para = 0; } a.est = 'fim'; return; }
    if (a.est === 'desce' && f() > -14.5) { a.est = 'cobra'; a.t0 = 1; vel(0); for (const g of a.g) g.para = 1; this.diz(a, 'cobra'); mistura(a.vem, 2).forEach((item, i) => { const z = -4 - i * 3.6 - r.r(), max = 17 + r.r() * 5; for (const lado of [1, -1]) r.agenda.push({ t: r.t + .6 + i * .6, fn: () => { if (r.fase !== 'fim') r.poePe({ c: lado > 0 ? 3 : 0, x: lado * 6.45, z, item, mult: 1.25, max, de: { x: lado * 9.6, z }, rota: [{ x: lado * 6.45, z }] }); } }); }); }
    else if (a.est === 'cobra' && (a.t0 -= dt) <= 0) { a.est = 'sobe'; vel(-3.8); for (const g of a.g) g.para = 0; } else if (a.est === 'sobe' && f() < -24) { a.est = 'mentira'; a.t0 = 1; vel(0); for (const g of a.g) g.para = 1; this.diz(a, 'mentira'); }
    else if (a.est === 'mentira' && (a.t0 -= dt) <= 0) { a.est = 'fim'; a.foi = 1; vel(4.2); for (const g of a.g) g.para = 0; }
  }
  /* a procissão não empurra, mas quem entra no meio dela anda no passo dela */
  noCortejo(x, z) { for (const g of this.r.turma) if (g.manso && Math.abs(x - CORR[g.c]) < .5) { const f = g.s - 34; if (z < f + .8 && z > f - g.n * .85 - .4) return true; } return false; }
  /* festival: que banda toca no sinal s, e o que o público dela compra */
  banda(a, s) { let b = a.bandas[0]; a.s.forEach((x, i) => { if (s >= x) b = a.bandas[i]; }); return b; }
  /* o sino bate seis vezes: quem está esperando e quem ainda vai chamar fica com pressa, e a rua ganha mais gente */
  sino(a, solto, ft, dt) {
    const { r } = this; if (!solto) { a.est = ''; return; } if (a.est === 'arma' && ft > a.em - 3) { a.est = 'range'; this.diz(a, 'range'); } if (a.est === 'range' && ft >= a.em) { a.est = 'bate'; a.t0 = 0; a.b = 0; a.foi = 1; this.diz(a, 'comeca'); r.todosPedem(null, 0, 4); for (const l of [r.carros[0], r.carros[1], r.carros[2], r.motos, r.gente]) for (const c of l) for (const p of c.ped) if ((p.est === 'espera' || p.est === 'nasce') && !p.pressa) { const era = p.t; this.apressa(p, p.est === 'nasce' ? Math.min(p.em, 5) : undefined); p.t = p.est === 'espera' ? lim(era, 7.5, p.max) : p.max; } }
    if (a.est === 'bate' && (a.t0 -= dt) <= 0) { if (a.b < 6) { a.b++; a.t0 = .95; this.diz(a, 'toca', { n: a.b }); } else a.est = 'foi'; }
  }
  passo(dt) {
    const { r } = this, solto = r.fase === 'vermelho', ft = r.ft; if (!this.abriu) { this.abriu = 1; this.verde(1); } if (this.lim < 90 || r.v.some(v => v.acao && v.acao.ver || v.fila.some(a => a.ver))) this.olhar(); if (r.ensaia && !solto && !r.golpe) { r.ensaia = 0; r.gt = null; } if (this.mudam.length) this.ideias(dt);
    for (const a of this.l) { if (a.t === 'calma' && !a.foi && solto) { if (!a.disse && ft > 2.5) { a.disse = 1; this.diz(a, 'avisa'); } if (ft >= a.ate) { a.foi = 1; this.diz(a, 'comeca'); } }
      if (a.t === 'farois' && !a.foi && r.t > r.dia.tempo * a.em) { if (r.fase === 'verde' && !a.disse) { a.disse = 1; this.diz(a, 'avisa'); } if (solto && a.disse && ft > 1.8) { a.foi = 1; this.acesa = 1; r.buzinaco = 0; this.diz(a, 'comeca'); } } if (!a.est) continue;
      if (a.t === 'comboio') this.comboio(a, dt); else if (a.t === 'ouro') this.ouro(a, dt); else if (a.t === 'gols') this.gols(a, solto, ft); else if (a.t === 'quadrilha') this.quadrilha(a, solto, ft, dt); else if (a.t === 'sino') this.sino(a, solto, ft, dt); else if (a.t === 'turistas') { if (!solto || r.resta() < 3.2) { a.est = ''; for (const e of a.gente) if (e.ped[0].est === 'espera' || e.est === 'chega') { e.ped[0].est = 'foi'; if (e.est === 'chega') { e.est = 'vai'; e.rota = e.volta; } } this.diz(a, 'acaba'); } }
      if (a.t === 'cheia') this.cheia(a, solto, dt); else if (a.t === 'greve') this.greve(a, solto); else if (a.t === 'pegou') this.pegou(a, dt); else if (a.t === 'encomenda') { if (a.est === 'vale' && !solto) { a.est = 'venceu'; r.diz('encomenda', { i: -1 }); } }
      else if (a.t === 'excursao') this.excursao(a, solto, ft, dt); else if (a.t === 'bloco') this.bloco(a, solto, ft, dt);
      else if (a.t === 'fogos' && solto) { if (ft > 7 && a.est === 'arma') a.est = 'conta'; if (a.est === 'conta') { const n = Math.ceil(12 - ft); if (n !== a.conta && n > 0) { a.conta = n; this.diz(a, 'conta', { n }); } if (n <= 0) { a.est = 'festa'; a.foi = 1; this.diz(a, 'comeca'); r.todosPedem('flor'); } } }
    }
  }
  /* quem vai mudar de ideia: o balão pisca com os dois produtos e troca uma vez só. Enquanto está sendo atendido, não muda */
  ideias(dt) {
    const { r } = this; this.mudam = this.mudam.filter(p => { const m = p.muda; if (!m || p.est === 'feito' || p.est === 'foi') return false; if (p.est !== 'espera') return true; m.t -= dt; if (m.t < 2.4 && !m.pisca) { m.pisca = 1; r.diz('muda', { p }); } if (m.t > 0) return true;
      p.item = m.item; p.paga = m.paga; p.t = Math.min(p.max, p.t + 4); p.trocou = 1; delete p.muda; r.diz('mudou', { p }); return false; });
  }
  /* ponto de ônibus: a turma se junta na calçada (parte no verde, parte no vermelho); no último sinal todos têm pressa */
  ponto(a, s, em, parte) {
    const { r } = this, fim = s === a.s[a.s.length - 1], L = mistura(a.vem, 1).filter((x, i) => i % 3 === 0 === !parte), solo = r.v.length < 2; if (!parte) a.lug = 0;
    L.forEach((item, i) => r.agenda.push({ t: r.t + em + i * .7, fn: () => { if (r.fase === 'fim') return; const n = a.lug++, lado = solo ? n % 3 === 2 ? -1 : 1 : n % 2 ? -1 : 1; let z = -6.2 - (n >> 1) * 1.9 - r.r() * .5; while (r.gente.some(e => e.x * lado > 0 && Math.abs(e.fz - z) < 1.2)) z -= .9;
      const e = r.poePe({ c: lado > 0 ? 3 : 0, x: lado * 6.45, z, item, mult: 1.05, max: 20 + r.r() * 6, de: { x: lado * 9.6, z: z - 2 }, rota: [{ x: lado * 7.3, z: z - .8 }, { x: lado * 6.45, z }], volta: [{ x: lado * 7.3, z: z - .8 }, { x: lado * 9.6, z: z - 2 }], zig: (n >> 1) % 2 * lado }); e.ponto = 1; if (fim) { this.apressa(e.ped[0]); e.ped[0].t = e.ped[0].max += 1; } } }));
  }
  /* acabou a greve: o ônibus parado na rua chama, e quem ficou no ponto embarca antes de abrir */
  greve(a, solto) {
    const { r } = this; if (a.i !== a.s.length - 1 || a.est === 'foi' || !solto) return; const B = r.carros.flat().filter(c => c.exc); if (a.est === 'arma') { if (r.ft < 2 || !B.length || B.some(c => c.v > .1)) return; a.est = 'porta'; this.diz(a, 'volta', { bus: B.map(c => ({ x: c.x, z: c.z - 3 })) }); }
    if (r.resta() > 3.4) return; a.est = 'foi'; for (const e of r.gente) if (e.ponto && (e.est === 'fica' || e.est === 'chega')) { const p = e.ped[0], b = B.find(c => c.x * e.x > 0); if (p.est === 'espera' || p.est === 'nasce') p.est = 'foi'; if (p.est === 'atende') continue; e.est = 'vai'; e.rota = b ? [{ x: Math.sign(e.x) * 5.9, z: b.z - 1.3 }, { x: b.x + Math.sign(e.x) * 1.5, z: b.z - 1.3 }] : e.volta; } this.diz(a, 'acaba');
  }
  /* a água sobe na faixa do meio no verde, traz dois botes que compram dos dois lados e baixa quando abre */
  cheia(a, solto, dt) {
    const { r } = this; if (a.est === 'enche') { if ((a.t0 -= dt) <= 0) this.agua = Math.min(1, this.agua + dt / 4.5); if (r.fase === 'amarelo' && !a.bote) { a.bote = [-6.4, -15.6].map((z, i) => { const c = r.fixar(1, 'bote', -33 - i * 5, TAM.bote[0]); c.vai = z; c.semente = i + a.s.indexOf(r.farol + 1); a.vem && mistura(a.vem, 2).forEach((item, j) => c.ped.push({ id: r.id++, item, paga: this.preco(item, c, 1.25), max: 20 + r.r() * 6, est: 'nasce', em: 1 + i * 2 + j * 4 + r.r() * 2, dz: DZ.bote[j % 2], car: c })); return c; }); } }
    if (a.bote) for (const c of a.bote) if (c.fixo) c.z += (c.vai - c.z) * Math.min(1, dt * 1.6);
    if (a.est === 'cheia' && !solto) { a.est = 'baixa'; for (const c of a.bote || []) { for (const p of c.ped) if (p.est !== 'feito') { if (p.est === 'atende') continue; p.est = 'foi'; } c.fixo = 0; c.leva = r.liberada; c.v = 2; } a.bote = null; this.diz(a, 'acaba'); }
    if (a.est === 'baixa' && (this.agua = Math.max(0, this.agua - dt / 3)) <= 0) a.est = '';
  }
  /* o caminhão enguiçado tosse, pega e vai embora; a faixa dele volta a ter carro */
  pegou(a, dt) { const { r } = this, c = r.carros[1][0]; if (a.est !== 'liga' || (a.t0 -= dt) > 0) return; a.est = 'foi'; if (c && c.fixo) { c.fixo = 0; c.leva = r.liberada; for (const p of c.ped) if (p.est === 'espera' || p.est === 'nasce') p.est = 'foi'; } r.abertas = this.vias(a.s[0]); this.diz(a, 'comeca', { x: 0, z: -7 }); }
  /* o ônibus para, a turma desce pela porta, espera na calçada ao lado e sobe de volta antes de abrir */
  excursao(a, solto, ft, dt) {
    const { r } = this; if (!solto) { a.est = ''; return; }
    if (a.est === 'arma') { const B = r.carros.flat().filter(c => c.exc); if (!B.length || ft < 1.8 || B.some(c => c.v > .1)) return; a.est = 'desce'; a.t0 = 0; a.gente = []; a.fila = B.flatMap(c => mistura(a.vem, B.length).map((item, i) => ({ c, item, i }))).sort((x, y) => x.i - y.i); this.diz(a, 'comeca', { bus: B.map(c => ({ x: c.x, z: c.z - 3 })) }); }
    if (a.est === 'desce') { a.t0 -= dt; if (a.t0 <= 0 && a.fila.length) { const { c, item, i } = a.fila.shift(), lado = c.x > 0 ? 1 : -1, z0 = c.z - 1.3; let z = c.z - 1 - i * 2.2; while (r.gente.some(e => e.x * lado > 0 && Math.abs(e.fz - z) < 1.1)) z -= .8; const porta = { x: c.x + lado * 1.5, z: z0 }; a.gente.push(r.poePe({ c: lado > 0 ? 3 : 0, x: lado * 6.45, z, item, mult: 1.2, max: 17 + r.r() * 5, de: porta, rota: [{ x: lado * 5.9, z: z0 }, { x: lado * 6.45, z }], volta: [{ x: lado * 5.9, z: z0 }, porta], zig: i % 2 * lado })); a.t0 = B2(r.v.length); } if (!a.fila.length) { a.est = 'espera'; a.foi = 1; } }
    if (a.est === 'espera' && (r.resta() < 3.2 || a.gente.every(e => e.sumiu || e.est === 'vai'))) { a.est = ''; for (const e of a.gente) if (e.ped[0].est === 'espera' || e.est === 'chega') { e.ped[0].est = 'foi'; if (e.est === 'chega') { e.est = 'vai'; e.rota = e.volta; } } this.diz(a, 'acaba'); }
  }
  /* dois cordões espelhados, um em cada corredor do meio, vindos do fundo. Atrás ficam foliões com sede nas duas calçadas. Nesse sinal não tem moto: a rua é do bloco */
  bloco(a, solto, ft, dt) {
    const { r } = this; r.motosN = r.turmaN = 0; if (a.est === 'marca' || a.est === 'passa') { if ((a.bate -= dt) <= 0) { a.bate = 2; const p = a.g ? this.perto(1, -4) : null; this.diz(a, 'bate', { v: p ? lim(1 - Math.abs(p.frente) / 45, .35, .9) : .4 }); } } if (a.est === 'arma') { if (!solto || ft < (a.desde || 3)) return; a.est = 'marca'; a.t0 = a.manso ? .5 : 2; a.bate = 2; a.g = null; this.diz(a, 'comeca'); return; }
    if (a.est === 'marca') { if ((a.t0 -= dt) > 0) return; a.est = 'passa'; const sem = Math.floor(r.r() * 1e6), n = a.gente ? a.gente : 7 + a.i * 2, C = a.c ? Array.isArray(a.c[0]) ? a.c[a.i % a.c.length] : a.c : [1, 2]; a.g = C.map(c => ({ id: r.id++, c, s: 2, n, semente: sem + c * 7, bloco: a.quem || 1, manso: a.manso, vel: a.vel })); r.turma.push(...a.g); return; }
    if (a.est === 'passa' && a.g[0].s > (a.manso ? 22 : 35)) { a.est = 'sede'; a.foi = 1; a.ate = r.t + 7; if (a.pedem) r.todosPedem(a.pedem, 0, 6); mistura(a.vem, 2).forEach((item, i) => r.agenda.push({ t: r.t + i * .7, fn: () => { if (r.fase === 'fim') return; const max = 16 + r.r() * 5, z = -3 - i * 4 - r.r() * 1.5; for (const lado of [1, -1]) r.poePe({ c: lado > 0 ? 3 : 0, x: lado * 6.45, z, item, mult: 1.3, max, de: { x: lado * 1.8, z: .9 }, rota: [{ x: lado * 5.4, z: .9 }, { x: lado * 6.45, z }], volta: [{ x: lado * 9.6, z }] }); } })); this.diz(a, 'sede'); }
  }
  /* quanto falta para o cordão do corredor c chegar em z: negativo é que já passou inteiro */
  perto(c, z) { const g = this.r.turma.find(q => q.bloco && q.c === c); if (!g) return null; if (g.manso) return null; const f = g.s - 34; return { frente: z - f, fundo: z - f + g.n * .85, sobe: g.sobe }; }
}
const B2 = n => n > 1 ? .28 : .5; // de quanto em quanto tempo desce um
/* {agua: 4, picole: 2} dividido em partes, um de cada vez: água, picolé, água */
const mistura = (vem, partes) => Object.entries(vem).flatMap(([k, n]) => Array.from({ length: Math.round(n / partes) }, (x, j) => [j, k])).sort((x, y) => x[0] - y[0]).map(x => x[1]);
if (typeof module !== 'undefined') module.exports = { Atos, ATOS_FALA, ATOS_FAIXA, GOL_FAIXA, CASAL_PAGA, PRESSA_PAGA };
