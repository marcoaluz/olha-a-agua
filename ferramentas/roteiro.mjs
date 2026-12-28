/* Tudo o que falta gravar: 104 gritos, 40 reações, 10 músicas e 10 sons de ambiente. Usado por gravar.mjs e por docs/VOZES.md */
export const QUEM = {
  dinho: 'Homem, 24 anos, voz jovem e quente, sempre com um sorriso.', keila: 'Mulher, 26 anos, voz firme e debochada, ritmo rápido.', nanda: 'Mulher, 19 anos, voz leve e acelerada, meio skatista.', bira: 'Homem, 62 anos, voz grave e mansa, de contador de histórias.',
  cleide: 'Mulher, 48 anos, voz forte e acolhedora, de feirante.', zeca: 'Homem, 30 anos, voz de locutor de rádio, empostada.', julia: 'Mulher, 21 anos, voz clara e simpática, de vizinha.', leo: 'Homem, 22 anos, voz descontraída, cheia de energia.' };
export const GRITOS = { agua: 'Olha a água!', bala: 'Olha a bala!', pano: 'Olha o pano!', picole: 'Olha o picolé!', guarda: 'Olha a chuva!', oculos: 'Olha o óculos!', bandeira: 'Olha a bandeira!', carreg: 'Olha o carregador!', flor: 'Olha a flor!', morango: 'Olha o morango!', paoqueijo: 'Olha o pão de queijo!', amendoim: 'Olha o amendoim!', docedeleite: 'Olha o doce!' };
export const REACOES = {
  tombo: { dinho: 'Opa, chão!', keila: 'Ai! Quem botou isso aí?', nanda: 'Ralei o joelho!', bira: 'Eita, minhas costas!', cleide: 'Ai, meu Deus!', zeca: 'Saí do ar!', julia: 'Não estava na conta!', leo: 'Tô inteiro!' },
  venda: { dinho: 'Bora, bora!', keila: 'Mais um, próximo!', nanda: 'Voando!', bira: 'Obrigado, meu amigo!', cleide: 'Leva dois, meu bem!', zeca: 'Vendido!', julia: 'Troco certinho!', leo: 'É gol!' },
  golpe: { dinho: 'Aprendi essa hoje!', keila: 'Sai da frente!', nanda: 'Segura essa!', bira: 'Chega mais, vamos prosear!', cleide: 'Olha o caixote!', zeca: 'Promoção relâmpago!', julia: 'Quem dá mais?', leo: 'Agora é raça!' },
  vitoria: { dinho: 'A rua é nossa!', keila: 'Eu avisei!', nanda: 'Ganhei e nem suei!', bira: 'Devagar também chega!', cleide: 'Rainha é rainha!', zeca: 'Líder de audiência!', julia: 'Fechou certinho!', leo: 'É campeão!' },
  derrota: { dinho: 'Amanhã tem mais.', keila: 'Isso não vai ficar assim.', nanda: 'Ah, não valeu!', bira: 'Faz parte da história.', cleide: 'Deixa estar, meu bem.', zeca: 'Voltamos após os comerciais.', julia: 'Vou refazer a conta.', leo: 'Perdi, mas joguei!' } };
const B = 'Instrumental only, seamless loop, no vocals, warm live recording, cheerful Brazilian street game soundtrack. ';
export const MUSICAS = {
  menu: B + 'Classic samba with cavaquinho, pandeiro, surdo and a whistled melody, 96 BPM, sunny and inviting.', avenida: B + 'Upbeat samba de roda with cavaquinho, tamborim, surdo and cuica, 112 BPM, busy avenue energy.', orla: B + 'Bossa nova with nylon guitar, soft shaker and whistled melody, 100 BPM, beach breeze.',
  centro: B + 'Samba-funk with slap bass, wah guitar and tight brass hits, 108 BPM, crowded downtown.', feira: B + 'Forró pé de serra with accordion, zabumba and triangle, 112 BPM, lively street market.', pedagio: B + 'Brazilian country with viola caipira plucking, accordion pads and light brushes, 96 BPM, mountain road.',
  estadio: B + 'Football crowd batucada with marching snares, big surdos, trumpets and claps, 122 BPM, stadium excitement.', ladeira: B + 'Baroque colonial town mood with flute, seven-string guitar and gentle ciranda percussion, 92 BPM, nostalgic.', duelo: B + 'Tense fast samba in a minor key with driving percussion, low brass and cuica stabs, 130 BPM, final boss duel.',
  festa: B + 'Triumphant carnival samba-enredo with full brass, drums and whistles, 120 BPM, grand opening celebration.' };
/* fundo de cada lugar: 30 segundos que se repetem; vol é o volume no jogo com o ajuste no padrão. ganho sobe o MP3 em passos de 1,5 dB, porque estes vêm muito baixos do serviço. Os trovões tocam uma vez */
const A = 'Field recording, natural stereo ambience, steady level, distant and soft, no music, no intelligible speech, no sudden loud sounds. ';
export const AMBIENTES = {
  avenida: { seg: 30, vol: 0.44, ganho: 6, texto: A + 'Brazilian city avenue in the morning: soft distant traffic hum and a few small birds chirping in street trees.' },
  orla: { seg: 30, vol: 0.5, ganho: 6, texto: A + 'Tropical beach promenade: gentle waves rolling onto sand and an occasional distant seagull.' },
  centro: { seg: 30, vol: 0.35, texto: A + 'Old downtown street: an old electric tram rolling slowly on rails far away, a soft tram bell, footsteps and murmur of passersby.' },
  feira: { seg: 30, vol: 0.4, ganho: 6, texto: A + 'Open-air street market: warm crowd murmur, indistinct chatter, crates and paper bags rustling.' },
  pedagio: { seg: 30, vol: 0.45, ganho: 6, texto: A + 'Mountain highway toll plaza: heavy trucks idling and slowly passing, a soft air brake release, light wind.' },
  estadio: { seg: 30, vol: 0.75, texto: A + 'Outside a football stadium on match day: distant crowd roar swelling gently, far away drums and wordless chanting.' },
  ladeira: { seg: 30, vol: 0.5, texto: A + 'Quiet colonial hill town: a distant church bell tolling slowly, light breeze, a few birds, faint footsteps on cobblestone.' },
  chuva: { seg: 30, vol: 0.5, ganho: 6, texto: A + 'Steady moderate rain falling on street pavement and awnings, no thunder, no wind gusts.' },
  trovao1: { seg: 6, vol: 0.28, unico: 1, texto: 'Single deep rolling thunder, medium distance, long natural tail, no rain, no music.' },
  trovao2: { seg: 6, vol: 0.8, unico: 1, texto: 'Single distant low thunder rumble that slowly fades out, no rain, no music.' } };
export function lista() { const l = []; for (const q in QUEM) { for (const k in GRITOS) l.push({ id: `grito_${k}_${q}`, quem: q, texto: GRITOS[k], tom: '[shouting] ' }); for (const r in REACOES) l.push({ id: `${r}_${q}`, quem: q, texto: REACOES[r][q], tom: { tombo: '[surprised] ', venda: '[excited] ', golpe: '[mischievously] ', vitoria: '[excited] ', derrota: '[sighs] ' }[r] }); } return l; }
