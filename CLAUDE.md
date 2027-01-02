# Olha a Água!

Jogo em 3D para PC, que também roda no navegador. O jogador vende num farol brasileiro: no verde enche a caixa, no vermelho corre entre os carros e vende, e volta antes de abrir. Campanha de 7 mundos e reta final (45 fases), um chefe por mundo com golpe próprio e duelo final; partida rápida; dois jogadores no mesmo aparelho ou online, um contra o outro ou em dupla; modo sem fim. Três estrelas por fase e sete festas que se abrem com elas. Português e inglês. HTML, CSS e JavaScript puros, sem build.

## Rodar
- Navegador: abrir `index.html` com dois cliques, ou `npx serve .`.
- Windows: pasta `pc/` (ver `pc/LEIAME.md`).
- `node testes/robo.js 0.6 1` joga a campanha sem tela e mostra as contas; `node testes/robo.js 0.5 6` resume seis campanhas.
- `node testes/duelo.js 30` põe os 8 personagens uns contra os outros; `node testes/dupla.js` mede até onde vai uma dupla fraca, média e forte; `node testes/lados.js` confere se os dois lados da rua são justos; `node testes/idioma.js` acha texto sem inglês; `node testes/estrelas.js 8` e `node testes/estrelas.js festas` mostram quanto cada estrela custa a um jogador médio e a um bom.
- `node testes/online.js` testa as regras da sala e `python testes/online_jogo.py duelo` (ou `dupla`) põe duas cópias do jogo jogando pela rede, com uma Steam de mentira; leva uns 5 minutos.
- `python testes/atos.py <pasta> 8,11` joga essas fases no jogo de verdade e fotografa cada ato (aviso, começo, fim); sem os números, faz de 7 a 45 (peça umas três por vez). Depois das fases vêm o tamanho da tela e a língua: `24 812x375 en`. Um de cada vez: dois navegadores juntos travam.
- `node testes/regras_atos.js` joga cada fase com ato várias vezes, sem tela, e confere se o ato avisa, começa, termina e é justo. Aceita as fases: `25,26`.
- `node testes/atos_dois.js 24` faz o mesmo nas partidas de dois, mede os dois lados e confere se a visita do online recebe o ato igual ao anfitrião. Aceita `duelo` ou `dupla` e os mundos: `40 duelo 1,2`.

