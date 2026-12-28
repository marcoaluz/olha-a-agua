# Olha a Água! — contrato visual

Jogo de navegador (celular e PC). O jogador é o Dinho, vendedor ambulante. No sinal vermelho ele corre entre os carros parados numa avenida brasileira e vende água, bala, pano de prato... e volta para a calçada antes do verde.

## Direção de arte: maquete ensolarada de rua brasileira
- Parece um brinquedo caprichado: formas arredondadas, proporção fofa (carros curtos e gordinhos), cor chapada e saturada, sombra macia. Muito detalhe pequeno bem colocado, nunca caixa pelada.
- Alma brasileira: letreiro popular pintado à mão, cartaz amarelo de supermercado, calçada de pedra portuguesa, ipê-amarelo florido, emaranhado de fio no poste, orelhão, caminhão com filete pintado, vira-lata caramelo, pombo.
- Paleta: amarelo cartaz #FFD400, vermelho #E4002B, azul #0B4DA2, verde-bandeira #0A8F4D, branco quente #FFF6E3, asfalto #474A57 (azulado, não preto), céu claro. Evite cinza morto e marrom sujo.
- Dignidade: personagens simpáticos, espertos e bem vestidos. Nada de caricatura de pobreza.
- NENHUMA marca, logotipo ou modelo de carro real. Tudo genérico e inventado. Letreiros inventados e em português correto, com acento.

## Regras técnicas
- Scripts clássicos (sem module/import), nesta ordem: `three.js` (global `THREE`, r180, com `RoundedBoxGeometry` e `mergeGeometries`), `base3d.js` (globais `MAT`, `Malha`, `pintar`, `sorteador`), `modelos.js`, `cenario.js`, ... Não edite three.js nem base3d.js. Se precisar de ajudante novo, crie no seu arquivo.
- Tudo procedural: sem arquivo de imagem nem modelo externo. Texturas só por canvas (`pintar`). Fonte de letreiro: `Knewave` (pincel) e `Barlow Condensed` 800 (já carregadas pela página).
- Unidade ≈ 1 m. y para cima. **Carros andam para +z, de frente para a câmera.** Câmera fica em +z olhando para -z, de cima.
- Desempenho de celular médio: carro ≤ 4 chamadas de desenho (use `Malha` para juntar peças; compartilhe materiais e geometrias entre carros iguais com cache), cenário inteiro ≤ 60 chamadas e ≤ 120 mil triângulos. Uma luz direcional com sombra, uma hemisférica, no máximo 4 pontuais à noite (prefira material emissivo e "poça de luz" falsa).
- Três câmeras de referência (perspectiva):
  - retrato 390x844: fov 34, pos (2.5, 27, 21), olha (0.3, 0, -7.5)
  - paisagem 1280x720: fov 32, pos (8, 17, 20), olha (0.4, 0, -6.5)
  - capa: fov 38, pos (11, 5.5, 11), olha (1, 1.6, -4)

## Medidas da rua
- Faixas de carro centradas em x = -3.6, 0, 3.6 (largura 3.6). Meio-fio em x = ±5.9. Calçada de 5.9 a 10.5. Fachadas a partir de |x| = 10.5.
- Linha de retenção em z = 0.1. Faixa de pedestre de z = 0.8 a 2.8. Rua de z = -80 a +30.
- Vendedor corre nos corredores x = -5.4, -1.8, 1.8, 5.4.
- Base do Dinho: isopor grande, guarda-sol e banquinho em (7.4, 0, 1.6). Base da rival Keila: carrinho em (-7.4, 0, 1.6).
- Semáforo falante "Seu Semá": poste em (6.3, 0, -0.9), braço para dentro da rua, caixa das luzes por volta de (4.2, 4.7, -0.9) e virada para a câmera (+z).
- Loja da esquina (sonho do Dinho comprar): fachada em x = 10.5, entre z = -1 e z = -8, virada para a rua (-x) e com lateral visível para a câmera.

## Testar com foto
`python3 testes/foto.py <pagina.html dentro da pasta do jogo> <saida.jpg> <largura> <altura> ["js opcional"]`
A página de teste deve desenhar UM quadro e pôr `window.PRONTO = true` (sem laço contínuo: aqui não tem placa de vídeo). Olhe a foto com a ferramenta Read e melhore até ficar bonito de verdade.
