# Página da Steam

## Imagens
`python ferramentas/loja.py <pasta> pt` e depois `... en capturas capsulas` geram tudo a partir do próprio jogo (Playwright com Chrome).

| Arquivo | Tamanho | Onde vai |
|---|---|---|
| `captura_1` a `captura_8` | 1920×1080 | Capturas: uma por lugar e uma de dois jogadores |
| `cabecalho_header` | 920×430 | Header Capsule |
| `pequena_small` | 462×174 | Small Capsule: só o nome, para dar para ler pequena |
| `principal_main` | 1232×706 | Main Capsule |
| `vertical` | 748×896 | Vertical Capsule |
| `biblioteca_capsula`, `biblioteca_header` | 600×900, 920×430 | Library Capsule e Library Header |
| `biblioteca_hero` | 3840×1240, sem texto | Library Hero |
| `biblioteca_logo` | 720 de altura, fundo transparente | Library Logo |
| `fundo_pagina` | 1438×810 | Fundo da página (conferir o tamanho no painel) |
| `icone_app` | 184×184 | App Icon |
| `conquistas/` | 256×256 | Ícones coloridos e cinza, e `LISTA.md` com nome e texto nos dois idiomas (conferir o tamanho no painel) |

Tamanhos: https://partner.steamgames.com/doc/store/assets/standard e https://partner.steamgames.com/doc/store/assets/libraryassets

## Trailer
43 segundos, 1920×1080 a 60 quadros, em português e inglês. Filma o próprio jogo, com as vozes atuais, e termina com o nome GDM Game Development Studio. Precisa do ffmpeg, e a pasta de trabalho guarda as cenas:
1. `python ferramentas/trailer/filmar.py <ffmpeg> <pasta de trabalho> pt`
2. `python ferramentas/trailer/montar.py <ffmpeg> <pasta de trabalho> pt <saida.mp4>`

Para o inglês, troque `pt` por `en`. Se só o som mudou, basta o passo 2. Mudou uma voz ou o nome do estúdio, refaça antes de publicar.

## Demo
`cd pc && node montar.mjs --demo`: só o primeiro mundo. Com o número do jogo inteiro em `LOJA_STEAM` (`js/jogo.js`), a tela final ganha o botão que abre a página na Steam.

## Requisitos de sistema (proposta)
Medido no programa de Windows, 1920×1080, em 3 lugares, com dois vendedores na rua:

| Vídeo | Qualidade | Quadros por segundo | 1% pior |
|---|---|---|---|
| Radeon RX 580, i3-8100, 16 GB | Automático | 90 a 97 | 48 |
| Radeon RX 580, i3-8100, 16 GB | Máximo | 87 a 95 | 36 a 48 |
| Intel UHD 630 (integrado), i3-8100 | Automático | 12 no começo, 24 a 35 depois que o jogo reduz sozinho | 5 a 20 |
| Intel UHD 630 (integrado), i3-8100 | Leve | 31 a 32 | 16 |

O programa usa de 1,1 a 2,4 GB de memória e ocupa uns 350 MB no disco.

| | Mínimo | Recomendado |
|---|---|---|
| Sistema | Windows 10 64 bits | Windows 10 64 bits |
| Processador | Intel i3-8100 ou equivalente | Intel i3-8100 ou equivalente |
| Memória | 8 GB | 8 GB |
| Vídeo | Intel UHD 630, na qualidade Leve | Radeon RX 580 ou equivalente |
| Disco | 500 MB | 500 MB |

**Falta** medir em um PC intermediário e em um com 8 GB de verdade: a memória mínima é estimativa.
