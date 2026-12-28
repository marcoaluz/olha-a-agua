# Olha a Água! — contrato visual, versão 2 (complementa docs/CONTRATO_VISUAL.md)

O dono jogou, gostou muito do visual e pediu: escolher personagem e rival; começar de chinelo e roupa rasgada e ir comprando peças que MUDAM o personagem na tela; mais fases; e enxergar melhor os carros do fundo. O pedido dele de "roupa rasgada" vale sobre a regra antiga de "bem vestidos": faça com carinho e graça (remendo, desfiado, camiseta desbotada), personagem sempre limpo, esperto e simpático.

## 1. js/modelos.js

### Elenco jogável (6): ids e descrição
| id | quem |
|---|---|
| dinho | já existe |
| keila | já existe |
| nanda | 19 anos, skatista nikkei, cabelo curto chanel azul, fone no pescoço, joelheira |
| bira | 62 anos, ex-cobrador de ônibus, pele negra, barba branca, óculos redondos, sorriso calmo |
| cleide | 48 anos, feirante forte, pele morena, cabelo preto preso, argola, risada larga |
| zeca | 30 anos, locutor de loja, pele clara bronzeada, topete e costeleta, bigodinho fino |
Todos com caixinha, todas as ações de `anima`, todos os rostos, retrato e a mesma altura aproximada. Cada um tem cor-assinatura própria e silhueta reconhecível de cima.

### Visual por peça
`Modelos.pessoa(quem, { visual })` e `userData.veste(visual)` (troca ao vivo, barato, geometria em cache).
`visual = { pes, roupa, colete, cabeca, caixa, grito, pix }`; o que faltar vale 0.
- pes: 0 chinelo de dedo com o pé aparecendo · 1 tênis de pano simples · 2 tênis de corrida vistoso, sola grossa e cor viva · 3 patins (rodinhas; a corrida vira patinação)
- roupa: 0 camiseta desbotada com um rasgo e um remendo colorido, bermuda desfiada · 1 a roupa-assinatura limpa (no dinho e na keila, a atual) · 2 uniforme caprichado de vendedor (polo bicolor, calça) · 3 traje de festa popular (camisa social, colete ou suspensório, gravata-borboleta, brilho discreto)
- colete: 1 colete refletivo por cima de qualquer roupa, neon com faixas claras que brilham à noite
- cabeca: 0 sem nada (cabelo à mostra) · 1 boné, faixa, boina ou lenço de assinatura · 2 chapéu de palha com fita · 3 chapéu guarda-sol colorido, ótimo de ver de cima
- caixa: 0 caixa de papelão com fita adesiva · 1 isopor ou cesta atual · 2 isopor grande com alça e adesivos · 3 bandeja mais mochila térmica nas costas
- grito: 0 nada · 1 cone de cartolina · 2 megafone na cintura · 3 caixa de som nas costas ou na cintura
- pix: 1 plaquinha pendurada escrito "PIX", só texto, sem logotipo
As combinações todas têm de funcionar (colete com qualquer roupa, chapéu com qualquer cabelo, mochila com caixa de som).

### Outras novidades
- `anima` ganha ações: 'escorrega' (perna pro ar, cai sentado, estrelinhas; dura enquanto a ação vier) e 'usa' (gesto de jogar ou acionar algo).
- `Modelos.retrato(quem, humor, px, visual)`: busto com a roupa atual. Sem visual, usa {roupa:1, cabeca:1, pes:1, caixa:1}.
- `Modelos.corpo(quem, visual, px)`: dataURL PNG transparente do personagem de corpo inteiro, de frente levemente de lado, com o mesmo contorno de adesivo, para as telas de escolha e de loja. Tem de ser rápido (até ~40 ms por foto no reuso).
- `Modelos.icone(nome, px)` também para: pes0..pes3, roupa0..roupa3, colete1, cabeca1..cabeca3, caixa0..caixa3, grito1..grito3, pix1 e habilidades: pique (raio com tênis), banana (casca), buzina (buzina a ar), chiclete (chiclete rosa), figa (figa de madeira), simpatia (coração com sorriso).
- Peças de chão: `Modelos.casca()` (casca de banana ~0,7 m, legível de cima) e `Modelos.poca()` (chiclete rosa esticado ~1,5 m).
- `Modelos.carrinho(quem)`: letreiro "<NOME> TEM" com o nome do personagem e toldo na cor-assinatura dele. Sem argumento, KEILA. Baixe o peso para ≤ 7.000 triângulos.
Orçamento: personagem vestido ≤ 9.000 triângulos e ≤ 16 malhas.

## 2. js/cenario.js

### Lugares
`cen.lugar(nome)`: 'avenida' (atual), 'orla', 'centro'. Mesmas medidas de rua, mesmas faixas, mesma base dos dois vendedores, mesma API de hora, clima, evento, apagao e atualizar funcionando em todos. `loja()` só aparece na avenida. Monta na primeira vez que é pedido, guarda em cache e esconde o resto; troca em até ~0,6 s nesta máquina.
- **orla:** à esquerda, calçadão de pedra em ondas, coqueiros, quiosque, areia com guarda-sóis e cadeiras, mar com ondinhas de espuma animadas, morro com farol e um barquinho; à direita, hotéis e prédios de praia coloridos, sorveteria, aluguel de bicicleta. Luz clara, azul e coral.
- **centro:** sobrados antigos coloridos com sacada e azulejo, prédios altos modernistas ao fundo, viaduto cruzando LÁ ATRÁS (z < -45) com grafite, relógio de rua, bancas, praça com chafariz, galeria com letreiros; à noite, neon popular.
- Letreiros inventados, sem marca real.

### Carros do fundo
O jogador reclama que não enxerga nem consegue tocar nos carros das fileiras de trás. No retângulo |x| < 5.9 e z de -34 a 3, nas três câmeras de referência e com a câmera andando até 9 m para o fundo: nada de fio, bandeirinha, copa ou poste na frente dos carros. Suba, afaste ou desloque para trás o que atrapalha, em todos os lugares e eventos. Neblina não pode lavar os carros até z = -34.
Orçamento por lugar: o mesmo da versão 1.
