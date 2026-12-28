# Olha a Água! no Windows

## Só jogar
Descompacte a pasta inteira e abra `OlhaAAgua.exe`. O Windows pode avisar que o programa é de um editor desconhecido, porque ele ainda não tem assinatura digital: clique em **Mais informações** e em **Executar assim mesmo**. F11 alterna tela cheia e janela.
O jogo fica guardado em `%APPDATA%\Olha a Agua\salvo.json`, com a versão anterior ao lado em `.bak`.

## Montar de novo depois de mudar o jogo
1. Instale o Node.js 20 ou mais novo.
2. Nesta pasta, rode `npm install`.
3. Rode `node montar.mjs`. O programa sai em `saida/OlhaAAgua-win32-x64`.
   - `node montar.mjs --demo` monta a demonstração: só o primeiro mundo.
   - `npm start` abre sem montar.

## Quando houver conta na Steam
1. Crie `steam_appid.txt` nesta pasta com o número do jogo e rode `npm install steamworks.js`.
2. No Steamworks, cadastre as conquistas com os mesmos nomes de `CONQUISTAS` em `js/dias.js` (`mundo_avenida`, `embalo8`...). O jogo já avisa a Steam quando cada uma sai.
3. O online pela rede da Steam ainda precisa ser escrito e testado com duas contas: `window.NATIVO.sala` deve ter os métodos da classe `SalaLocal` de `js/rede.js`. O modo de dois jogadores no mesmo aparelho já serve para o Remote Play Together.