## Arquivos
| Arquivo | O que faz |
|---|---|
| `js/idioma.js` | `_('texto {0}', valor)`: português é o original, o inglês fica no dicionário `EN`. |
| `js/dias.js` | Produtos, personagens, roupas, habilidades, golpes, mundos, fases, estrelas (`VALOR_ESTRELA`, `DESAFIOS`), festas (`FESTAS`), conquistas, preços, metas da dupla. Só dados. |
| `js/conversas.js` | A história, em português e inglês. Chaves explicadas no topo. |
| `js/rua.js` | Regras: trânsito, farol, pedidos, motos, novidades de cada lugar, golpes de chefe, passar mercadoria. Não desenha. |
| `js/cerebro.js` | Inteligência do rival. Nível de 0 a 1; usa os mesmos comandos do jogador e sabe fugir de onda e de golpe. |
| `js/rede.js` | Online: o anfitrião roda a rua e manda um retrato 15 vezes por segundo. |
| `js/steam.js` | Telas do online pela Steam e `SalaSteam`, com os mesmos métodos de `SalaLocal`. Só no programa de Windows. |
| `pc/sala.js`, `pc/steam.js` | Regras da sala (testáveis sem Steam) e a conversa com a Steam: amigos, convites, conexão, conquistas. Tudo em `docs/ONLINE_STEAM.md`. |
| `js/efeitos.js` | O especial de cada personagem na tela: círculo de aviso no chão e os 8 atordoamentos (`FAZ`, `POSE`, `COR`), um por personagem. |
| `js/perigos.js` | Desenha os perigos de rua dos dois lados: bicicletas da orla e o bloco de carnaval, fiscais do rapa no centro e tomatada na feira. As regras ficam em `rua.js` (`peri`) e em `atos.js`. |
| `js/atos.js` | O que acontece no meio da fase (`Atos`) e as falas (`ATOS_FALA`, `ATOS_FAIXA`). Orla: onda mansa, excursão, casais, virada do tempo, bloco, ensaio de golpe e meia-noite. Centro: gente com pressa, greve com o ponto lotado, criança que muda de ideia, rua alagada, encomenda do Gilmar. Feira: estreia do tomate, sol depois da chuva, caminhão que pega, leva três, xepa e concurso da rainha. Pedágio: cancela com sono, cancela que emperra e troca de faixa, comboio da safra, neblina que vai e volta, família que pede dois, três dourados. Estádio: gol anunciado, portões abertos, refrão, placar, pênaltis e volta olímpica. Ladeira: turistas no alto, quadrilha, procissão, três bandas, neblina que sobe e sino das seis. Reta final: visita de cada mundo, sinal do Semá falhando e a rua que acende os faróis. Cada fase liga os seus no campo `atos` de `dias.js`, das fases 7 a 45. O antes e depois de cada fase, com dificuldade e dinheiro medido, está em `docs/FASES.md`. |
| `js/palco.js` | Desenha o que só existe por causa de um ato (`Palco`): botes e água da enchente, van escolar, pontos de ônibus, caminhão enguiçado, arco-íris, feirantes da xepa, palco e coroa da rainha, carrinho do Gilmar. Cada peça nasce na primeira vez que a fase pede (`uma`) e `Palco.todos()` esquenta tudo antes de abrir. |
| `js/palco2.js` | O mesmo para o Pedágio, o Estádio, a Ladeira e a reta final (`Palco2`): painel do posto, conserto da cancela, caminhão da safra, van da família, telão, palco das bandas, sino e pombos, curto no Semá, luzes da rua e o elenco (`ELENCO`: técnico, torcida, time, quadrilha, procissão, turistas, músicos, vizinhos). `tarefas(d)` lista o que a fase vai usar; `adiantar()` constrói uma peça por vez enquanto a pessoa lê o jornal. |
| `js/cena.js` | Three.js: câmera, luz, balões, efeitos, quem está em cena. |
| `js/telas.js` | Menus, mapa, campanhas guardadas, escolha, depósito, camelódromo, balanço, conversa, painel do jogo. |
| `js/comando.js` | Teclado e controle no jogo e nos menus; nomes das teclas e botões na tela. |
| `js/jogo.js` | Progresso, campanha, partidas, saguão online, eventos e o laço. |
| `js/modelos.js` | Carros, bonde, os 8 personagens com roupa por peça e traje de gala, pedestres, ícones, retratos. |
| `js/cenario.js` | Os 7 lugares, luz por hora do dia, clima, festas, onda, cancelas, loja, apagão. |
| `js/vozes.js` | A voz inventada de cada um, montada na hora (`Voz`): `PERFIL` tem altura, garganta, sopro, rouquidão, melodia, ritmo e pregão de cada personagem, do Seu Semá e do Gilmar; `HUMOR` muda tudo isso com a cara da conversa. Todos falam fino, rápido e cantado, como bichinho de desenho, por decisão do dono; é só o estilo, sem copiar palavra nem voz de personagem de filme. `frase`, `pregao`, `reacao` e `fregues` devolvem as amostras, e `som.js` toca (`solta`) e guarda. |
| `js/som.js`, `js/gravacoes.js` | Música por lugar, efeitos e fundo de cada lugar (`FUNDO`) sintetizados; o que for gravado entra em `gravacoes.js` (o ambiente e as músicas já são gravados, em `ambiente/` e `musica/`; o ambiente tem o sintetizado de reserva). O ambiente tem volume próprio (`P.volA`) e fica abaixo da música. |
| `js/base3d.js`, `js/three.js` | Montador de malhas e a bandeira do Brasil (`pintaBrasil`); Three.js r180 (MIT, não editar). |
| `marca/gdm-logo-1536.webp` | O logo do estúdio (GDM Game Development Studio), que abre o jogo. Fundo transparente: só funciona no escuro (`#05060b`), no amarelo as letras somem. Vai para o programa de Windows pela lista de `pc/montar.mjs`. |
| `fotos/fase1.jpg` a `fase45.jpg` | Foto de cada fase, usada na prévia "Amanhã" e no mapa. Mudou o visual de uma fase: `testes/fotos.py` refaz (precisa de Playwright). `festa1.jpg` a `festa7.jpg` são das festas: `testes/fotos_festas.py`. |
| `ferramentas/gravar.mjs` | Grava vozes, músicas e sons de ambiente no ElevenLabs a partir de `ferramentas/roteiro.mjs`. |
| `ferramentas/loja.py` | Capturas, cápsulas e ícones das conquistas para a página da Steam, tirados do próprio jogo. Com `programa`, refaz o ícone do Windows (`pc/icone.*`), que é o Seu Semá igual ao da loja. Tamanhos, demo e requisitos em `docs/STEAM_LOJA.md`. |
| `ferramentas/trailer/` | O trailer de 43 s, 1080p60, em português e inglês: `tomadas.js` (cenas e legendas no compasso da música), `filmar.py` (filma quadro a quadro, com `--prova` para conferir antes) e `montar.py` (efeitos do jogo, trilha e volume). O som usa `vozes.js`: mudou uma voz, refaça o trailer. Passo a passo em `docs/STEAM_LOJA.md`. |

