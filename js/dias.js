'use strict';
/* OLHA A ÁGUA! · dias.js — produtos, elenco, roupas, habilidades, golpes, mundos e fases. Só dados, em português.
   A tradução é feita na hora de mostrar, por _() em idioma.js. As conversas ficam em conversas.js. */
const ITENS = {
  agua:     { nome: 'Água', pl: 'águas', custo: 1, preco: 4, grito: 'Olha a água!' },
  bala:     { nome: 'Bala', pl: 'balas', custo: 1, preco: 3, grito: 'Olha a bala!' },
  pano:     { nome: 'Pano de prato', pl: 'panos de prato', custo: 3, preco: 9, grito: 'Olha o pano!' },
  picole:   { nome: 'Picolé', pl: 'picolés', custo: 2, preco: 7, grito: 'Olha o picolé!', perde: 'derrete' },
  guarda:   { nome: 'Guarda-chuva', pl: 'guarda-chuvas', custo: 8, preco: 20, grito: 'Olha a chuva!' },
  oculos:   { nome: 'Óculos de sol', pl: 'óculos de sol', custo: 7, preco: 18, grito: 'Olha o óculos!' },
  bandeira: { nome: 'Bandeira', pl: 'bandeiras', custo: 5, preco: 15, grito: 'Olha a bandeira!' },
  carreg:   { nome: 'Carregador', pl: 'carregadores', custo: 10, preco: 25, grito: 'Olha o carregador!' },
  flor:     { nome: 'Rosa', pl: 'rosas', custo: 5, preco: 14, grito: 'Olha a flor!', perde: 'murcha' },
  morango:  { nome: 'Morango', pl: 'caixas de morango', custo: 3, preco: 10, grito: 'Olha o morango!', perde: 'amassa' },
  paoqueijo: { nome: 'Pão de queijo', pl: 'pães de queijo', custo: 2, preco: 8, grito: 'Olha o pão de queijo!', perde: 'esfria' },
  amendoim: { nome: 'Amendoim', pl: 'cones de amendoim', custo: 1, preco: 6, grito: 'Olha o amendoim!' },
  docedeleite: { nome: 'Doce de leite', pl: 'doces de leite', custo: 4, preco: 13, grito: 'Olha o doce!' },
};
const ORDEM = Object.keys(ITENS);

/* ---------- elenco: qualquer um pode ser você ou o rival ---------- */
const ELENCO_JOGO = {
  dinho:  { nome: 'Dinho', g: 'm', cor: '#1c74e0', idade: 24, dom: 'Faz de tudo', txt: 'Vender em sequência rende 15% mais bônus. Corre 7% mais.', fx: j => { j.embalo *= 1.15; j.vel *= 1.07; } },
  keila:  { nome: 'Keila', g: 'f', cor: '#e4002b', idade: 26, dom: 'Mão rápida', txt: 'Atende 28% mais rápido. Corre 3% mais.', fx: j => { j.serve *= .72; j.vel *= 1.03; } },
  nanda:  { nome: 'Nanda', g: 'f', cor: '#7a4be0', idade: 19, dom: 'Pé ligeiro', txt: 'Corre 18% mais, mas carrega 1 produto a menos.', fx: j => { j.vel *= 1.18; j.cap -= 1; } },
  bira:   { nome: 'Seu Bira', g: 'm', cor: '#0a8f4d', idade: 62, dom: 'Boa prosa', txt: 'Freguês espera 25% mais e dá mais gorjeta. Corre 6% menos.', fx: j => { j.pac *= 1.25; j.gorjeta += .15; j.vel *= .94; } },
  cleide: { nome: 'Cleide', g: 'f', cor: '#ff7a2f', idade: 48, dom: 'Braço forte', txt: 'Carrega 1 produto a mais e não derruba nada. Corre 3% menos.', fx: j => { j.cap += 1; j.firme = true; j.vel *= .97; } },
  zeca:   { nome: 'Zeca', g: 'm', cor: '#f2b600', idade: 30, dom: 'Voz de rádio', txt: 'O grito dele chama 2 clientes a mais. Corre 7% mais.', fx: j => { j.gritoN += 2; j.vel *= 1.07; } },
  julia:  { nome: 'Júlia', g: 'f', cor: '#0d8c9c', idade: 21, dom: 'Boa de conta', txt: 'Vende tudo 5% mais caro e compra roupa 10% mais barato.', fx: j => { j.mult *= 1.055; j.desconto *= .9; } },
  leo:    { nome: 'Léo', g: 'm', cor: '#6f9a12', idade: 22, dom: 'Levanta rápido', txt: 'Caiu, levanta na metade do tempo. Corre 5% mais.', fx: j => { j.folego *= .5; j.vel *= 1.05; } },
};

/* ---------- especial: cada personagem tem o seu. Enche com o tempo e com vendas, avisa 1,5 segundo no chão e atordoa quem ficou no círculo.
   O tempo do atordoamento é igual para todos; muda o jeito (fx, desenhado em efeitos.js) e o bônus de quem usou (rua.js, bonus) ---------- */
const ESPECIAL = {
  dinho:  { fx: 'gelo',  nome: 'Água gelada', txt: 'Congela quem estiver perto e puxa 1 produto do isopor para a sua caixa.', diz: 'Congelou!' },
  keila:  { fx: 'raio',  nome: 'Mão elétrica', txt: 'Dá um choque em quem estiver perto. Suas próximas 3 vendas saem na hora.', diz: 'Choque!' },
  nanda:  { fx: 'vento', nome: 'Pé de vento', txt: 'Um redemoinho roda quem estiver perto. Você dispara por um instante.', diz: 'Rodou!' },
  bira:   { fx: 'sono',  nome: 'Conversa mole', txt: 'Quem estiver perto cai no sono. Suas próximas 2 vendas valem 25% mais.', diz: 'Dormiu!' },
  cleide: { fx: 'chinelo', nome: 'Chinelada', txt: 'Um chinelo gigante achata quem estiver perto. Você fica protegida da próxima batida e vende uma 20% mais caro.', diz: 'Achatou!' },
  zeca:   { fx: 'som',   nome: 'Som na caixa', txt: 'Quem estiver perto não para de dançar. A música chama 2 clientes a mais.', diz: 'Dançou!' },
  julia:  { fx: 'conta', nome: 'Conta de cabeça', txt: 'Embaralha quem estiver perto com números. Suas próximas 2 vendas valem 15% mais.', diz: 'Deu nó!' },
  leo:    { fx: 'bola',  nome: 'Bolada', txt: 'Chuta uma bola em quem estiver perto. Você ganha 1 de embalo.', diz: 'Bolada!' },
};
const ESP = { raio: 6, aviso: 1.5, dura: 1.7, tempo: 55, venda: .09, tombo: .12 }, STUNS = Object.values(ESPECIAL).map(e => e.fx);

/* ---------- roupas e equipamentos: cada nível muda o visual e o jogo ---------- */
const EQUIP = {
  pes:    { nome: 'Calçado', nv: [['Chinelo', 0, 'É o que tem.'], ['Tênis de pano', 90, 'Corre 10% mais.'], ['Tênis de corrida', 420, 'Corre 22% mais.'], ['Patins', 1500, 'Corre 36% mais.']], fx: (j, n) => { j.vel *= [1, 1.10, 1.22, 1.36][n]; } },
  roupa:  { nome: 'Roupa', nv: [['Roupa rasgada', 0, 'Já viu dias melhores.'], ['Roupa nova', 70, 'Gorjeta 15 pontos maior.'], ['Uniforme', 380, 'Gorjeta maior e atende 15% mais rápido.'], ['Traje de festa', 1450, 'Tudo do uniforme e vende 12% mais caro.']], fx: (j, n) => { j.gorjeta += [0, .15, .2, .25][n]; if (n > 1) j.serve *= .85; if (n > 2) j.mult *= 1.12; } },
  cabeca: { nome: 'Cabeça', nv: [['Nada', 0, 'Sol na moleira.'], ['Boné da sorte', 60, 'Freguês espera 12% mais.'], ['Chapéu de palha', 320, 'Freguês espera 25% mais.'], ['Chapéu guarda-sol', 1100, 'Espera 35% mais e atrai 1 cliente.']], fx: (j, n) => { j.pac *= [1, 1.12, 1.25, 1.35][n]; if (n > 2) j.clientes += 1; } },
  caixa:  { nome: 'Caixa', nv: [['Caixa de papelão', 0, 'Leva 4 produtos.'], ['Isopor', 80, 'Leva 6 produtos.'], ['Isopor grande', 400, 'Leva 8 produtos.'], ['Mochila térmica', 1350, 'Leva 10 e o picolé não derrete.']], fx: (j, n) => { j.cap += n * 2; if (n > 2) j.gelo = true; } },
  grito:  { nome: 'Voz', nv: [['No gogó', 0, 'Chama 2 clientes.'], ['Cone de cartolina', 70, 'Chama 3 clientes.'], ['Megafone', 380, 'Chama 4 e grita 2 vezes por sinal.'], ['Caixa de som', 1250, 'Chama 5 e grita 3 vezes por sinal.']], fx: (j, n) => { j.gritoN += n; if (n > 1) j.gritos += n - 1; } },
  colete: { nome: 'Colete', nv: [['Sem colete', 0, ''], ['Colete refletivo', 200, 'Moto freia quando te vê.']], fx: (j, n) => { if (n) j.colete = true; } },
  pix:    { nome: 'Plaquinha', nv: [['Só dinheiro', 0, ''], ['Plaquinha do Pix', 340, 'Tudo rende 10% a mais.']], fx: (j, n) => { if (n) j.mult *= 1.1; } },
};
const SLOTS = Object.keys(EQUIP);

