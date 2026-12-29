'use strict';
/* OLHA A ÁGUA! · comando.js — teclado e controle (Xbox, PlayStation e parecidos), no jogo e em todos os menus.
   Quem mexeu por último manda: o jogo mostra as teclas, os botões do controle ou nada, no caso do dedo.
   Botões pela posição: 0 baixo, 1 direita, 2 esquerda, 3 cima, 4 LB, 5 RB, 6 LT, 7 RT, 9 start, 12 a 15 direcional. */
const NOMES_PAD = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3'], play: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3'], nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L3', 'R3'] };
const HAB_TECLAS = ['KeyQ', 'KeyE', 'KeyR', 'KeyT', 'KeyF', 'KeyG', 'KeyH'], HAB_PAD = [2, 3, 4, 5, 6, 11, 10], HAB_PAD_DUPLA = [2, 4, 5, 6, 11, 10], ESP_PAD = 7;
const Comando = {
  jeito: 'mouse', sel: 0, ant: [], rep: 0, usouDir: false,
  controles() { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected && p.buttons.length >= 10); } catch (e) { return []; } },
  marca(p) { const i = String(p && p.id || '').toLowerCase(); return /xbox|xinput|045e/.test(i) ? 'xbox' : /dualsense|dualshock|playstation|054c|wireless controller/.test(i) ? 'play' : /nintendo|joy-con|057e|pro controller/.test(i) ? 'nin' : 'xbox'; },
  nomePad(p, b) { return NOMES_PAD[this.marca(p)][b] || ''; },
  mostra() { return this.jeito === 'controle' || !JG.toque; },
  muda(j) { if (this.jeito === j) return; this.jeito = j; document.body.classList.toggle('foco', j !== 'mouse'); Telas.ant = ''; if (JG.locais === 2 && JG.tela === 'dia') Telas.montarDuo(); },
  /* nome da tecla ou do botão que faz cada coisa agora */
  rot(a) {
    const p = this.controles()[0], dupla = JG.rua && JG.rua.modo === 'dupla'; if (this.jeito === 'controle' && p) return { grito: this.nomePad(p, 0), cancela: this.nomePad(p, 1), apito: this.nomePad(p, 1), passar: this.nomePad(p, 3), esp: this.nomePad(p, ESP_PAD), habs: (dupla ? HAB_PAD_DUPLA : HAB_PAD).slice(0, 4).map(b => this.nomePad(p, b)).join(' '), item: '◄ ► ▲', anda: 'L', ok: this.nomePad(p, 0), volta: this.nomePad(p, 1), pausa: this.nomePad(p, 9) }[a] || '';
    return { grito: _('Espaço'), cancela: 'C', apito: 'Enter', passar: 'Tab', esp: 'X', habs: 'Q E R T F G H', item: '1 a 9'.replace('a', LINGUA === 'en' ? 'to' : 'a'), anda: 'WASD', ok: _('Espaço'), volta: 'Esc', pausa: 'Esc' }[a] || '';
  },
  dica(a) { return this.jeito === 'mouse' ? '' : ` (${this.rot(a)})`; },
  teclasHab() { const p = this.controles()[0]; return this.jeito === 'controle' && p ? (JG.rua.modo === 'dupla' ? HAB_PAD_DUPLA : HAB_PAD).map(b => this.nomePad(p, b)) : HAB_TECLAS.map(k => k[3]); },

  /* ---------- foco nos menus: pula para o botão mais perto na direção apertada ---------- */
  folha() { return ['conversa', 'pausa', 'painel', 'camelo', 'escolha', 'melhoria', 'balanco', 'deposito', 'mapa', 'menu'].map($).find(e => e && !e.hidden) || null; },
  alvos() { const f = this.folha(); return f ? [...f.querySelectorAll('button:not([disabled]),input:not([disabled])')].filter(e => e.offsetParent !== null || e.getClientRects().length) : []; },
  focar(el) { const f = this.folha(); if (!f) return; const l = this.alvos(); el = el || l.find(e => e.classList.contains('b') && !e.closest('.fila')) || l.find(e => e.classList.contains('b')) || l[0]; if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } },
  mover(dx, dy) {
    const at = document.activeElement, l = this.alvos(); if (!l.includes(at)) return this.focar(); if (at.type === 'range' && dx) { at.value = +at.value + dx; at.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const a = at.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let m = null, d = 1e9;
    for (const e of l) { if (e === at) continue; const b = e.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, vx = bx - ax, vy = by - ay; let frente, lado; if (dx) { if (dx > 0 ? b.left < a.right - 8 : b.right > a.left + 8) continue; frente = vx * dx; lado = Math.max(0, b.top - a.bottom, a.top - b.bottom); if (frente < 4 || lado > Math.max(30, a.height)) continue; lado = lado * 2 + Math.abs(vy) * .6; } else { frente = dy > 0 ? b.top - a.top : a.top - b.top; if (frente < 6 || vy * dy < 4) continue; lado = Math.max(0, b.left - a.right, a.left - b.right) * 1.2 + Math.abs(vx) * .25; } const q = frente + lado; if (q < d) { d = q; m = e; } }
    if (m) { this.focar(m); som.efeito('toque'); }
  },
  apertar() { const e = document.activeElement; if (JG.tela === 'conversa') return $('fala').click(); if (this.alvos().includes(e)) e.click(); else this.focar(); },
  voltar() { if (JG.tela === 'conversa') return $('pula').click(); if (JG.tela === 'pausa') return $('bVolta').click(); const f = this.folha(), v = f && f.querySelector('.volta'); if (v) v.click(); },
  menu(dx, dy) { if (JG.tela === 'conversa') return; this.mover(dx, dy); },

  /* ---------- leitura do controle, uma vez por quadro ---------- */
  ler(dt) {
    const L = this.controles(); if (!L.length) { this.ant = []; return; }
    L.slice(0, 2).forEach((p, n) => {
      const a = this.ant[n] || (this.ant[n] = { b: [], x: 0, y: 0, dir: 0 }), B = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .5)), ant = a.b, novo = i => B(i) && !ant[i], ex = Math.abs(p.axes[0] || 0) > .24 ? p.axes[0] : 0, ey = Math.abs(p.axes[1] || 0) > .24 ? p.axes[1] : 0;
      const algum = ex || ey || p.buttons.some((b, i) => B(i)); if (algum) { const abre = espera; acorda(); this.muda('controle'); if (abre) { a.b = p.buttons.map((b, i) => B(i)); return; } } // o primeiro toque só abre o jogo
      if (JG.tela === 'dia') this.jogo(n, L.length, ex, ey, novo, B, a, dt); else { // menus
        const mx = B(15) || ex > .55 ? 1 : B(14) || ex < -.55 ? -1 : 0, my = B(13) || ey > .55 ? 1 : B(12) || ey < -.55 ? -1 : 0; if (mx || my) { a.dir -= dt; if (a.dir <= 0) { a.dir = a.preso ? .13 : .34; a.preso = 1; this.menu(my ? 0 : mx, my); } } else { a.dir = 0; a.preso = 0; }
        const f = this.folha(), rol = p.axes[3] || 0; if (f && Math.abs(rol) > .3) f.scrollTop += rol * 900 * dt; if (novo(0)) this.apertar(); else if (novo(1)) this.voltar(); else if (novo(9) && JG.tela === 'pausa') voltar(); else if ((novo(4) || novo(5)) && JG.tela === 'camelo') { const q = [...$('camelo').querySelectorAll('[data-a]')]; q.find(b => !b.classList.contains('on')).click(); this.focar(); }
      }
      a.b = p.buttons.map((b, i) => B(i));
    });
  },
  /* com dois controles no mesmo aparelho, cada um leva o seu vendedor; com um só, ele é o jogador 1 e o teclado é o 2 */
  jogo(n, total, x, z, novo, B, a, dt) {
    const r = JG.rua, dois = JG.locais === 2; if (!dois && n) return; const v = dois ? r.v[n] : JG.eu(); if (novo(9)) return pausar();
    if (x || z || a.x || a.y) { r.guiar(v, x, z); a.x = x; a.y = z; }
    if (novo(0) && !r.gritar(v)) som.efeito('nao'); if (novo(ESP_PAD) && !r.usar(v, 'esp')) som.efeito('nao'); if (novo(1)) { if (r.controla) r.apitar(v); else if (r.cancelar(v)) som.efeito('cancela'); } const dupla = r.modo === 'dupla'; if (dupla && novo(3) && !r.passar(v)) som.efeito('nao');
    const H = HABS.filter(h => v.j.hab[h]); (dupla ? HAB_PAD_DUPLA : HAB_PAD).forEach((b, i) => { if (H[i] && novo(b)) r.usar(v, H[i]); }); if (novo(8)) $('bCam').click();
    if (dois) return; const l = [...$('estoque').children]; if (novo(15) || novo(14)) { this.sel = (this.sel + (novo(15) ? 1 : -1) + l.length) % Math.max(1, l.length); this.usouDir = true; Telas.ant = ''; som.efeito('toque'); } this.sel = Math.min(this.sel, Math.max(0, l.length - 1)); const k = l[this.sel] && l[this.sel].dataset.k; if (k && novo(12)) { this.usouDir = true; if (!r.pegar(v, k)) som.efeito('nao'); } if (k && novo(13)) { this.usouDir = true; if (r.devolver(v, k)) som.efeito('pegou'); }
  },
};
for (const ev of ['mousedown', 'touchstart']) addEventListener(ev, () => Comando.muda('mouse'), true);
addEventListener('gamepadconnected', () => { if (window.JOGO && JG.locais === 2 && JG.tela === 'dia') Telas.montarDuo(); });
addEventListener('gamepaddisconnected', () => { if (Comando.jeito === 'controle') { Comando.muda('teclado'); pausar(); } });
