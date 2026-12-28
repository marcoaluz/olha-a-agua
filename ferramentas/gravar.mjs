/* Grava vozes e músicas no ElevenLabs e registra em js/gravacoes.js. Precisa do Node 18 ou mais novo.
   A chave fica só na variável de ambiente ELEVENLABS_API_KEY; nunca escreva a chave num arquivo.
     node ferramentas/gravar.mjs                 mostra o que falta e quantos caracteres vai usar, sem gastar nada
     node ferramentas/gravar.mjs --vozes         grava os gritos e as reações que faltam
     node ferramentas/gravar.mjs --vozes keila   só de um personagem
     node ferramentas/gravar.mjs --musicas       grava as músicas que faltam
   Para refazer um som, apague o MP3 e rode de novo. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { lista, MUSICAS, QUEM } from './roteiro.mjs';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), arqV = path.join(RAIZ, 'ferramentas', 'vozes.json'), P = (...a) => path.join(RAIZ, ...a), tem = f => fs.existsSync(f) && fs.statSync(f).size > 800;
if (!fs.existsSync(arqV)) fs.writeFileSync(arqV, JSON.stringify(Object.fromEntries(Object.keys(QUEM).map(q => [q, ''])), null, 2) + '\n');
const vozes = JSON.parse(fs.readFileSync(arqV, 'utf8')), [modo, so] = process.argv.slice(2), L = lista().filter(x => !so || x.quem === so), faltaV = L.filter(x => !tem(P('voz', x.id + '.mp3'))), faltaM = Object.keys(MUSICAS).filter(k => !tem(P('musica', k + '.mp3')));
function registrar() { const v = lista().filter(x => tem(P('voz', x.id + '.mp3'))), m = Object.keys(MUSICAS).filter(k => tem(P('musica', k + '.mp3'))); const o = (n, l, d) => `const ${n} = {${l.length ? '\n' + l.map(k => `  ${k}: '${d}/${k}.mp3',`).join('\n') + '\n' : ''}};\n`; fs.writeFileSync(P('js', 'gravacoes.js'), `'use strict';\n/* OLHA A ÁGUA! · gravacoes.js — escrito por ferramentas/gravar.mjs. O que não está aqui continua sintetizado. */\n` + o('VOZES', v.map(x => x.id), 'voz') + o('MUSICAS', m, 'musica')); console.log(`js/gravacoes.js: ${v.length} vozes e ${m.length} músicas.`); }
if (!modo) { console.log(`Faltam ${faltaV.length} de 144 vozes (${faltaV.reduce((a, x) => a + x.texto.length + x.tom.length, 0)} caracteres) e ${faltaM.length} de 10 músicas (cerca de 90 segundos cada).`); const sem = Object.keys(QUEM).filter(q => !vozes[q]); if (sem.length) console.log(`Preencha ferramentas/vozes.json com o ID de voz de: ${sem.join(', ')}.`); registrar(); process.exit(0); }
const chave = process.env.ELEVENLABS_API_KEY; if (!chave) { console.error('Defina ELEVENLABS_API_KEY antes de rodar.'); process.exit(1); }
async function pede(url, corpo, arq) { for (let i = 0; i < 4; i++) { const r = await fetch('https://api.elevenlabs.io' + url, { method: 'POST', headers: { 'xi-api-key': chave, 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); if (r.ok) { fs.mkdirSync(path.dirname(arq), { recursive: true }); fs.writeFileSync(arq, Buffer.from(await r.arrayBuffer())); return; } if (r.status !== 429 && r.status < 500) throw Error(`${r.status} ${(await r.text()).slice(0, 300)}`); await new Promise(ok => setTimeout(ok, 4000 * (i + 1))); } throw Error('o serviço não respondeu'); }
try {
  if (modo === '--vozes') for (const x of faltaV) { if (!vozes[x.quem]) { console.log('sem voz para', x.quem); continue; } await pede(`/v1/text-to-speech/${encodeURIComponent(vozes[x.quem])}?output_format=mp3_44100_128`, { text: x.tom + x.texto, model_id: 'eleven_v3', language_code: 'pt' }, P('voz', x.id + '.mp3')); console.log('ok', x.id); }
  else if (modo === '--musicas') for (const k of faltaM) { await pede('/v1/music', { prompt: MUSICAS[k], music_length_ms: 90000, force_instrumental: true, model_id: 'music_v2_5' }, P('musica', k + '.mp3')); console.log('ok', k); }
  else console.error('Use --vozes ou --musicas.');
} catch (e) { console.error('Parou:', e.message); } registrar();