/* ---------- habilidades: 1 uso por sinal vermelho, 2 no segundo nível. Na campanha, cada chefe vencido libera uma ---------- */
const HABIL = {
  mao:      { nome: 'Mão leve', preco: [120, 460], txt: 'As próximas 3 vendas saem na hora.', boa: 1 },
  pique:    { nome: 'Pique', preco: [90, 420], txt: 'Dispara por 4 segundos.', boa: 1 },
  figa:     { nome: 'Figa', preco: [110, 450], txt: 'Bloqueia a próxima batida ou sabotagem.', boa: 1 },
  simpatia: { nome: 'Simpatia', preco: [150, 560], txt: 'Por 6 segundos ninguém perde a paciência.', boa: 1 },
  banana:   { nome: 'Casca de banana', preco: [120, 480], txt: 'Deixe no corredor. Quem pisar, cai.', ataque: 1 },
  chiclete: { nome: 'Chiclete', preco: [140, 520], txt: 'Gruda o adversário e deixa lento.', ataque: 1 },
  buzina:   { nome: 'Buzina a ar', preco: [180, 640], txt: 'Atordoa o adversário que estiver perto.', ataque: 1, boa: 1 },
};
const HABS = Object.keys(HABIL);

/* ---------- jeitinhos: um grátis no fim da fase ---------- */
const MELHORIAS = [
  { id: 'troco', nome: 'Troco na mão', txt: 'Atende cada cliente 20% mais rápido.', max: 2, fx: j => j.serve *= .8 },
  { id: 'cafe', nome: 'Café pro Seu Semá', txt: 'Ele segura o vermelho 3 segundos a mais.', max: 2, fx: j => j.extra += 3 },
  { id: 'sorriso', nome: 'Sorriso de campanha', txt: 'Gorjeta 15 pontos maior.', max: 2, fx: j => j.gorjeta += .15 },
  { id: 'prosa', nome: 'Boa conversa', txt: 'Os clientes esperam 15% mais tempo.', max: 2, fx: j => j.pac *= 1.15 },
  { id: 'embalo', nome: 'Embalado', txt: 'Vender em sequência vale o dobro de bônus.', max: 1, fx: j => j.embalo *= 2 },
  { id: 'sangue', nome: 'Sangue frio', txt: 'Venda com o verde já aberto paga o triplo.', max: 1, fx: j => j.noVerde = 3 },
  { id: 'placa', nome: 'Placa pintada', txt: 'Um cliente a mais em cada sinal.', max: 3, fx: j => j.clientes += 1 },
  { id: 'joca', nome: 'Sobrinho Joca', txt: 'Quando um produto acaba na mão, ele joga mais 2.', max: 1, fx: j => j.joca = true },
  { id: 'pechincha', nome: 'Amigo do Gilmar', txt: 'Mercadoria no depósito 20% mais barata.', max: 1, fx: j => j.compra *= .8 },
  { id: 'desconto', nome: 'Freguês da Neuza', txt: 'Roupas e habilidades 15% mais baratas.', max: 1, fx: j => j.desconto *= .85 },
  { id: 'capa', nome: 'Capa de chuva', txt: 'Chuva não atrasa mais você.', max: 1, fx: j => j.capa = true },
  { id: 'folego', nome: 'Fôlego de atleta', txt: 'Você se recupera de tombo na metade do tempo.', max: 1, fx: j => j.folego *= .5 },
];

const VISUAL0 = () => ({ pes: 0, roupa: 0, colete: 0, cabeca: 0, caixa: 0, grito: 0, pix: 0 });
/* perfil = { quem, equip, hab, tem } → números que a rua usa */
function montarJogador(p) {
  const j = { quem: p.quem, dinheiro: 0, estoque: {}, mao: [], cap: 4, vel: 5.35, serve: .82, gritos: 1, gritoN: 2, extra: 0, mult: 1, gorjeta: .2, pac: 1, embalo: 1, gelo: false, colete: false, noVerde: 2, clientes: 0, joca: false, compra: 1, desconto: 1, capa: false, folego: 1, firme: false, hab: { ...(p.hab || {}) }, tem: { ...(p.tem || {}) } };
  ELENCO_JOGO[p.quem].fx(j); for (const s of SLOTS) EQUIP[s].fx(j, (p.equip && p.equip[s]) || 0);
  for (const m of MELHORIAS) for (let i = 0; i < ((p.tem && p.tem[m.id]) || 0); i++) m.fx(j); return j;
}

/* ---------- golpes: um por chefe, só no duelo final. Todos avisam 1,5 segundo antes ---------- */
const GOLPES = {
  arrastao: { nome: 'Arrastão', txt: 'Vai atender 3 clientes sem parar.', resp: 'Chegue antes em um deles.' },
  rasante:  { nome: 'Rasante', txt: 'Vai cruzar este corredor de patins.', resp: 'Troque de corredor ou encoste num carro.' },
  promocao: { nome: 'Promoção', txt: '3 clientes vão querer o que ele tem na mão.', resp: 'Grite agora para anular.' },
  caixote:  { nome: 'Caixote', txt: 'Vai fechar a sua passagem por 8 segundos.', resp: 'Passe antes ou dê a volta.' },
  leilao:   { nome: 'Leilão', txt: 'Um cliente vai pagar 4 vezes mais.', resp: 'Corra para o balão dourado.' },
  raca:     { nome: 'Raça', txt: 'Se cair agora, levanta e corre mais.', resp: 'Não sabote enquanto brilhar.' },
  prosa:    { nome: 'Prosa', txt: 'Vai segurar 2 clientes só na conversa.', resp: 'Venda 2 seguidos em outros carros.' },
};
const GOLPE_DE = { keila: 'arrastao', nanda: 'rasante', zeca: 'promocao', cleide: 'caixote', julia: 'leilao', leo: 'raca', bira: 'prosa' };

/* ---------- mundos ---------- */
const BASE_CARROS = { hatch: 5, sedan: 4, fusquinha: 2, taxi: 2, picape: 2, suv: 2, van: 1 };
/* chefe: quem manda no mundo (se for você, entra o Dinho) · hab: o que a vitória libera na Neuza · verba: com quanto ele chega vestido
   nivel: esperteza · regra: o que o lugar tem de próprio (rende só acerta a meta da dupla) */
