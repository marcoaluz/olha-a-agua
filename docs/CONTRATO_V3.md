# Contrato V3: 7 mundos

Tudo que valia no V1 e V2 continua valendo (`CONTRATO_VISUAL.md`, `CONTRATO_V2.md`, `DIRECAO_DE_ARTE.md`). Nada de marca, clube, igreja ou lugar real com nome. Nada baixado da internet. Mesma linguagem: brinquedo de vinil, cartaz de feira, luz quente, cores da casa.

Medidas da rua que NÃO mudam em lugar nenhum:
- Faixas em x = -3.6, 0, 3.6. Corredores (onde a gente corre) em x = -5.4, -1.8, 1.8, 5.4. Asfalto |x| < 5.9.
- Linha de parada z = .3. Faixa de pedestre em volta de z = 1.7. Carros de z = 0 até z = -34, vindo do fundo (z negativo) para a frente.
- Bases: jogador (6.7, 1.7), rival (-6.7, 1.7). Isopor em (8, 1.5), carrinho do rival em (-8, 1.5). Seu Semá em (9.1, -3.2), (7.5, -6.4) ou (6.3, -.9). Deixar livre.
- A câmera do jogo olha de cima e da frente (por volta de (4, 21, 16) mirando z = -6). Nada entre ela e a rua: sem copa, fio, toldo ou faixa cobrindo |x| < 5.9 de z = 3 a z = -34, a não ser o que este contrato pede.

## 1. Cenários (js/cenario.js)
`cen.lugar(nome)` ganha quatro nomes. Hora, clima, evento, noite e chuva funcionam em todos. `cen.nomeLugar` continua.

### feira (feira livre de bairro)
- Rua de bairro residencial com casinhas de portão, muro com hera, feira montada nas calçadas dos dois lados.
- **Barracas na faixa da esquerda** (x de -4.9 a -2.3), fixas, exatamente nestes trechos de z (frente, fundo): [-1.2,-5.2], [-7,-11], [-12.8,-16.8], [-18.6,-22.6], [-24.4,-28.4]. Lona listrada baixa (até 2,1 m) para não esconder a faixa do meio. Fruta, verdura, flor, pastel, caldo de cana. Entre elas, vão livre. Não passa carro nessa faixa.
- Evento `xepa` (caixas vazias, placa de preço cortada) e `noturna` (varal de lâmpadas; os fios só depois de z = -36 ou fora de |x| < 5.9).

### pedagio (praça de pedágio na serra)
- Rodovia com serra verde, lanchonete de beira de estrada, posto, placas verdes sem nome real, caminhões no acostamento.
- **Quatro cabines baixas** (até 2,4 m) em x = -5.4, -1.8, 1.8, 5.4 e z de 4.6 a 6.8. Sem cobertura grande por cima. Uma **cancela** listrada por faixa em z = 3.3.
- `cen.cancela(f, k)`: f = 0, 1, 2 (faixa), k de 0 (fechada, deitada na horizontal) a 1 (aberta, em pé). Luz vermelha/verde na cabine acompanhando.
- Nos outros lugares `cen.cancela` existe e não faz nada.

### estadio (rua do estádio em dia de jogo)
- Estádio grande ao fundo e à esquerda, com refletores, bandeiras verde e amarelo genéricas, bilheteria, barraca de espetinho, muro pintado, ambulantes.
- `cen.gol()`: explosão de papel picado e luz no estádio por uns 3 s, torcida pulando na arquibancada.
- Evento `show` (palco com luz colorida saindo do estádio) além de `jogo`.

### ladeira (cidade histórica no morro)
- Casario colonial colorido, janela com balcão, lampião, chão de pedra, igreja no alto, ateliê, doceira.
- A rua de jogo é plana, mas tem que **parecer ladeira**: cada casa um degrau mais alta para o fundo, calçada em degraus, rua que continua subindo depois de z = -36 até a igreja, e o vale aparecendo atrás da câmera/laterais baixas da frente.
- Eventos `procissao` (tapete de flores, velas e estandartes sem santo real, fora do asfalto) e `inverno` (festival: luzinhas, neblina leve, barracas de caldo). `junina` também.

### o que muda nos lugares prontos
- **orla**: `cen.onda(k)` com k de 0 a 1: uma onda rasa com espuma invade pela esquerda e cobre o calçadão e o corredor da praia até x = -4.4 quando k = 1, de z = 3 a z = -30. k = 0 some. Translúcida, dá para ver quem está nela. Nos outros lugares existe e não faz nada.
- **clima `neblina`** em qualquer lugar: névoa clara começando perto de z = -16, carros ainda legíveis até z = -30.
- Custo: até 120 mil triângulos por lugar na qualidade alta, como os outros.

## 2. Modelos (js/modelos.js)
- `Modelos.carro('bonde', semente)`: bonde aberto de 14,5 m por 2,4 m, frente em z = 0 e corpo para z negativo, como os outros carros. Mesma API (`janela`, `mao`, `humor`, `anda`, `farois`, `altura`). Passageiros visíveis nos dois lados, com pontos de venda a 2.2, 5.4, 8.6 e 11.8 m da frente.
- Produtos novos em `icone()`, `carga()` e na caixa: `morango` (caixinha), `paoqueijo` (saquinho), `amendoim` (cone de papel), `docedeleite` (potinho/barra). Mesma escala dos outros.
- `Modelos.produto(item)`: o produto sozinho, para rolar no chão ou voar de uma calçada à outra. Vale para todos os 13 produtos. Tamanho legível de longe (uns 45 cm).
- `Modelos.icone('mao')`: habilidade "Mão leve" (mão aberta com três moedas).
- `Modelos.icone('selo_<id>')` para os 8 personagens: selo de vitória, medalhão com o rosto e a cor de cada um.
- `Modelos.caixote()`: caixote de feira cheio, 2,3 m de largura (x) por 1 m (z) por 1 m de altura, para fechar uma passagem.
- `Modelos.pedestre(semente, tipo)`: gente andando, tipo `'feira'` (sacola, carrinho de feira) ou `'torcida'` (camisa verde e amarela, bandeirinha, corneta). `userData.anima(t, dt, {vel, acao})` com `acao` 'anda', 'parado', 'chama' (braço para cima) e 'pula'. Até 900 triângulos e poucas malhas, porque aparecem até 14 juntos.
- `visual.traje = '<id>'` em `pessoa`, `veste`, `corpo` e `retrato`: a pessoa veste a roupa de gala daquele chefe (cores, estampa e acessório de roupa dele) no próprio corpo, no lugar da peça `roupa`. Sem `traje`, nada muda.
