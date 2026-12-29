'use strict';
/* Tudo o que o jogo fala com a Steam passa por aqui: conquistas, amigos, salas e a ligação entre os dois jogadores.
   Biblioteca: steamworks-ffi-node (chama a DLL oficial da Valve). Rede: ISteamNetworkingSockets, P2P pelos servidores da Valve.
   Sem Steam, sem DLL ou sem número do jogo, o resto do jogo roda igual e o online diz por quê. */
const fs = require('fs'), path = require('path'), { Sala } = require('./sala.js');
const PROTO = 1; // mude quando o que vai pela rede (js/rede.js, js/steam.js ou sala.js) deixar de combinar com a versão anterior
const TESTE = 480; // Spacewar, da Valve: só para testar, nunca para vender

function ligarSteam({ app, ipcMain, janela, versao }) {
  let S = null, L = null, por = '', sala = null, relogio = null, veloz = false, convite = null, appid = 0, ritmo = () => {};
  try { appid = parseInt(fs.readFileSync(path.join(__dirname, 'steam_appid.txt'), 'utf8'), 10) || 0; } catch (e) {}
  const dll = path.join(__dirname, 'steamworks_sdk', 'redistributable_bin', 'win64', 'steam_api64.dll');
  if (!appid) por = 'semnumero'; else if (!fs.existsSync(dll)) por = 'semdll'; else try {
    L = require('steamworks-ffi-node'); const s = L.SteamworksSDK.getInstance(); s.setSdkPath(path.join(__dirname, 'steamworks_sdk')); s.setLogger({ debug() {}, info() {}, warn: (...a) => console.warn(...a), error: (...a) => console.error(...a) });
    if (app.isPackaged && appid !== TESTE && s.restartAppIfNecessary(appid)) return { reiniciar: true }; // aberto por fora: a própria Steam abre de novo
    if (s.init({ appId: appid })) S = s; else por = 'fechada';
  } catch (e) { console.error('steam', e.message); por = 'fechada'; }

  const manda = x => { const j = janela(); if (j && !j.isDestroyed()) j.webContents.send('steam', x); }, tenta = (f, r) => { try { return f(); } catch (e) { console.error('steam', e.message); return r; } };
  if (S) {
    const M = S.matchmaking, N = S.networkingSockets, E = L.ESteamNetworkingConnectionState, eu = S.getStatus().steamId; tenta(() => S.networkingUtils.initRelayNetworkAccess());
    const ERRO = { 2: 'sumiu', 4: 'cheia' };
    const api = {
      eu: () => eu, nome: id => String(tenta(() => id === eu ? S.friends.getPersonaName() : S.friends.getFriendPersonaName(id), '') || '').slice(0, 24),
      criar: async tipo => { const r = await M.createLobby(tipo === 'todos' ? L.ELobbyType.Public : L.ELobbyType.FriendsOnly, 2); return r.success ? r.lobbyId : null; },
      entrar: async id => { const r = await M.joinLobby(id); return r.success ? { ok: true, id } : { ok: false, por: ERRO[r.response] || 'entrar' }; },
      deixar: id => tenta(() => M.leaveLobby(id)), dado: (id, k) => tenta(() => M.getLobbyData(id, k), ''), poeDado: (id, k, v) => tenta(() => M.setLobbyData(id, k, v)), dono: id => tenta(() => String(M.getLobbyOwner(id)), null),
      membros: id => tenta(() => M.getLobbyMembers(id).map(String), []), aberta: (id, sim) => tenta(() => M.setLobbyJoinable(id, sim)), convidar: (id, amigo) => tenta(() => M.inviteUserToLobby(id, amigo), false),
      escutar: () => tenta(() => N.createListenSocketP2P(0) || null, null), calar: l => tenta(() => N.closeListenSocket(l)),
      ligar: id => tenta(() => N.connectP2P(id, 0) || null, null), aceitar: c => tenta(() => N.acceptConnection(c) === L.EResult.OK, false), fechar: (c, m, txt) => tenta(() => N.closeConnection(c, m, txt, true)),
      enviar: (c, txt, garantido) => tenta(() => (garantido ? N.sendReliable(c, txt) : N.sendUnreliable(c, txt)).success, false),
      receber: c => tenta(() => N.receiveMessages(c, 32).map(m => ({ de: m.identityPeer || m.identity, txt: m.data.toString('utf8') })), []),
      ping: c => tenta(() => N.getConnectionRealTimeStatus(c), null),
    };
    sala = new Sala(api, x => { if (x.t === 'estado' || x.t === 'fora') ritmo(); manda(x); }, { proto: PROTO, versao });
    N.onConnectionStateChange(m => sala.ligacao({ c: m.connection, de: String(m.info.identityRemote), entrou: !!m.info.listenSocket, motivo: m.info.endReason, estado: m.newState === E.Connected ? 'ligada' : m.newState === E.Connecting || m.newState === E.FindingRoute ? 'indo' : 'fim' }));
    M.onGameLobbyJoinRequested(e => chama(e.lobbyId));
    /* fora de uma sala basta olhar de vez em quando; dentro dela, a cada 8 milésimos */
    const passo = () => { tenta(() => S.runCallbacks()); if (veloz) { tenta(() => N.runCallbacks()); tenta(() => sala.passo()); } tenta(() => { N.getPendingStateChanges(); N.getPendingConnectionRequests(); }); };
    ritmo = () => { const v = sala.estado !== 'fora'; if (relogio && v === veloz) return; veloz = v; clearInterval(relogio); relogio = setInterval(passo, v ? 8 : 200); }; ritmo();
    chama(tenta(() => M.getConnectLobbyIdFromCommandLine(), null) || doComando(process.argv));
  }
  function doComando(argv) { const i = argv.indexOf('+connect_lobby'); return i >= 0 && /^\d{5,20}$/.test(argv[i + 1] || '') ? argv[i + 1] : null; }
  function chama(id) { if (!id) return; convite = String(id); manda({ t: 'convite' }); const j = janela(); if (j) { if (j.isMinimized()) j.restore(); j.focus(); } }

  const salas = async modo => {
    const M = S.matchmaking, C = L.ELobbyComparison.Equal, vistas = new Map(), ver = id => { const d = k => M.getLobbyData(id, k); if (d('jogo') === 'olha-a-agua' && d('estado') === 'esperando' && d('proto') === String(PROTO) && d('versao') === String(versao) && d('modo') === modo) vistas.set(id, { id, nome: d('nome').slice(0, 24) }); };
    for (const [k, v] of [['jogo', 'olha-a-agua'], ['modo', modo], ['proto', String(PROTO)], ['versao', String(versao)], ['estado', 'esperando']]) M.addRequestLobbyListStringFilter(k, v, C); M.addRequestLobbyListFilterSlotsAvailable(1); M.addRequestLobbyListDistanceFilter(L.ELobbyDistanceFilter.Far); M.addRequestLobbyListResultCountFilter(20);
    const r = await M.requestLobbyList(); if (r.success) r.lobbies.forEach(id => ver(String(id))); for (const a of amigos()) if (a.sala && !vistas.has(a.sala)) { ver(a.sala); if (!vistas.has(a.sala)) M.requestLobbyData(a.sala); } return [...vistas.values()].slice(0, 20);
  };
  const amigos = () => S.friends.getAllFriends().filter(a => a.personaState > 0).map(a => { const g = tenta(() => S.friends.getFriendGamePlayed(a.steamId), null), aqui = !!g && String(g.gameId) === String(appid); return { id: a.steamId, nome: String(a.personaName).slice(0, 24), aqui, sala: aqui && g.steamIDLobby && g.steamIDLobby !== '0' ? String(g.steamIDLobby) : '' }; }).sort((a, b) => b.aqui - a.aqui || a.nome.localeCompare(b.nome)).slice(0, 100);

  ipcMain.handle('steam', async (e, f, a, b) => {
    if (f === 'como') return { ok: !!S, por, teste: appid === TESTE, eu: S ? { id: S.getStatus().steamId, nome: S.friends.getPersonaName() } : null, convite: !!convite }; if (!S) return null;
    try { switch (f) { case 'criar': return void sala.criar(a, b); case 'entrar': return void sala.entrar(a); case 'aceitar': { const c = convite; convite = null; return c ? void sala.entrar(c) : null; } case 'recusar': convite = null; return null; case 'sair': sala.sair(); setTimeout(ritmo, 500); return null; case 'comecou': return sala.comecou(); case 'convidar': return sala.convidar(a); case 'amigos': return amigos(); case 'salas': return await salas(a === 'dupla' ? 'dupla' : 'duelo');
      case 'ligacao': { const q = sala.c && S.networkingSockets.getConnectionRealTimeStatus(sala.c); return q ? { ping: q.ping, qualidade: q.connectionQualityLocal, sai: q.outBytesPerSec, entra: q.inBytesPerSec } : null; } } } catch (x) { console.error('steam', f, x.message); } return null;
  });
  ipcMain.on('steam-manda', (e, texto, garantido) => { if (S) tenta(() => sala.manda(String(texto), !!garantido)); });
  return {
    tem: !!S, conquista: id => { if (S) Promise.resolve(tenta(() => S.achievements.unlockAchievement(id))).catch(() => {}); }, segunda: argv => { if (S) chama(doComando(argv)); },
    /* espera um instante para o "saí" chegar do outro lado, e só então desliga */
    fechar: async () => { if (!S) return; const s = S; const ligada = sala.c; tenta(() => sala.sair()); if (ligada) await new Promise(ok => setTimeout(ok, 250)); clearInterval(relogio); S = null; tenta(() => s.networkingSockets.closeAll()); tenta(() => s.shutdown()); },
  };
}
module.exports = { ligarSteam, PROTO };
