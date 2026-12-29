# Online pela Steam

Dois jogadores, cada um no seu computador, em **Um contra o outro** ou **Em dupla**. Funciona só no programa de Windows. O online do navegador (`SalaLocal`, em `js/rede.js`) continua igual, separado deste.

## Como funciona
| Parte | Arquivo | O que faz |
|---|---|---|
| Steam | `pc/steam.js` | Liga a Steam, amigos, convites, conquistas e conexão. Usa `steamworks-ffi-node`, que chama a DLL oficial da Valve. |
| Sala | `pc/sala.js` | As regras: criar, entrar, recusar, conferir versão, limites de tempo, sair. Não conhece a Steam direto, por isso dá para testar sem ela. |
| Ponte | `pc/preload.js` | Só três funções chegam ao jogo: `pede`, `manda` e `ouvir`. |
| Telas | `js/steam.js` | Criar sala, salas abertas, convidar, aceitar convite, avisos. `SalaSteam` tem os mesmos métodos de `SalaLocal`. |
| Partida | `js/rede.js`, `js/jogo.js` | O anfitrião roda a rua e manda o retrato 15 vezes por segundo. A visita manda só os comandos. |

- **Conexão:** `ISteamNetworkingSockets`, de jogador para jogador, pelos servidores da Valve. Ninguém vê o endereço do outro nem precisa mexer no roteador. A biblioteca antiga `ISteamNetworking` não é usada.
- **O anfitrião decide:** vendas, dinheiro, estoque, placar e fim da rodada. Ele confere a compra da visita com o dinheiro dela e recusa a que não fecha.
- **Garantido ou rápido:** retratos da rua e direção vão pelo caminho rápido, que pode perder um; o resto (começo, compras, toques, placar final) vai pelo garantido.
- **Quem entra:** só quem está na sala da Steam, uma pessoa por vez, com a mesma versão do jogo e do protocolo. Conferido na porta e de novo depois de conectar.
- **Queda:** quem fica recebe o aviso e volta à sala ou ao menu. Se o anfitrião sai, a partida acaba. Nenhuma espera é infinita (`LIMITE` em `pc/sala.js`, `ESPERA` em `js/jogo.js`).
- **Sem Steam:** campanha, partida rápida, sem fim e dois no mesmo aparelho seguem funcionando. O online explica o motivo.
- **Mudou o que vai pela rede?** Aumente `PROTO` em `pc/steam.js`. **Nova versão do jogo?** Aumente `version` em `pc/package.json`: versões diferentes não jogam juntas.

## Ligar
1. Criar a conta em https://partner.steamgames.com, pagar a taxa e receber o número do jogo (AppID).
2. Baixar a Steamworks SDK por lá e copiar a pasta `redistributable_bin` para `pc/steamworks_sdk/`. O arquivo que importa é `pc/steamworks_sdk/redistributable_bin/win64/steam_api64.dll`. Ele não vai para o Git.
3. Escrever o número em `pc/steam_appid.txt`. Para testar antes de ter o número: `480`, da Valve.
4. Com a Steam aberta: `cd pc`, `npm install`, `node montar.mjs`. Com o 480, `node montar.mjs --teste`; sem `--teste`, o 480 fica de fora de propósito.

Nenhuma chave secreta entra no jogo. O AppID é público.

## No painel da Steamworks
- Nas opções de lançamento: `OlhaAAgua.exe`, Windows 64 bits.
- Conquistas com os mesmos `id` de `CONQUISTAS` (`js/dias.js`).
- Recursos da loja, só depois dos testes abaixo: multijogador online, cooperativo online, dois no mesmo aparelho, Remote Play Together, controle.
- A demo tem AppID próprio.

## Testes sem Steam
- `node testes/online.js`: as regras da sala, com atraso, perda, versão diferente, queda, cancelamento e excesso de mensagens.
- `python testes/online_jogo.py duelo 60 0.05` e `... dupla ...`: duas cópias inteiras do jogo jogando uma com a outra até o fim. Dê uns 5 minutos.

Usam uma Steam de mentira. **Não provam que o online real funciona.**

## Testes com dois computadores e duas contas (falta fazer)
As duas contas precisam ser amigas na Steam. Anote o resultado de cada um.

| | Teste | O que tem de acontecer | Resultado |
|---|---|---|---|
| A | Criar sala, convidar, aceitar com o jogo aberto | Os dois na sala, com o nome certo | |
| B | Convidar com o jogo do amigo fechado | A Steam abre o jogo já na sala | |
| C | Uma partida inteira de Um contra o outro e a revanche | Mesmo placar nos dois | |
| D | Uma rodada Em dupla, passando mercadoria | Mesma meta e mesmo total | |
| E | Desligar a internet da visita, depois a do anfitrião, no meio da partida | Aviso claro nos dois, sem travar | |
| F | Versões diferentes; sala cheia; convite velho; Steam fechada | Cada um explica o motivo | |
| G | Cada um em uma internet diferente (um no 4G) | Conecta e joga | |
| H | Remote Play Together, com dois jogadores no mesmo aparelho | A segunda pessoa joga pelo controle dela | |