## Regras do jogo que não podem quebrar
- Mercadoria vale só para a fase e só é cobrada se a fase terminar (`P.pago`). O que sobra vira crédito (`haver`), menos o que tem `perde`.
- Roupas, habilidades e jeitinhos ficam até o fim da campanha e mudam o personagem.
- O chefe entra na fase 3 de cada mundo (na avenida, na 5) com a verba do mundo. A fase 6 é o duelo final: quem perde repete só ela, com o dinheiro de antes; cada derrota seguida cansa um pouco o chefe.
- O primeiro mundo já tem uma fase de festa (Dia de jogo, a 5ª): variedade logo no começo é o que faz a pessoa querer a próxima fase. O balanço sempre mostra a prévia da fase seguinte.
- Todo golpe avisa 1,5 segundo antes e tem saída. Um por sinal, dois a partir do quarto.
- Todo ato avisa no verde anterior (fala do Semá), tem começo na tela (faixa e som) e fim claro, e nunca soma com onda ou moto no mesmo aperto: `Atos.segura()` atrasa a onda. As fases 1 a 6 não têm ato. Nas partidas de dois entra um ato por rodada, e só os que valem igual para os dois lados (`ATO_DOIS` em `dias.js`: excursão, casais, bloco e cortejos, leva três, comboio, turistas e quadrilha), nunca no primeiro sinal; o resto usa `semAto`, o dia como era. Virada, encomenda, ensaio, neblina e falhas do Semá são só da campanha.
- O ensaio (`t: 'ensaio'`) é o golpe do chefe uma vez só, mais devagar (2,6 s de aviso), na fase antes do duelo. Fora dele, golpe só no duelo final.
- Pedido marcado se reconhece pelo balão (`Cena.marcaBal`): laranja tremendo com relógio tem pressa; roxo com ? vai trocar (pisca 2,4 s antes, uma vez só, nunca enquanto é atendido); x3 quer três; estrela conta para a encomenda. A encomenda aparece no cartaz da esquerda (`Telas.cartaz`) já no verde, e ignorar não dá castigo.
- Mais marcas de pedido: selo de cancela é quem está preso e paga mais; família é o par da van (fechar os dois dá prêmio); buzina é pedido escondido pela neblina, que aparece de perto ou com o grito; dourado paga mais e espera pouco.
- Abertura: o logo da GDM (`#marca`) cobre a carga por pelo menos 2,6 s, contados de quando apareceu (`MARCA_MS` em `jogo.js`), e a cena só começa a ser montada depois que ele está na tela. No Windows vai direto para o menu; no navegador vem depois a tela amarela "Clique para entrar". Pronto o jogo, clique, tecla ou botão do controle pula. Anime ali só `opacity` e `transform`: a montagem trava o JavaScript. Com `window.PARADO` ele some na hora; teste que não usa `PARADO` espera `#marca` sair.
- O que vai acontecer no Estádio e no Festival fica escrito em dois lugares: no telão ou na lousa da rua e no canto da tela (`Telas.telao` e `Telas.lousa`, que usam o `#cartaz`). Todo gol tem o aviso do telão antes.
- Procissão não empurra, só faz andar no passo dela. Quadrilha para um instante antes de cada virada, que é o aviso. Faixa lilás no chão é cortejo manso; vermelha piscando empurra.
- Rua alagada: na faixa do meio não passa carro, andar na água é mais devagar para todos, e os botes compram dos dois lados.
- Tudo que entra de novo na tela tem de ser muito detalhado e nada pode flutuar: mão que segura alguma coisa chega até ela pelo cotovelo.
- Bloco: vem pelos dois corredores do meio, iguais dos dois lados. Encostar num carro é sempre seguro.
- No dia em que o tempo vira, o depósito diz para que hora serve cada produto (`d.antes`), e `d.quer` é a mistura do dia inteiro.
- O sinal aparece em três lugares ao mesmo tempo: a faixa "Fechou! Vende!", a moldura colorida da tela (`#sinal`) e o texto ao lado do número. A moto buzina ao entrar e de novo enquanto vem.
- O que o jogador escolhe aparece na rua (`Cena.ajudas`): Seu Semá com a xícara (`sema.userData.cafe`), só para quem comprou o Café pro Seu Semá, e ele só bebe no vermelho, placas pintadas, o sobrinho Joca no isopor e a habilidade em uso girando em volta de quem usa. `montarJogador` guarda os jeitinhos em `j.tem`.
- Ninguém fala palavra de verdade: `som.papo(texto, quem, { humor })` troca cada palavra por uma inventada, sempre a mesma, com as mesmas sílabas e a mesma sílaba forte. Mexeu em `vozes.js`: `node testes/vozes.js` confere que não sai palavrão, que todos têm o mesmo volume e que dá para distinguir um do outro; com `wav <pasta>` grava amostras para ouvir.
- A boca do Seu Semá abre com o som da fala (`som.boca('sema')`), e não num balanço fixo.
- Cada personagem tem um especial (`ESPECIAL` e `ESP` em `dias.js`; `especial`, `passoEspecial` e `bonus` em `rua.js`). Enche com o tempo no vermelho e com vendas, avisa 1,5 segundo com um círculo de 6 m e atordoa o rival que ficou dentro. Saída: sair do círculo, figa ou derrubar quem está usando. O tempo do atordoamento é igual para todos; mudam o desenho (`v.stun`) e o bônus. Em dupla só vale o bônus. Tecla X (de dois: X e M), RT no controle, letra `k` no online.
- Encostado num carro, a pessoa está segura de moto, onda, bicicleta, fiscal, torcida e patins.
- Todo perigo de lugar pega os dois lados da rua por igual. Orla: onda na esquerda e bicicletas na direita, juntas. Centro: bonde e dois fiscais espelhados (`passoRapa`; só pega quem está correndo). Feira: barracas, fregueses e tomates em pares espelhados (`passoTomate`). Mexeu nisso: `testes/lados.js` tem de dar perto de meio a meio.
- O modo sem fim tem botão Sair (`#bFim`) ao lado da pausa; encerrar guarda o recorde e vai para o balanço.
- Se o jogador escolhe um chefe, o Dinho assume o mundo dele e copia o golpe do mundo anterior.
- Cada fase tem três estrelas: dinheiro (ou vencer o duelo), desafio do dia e capricho (ou vencer o rival). `P.estrelas[i]` guarda quais foram ganhas (bits 1, 2 e 4) e estrela ganha não se perde. Um jogador médio faz umas 91 das 135; um bom, umas 110.
- Festa abre com 12 estrelas no mundo, não tem rival nem depósito, usa `i` de 100 a 106 e paga um terço ao jogador. Também cai em uma de cada quatro rodadas das partidas de dois.
- Nas partidas, "Sorteado" troca de lugar a cada rodada e nenhuma fase repete.
- Em dupla, cada calçada recebe metade dos produtos (`metades`), e a meta sai dos pedidos do dia (`META_DUPLA`).

