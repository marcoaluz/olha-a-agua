# Olha a Água! no Windows

## Só jogar
Descompacte a pasta inteira e abra `OlhaAAgua.exe`. O Windows pode avisar que o programa é de um editor desconhecido, porque ele ainda não tem assinatura digital: clique em **Mais informações** e em **Executar assim mesmo**. F11 alterna tela cheia e janela.
O jogo fica guardado em `%APPDATA%\Olha a Agua\salvo.json`, com a versão anterior ao lado em `.bak`.

## Montar de novo depois de mudar o jogo
1. Instale o Node.js 20 ou mais novo.
2. Nesta pasta, rode `npm install`.
3. Rode `node montar.mjs`. O programa sai em `saida/OlhaAAgua-win32-x64`.
   - `node montar.mjs --demo` monta a demonstração: só o primeiro mundo.
   - `npm start` abre sem montar (usa a última cópia em `jogo/`).
   - A demo e o jogo inteiro têm arquivos de progresso separados.

## Steam
O passo a passo para ligar conquistas e online, o que configurar na Steamworks e os testes com dois computadores estão em `docs/ONLINE_STEAM.md`. Sem isso o jogo funciona, só o online fica desligado.