const MUNDOS = [
  { id: 'avenida', nome: 'Avenida', lugar: 'avenida', chefe: 'keila', hab: 'mao', verba: 170, nivel: 0.3, rival: 4, novo: 'Motos no corredor', regra: {} },
  { id: 'orla', nome: 'Orla', lugar: 'orla', chefe: 'nanda', hab: 'pique', verba: 900, nivel: 0.6, rival: 2, novo: 'Banhista paga mais. A onda pega o corredor da praia e, na mesma hora, o pelotão de bicicletas pega o outro', regra: { onda: 1 } },
  { id: 'centro', nome: 'Centro', lugar: 'centro', chefe: 'zeca', hab: 'buzina', verba: 2300, nivel: 0.7, rival: 2, novo: 'O bonde ocupa a faixa do meio, e o rapa pega quem estiver correndo', regra: { bonde: 1, rapa: 1 } },
  { id: 'feira', nome: 'Feira livre', lugar: 'feira', chefe: 'cleide', hab: 'chiclete', verba: 3300, nivel: 0.69, rival: 2, novo: 'Barracas numa faixa, fregueses a pé até com o sinal aberto e guerra de tomate', regra: { feira: 1, pes: 3, tomate: 1 } },
  { id: 'pedagio', nome: 'Pedágio', lugar: 'pedagio', chefe: 'julia', hab: 'figa', verba: 6500, nivel: 0.84, rival: 2, novo: 'Sem semáforo: cada cancela abre na sua hora', regra: { pedagio: 1, motos: 0, rende: .72 } },
  { id: 'estadio', nome: 'Estádio', lugar: 'estadio', chefe: 'leo', hab: 'banana', verba: 8800, nivel: 0.89, rival: 2, novo: 'A torcida empurra, e no gol todo mundo pede junto', regra: { torcida: 1, gol: 1 } },
  { id: 'ladeira', nome: 'Ladeira histórica', lugar: 'ladeira', chefe: 'bira', hab: 'simpatia', verba: 11000, nivel: 0.94, rival: 2, novo: 'Subir é lento, descer é rápido, e o que cai rola', regra: { ladeira: 1 } },
  { id: 'reta', nome: 'Reta final', lugar: 'avenida', chefe: null, hab: null, verba: 13500, nivel: .97, rival: 0, novo: 'De volta para onde tudo começou', regra: {} },
];
const CA = (x = {}) => ({ ...BASE_CARROS, ...x });
/* fases de cada mundo; a sexta é o duelo final. ini/noite: hora do dia · verm: segundos de sinal fechado · pedidos: clientes por sinal */
const FASES = [
  [ // Avenida
    { nome: 'Primeiro farol', clima: 'sol', farois: 4, verm: 27, pedidos: 7, quer: { agua: 6, bala: 4 }, motos: 0, carros: { hatch: 6, sedan: 4, fusquinha: 2 }, jornal: 'Tempo bom. Quem tá no carro quer água e uma balinha.' },
    { nome: 'Corredor de moto', clima: 'sol', farois: 4, verm: 27, pedidos: 8, quer: { agua: 5, bala: 3, pano: 3 }, motos: 1, carros: CA(), jornal: 'Motoboys batem recorde de entregas. Cuidado no corredor.' },
    { nome: 'Calorão', clima: 'calor', farois: 5, verm: 27, pedidos: 9, quer: { agua: 7, picole: 5, bala: 1, pano: 1 }, motos: 1, carros: CA({ onibus: 2 }), jornal: 'Termômetro marca 39 graus. Picolé some rápido, na venda e no asfalto.' },
    { nome: 'Pé-d\'água', clima: 'chuva', farois: 5, verm: 27, pedidos: 9, quer: { guarda: 4, bala: 4, pano: 4, agua: 1 }, motos: 1, carros: CA({ onibus: 1 }), meta: 240, paga: 'Fiado do Gilmar', jornal: 'Chuva o dia todo. Ninguém lembrou do guarda-chuva.' },
    { nome: 'Dia de jogo', clima: 'sol', evento: 'jogo', farois: 5, verm: 27, pedidos: 12, quer: { bandeira: 5, agua: 4, picole: 2, bala: 2 }, motos: 1, carros: CA({ van: 3, picape: 3 }), jornal: 'Hoje tem jogo! A avenida amanheceu de verde e amarelo, e todo mundo quer bandeira.' },
    { nome: 'Vidro fumê', clima: 'nublado', farois: 5, verm: 28, pedidos: 13, quer: { carreg: 4, agua: 3, bala: 2, pano: 2 }, motos: 2, carros: { suv: 7, sedan: 4, hatch: 3, taxi: 4 }, jornal: 'Congresso na cidade. Muita gente de fora, celular sem bateria.' },
  ], [ // Orla
    { nome: 'Verão na orla', clima: 'sol', farois: 5, verm: 27, pedidos: 12, quer: { oculos: 4, picole: 4, agua: 4, bala: 1 }, motos: 1, carros: CA({ van: 3 }), atos: [{ t: 'mansa' }], jornal: 'Abriu a temporada. Areia cheia, avenida da praia também.' },
    { nome: 'Farofa e engarrafamento', clima: 'calor', farois: 5, verm: 28, pedidos: 13, quer: { picole: 6, agua: 6, bala: 3 }, motos: 2, carros: CA({ van: 5, onibus: 3 }), atos: [{ t: 'excursao', um: [3, 4], vem: { agua: 3, picole: 3 }, menos: 4 }], jornal: 'Excursões lotam a orla. Ninguém trouxe gelo que chegue.' },
    { nome: 'Luau', evento: 'luau', clima: 'sol', noite: 1, farois: 5, verm: 27, pedidos: 14, quer: { flor: 5, agua: 3, carreg: 3, bala: 2 }, motos: 2, carros: CA({ taxi: 5 }), semAto: { jornal: 'Violão na areia e lua cheia. Casal que briga compra flor, casal que não briga também.' }, atos: [{ t: 'casais', s: [2, 3, 4, 5], n: [2, 3, 3, 4] }], jornal: 'Violão na areia e lua cheia. Casal que briga compra flor, casal que não briga também. E os dois sempre querem mais uma coisa.' },
    { nome: 'Ressaca do mar', clima: 'sol', farois: 5, verm: 27, pedidos: 14, quer: { oculos: 6, picole: 4, agua: 2 }, motos: 1, carros: CA({ suv: 4 }), atos: [{ t: 'virada', s: [3, 4, 5], clima: 'temporal', ondaT: 11, quer: { guarda: 6, pano: 4, carreg: 2 } }], jornal: 'Amanhece com sol de rachar. Pescador antigo recolheu a rede e jura que o mar vira antes do almoço.',
      semAto: { clima: 'temporal', ondaT: 11, quer: { guarda: 5, pano: 5, carreg: 2, bala: 2 }, jornal: 'Ondas invadem o calçadão. Pano seco vale ouro.' } },
    { nome: 'Bloco na rua', clima: 'calor', evento: 'bloco', farois: 5, verm: 27, pedidos: 15, quer: { agua: 7, oculos: 4, picole: 4, bala: 2 }, motos: 2, carros: CA({ van: 4, onibus: 2 }), esperto: .12, semAto: { jornal: 'O bloco saiu e a avenida parou. Folião tem sede.' }, atos: [{ t: 'bloco', s: [3, 5], vem: { agua: 4, picole: 2 }, menos: 0 }, { t: 'ensaio', s: [4] }], jornal: 'O bloco saiu e a avenida parou. Folião tem sede, e quem sai da frente vende atrás.' },
    { nome: 'Virada do ano', clima: 'sol', noite: 1, evento: 'virada', farois: 5, verm: 28, pedidos: 15, quer: { flor: 6, agua: 4, carreg: 3, bala: 2 }, motos: 2, carros: CA({ taxi: 6 }), meiaNoite: 1, semAto: { meiaNoite: 0, jornal: 'Um milhão de pessoas na praia, e todas querem uma flor branca. Só tem vermelha.' }, atos: [{ t: 'fogos', s: [5], vem: { flor: 7 } }], jornal: 'Um milhão de pessoas na praia, e à meia-noite todas querem uma flor branca. Só tem vermelha.' },
  ], [ // Centro
    { nome: 'Hora do rush', clima: 'nublado', farois: 5, verm: 28, pedidos: 14, quer: { carreg: 4, agua: 4, bala: 4, pano: 1 }, motos: 3, carros: CA({ taxi: 6, onibus: 3 }), atos: [{ t: 'pressa', s: [2, 3, 4, 5], n: [3, 3, 3, 6] }], jornal: 'Centro travado antes das oito. Bateria e paciência acabando.' },
    { nome: 'Greve de ônibus', clima: 'nublado', farois: 5, verm: 28, pedidos: 15, quer: { agua: 4, carreg: 3, bala: 3, pano: 2, oculos: 1, guarda: 1 }, motos: 5, carros: { hatch: 6, sedan: 4, taxi: 6, suv: 3, picape: 3, caminhao: 2 }, atos: [{ t: 'greve', s: [2, 3, 4, 5], vem: { agua: 4, bala: 2 }, menos: 8 }], semAto: { jornal: 'Ônibus parados, bonde lotado. Moto pra todo lado.' }, jornal: 'Ônibus parados, bonde lotado e gente esperando no ponto com sede. Moto pra todo lado.' },
    { nome: 'Volta às aulas', clima: 'calor', farois: 5, verm: 27, pedidos: 16, quer: { bala: 6, picole: 5, agua: 4, carreg: 1 }, motos: 2, carros: CA({ van: 8, onibus: 2 }), escolar: 1, atos: [{ t: 'muda', s: [2, 3, 4, 5], n: [3, 4, 4, 5] }], jornal: 'Vans escolares lotadas. Criança quer bala, motorista quer paz.' },
    { nome: 'Dia dos namorados', evento: 'namorados', clima: 'sol', noite: 1, farois: 5, verm: 27, pedidos: 16, quer: { flor: 8, bala: 4, agua: 2, carreg: 1 }, motos: 3, carros: CA({ taxi: 6, suv: 4 }), atos: [{ t: 'casais', k: 'atrasado', s: [2, 3, 4, 5], n: [1, 2, 2, 3], com: 'bala' }, { t: 'pressa', k: 'corre', s: [2, 3, 4, 5], n: [2, 2, 3, 3], item: 'flor' }], jornal: 'Todo mundo atrasado e de mão vazia.' },
    { nome: 'Alagou', clima: 'temporal', farois: 5, verm: 28, pedidos: 16, quer: { guarda: 7, pano: 4, carreg: 4, bala: 2 }, motos: 2, carros: CA({ suv: 6, caminhao: 2 }), atos: [{ t: 'cheia', s: [2, 4], vem: { guarda: 3, pano: 1 }, menos: 5 }, { t: 'ensaio', s: [3] }], semAto: { jornal: 'Choveu o mês inteiro em uma hora. Guarda-chuva virou artigo de luxo.' }, jornal: 'Choveu o mês inteiro em uma hora. A faixa do meio virou rio, e tem gente indo trabalhar de bote.' },
    { nome: 'Queima de estoque', evento: 'liquida', clima: 'sol', farois: 5, verm: 28, pedidos: 17, quer: { pano: 5, oculos: 4, carreg: 4, bala: 3, agua: 3 }, motos: 3, carros: CA({ van: 3, picape: 3, caminhao: 2 }), atos: [{ t: 'encomenda', s: [2, 4, 5], item: ['pano', 'carreg', 'oculos'], n: [3, 3, 4], vale: [30, 45, 65] }], esperto: -.07, semAto: { jornal: 'Todo o comércio em promoção. Se é barato, sai.' }, jornal: 'Todo o comércio em promoção. Se é barato, sai. O Gilmar também entrou, e paga prêmio por encomenda.' },
  ], [ // Feira livre
    { nome: 'Dia de feira', clima: 'sol', ini: .2, farois: 5, verm: 27, pedidos: 11, quer: { morango: 5, agua: 4, bala: 2, pano: 2 }, motos: 1, carros: CA({ picape: 4 }), atos: [{ t: 'estreia', s: [2] }], jornal: 'Pastel, caldo de cana e uma faixa a menos na rua. O freguês veio a pé.' },
    { nome: 'Chuva na lona', clima: 'chuva', farois: 5, verm: 27, pedidos: 11, quer: { guarda: 6, pano: 4, bala: 2, morango: 1 }, motos: 1, carros: CA(), atos: [{ t: 'virada', k: 'seca', s: [4, 5], clima: 'sol', cedo: 'chuva', entra: 'nublado', quer: { morango: 8, agua: 3, pano: 2 }, menos: -5 }], semAto: { quer: { guarda: 5, morango: 3, pano: 4, bala: 2 }, jornal: 'A lona segura a chuva. A dona Neuza, não.' }, jornal: 'A lona segura a chuva. A dona Neuza, não. O homem do tempo jura que abre o sol antes do fim da feira.' },
    { nome: 'Caminhão quebrado', clima: 'nublado', farois: 5, verm: 28, pedidos: 8, pes: 6, quebrado: 1, quer: { agua: 5, morango: 5, pano: 2, carreg: 2 }, motos: 1, carros: CA(), atos: [{ t: 'pegou', s: [5], menos: -5, mais: { agua: 1, morango: 1 } }], jornal: 'Caminhão de laranja enguiçou na feira. Sobrou uma faixa para os carros.' },
    { nome: 'Feira noturna', clima: 'sol', noite: 1, evento: 'noturna', farois: 5, verm: 27, pedidos: 12, quer: { morango: 5, flor: 4, agua: 3, carreg: 2 }, motos: 2, carros: CA({ taxi: 4 }), atos: [{ t: 'tres', s: [2, 3, 4, 5], n: [1, 2, 2, 3], pe: 1, menos: 2, mais: { morango: 3, flor: 2, agua: 2 } }], jornal: 'Luz de lampadinha e fila no pastel. Casal passeando compra sem pensar.' },
    { nome: 'Xepa', clima: 'calor', evento: 'xepa', farois: 5, verm: 26, pedidos: 12, pes: 5, quer: { morango: 7, agua: 4, picole: 3, pano: 2 }, motos: 2, carros: CA({ picape: 5 }), atos: [{ t: 'ensaio', s: [4] }, { t: 'tres', k: 'xepa', s: [5], todos: 1, por: .5, mais: { morango: 7, agua: 4, picole: 3, pano: 2 } }], semAto: { jornal: 'Fim de feira. Quem deixou para o final quer barato, e quer agora.' }, jornal: 'Fim de feira. Quem deixou para o final quer barato, e quer três de cada. Guarde mercadoria.' },
    { nome: 'Rainha da feira', clima: 'sol', farois: 5, verm: 28, pedidos: 13, pes: 4, quer: { morango: 6, agua: 4, oculos: 3, pano: 3 }, motos: 2, carros: CA({ picape: 4 }), atos: [{ t: 'encomenda', k: 'rainha', s: [2, 3, 4, 5], item: ['agua', 'morango', 'oculos', 'morango'], n: [3, 4, 3, 5], vale: [25, 30, 40, 60] }], esperto: -.06, semAto: { jornal: 'Concurso na feira: hoje se escolhe quem vende mais no grito e na perna.' }, jornal: 'Concurso na feira: a cada sinal, um produto. Quem vende primeiro ganha prêmio, e quem vende mais ganha a coroa.' },
  ], [ // Pedágio
    { nome: 'Véspera de feriado', clima: 'sol', tempo: 150, pedidos: 14, quer: { paoqueijo: 6, agua: 5, bala: 3 }, carros: CA({ van: 4 }), atos: [{ t: 'calma', ate: 42, vapt: 1.7 }], semAto: { jornal: 'A cidade inteira resolveu descer a serra. Três cancelas e nenhuma paciência.' }, jornal: 'A cidade inteira resolveu descer a serra. Quem saiu cedo ainda pega a cancela com preguiça.' },
    { nome: 'Cancela emperrada', clima: 'nublado', tempo: 155, emperra: 1, pedidos: 15, quer: { paoqueijo: 6, agua: 4, carreg: 3, bala: 2 }, carros: CA({ van: 3 }), atos: [{ t: 'emperra', s: [2, 4] }], semAto: { jornal: 'Uma cancela emperrou. Quem está parado há uma hora compra qualquer coisa.' }, jornal: 'Uma cancela emperrou, e o técnico já vem. Quem fica preso na fila paga mais por qualquer coisa.' },
    { nome: 'Comboio de caminhão', clima: 'calor', tempo: 160, pedidos: 14, quer: { agua: 6, paoqueijo: 6, oculos: 3 }, carros: { caminhao: 4, picape: 5, hatch: 5, van: 3, onibus: 2 }, atos: [{ t: 'comboio', s: [3], n: 4, dura: 30, por: .8, mais: { paoqueijo: 5, agua: 5 } }], semAto: { carros: { caminhao: 6, picape: 4, hatch: 4, van: 3, onibus: 2 }, jornal: 'Safra na estrada. Caminhoneiro acorda cedo e toma café duas vezes.' }, jornal: 'O comboio da safra passa hoje. Caminhoneiro leva um para agora, um para depois e um para o santo.' },
    { nome: 'Neblina na serra', clima: 'neblina', tempo: 160, pedidos: 15, quer: { paoqueijo: 7, carreg: 4, pano: 4 }, carros: CA({ suv: 4 }), atos: [{ t: 'nevoa', s: [2, 4], lim: [99, 9, 99, 7.5, 99] }], semAto: { jornal: 'Ninguém enxerga o carro da frente, mas todo mundo sente o cheiro do pão de queijo.' }, jornal: 'A neblina vai e vem. Quando fecha, só se ouve a buzina e só se sente o cheiro do pão de queijo.' },
    { nome: 'Volta do feriadão', clima: 'sol', noite: 1, tempo: 165, pedidos: 16, quer: { agua: 5, paoqueijo: 5, carreg: 4, bala: 3 }, carros: CA({ van: 8, onibus: 2 }), atos: [{ t: 'casais', k: 'familia', s: [2, 3, 4, 5], n: [0, 0, 0, 0] }, { t: 'ensaio', s: [4] }], semAto: { carros: CA({ van: 6, onibus: 3 }), jornal: 'Todo mundo volta na mesma hora. Criança com fome, celular sem bateria.' }, jornal: 'Todo mundo volta na mesma hora. Família na van pede dois de uma vez, um na frente e um atrás.' },
    { nome: 'Troco exato', clima: 'sol', tempo: 170, pedidos: 14, quer: { paoqueijo: 6, agua: 4, oculos: 4, bala: 3 }, carros: CA({ suv: 5 }), atos: [{ t: 'ouro', s: [2, 3, 4, 5] }], semAto: { pedidos: 16, jornal: 'Dia de pagamento na estrada. Quem erra o troco, perde o freguês.' }, jornal: 'Dia de pagamento na estrada. Cai o dinheiro e três chamam ao mesmo tempo. Quem escolhe mal, perde o freguês.' },
  ], [ // Estádio
    { nome: 'Preliminar', clima: 'sol', evento: 'jogo', farois: 5, verm: 27, pedidos: 15, quer: { amendoim: 6, agua: 5, bandeira: 3 }, motos: 2, carros: CA({ van: 3 }), atos: [{ t: 'gols', k: 'radio', s: [2], l: [['casa']], menos: 5 }], semAto: { jornal: 'O jogo dos juniores enche mais que o esperado. Amendoim é tradição.' }, jornal: 'O jogo dos juniores enche mais que o esperado. Quando sai o gol, a rua inteira pede junto.' },
    { nome: 'Casa cheia', clima: 'sol', evento: 'jogo', farois: 5, verm: 27, pedidos: 14, quer: { bandeira: 6, agua: 5, amendoim: 4, oculos: 1 }, motos: 2, carros: CA({ van: 4, picape: 4 }), atos: [{ t: 'bloco', k: 'portoes', s: [3, 5], c: [0, 3], quem: 'torcida', gente: 8, vem: { bandeira: 4, agua: 2 }, menos: 9 }], semAto: { pedidos: 16, jornal: 'Ingressos esgotados. Quem ficou de fora veio torcer na rua.' }, jornal: 'Ingressos esgotados. Quando abrem os portões, a torcida desce pelos dois cantos da rua.' },
    { nome: 'Noite de show', clima: 'sol', noite: 1, evento: 'show', farois: 5, verm: 27, pedidos: 16, quer: { carreg: 5, agua: 5, flor: 3, amendoim: 3 }, motos: 2, carros: CA({ taxi: 7 }), atos: [{ t: 'gols', k: 'refrao', s: [2, 3, 4, 5], l: [['carreg'], ['agua'], ['flor'], ['carreg']], menos: 5 }], semAto: { jornal: 'O estádio virou palco. Fã chega cedo, grita muito e fica sem bateria.' }, jornal: 'O estádio virou palco. No refrão a plateia inteira pede a mesma coisa, e o telão conta qual.' },
    { nome: 'Clássico na chuva', clima: 'temporal', evento: 'jogo', farois: 5, verm: 27, pedidos: 17, quer: { guarda: 6, bandeira: 5, amendoim: 4, pano: 2 }, motos: 2, carros: CA({ van: 4, onibus: 2 }), atos: [{ t: 'gols', k: 'placar', s: [2, 3, 4, 5], visita: { amendoim: 3, pano: 2 }, l: [['casa'], ['visita'], ['visita'], ['casa']], menos: 4 }], semAto: { jornal: 'Chove no clássico. Ninguém volta pra casa, só abre o guarda-chuva.' }, jornal: 'Chove no clássico. Gol da casa vende bandeira; gol da visita vende amendoim e pano.' },
    { nome: 'Prorrogação', clima: 'nublado', evento: 'jogo', noite: 1, farois: 7, verm: 19, pedidos: 14, quer: { agua: 5, amendoim: 5, bandeira: 5 }, motos: 2, carros: CA({ van: 4 }), atos: [{ t: 'gols', k: 'empate', s: [2, 3, 5, 6, 7], pen: 7, dura: 26, visita: { agua: 3, amendoim: 3 }, l: [['casa'], ['visita'], ['visita'], ['casa'], ['casa', 'visita', 'casa', 'errou', 'casa']], menos: [3, 3, 3, 3, 8] }, { t: 'ensaio', s: [4] }], semAto: { verm: 20, jornal: 'Empatou. Mais trinta minutos de jogo e sinal curto na rua.' }, jornal: 'Empatou. Mais trinta minutos de jogo, sinal curto na rua e, se ninguém resolver, pênaltis.' },
    { nome: 'Final do campeonato', clima: 'nublado', evento: 'jogo', farois: 5, verm: 28, pedidos: 18, quer: { bandeira: 8, agua: 5, amendoim: 5, guarda: 1 }, motos: 2, carros: CA({ van: 5, picape: 5, onibus: 2 }), atos: [{ t: 'gols', k: 'final', s: [2, 3, 4], visita: { agua: 3, amendoim: 3 }, l: [['casa'], ['visita'], ['casa']], menos: 4 }, { t: 'bloco', k: 'volta', s: [5], quem: 'time', gente: 7, pedem: 'bandeira', vem: { bandeira: 2, agua: 2 }, menos: 7 }], semAto: { jornal: 'É hoje. A cidade não trabalha, só buzina.' }, jornal: 'É hoje. A cidade não trabalha, só buzina. Se a casa ganhar, a taça passa pela rua.' },
  ], [ // Ladeira histórica
    { nome: 'Cidade histórica', clima: 'sol', farois: 5, verm: 28, pedidos: 13, quer: { docedeleite: 6, agua: 5, oculos: 3 }, motos: 1, carros: CA({ van: 5 }), atos: [{ t: 'turistas', s: [2, 4], vem: { docedeleite: 4, oculos: 2, agua: 2 }, menos: 7 }], semAto: { pedidos: 15, jornal: 'Turista sobe a ladeira pela vista e desce pelo doce de leite.' }, jornal: 'Turista sobe a ladeira pela vista e fica lá em cima. Quem chega primeiro com doce de leite vende tudo.' },
    { nome: 'São João', clima: 'sol', noite: 1, evento: 'junina', farois: 5, verm: 28, pedidos: 16, quer: { docedeleite: 5, bala: 5, flor: 4, bandeira: 3, agua: 2 }, motos: 1, carros: CA({ van: 4 }), atos: [{ t: 'quadrilha', s: [3, 5], vem: { docedeleite: 2, bala: 2, flor: 2 }, menos: 5 }], semAto: { jornal: 'Bandeirinha, fogueira de mentira e quadrilha de verdade.' }, jornal: 'Bandeirinha, fogueira de mentira e quadrilha de verdade, que desce a ladeira pelo meio dos carros.' },
    { nome: 'Procissão', clima: 'sol', evento: 'procissao', farois: 5, verm: 30, pedidos: 16, quer: { flor: 7, agua: 5, docedeleite: 4 }, motos: 0, carros: CA({ onibus: 3 }), atos: [{ t: 'bloco', k: 'procissao', s: [2, 4], c: [[1], [2]], quem: 'procissao', manso: 1, vel: 1.8, gente: 13, desde: 2.2, calma: 1.45, vem: { flor: 4, agua: 2 }, menos: 4 }], semAto: { jornal: 'Tapete de flor na rua de cima. Ninguém buzina, ninguém tem pressa. Quase ninguém.' }, jornal: 'A procissão desce a ladeira. Ninguém buzina, ninguém tem pressa. Quase ninguém.' },
    { nome: 'Festival de inverno', clima: 'nublado', noite: 1, evento: 'inverno', farois: 5, verm: 27, pedidos: 17, quer: { docedeleite: 6, carreg: 4, pano: 3, bala: 3 }, motos: 2, carros: CA({ suv: 5, van: 3 }), atos: [{ t: 'musica', s: [1, 3, 5], bandas: [{ nome: 'viola', quer: { docedeleite: 7, pano: 2, bala: 1 } }, { nome: 'rock', quer: { carreg: 6, bala: 4, docedeleite: 1 } }, { nome: 'chorinho', quer: { docedeleite: 5, pano: 5, carreg: 1 } }] }], semAto: { quer: { docedeleite: 6, carreg: 4, pano: 3, bala: 3 }, jornal: 'Música na praça, caldo na caneca e dez graus na ladeira.' }, jornal: 'Três bandas na mesma noite, e cada uma traz o seu público. Caldo na caneca e dez graus na ladeira.' },
    { nome: 'Neblina da manhã', clima: 'neblina', ini: .08, farois: 5, verm: 27, pedidos: 17, quer: { docedeleite: 5, agua: 4, guarda: 4, carreg: 3 }, motos: 2, carros: CA({ caminhao: 2 }), atos: [{ t: 'nevoa', k: 'manha', s: [1], lim: [8, 12, 17, 23, 99] }, { t: 'ensaio', s: [4] }], semAto: { jornal: 'A cidade sumiu dentro de uma nuvem. Ouve-se o freguês antes de ver o carro.' }, jornal: 'A cidade sumiu dentro de uma nuvem. Ela sobe devagar, e a ladeira aparece de baixo para cima.' },
    { nome: 'Sino das seis', clima: 'sol', ini: .5, farois: 5, verm: 28, pedidos: 16, quer: { docedeleite: 7, flor: 4, agua: 4, oculos: 3 }, motos: 2, carros: CA({ van: 5, suv: 3 }), atos: [{ t: 'sino', s: [5], em: 13 }], semAto: { pedidos: 18, jornal: 'Quando o sino bater seis horas, alguém vai ter vendido mais.' }, jornal: 'Quando o sino bater seis horas, a cidade inteira vai estar atrasada. E alguém vai ter vendido mais.' },
  ], [ // Reta final
    { nome: 'De volta à avenida', clima: 'calor', farois: 5, verm: 28, pedidos: 19, quer: { agua: 5, picole: 5, oculos: 4, bala: 2, carreg: 2 }, motos: 3, carros: CA({ onibus: 3, van: 3 }), atos: [{ t: 'excursao', k: 'vorla', s: [2], vem: { agua: 3, picole: 3 }, menos: 7 }, { t: 'pressa', k: 'vcentro', s: [3], n: [5] }, { t: 'tres', k: 'vfeira', s: [4], n: [4], por: .8, mais: { agua: 3, picole: 3, oculos: 2 } }, { t: 'bloco', k: 'vbloco', s: [5], vem: { agua: 2, picole: 2, oculos: 2 }, menos: 8 }], semAto: { jornal: 'A placa de aluga-se continua lá. Por enquanto.' }, jornal: 'A placa de aluga-se continua lá. Mas hoje parece que a cidade inteira combinou de passar aqui.' },
    { nome: 'Temporal', clima: 'temporal', farois: 5, verm: 27, pedidos: 19, quer: { guarda: 5, carreg: 3, pano: 3, bala: 3 }, motos: 2, carros: CA({ onibus: 2 }), atos: [{ t: 'pisca', s: [2, 4], dura: [18, 36] }], semAto: { jornal: 'Defesa Civil avisa: temporal à tarde. Leve guarda-chuva e bateria.' }, jornal: 'Defesa Civil avisa: temporal à tarde. Sinal de trânsito velho não gosta de temporal.' },
    { nome: 'O apagão', clima: 'sol', noite: 1, apagao: 1, farois: 99, tempo: 200, verm: 60, pedidos: 20, quer: { agua: 5, carreg: 5, bala: 3, flor: 3, pano: 2, picole: 2 }, motos: 3, carros: CA({ onibus: 1, caminhao: 1 }), meta: 9000, paga: 'Comprar a loja', atos: [{ t: 'farois', em: .66 }], jornal: 'O temporal queimou o farol da avenida. Prefeitura sem previsão.' },
  ],
];
const DIAS = []; // as 45 em ordem: cada uma sabe o mundo (m) e a posição nele (n)
FASES.forEach((l, m) => l.forEach((f, n) => DIAS.push({ lugar: MUNDOS[m].lugar, motos: 0, farois: 5, ...MUNDOS[m].regra, ...f, m, n, i: DIAS.length, duelo: m < 7 && n === 5 ? 1 : 0 })));
/* quando o tempo vira no meio (ato 'virada'), `antes` é o que se pede até lá e `quer` passa a ser a fase inteira, para a compra e o isopor */
for (const d of DIAS) for (const a of d.atos || []) if (a.t === 'virada') { const f = d.farois, k = a.s.length / f, s = o => Object.values(o).reduce((x, y) => x + y, 0), q = {}; for (const [o, p] of [[d.quer, 1 - k], [a.quer, k]]) for (const i in o) q[i] = (q[i] || 0) + o[i] / s(o) * p; d.antes = d.quer; d.quer = q; }
/* no festival, `quer` é a mistura das bandas, cada uma pelo tempo que toca */
for (const d of DIAS) for (const a of d.atos || []) if (a.t === 'musica') { const q = {}; a.bandas.forEach((b, i) => { const n = (a.s[i + 1] || d.farois + 1) - a.s[i], t = Object.values(b.quer).reduce((x, y) => x + y, 0); for (const k in b.quer) q[k] = (q[k] || 0) + b.quer[k] / t * n; }); d.quer = q; }
const FASE_DE = (m, n = 0) => DIAS.findIndex(d => d.m === m && d.n === n);

