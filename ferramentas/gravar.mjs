/* Grava vozes, músicas e sons de ambiente no ElevenLabs e registra em js/gravacoes.js. Precisa do Node 18 ou mais novo.
   A chave ELEVENLABS_API_KEY fica só no .env da raiz, que não vai para o git nem para o jogo. Para usar: node --env-file=.env ferramentas/gravar.mjs ...
     node ferramentas/gravar.mjs                 mostra o que falta e quantos caracteres vai usar, sem gastar nada
     node ferramentas/gravar.mjs --vozes         grava os gritos e as reações que faltam
     node ferramentas/gravar.mjs --vozes keila   só de um personagem
     node ferramentas/gravar.mjs --musicas       grava as músicas que faltam
     node ferramentas/gravar.mjs --ambiente      grava o fundo de cada lugar, a chuva e os trovões que faltam
     node ferramentas/gravar.mjs --ambiente orla só um deles
   Para refazer um som, apague o MP3 e rode de novo. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { lista, MUSICAS, AMBIENTES, QUEM } from './roteiro.mjs';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), arqV = path.join(RAIZ, 'ferramentas', 'vozes.json'), P = (...a) => path.join(RAIZ, ...a), tem = f => fs.existsSync(f) && fs.statSync(f).size > 800;
if (!fs.existsSync(arqV)) fs.writeFileSync(arqV, JSON.stringify(Object.fromEntries(Object.keys(QUEM).map(q => [q, ''])), null, 2) + '\n');
const vozes = JSON.parse(fs.readFileSync(arqV, 'utf8')), [modo, so] = process.argv.slice(2), L = lista().filter(x => !so || x.quem === so), faltaV = L.filter(x => !tem(P('voz', x.id + '.mp3'))), faltaM = Object.keys(MUSICAS).filter(k => !tem(P('musica', k + '.mp3'))), faltaA = Object.keys(AMBIENTES).filter(k => (modo !== '--ambiente' || !so || k === so) && !tem(P('ambiente', k + '.mp3')));
const CREDITO = 40; // créditos por segundo de efeito sonoro com duração marcada (elevenlabs.io/docs/capabilities/sound-effects)
function registrar() { const v = lista().filter(x => tem(P('voz', x.id + '.mp3'))), m = Object.keys(MUSICAS).filter(k => tem(P('musica', k + '.mp3'))), a = Object.keys(AMBIENTES).filter(k => tem(P('ambiente', k + '.mp3'))); const o = (n, l, d) => `const ${n} = {${l.length ? '\n' + l.map(k => `  ${k}: '${d}/${k}.mp3',`).join('\n') + '\n' : ''}};\n`; fs.writeFileSync(P('js', 'gravacoes.js'), `'use strict';\n/* OLHA A ÁGUA! · gravacoes.js — escrito por ferramentas/gravar.mjs. O que não está aqui continua sintetizado. */\n` + o('VOZES', v.map(x => x.id), 'voz') + o('MUSICAS', m, 'musica') + `const AMBIENTES = {${a.length ? '\n' + a.map(k => `  ${k}: ['ambiente/${k}.mp3', ${AMBIENTES[k].vol}],`).join('\n') + '\n' : ''}};\n`); console.log(`js/gravacoes.js: ${v.length} vozes e ${m.length} músicas e ${a.length} sons de ambiente.`); }
if (!modo) { console.log(`Faltam ${faltaV.length} de 144 vozes (${faltaV.reduce((a, x) => a + x.texto.length + x.tom.length, 0)} caracteres) e ${faltaM.length} de 10 músicas (cerca de 90 segundos cada).`); console.log(`Faltam ${faltaA.length} de ${Object.keys(AMBIENTES).length} sons de ambiente: ${faltaA.reduce((s, k) => s + AMBIENTES[k].seg, 0) * CREDITO} créditos.`); for (const k of faltaA) console.log(`  ${k.padEnd(8)} ${String(AMBIENTES[k].seg).padStart(2)} s  ${String(AMBIENTES[k].seg * CREDITO).padStart(4)} créditos`); const sem = Object.keys(QUEM).filter(q => !vozes[q]); if (sem.length) console.log(`Preencha ferramentas/vozes.json com o ID de voz de: ${sem.join(', ')}.`); registrar(); process.exit(0); }
const chave = process.env.ELEVENLABS_API_KEY; if (!chave) { console.error('Defina ELEVENLABS_API_KEY antes de rodar.'); process.exit(1); }
async function pede(url, corpo, arq) { for (let i = 0; i < 4; i++) { const r = await fetch('https://api.elevenlabs.io' + url, { method: 'POST', headers: { 'xi-api-key': chave, 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); if (r.ok) { fs.mkdirSync(path.dirname(arq), { recursive: true }); fs.writeFileSync(arq, Buffer.from(await r.arrayBuffer())); return; } if (r.status !== 429 && r.status < 500) throw Error(`${r.status} ${(await r.text()).slice(0, 300)}`); await new Promise(ok => setTimeout(ok, 4000 * (i + 1))); } throw Error('o serviço não respondeu'); }
/* sobe o volume de um MP3 sem recomprimir: soma no campo global_gain de cada quadro (MPEG-1 camada 3), 1,5 dB por passo */
function aumentar(b, passos) {
  const BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], SR = [44100, 48000, 32000]; let i = 0, n = 0; if (b.toString('latin1', 0, 3) === 'ID3') i = 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]);
  while (i + 4 < b.length) {
    if (b[i] !== 255 || (b[i + 1] & 0xFE) !== 0xFA) { i++; continue; } const br = BR[b[i + 2] >> 4], sr = SR[b[i + 2] >> 2 & 3]; if (!br || !sr) { i++; continue; } const mono = b[i + 3] >> 6 === 3, tam = Math.floor(144000 * br / sr) + (b[i + 2] >> 1 & 1), ini = (i + 4) * 8; if (i + tam > b.length) break;
    if (!/Xing|Info/.test(b.toString('latin1', i, i + 44))) for (let g = 0; g < 2; g++) for (let c = 0; c < (mono ? 1 : 2); c++) { const bit = ini + (mono ? 18 : 20) + (g * (mono ? 1 : 2) + c) * 59 + 21, B = bit >> 3, d = 8 - (bit & 7), w = b[B] << 8 | b[B + 1], v = w >> d & 255; if (v) { const x = w & ~(255 << d) | Math.min(255, v + passos) << d; b[B] = x >> 8; b[B + 1] = x & 255; } }
    i += tam; n++;
  } if (!n) throw Error('MP3 em formato inesperado'); return b;
}
try {
  if (modo === '--vozes') for (const x of faltaV) { if (!vozes[x.quem]) { console.log('sem voz para', x.quem); continue; } await pede(`/v1/text-to-speech/${encodeURIComponent(vozes[x.quem])}?output_format=mp3_44100_128`, { text: x.tom + x.texto, model_id: 'eleven_v3', language_code: 'pt' }, P('voz', x.id + '.mp3')); console.log('ok', x.id); }
  else if (modo === '--musicas') for (const k of faltaM) { await pede('/v1/music', { prompt: MUSICAS[k], music_length_ms: 90000, force_instrumental: true, model_id: 'music_v2_5' }, P('musica', k + '.mp3')); console.log('ok', k); }
  else if (modo === '--ambiente') { if (so && !AMBIENTES[so]) console.error('Não existe:', so); for (const k of faltaA) { const a = AMBIENTES[k]; await pede('/v1/sound-generation?output_format=mp3_44100_128', { text: a.texto, duration_seconds: a.seg, loop: !a.unico, prompt_influence: .5, model_id: 'eleven_text_to_sound_v3' }, P('ambiente', k + '.mp3')); if (a.ganho) { const f = P('ambiente', k + '.mp3'); fs.writeFileSync(f, aumentar(fs.readFileSync(f), a.ganho)); } console.log('ok', k); } }
  else console.error('Use --vozes, --musicas ou --ambiente.');
} catch (e) { console.error('Parou:', e.message); } registrar();