## Regras do projeto
1. Mudou `dias.js`, `rua.js` ou `cerebro.js`: rode os testes. Um jogador 0.5 vence de metade a dois terços das fases com chefe e nenhuma campanha trava; cada personagem vence de 40% a 60% no começo, no meio e no fim.
2. Visual segue `docs/DIRECAO_DE_ARTE.md` e `docs/CONTRATO_V3.md`: cartaz de feira, letreiro popular, nada de marca real.
3. Texto novo: português com acento dentro de `_()`, e a tradução em `EN`. Diga "clique": no celular vira "toque" sozinho.
4. O PC é o alvo. A nitidez se ajusta em `Cena.NIVEIS` e `folga()`. As fileiras de carros precisam aparecer inteiras: quem cuida é `Cena.encaixar()`.
5. Progresso na chave `olhaagua.v1`, formato `v: 3` (opções soltas, três campanhas em `vagas`). Se mudar o formato, converta o antigo em `converter()`.
6. Mudou o que vai pela rede: aumente `PROTO` em `pc/steam.js`.
7. O retrato da rua no online tem limite de 4 KB (hoje chega a 2,7 KB).

## Falta
- Se um dia quiser, vozes gravadas: `docs/VOZES.md`. O ambiente (`ambiente/`) já está gravado e aprovado; as 10 músicas (`musica/`) estão gravadas e aprovadas. Gasta créditos: mostre a lista e o custo antes. Vozes ficam sintetizadas por decisão do dono.
- Steam: conta, número do jogo, conquistas cadastradas com os mesmos `id` de `CONQUISTAS` e os testes do online com dois computadores e duas contas (tabela em `docs/ONLINE_STEAM.md`). O online está escrito, mas só foi testado com uma Steam de mentira.
