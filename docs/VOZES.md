# Vozes, músicas e ambiente para gravar

## Como as vozes estão hoje
Nenhuma voz é gravada: `js/vozes.js` monta todas na hora, sem custo. Todo mundo fala uma língua inventada, com voz fina, rápida e cantada, como bichinho de desenho (escolha do dono, janeiro de 2027). É só o estilo: nenhuma palavra nem voz de personagem de filme foi copiada.

- **Mais graves do grupo:** Seu Semá, Gilmar, Seu Bira e Zeca. **Mais fina:** Nanda.
- **Mudar uma voz:** em `PERFIL`, `f` é a altura, `k` a garganta (maior, mais fina), `canta` a melodia e `ritmo` a duração das sílabas. Os fregueses ficam em `FREGUES`.
- **Conferir:** `node testes/vozes.js`. **Ouvir:** `node testes/vozes.js wav <pasta>`.

As vozes descritas abaixo são o plano para o caso de um dia gravar com gente ou no ElevenLabs. Elas são de timbre natural: se for gravar, decida antes se mantém o estilo fino.

## Como gravar
O jogo já toca com som sintetizado. Cada MP3 gravado entra no lugar do sintetizado, então dá para fazer aos poucos.

1. No ElevenLabs, escolha ou crie uma voz para cada personagem e copie o ID de cada uma para `ferramentas/vozes.json`.
2. Deixe a chave `ELEVENLABS_API_KEY` só no `.env` da raiz, que não vai para o git nem para o programa de Windows.
3. Rode `node --env-file=.env ferramentas/gravar.mjs` para ver o que falta e quantos caracteres vai usar. Depois `--vozes`, `--musicas` ou `--ambiente`.

O programa grava só o que falta e registra sozinho em `js/gravacoes.js`. Para refazer um som, apague o MP3 e rode de novo. Confira no seu plano se o uso comercial está liberado antes de lançar.

## Vozes
| Personagem | Como é |
|---|---|
| dinho | Homem, 24 anos, voz jovem e quente, sempre com um sorriso. |
| keila | Mulher, 26 anos, voz firme e debochada, ritmo rápido. |
| nanda | Mulher, 19 anos, voz leve e acelerada, meio skatista. |
| bira | Homem, 62 anos, voz grave e mansa, de contador de histórias. |
| cleide | Mulher, 48 anos, voz forte e acolhedora, de feirante. |
| zeca | Homem, 30 anos, voz de locutor de rádio, empostada. |
| julia | Mulher, 21 anos, voz clara e simpática, de vizinha. |
| leo | Homem, 22 anos, voz descontraída, cheia de energia. |

## Gritos: 13 produtos × 8 personagens = 104
Pregão de rua: a penúltima sílaba longa e cantada. Arquivo: `voz/grito_<produto>_<personagem>.mp3`. Em inglês o grito continua em português, com a tradução escrita na tela.

| Produto | Texto |
|---|---|
| agua | Olha a água! |
| bala | Olha a bala! |
| pano | Olha o pano! |
| picole | Olha o picolé! |
| guarda | Olha a chuva! |
| oculos | Olha o óculos! |
| bandeira | Olha a bandeira! |
| carreg | Olha o carregador! |
| flor | Olha a flor! |
| morango | Olha o morango! |
| paoqueijo | Olha o pão de queijo! |
| amendoim | Olha o amendoim! |
| docedeleite | Olha o doce! |

## Reações: 5 × 8 = 40
Arquivo: `voz/<reação>_<personagem>.mp3`.

| | tombo | venda | golpe | vitoria | derrota |
|---|---|---|---|---|---|
| dinho | Opa, chão! | Bora, bora! | Aprendi essa hoje! | A rua é nossa! | Amanhã tem mais. |
| keila | Ai! Quem botou isso aí? | Mais um, próximo! | Sai da frente! | Eu avisei! | Isso não vai ficar assim. |
| nanda | Ralei o joelho! | Voando! | Segura essa! | Ganhei e nem suei! | Ah, não valeu! |
| bira | Eita, minhas costas! | Obrigado, meu amigo! | Chega mais, vamos prosear! | Devagar também chega! | Faz parte da história. |
| cleide | Ai, meu Deus! | Leva dois, meu bem! | Olha o caixote! | Rainha é rainha! | Deixa estar, meu bem. |
| zeca | Saí do ar! | Vendido! | Promoção relâmpago! | Líder de audiência! | Voltamos após os comerciais. |
| julia | Não estava na conta! | Troco certinho! | Quem dá mais? | Fechou certinho! | Vou refazer a conta. |
| leo | Tô inteiro! | É gol! | Agora é raça! | É campeão! | Perdi, mas joguei! |

## Músicas: 10
Arquivo: `musica/<nome>.mp3`, cerca de 90 segundos, sem voz. As 10 já foram gravadas e custaram 11.886 créditos. O volume delas no jogo é `VOL_GRAVADA`, em `js/som.js`. O plano Starter permite 17 minutos de música por mês.

| Nome | Pedido |
|---|---|
| menu | Classic samba with cavaquinho, pandeiro, surdo and a whistled melody, 96 BPM, sunny and inviting. |
| avenida | Upbeat samba de roda with cavaquinho, tamborim, surdo and cuica, 112 BPM, busy avenue energy. |
| orla | Bossa nova with nylon guitar, soft shaker and whistled melody, 100 BPM, beach breeze. |
| centro | Samba-funk with slap bass, wah guitar and tight brass hits, 108 BPM, crowded downtown. |
| feira | Forró pé de serra with accordion, zabumba and triangle, 112 BPM, lively street market. |
| pedagio | Brazilian country with viola caipira plucking, accordion pads and light brushes, 96 BPM, mountain road. |
| estadio | Football crowd batucada with marching snares, big surdos, trumpets and claps, 122 BPM, stadium excitement. |
| ladeira | Baroque colonial town mood with flute, seven-string guitar and gentle ciranda percussion, 92 BPM, nostalgic. |
| duelo | Tense fast samba in a minor key with driving percussion, low brass and cuica stabs, 130 BPM, final boss duel. |
| festa | Triumphant carnival samba-enredo with full brass, drums and whistles, 120 BPM, grand opening celebration. |

## Ambiente: 10
Arquivo: `ambiente/<nome>.mp3`. Os textos e o volume de cada um ficam em `AMBIENTES`, em `ferramentas/roteiro.mjs`. Os fundos têm 30 segundos e se repetem com o fim misturado ao começo; os dois trovões têm 6 segundos e tocam uma vez. Custo: 40 créditos por segundo pela tabela, 10.080 no total. O campo `ganho` sobe o MP3 em passos de 1,5 dB. Sem gravação, o jogo usa a versão sintetizada.

| Nome | O que se ouve |
|---|---|
| avenida | Trânsito distante e passarinho |
| orla | Mar e gaivota |
| centro | Bonde e gente passando |
| feira | Vozes de feira, sem palavra que se entenda |
| pedagio | Caminhões |
| estadio | Torcida ao longe |
| ladeira | Sino e brisa |
| chuva | Chuva na calçada, por cima do lugar |
| trovao1, trovao2 | Trovão |

As conversas da história não têm voz gravada, por decisão do escopo: usam a língua inventada de `js/vozes.js`, com uma voz própria para cada personagem. Enquanto os gritos e as reações acima não forem gravados, eles também saem dali.