/* ---------- estrelas: três por fase ----------
   A 1ª é o dinheiro bom (ou vencer o duelo final), a do meio é o desafio do dia e a 3ª é o dinheiro ótimo, vender mais que o rival ou vencer o duelo com folga.
   Os valores saíram do jogador automático: a 1ª quase todo mundo faz, a 3ª pede capricho. Mudou preço, pedidos ou regra? Meça de novo com testes/estrelas.js */
const VALOR_ESTRELA = [
  [80, 110], [130, 190], [180, 250], [360, 540], [380, 0], [700, 80],
  [540, 780], [300, 480], [720, 0], [920, 0], [540, 0], [900, 100],
  [760, 1300], [1000, 1400], [340, 0], [700, 0], [1350, 0], [1100, 120],
  [620, 880], [1200, 1620], [820, 0], [840, 0], [680, 0], [880, 100],
  [400, 600], [960, 1350], [540, 0], [820, 0], [740, 0], [820, 90],
  [900, 1500], [1300, 2100], [1250, 0], [1700, 0], [960, 0], [1200, 140],
  [1900, 2950], [1750, 2650], [1250, 0], [1750, 0], [1900, 0], [1650, 180],
  [1150, 0], [2050, 0], [1450, 0],
];
/* [o que contar, quanto, qual]. casal = pares fechados · por = produto · tipo = carro (pe = quem está a pé) · tombos, perdidos e multas são "no máximo" */
const DESAFIOS = [
  ['embalo', 5], ['tombos', 0], ['por', 9, 'picole'], ['por', 10, 'guarda'], ['por', 16, 'bandeira'], ['tipo', 9, 'suv'],
  ['tipo', 6, 'pe'], ['por', 17, 'picole'], ['casal', 5], ['tombos', 2], ['tipo', 9, 'van'], ['por', 21, 'flor'],
  ['tipo', 8, 'bonde'], ['tipo', 5, 'moto'], ['tipo', 12, 'van'], ['por', 23, 'flor'], ['por', 25, 'guarda'], ['vendas', 50],
  ['tipo', 10, 'pe'], ['embalo', 13], ['tipo', 13, 'pe'], ['perdidos', 5], ['por', 25, 'morango'], ['por', 18, 'morango'],
  ['por', 18, 'paoqueijo'], ['embalo', 11], ['tipo', 9, 'caminhao'], ['por', 16, 'paoqueijo'], ['casal', 4, 'familia'], ['embalo', 7],
  ['gol', 7], ['por', 29, 'bandeira'], ['gol', 9], ['por', 20, 'bandeira'], ['gol', 10], ['por', 29, 'bandeira'],
  ['por', 30, 'docedeleite'], ['embalo', 17], ['por', 22, 'flor'], ['por', 23, 'docedeleite'], ['perdidos', 5], ['por', 26, 'docedeleite'],
  ['por', 15, 'picole'], ['por', 23, 'guarda'], ['multas', 0],
];
for (const d of DIAS) { const [a, b] = VALOR_ESTRELA[d.i], [k, n, q] = DESAFIOS[d.i]; d.estrelas = [d.duelo ? { k: 'rival' } : { k: 'fat', n: a }, { k, n, q }, d.duelo ? { k: 'folga', n: b } : b ? { k: 'fat', n: b } : { k: 'rival' }]; }

