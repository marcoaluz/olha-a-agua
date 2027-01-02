# Olha a Água!

## Abrir no VS Code
1. Descompacte a pasta inteira.
2. No VS Code, vá em **Arquivo > Abrir Pasta** e escolha `olha-a-agua`.
3. Aperte **F5**: o jogo abre no Edge. Para usar o Chrome, troque na lista do painel "Executar e Depurar".

Mudou um arquivo, salve e recarregue a página do jogo. Não precisa instalar nada para jogar ou mexer. Dois cliques em `index.html` também abrem o jogo.

## Onde mexer
| Quero mudar | Arquivo |
|---|---|
| Fases, preços, personagens, estrelas, festas | `js/dias.js` |
| Falas da história | `js/conversas.js` |
| Textos em inglês | `js/idioma.js` |
| Regras do trânsito e da venda | `js/rua.js` |
| Menus e telas | `js/telas.js` e `index.html` |
| Personagens e carros | `js/modelos.js` |
| Os lugares | `js/cenario.js` |
| Música e sons | `js/som.js`, `js/vozes.js` (a voz de cada personagem) |

O `CLAUDE.md` explica o projeto por dentro. Quem usa o Claude Code nesta pasta já parte dele.

## Conferir depois de mudar (precisa do Node.js 20 ou mais novo)
- `node testes/robo.js 0.6 1` joga a campanha inteira sozinho.
- `node testes/idioma.js` acha texto sem inglês.

## Programa de Windows
Fica na pasta `pc`. O passo a passo está em `pc/LEIAME.md`.

## Online
Fora do link do Claude, o online só liga duas abas do mesmo navegador. Entre duas casas ele funciona pelo link do jogo; na Steam, a parte de rede ainda precisa ser feita. O modo de dois jogadores no mesmo computador funciona em qualquer lugar.
