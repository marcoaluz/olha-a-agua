# Direção de arte: Olha a Água! v2

## Princípios
- **Forma:** toda folha é um cartaz de oferta. Faixa vermelha torta no alto com o título, campo amarelo no meio, rodapé azul com o dinheiro e o botão. Canto quase reto (4 a 9 px), sombra dura ocre (`--oc`), nunca cartão branco flutuando. Listas são um papel só, com picote.
- **Cor:** amarelo é fundo, vermelho é título e ação principal, azul é escolha e dinheiro guardado, verde é comprar e ganhar. Raios (`--raio`) só atrás de personagem.
- **Letra:** Knewave para título, nome de gente e preço de botão. Nome de produto, peça e manchete do jornal vão em Barlow 800 preto. Nada abaixo de 15 px.
- **Luz:** de dia, sol dourado. À noite, azul com luz creme; roxo só nos letreiros. Quem joga tem contorno branco de adesivo e aro branco com a cor dele no chão.
- **Movimento:** cartaz cola, figurinhas pulam, notinha imprime. Uma vez só, na entrada. Tudo para com prefers-reduced-motion.

## O que mudou
### index.html (só o estilo; a única marcação trocada foi um `style` no h3 do depósito)
- Menu: os quatro botões menores viraram uma faixa branca picotada. Campanha manda na tela.
- Escolha de personagem: figurinhas na cor de cada um, 2 colunas no celular e 4 no PC, sem buraco com 8 pessoas.
- Depósito: manchete de jornal, produto grande, `+5` como botão secundário. Celular deitado em duas colunas.
- Camelódromo: palco azul com raios, lista em papel único. Preço que não dá para pagar agora se lê.
- Balanço: vencedor em verde com raios, extrato em notinha serrilhada. Valores de 4 dígitos cabem.
- Dinheiro e botão principal ficam presos no pé da tela quando a folha rola.
- Opções e Dois jogadores: seletor inteiriço. Pausa: Continuar largo e quatro botões iguais.
- Conversa: nome em etiqueta vermelha, "Pular conversa" virou botão.
- Jogo: quantidade em tarja vermelha, farol com moldura na cor do sinal, placar de 4 dígitos sem encostar na pausa em 360 e 390 px, habilidades sobem quando a caixa ou o estoque tem duas linhas.
### js/cena.js
- `tempera()`: ajuste de cor por cima da tabela de horas do cenário. Para desligar, tire a chamada em `montar()`.
- `contorno()`: adesivo branco em quem joga. Custa 15 chamadas de desenho por pessoa.
- `selo()`: aro no chão e onda do grito, uma malha cada.
- Focos: `vitrine` saía de dentro de um prédio no PC (fundo chapado); `sema` cortava a cabeça dele; `eu`, `rival` e `gilmar` sobem no celular deitado; `capa` em pé mostra os pés.

## Pedidos já aplicados
Posição do Seu Semá no celular em pé, aviso "Moto!" por cima dos balões, apagão mais escuro, fase começando com luz mais quente, salto do dinheiro quando muda e a placa da avenida afastada do carrinho do rival.

## Pedido em aberto
- Botões da caixinha com 38 px (31 no celular deitado), abaixo dos 44 do resto. Aumentar muda a câmera de `Cena.encaixar()`; decidir junto depois de testar num aparelho.