/* ---------- festas: uma por mundo, fora da campanha ----------
   Abrem com 12 estrelas no mundo. O Gilmar banca a mercadoria e fica com dois terços. Também entram no sorteio das partidas de dois.
   maluco = [menor, maior] segundos de sinal · ouro = parte dos fregueses que paga o triplo · turbo = todo mundo mais rápido · vapt = quanto demora cada cancela, 1 é o normal · goleada = um gol atrás do outro
   rende = quanto rende em relação à conta normal, para a meta da dupla */
const FESTA_ABRE = 12;
const FESTAS = [
  { nome: 'Farol maluco', rende: 0.6, clima: 'sol', evento: 'junina', ini: .34, farois: 8, maluco: [9, 21], verm: 14, turbo: 1.25, pedidos: 14, quer: { agua: 4, bala: 4, picole: 3, bandeira: 3 }, motos: 1, carros: CA({ van: 3 }), estrelas: [440, 580, 800], jornal: 'O Seu Semá tomou café demais. Fecha por nove segundos, fecha por vinte, ninguém sabe.' },
  { nome: 'Só dá picolé', clima: 'calor', farois: 5, verm: 24, turbo: 1.35, pedidos: 24, quer: { picole: 1 }, motos: 2, carros: CA({ van: 5, onibus: 2 }), estrelas: [680, 900, 1100], jornal: 'Quarenta e dois graus na orla. Ninguém quer mais nada, e todo mundo quer agora.' },
  { nome: 'Dia do pagamento', rende: 1.25, clima: 'sol', noite: 1, evento: 'liquida', farois: 5, verm: 27, ouro: .25, pedidos: 20, quer: { oculos: 3, carreg: 3, flor: 3, bala: 3 }, motos: 2, carros: CA({ taxi: 6 }), estrelas: [3400, 4500, 5400], jornal: 'Caiu o salário da cidade inteira. Quem chama em dourado paga o triplo, mas não espera.' },
  { nome: 'Todo mundo a pé', rende: 0.83, clima: 'sol', noite: 1, evento: 'noturna', farois: 5, verm: 27, pedidos: 7, pes: 17, quer: { morango: 5, agua: 4, flor: 3, pano: 2 }, motos: 1, carros: CA(), estrelas: [2100, 2800, 3600], jornal: 'Faltou gasolina. A feira nunca viu tanta gente andando.' },
  { nome: 'Dia de excursão', clima: 'sol', tempo: 150, vapt: 1.25, turbo: 1.3, rende: .6, pedidos: 30, quer: { paoqueijo: 5, agua: 4, bala: 4, oculos: 2 }, carros: { onibus: 7, van: 6, hatch: 1 }, estrelas: [1250, 1650, 2150], jornal: 'Quarenta ônibus descendo a serra. Cada janela é um freguês com fome.' },
  { nome: 'Goleada', rende: 1.7, clima: 'sol', noite: 1, evento: 'jogo', goleada: 1, torcida: 0, farois: 5, verm: 28, pedidos: 9, quer: { bandeira: 5, amendoim: 5, agua: 4 }, motos: 1, carros: CA({ van: 4, picape: 4 }), estrelas: [2400, 3200, 4100], jornal: 'Sete a um ainda no primeiro tempo. A cada gol, a rua inteira quer comprar.' },
  { nome: 'Dia de rolimã', clima: 'sol', evento: 'junina', farois: 5, verm: 28, turbo: 1.45, pedidos: 18, quer: { docedeleite: 5, bala: 4, bandeira: 3, agua: 3 }, motos: 9, carros: CA({ van: 4 }), estrelas: [2800, 3800, 4900], jornal: 'Corrida na ladeira. Todo mundo corre, inclusive as motos.' },
].map((f, m) => ({ lugar: MUNDOS[m].lugar, motos: 0, farois: 5, ...MUNDOS[m].regra, ...f, m, n: 9, i: 100 + m, duelo: 0, festa: 1, estrelas: f.estrelas.map(n => ({ k: 'fat', n })) }));
const faseN = i => i >= 100 ? FESTAS[i - 100] : DIAS[i];

/* em que pé está a estrela: ok = 1 ganhou, 0 falta, -1 perdeu; v = contagem de agora */
const NO_MAXIMO = { tombos: 1, perdidos: 1, multas: 1 };
function verEstrela(g, r, i = 0, fim = r.fim) {
  const T = r.v[i].tot, O = r.v[1 - i] && r.v[1 - i].tot, k = g.k; if (k === 'dupla') { const v = T.fat + (O ? O.fat : 0); return { v, ok: v >= g.n ? 1 : fim ? -1 : 0 }; } if (k === 'rival' || k === 'folga') { const v = T.fat - (O ? O.fat : 0); return { v, ok: v >= (k === 'folga' ? g.n : 0) && fim ? 1 : fim ? -1 : 0 }; }
  const v = k === 'por' ? T.por[g.q] || 0 : k === 'tipo' ? T.tipo[g.q] || 0 : k === 'perdidos' || k === 'multas' ? r[k] : T[k]; return NO_MAXIMO[k] ? { v, ok: v > g.n ? -1 : fim ? 1 : 0 } : { v, ok: v >= g.n ? 1 : fim ? -1 : 0 };
}
const contaEstrelas = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
const estrelasDoMundo = (E, m) => DIAS.reduce((a, d) => a + (d.m === m ? contaEstrelas(E[d.i] || 0) : 0), 0);
const TOTAL_ESTRELAS = (DIAS.length + FESTAS.length) * 3;
/* o chefe do mundo m para quem joga com q; na reta final, quem mais venceu você (placar = {quem: derrotas}) */
function chefeDe(m, q, placar = {}) {
  if (MUNDOS[m].chefe) return MUNDOS[m].chefe === q ? 'dinho' : MUNDOS[m].chefe; let b = null; for (let i = 6; i >= 0; i--) { const c = chefeDe(i, q); if (b === null || (placar[c] || 0) > (placar[b] || 0)) b = c; } return b;
}
const golpeDe = (m, q) => GOLPE_DE[chefeDe(m, q)] || GOLPE_DE[MUNDOS[Math.max(0, m - 1)].chefe]; // o Dinho copia o do mundo anterior
/* perdas = derrotas seguidas neste duelo: cada uma cansa o chefe um pouco, para ninguém ficar preso */
const NIVEL_CHEFE = (d, perdas = 0) => Math.min(1, MUNDOS[d.m].nivel + (d.n - MUNDOS[d.m].rival) * .012 + (d.esperto || 0) + (d.duelo ? .06 - .05 * Math.min(4, perdas) : 0));
const verbaDe = (d, perdas = 0) => Math.round(MUNDOS[d.m].verba * (d.duelo ? 1.25 - .1 * Math.min(4, perdas) : 1)); // no duelo final o chefe vem melhor vestido
const temChefe = d => !d.festa && d.n >= MUNDOS[d.m].rival;

/* ---------- rival compra peças e habilidades com o que vendeu ---------- */
/* o que cada um gosta de comprar primeiro; 'mao' entra para quem ainda não tem na lista */
const DESEJOS = {
  dinho: ['pes', 'caixa', 'roupa', 'h:pique', 'grito', 'cabeca', 'h:banana', 'colete', 'pix', 'h:buzina', 'h:figa', 'h:simpatia', 'h:chiclete'],
  keila: ['roupa', 'pes', 'h:buzina', 'grito', 'caixa', 'h:chiclete', 'pix', 'cabeca', 'colete', 'h:pique', 'h:figa', 'h:banana', 'h:simpatia'],
  nanda: ['pes', 'h:pique', 'pes', 'caixa', 'h:banana', 'roupa', 'cabeca', 'colete', 'grito', 'h:buzina', 'pix', 'h:figa', 'h:chiclete'],
  bira: ['cabeca', 'pes', 'h:simpatia', 'roupa', 'caixa', 'pix', 'h:figa', 'grito', 'colete', 'h:buzina', 'h:pique', 'h:chiclete', 'h:banana'],
  cleide: ['caixa', 'pes', 'roupa', 'h:chiclete', 'caixa', 'grito', 'cabeca', 'h:buzina', 'pix', 'colete', 'h:pique', 'h:figa', 'h:banana'],
  julia: ['pix', 'pes', 'roupa', 'caixa', 'h:figa', 'cabeca', 'grito', 'h:chiclete', 'colete', 'h:pique', 'h:buzina', 'h:simpatia', 'h:banana'],
  leo: ['pes', 'roupa', 'h:banana', 'caixa', 'grito', 'h:pique', 'colete', 'h:buzina', 'cabeca', 'pix', 'h:figa', 'h:chiclete', 'h:simpatia'],
  zeca: ['grito', 'pes', 'h:buzina', 'roupa', 'grito', 'caixa', 'cabeca', 'pix', 'h:banana', 'colete', 'h:pique', 'h:figa', 'h:simpatia'],
};
for (const q in DESEJOS) DESEJOS[q].splice(q === 'keila' ? 2 : 7, 0, 'h:mao');
/* quanto levar de cada produto: a sugestão do Seu Semá e a carga do rival usam a mesma conta */
const reds = d => d.pedagio ? d.tempo / 33 : d.farois > 20 ? 6 : d.farois;
const clientesPorFase = d => (d.pedidos + (d.pes || 0) + (d.onda ? 2 : 0)) * reds(d);
const doAto = (d, k) => (d.atos || []).reduce((n, a) => n + (a.vem ? (a.vem[k] || 0) * (a.um ? 1 : a.s.length) : 0) + (a.mais && a.mais[k] || 0), 0); // pedidos a mais que o ato da fase traz
const quantoLevar = (d, k, clientes = 0) => { let s = 0; for (const x in d.quer) s += d.quer[x]; return Math.ceil(((clientesPorFase(d) + clientes * reds(d)) * d.quer[k] / s + doAto(d, k)) * (ITENS[k].perde ? .56 : .72)); };
const DA_SORTE = { dinho: 'Boné', keila: 'Faixa', nanda: 'Gorro', bira: 'Boina', cleide: 'Lenço', zeca: 'Viseira', julia: 'Tiara', leo: 'Boné' };
const nomePeca = (s, n, q) => s === 'cabeca' && n === 1 ? DA_SORTE[q] + ' da sorte' : EQUIP[s].nv[n][0];
/* na campanha são 45 fases: as peças boas custam mais, para a roupa render até o último mundo. Nas partidas vale o preço da etiqueta */
const FATOR = [0, 1, 2.6, 3.6], arred = v => Math.round(v / 10) * 10;
const precoPeca = (s, n, camp) => camp ? arred(EQUIP[s].nv[n][1] * (EQUIP[s].nv.length > 2 ? FATOR[n] : 1.6)) : EQUIP[s].nv[n][1];
const precoHab = (h, n, camp) => camp ? arred(HABIL[h].preco[n] * (n ? 3.2 : 1.8)) : HABIL[h].preco[n];
function rivalCompra(rv, max = 2, so, camp) { // rv = {quem, equip, hab, dinheiro}; so = habilidades já liberadas; devolve os nomes do que comprou
  const l = DESEJOS[rv.quem], nomes = []; for (let volta = 0; volta < 3 && nomes.length < max; volta++) for (const d of l) { if (nomes.length >= max) break;
    if (d.startsWith('h:')) { const h = d.slice(2), n = rv.hab[h] || 0; if (n > volta || n >= 2 || so && !so.includes(h)) continue; const p = precoHab(h, n, camp); if (rv.dinheiro < p) continue; rv.dinheiro -= p; rv.hab[h] = n + 1; nomes.push(HABIL[h].nome); }
    else { const n = rv.equip[d] || 0, nv = EQUIP[d].nv; if (n > volta || n >= nv.length - 1) continue; const p = precoPeca(d, n + 1, camp); if (rv.dinheiro < p) continue; rv.dinheiro -= p; rv.equip[d] = n + 1; nomes.push(nomePeca(d, n + 1, rv.quem)); } }
  return nomes;
}
/* o mínimo para encher metade do isopor: quem gastou tudo em roupa recebe esse adiantamento do Gilmar e não fica preso sem mercadoria */
const PISO = (d, j) => d.i < 4 ? 20 : Math.ceil((d.duelo ? 1 : .6) * Object.keys(d.quer).reduce((a, k) => a + quantoLevar(d, k, j.clientes) * Math.max(1, Math.round(ITENS[k].custo * j.compra)), 0) / 10) * 10;
/* chefe vestido com a verba do mundo */
function vestirChefe(quem, verba) { const rv = { quem, equip: {}, hab: {}, tem: {}, dinheiro: verba }; for (let i = 0; i < 40 && rivalCompra(rv, 1).length; i++); return rv; }

/* ---------- partidas de dois ---------- */
/* em dupla: a meta sai dos produtos e dos pedidos do dia, e sobe a cada rodada */
const META_DUPLA = (d, n) => { const s = Object.values(d.quer).reduce((a, b) => a + b, 0), medio = Object.entries(d.quer).reduce((a, [k, q]) => a + ITENS[k].preco * q, 0) / s; return Math.round(clientesPorFase(d) * (d.rende || 1) * medio * Math.min(3, .75 + .21 * n) / 10) * 10; };
/* cada calçada recebe metade dos produtos, dividida para dar trabalho parecido aos dois */
function metades(d) { const l = Object.keys(d.quer).sort((a, b) => ITENS[b].preco * d.quer[b] - ITENS[a].preco * d.quer[a]), m = [[], []], v = [0, 0]; for (const k of l) { const i = v[0] <= v[1] ? 0 : 1; m[i].push(k); v[i] += ITENS[k].preco * d.quer[k]; } return m; }
/* o que acontece no meio da rodada: só o que vale igual para as duas calçadas. São três sinais e o primeiro é sempre comum; um ato por rodada */
const ATO_DOIS = { excursao: { s: [2] }, casais: { s: [2, 3], n: [2, 3] }, bloco: { s: [3] }, tres: { s: [2, 3], n: [2, 2] }, comboio: { s: [2] }, turistas: { s: [2] }, quadrilha: { s: [3] } };
const atoDeDois = d => { const a = (d.atos || []).find(a => ATO_DOIS[a.t] && !a.todos && a.k !== 'volta'); return a ? [{ ...a, um: null, ...ATO_DOIS[a.t], ...(a.manso ? { c: [1, 2], gente: 8 } : {}) }] : null; };
const LINHA_FESTA = d => ({ ...d, estrelas: null, farois: d.maluco ? 5 : 3, tempo: d.tempo ? 92 : undefined, ini: d.ini ?? .3 });
/* uma em cada quatro rodadas é festa; em dupla, só as que têm produto para dividir */
function diaDaRodada(m, sem, rnd = sorte) {
  const M = Math.max(0, MUNDOS.findIndex(x => x.id === m.lugar)), dupla = m.modo === 'dupla', l = DIAS.filter(d => d.m === M && !d.meta && Object.keys(d.quer).length > (dupla ? 2 : 1)), r = rnd(sem), a = r(), F = FESTAS[M]; if (r() < .25 && !(dupla && Object.keys(F.quer).length < 3)) return LINHA_FESTA(F);
  const d = l[Math.floor(a * l.length)]; const A = atoDeDois(d); return { ...d, ...(A ? {} : d.semAto), atos: A, antes: null, estrelas: null, duelo: 0, farois: 3, tempo: 92, pedidos: Math.min(20, (d.feira ? 9 : 13) + m.rodada * 2), ini: .2 + r() * .3 };
}

/* ---------- conquistas ---------- */
const CONQUISTAS = [
  ...MUNDOS.slice(0, 7).map(m => ({ id: 'mundo_' + m.id, nome: 'Dono do pedaço: ' + m.nome, txt: 'Vença o duelo final deste mundo.', ic: 'selo_' + m.chefe })),
  { id: 'loja', nome: 'Olha a loja!', txt: 'Compre a loja e termine a campanha.', ic: 'pix1' },
  { id: 'embalo8', nome: 'Embalou de vez', txt: 'Faça 8 vendas seguidas.', ic: 'pes2' },
  { id: 'verde5', nome: 'Sangue frio', txt: 'Venda 5 vezes com o sinal já aberto, na mesma fase.', ic: 'colete1' },
  { id: 'limpo', nome: 'Pé no chão', txt: 'Vença um duelo final sem levar nenhum tombo.', ic: 'figa' },
  { id: 'golpe', nome: 'Nem doeu', txt: 'Escape de 10 golpes de chefe.', ic: 'pique' },
  { id: 'mil', nome: 'Mil fregueses', txt: 'Venda 1.000 produtos.', ic: 'agua' },
  { id: 'gala', nome: 'De chinelo à gala', txt: 'Vista o último nível de calçado, roupa, cabeça, caixa e voz.', ic: 'roupa3' },
  { id: 'dupla5', nome: 'Jogada ensaiada', txt: 'Vença 5 rodadas seguidas em dupla.', ic: 'caixa2' },
  { id: 'passe', nome: 'Olha o voo!', txt: 'Passe 30 produtos para a sua dupla numa rodada.', ic: 'bala' },
  { id: 'semfim', nome: 'Avenida sem fim', txt: 'Faça R$ 1.500 no modo sem fim.', ic: 'grito3' },
  { id: 'ouro', nome: 'Mundo de ouro', txt: 'Junte as 18 estrelas de um mundo.', ic: 'estrela' },
  { id: 'ceu', nome: 'Céu estrelado', txt: 'Junte 100 estrelas.', ic: 'estrela' },
  { id: 'festa', nome: 'Rei da festa', txt: 'Ganhe três estrelas numa festa.', ic: 'estrela' },
  { id: 'casca', nome: 'Casca-grossa', txt: 'Termine a campanha com o rival no mais difícil.', ic: 'banana' },
];
if (typeof module !== 'undefined') module.exports = { ITENS, ORDEM, ELENCO_JOGO, ESPECIAL, ESP, STUNS, EQUIP, SLOTS, HABIL, HABS, MELHORIAS, VISUAL0, montarJogador, BASE_CARROS, DIAS, MUNDOS, FASES, FASE_DE, chefeDe, golpeDe, GOLPES, GOLPE_DE, NIVEL_CHEFE, temChefe, verbaDe, PISO, rivalCompra, vestirChefe, precoPeca, precoHab, quantoLevar, nomePeca, CONQUISTAS, reds, clientesPorFase, META_DUPLA, metades, diaDaRodada, atoDeDois, FESTAS, FESTA_ABRE, faseN, verEstrela, contaEstrelas, estrelasDoMundo, TOTAL_ESTRELAS, DESAFIOS };
