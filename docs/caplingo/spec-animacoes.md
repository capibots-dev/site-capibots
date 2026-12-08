# CapLingo: especificação de transições e animações

7 de dez. de 2026 · implementada (P1 e a maior parte de P2 e P3)

## Status da implementação

**Feito:** A1 a A6, B1 a B4, C1 a C3, D1, D2, E1, E2, F1 a F3, G1, G2, G3 (placar e lista de erros) e H1. Imagens recortadas da folha em `public/caplingo/anim/NN-nome.webp` (36 arquivos, 364 KB no total; WebP em vez de PNG, com transparência).

**Decisões tomadas na implementação:**
- **`+10 XP` (B1):** em vez de flutuar e sumir em 1 s, fica **dentro da barra de resposta**, ao lado de "Muito bem!", grande, e permanece enquanto a barra estiver na tela. Só aparece no acerto de primeira.
- **Níveis:** adotado `300 XP por nível`, com os cinco distintivos (bronze até o nível 4, prata 5 a 9, ouro 10 a 14, esmeralda 15 a 19, diamante a partir do 20). O nível é calculado do XP total, sem campo novo.
- **Sons e vibração:** não implementados (decisões 1 e 2 da seção 8 continuam em aberto). O mascote continua sem nome.
- **Conta criada (F1):** a tela de boas-vindas espera um toque em "Vamos lá!", em vez de fechar sozinha.
- **Convite para criar conta:** passou a abrir 3,2 s depois do fim da missão, para não cobrir a celebração.

**Não feito:** D3 (logomarca respirando ao abrir o app) e E3 (cartão do Baralho saindo para o lado).

**Onde está o código:** `src/components/caplingo/ResumoMissao.tsx` (a sequência da seção 4), `Confete.tsx`, `ContadorAnimado.tsx`, `Mascote.tsx`, `CoracaoVidas.tsx`; regras e nomes das imagens em `src/lib/animacao.ts`; estilos em `src/index.css` (classes `cap-*`, bloco `html.caplingo`).

## 1. Objetivo

Dar ao CapLingo o mesmo "gostinho de recompensa" que o Duolingo tem ao fim de uma missão: a criança vê o quanto cresceu (XP, estrelas, sequência), sente que ganhou algo e quer fazer a próxima. Hoje o fim da lição é uma tela estática com três números. Esta especificação:

1. lista os pontos do app onde uma transição ou animação cabe;
2. define a **sequência de fim de missão**, que é a mais importante;
3. lista as imagens que precisamos e traz **um único prompt** para gerar todas de uma vez, numa folha de 36 quadros que eu recorto em arquivos separados.

Fora do escopo desta fase: som, vibração e animações em vídeo ou Lottie. Ficam como decisão em aberto (seção 8).

## 2. Princípios

- **Rápido e pulável.** A celebração toda dura no máximo 2,5 s e qualquer toque a termina na hora. O botão Continuar nunca espera a animação acabar.
- **Respeita `prefers-reduced-motion`.** Com a opção ligada, os números aparecem direto e não há confete, pulo nem tremor.
- **Leve e offline.** Só CSS, `requestAnimationFrame` e as imagens da folha. Sem biblioteca nova. As imagens somam menos de 400 KB e só carregam quando a tela de resultado vai aparecer.
- **Sem texto dentro das imagens.** Todo texto é HTML, para acessibilidade e tradução.
- **Funciona a 360 px**, como o resto do app.
- **Coerente com a identidade do app:** esmeralda como cor principal, laranja e amarelo como acentos, contorno escuro grosso, estilo cartoon da logomarca.

## 3. Mapa dos momentos

Prioridade: **P1** = faz diferença já, **P2** = bom de ter, **P3** = acabamento.

| # | Momento | Onde (arquivo) | Gatilho | Animação | Imagens (cap. 6) | Duração | Prior. |
|---|---|---|---|---|---|---|---|
| A1 | **Fim da lição** | `CapLingoLicao.tsx`, bloco `fim && resumo` | última pergunta acertada | Sequência completa da seção 4 | 01, 13, 14, 15, 16, 17, 30 | 2,5 s | P1 |
| A2 | **Fim da história** | `CapLingoHistoria.tsx`, tela de resumo | concluir a última cena | A mesma sequência da seção 4 | as mesmas | 2,5 s | P1 |
| A3 | **Fim do Baralho** | `CapLingoBaralho.tsx`, "Rodada concluída!" | cartões esgotados | Mascote joinha, estrela pulando, sem XP | 02, 13 | 1,2 s | P2 |
| A4 | **Fim do Relâmpago** | `CapLingoRelampago.tsx`, fase `fim` | acabou o tempo | Número de acertos sobe contando; se for recorde, troféu + mascote surpreso | 10, 22, 16 | 2 s | P1 |
| A5 | **Fim do Simulado** | `CapLingoSimulado.tsx`, `resultado` | entrega da prova | Nota geral conta até o valor; barra de cada trabalho cresce em fila | 12 (ou 06), 16 | 2,5 s | P2 |
| A6 | **Treino dos erros zerado** | `CapLingoLicao.tsx` (`modo === 'erros'`, `faltam === 0`) | lista vazia | Confete e mascote comemorando | 01, 30 | 2 s | P2 |
| B1 | **Resposta certa** | barra inferior em `CapLingoLicao.tsx` | `verificar` com acerto | Barra sobe do rodapé; "+10 XP" aparece na barra e fica; ícone de check dá um pulinho | 28, 16 | 0,5 s | P1 |
| B2 | **Resposta errada** | mesma barra | `verificar` com erro | Barra sobe; a tela balança de leve; o coração do topo racha e perde | 29, 20 | 0,5 s | P1 |
| B3 | **Sem vidas** | `CapLingoLicao.tsx`, "Acabaram as vidas" | vidas = 0 | Mascote triste entra; corações vazios | 03, 21 | 0,8 s | P2 |
| B4 | **Troca de pergunta** | `PerguntaJogo` | Continuar | Pergunta anterior sai para a esquerda, nova entra pela direita | nenhuma | 0,25 s | P3 |
| C1 | **Sequência (chama)** | chip do topo em `AppShell.tsx` e resumo | primeira lição do dia | A chama apaga e acende com brilho; o número sobe | 17, 18, 30 | 1 s | P1 |
| C2 | **Marco de sequência** (3, 7, 14, 30 dias) | resumo da lição | `sequencia` atinge o marco | Chama grande no centro, mascote comemorando, texto "7 dias seguidos" | 17, 01 | 2 s | P2 |
| C3 | **Subiu de nível** | resumo da lição | XP cruza o limite de um nível | Distintivo novo gira e encaixa; confete | 31 a 35, 30 | 2 s | P2 |
| D1 | **Unidade concluída na capa** | lista de unidades em `CapLingo.tsx` | voltar à capa depois de concluir | O círculo vira check com "pop"; estrelas aparecem em fila | 13, 14 | 0,8 s | P2 |
| D2 | **Unidade nova liberada** | mesma lista | a anterior acabou de ser concluída | Cadeado abre, solta brilho e some; a unidade sacode de leve | 26, 27, 30 | 1 s | P2 |
| D3 | **Primeira abertura** | `RaizApp.tsx` | abrir o app | Logomarca respira por 1 s e sobe para a barra | logo (já existe) | 1 s | P3 |
| E1 | **Balões da história** | `CapLingoHistoria.tsx` | cada nova cena | Três pontinhos "digitando" por 0,4 s e o balão aparece com pop | nenhuma | 0,4 s | P2 |
| E2 | **Contagem do Relâmpago** | `CapLingoRelampago.tsx`, fase `contagem` | início | 3, 2, 1 com número grande pulsando; raio no "já!" | 16 | 3 s | P2 |
| E3 | **Cartão do Baralho** | `Cartao.tsx` | já tem a virada | manter; acrescentar o cartão saindo para o lado em Já sabia e voltando ao fim em Ainda não | nenhuma | 0,3 s | P3 |
| F1 | **Conta criada** | `FormConta.tsx`, `ConviteConta.tsx` | `cadastrar` com sucesso | Tela "Bem-vinda!": avatar pula, mascote acena, confete | 05, 30 | 2 s | P1 |
| F2 | **Entrou na conta** | `FormConta.tsx` | `entrarNaConta` com sucesso | Avatar entra, "Bem-vinda de volta" | 05 | 1 s | P3 |
| F3 | **Sortear avatar** | `FormConta.tsx`, `CapLingoPerfil.tsx` | botão de sortear | Dados rolam por 0,5 s e o avatar troca com giro | 36 | 0,6 s | P3 |
| G1 | **Entrou no ranking / subiu de posição** | `CapLingoPlacar.tsx` | após `carregar`, posição melhor que a da última visita | A linha da criança desliza para a nova posição e pisca; medalha brilha | 23, 24, 25, 30 | 1,2 s | P2 |
| G2 | **Pódio** | `CapLingoPlacar.tsx` | top 3 | Medalhas no lugar do número, com brilho passando | 23, 24, 25 | contínua, suave | P3 |
| G3 | **Estado vazio** | placar sem ninguém, lista de erros vazia | tela carregada | Mascote pensando ou dormindo, no lugar do texto seco | 04, 09 | estática | P3 |
| H1 | **Sincronizado** | `CapLingoPerfil.tsx` | "Sincronizar agora" ok | Selo de check pula | 28 | 0,6 s | P3 |

## 4. A sequência de fim de missão (A1 e A2)

É a tela que a criança vê depois de cada missão, então é onde mais vale caprichar. Hoje ela mostra três cartões (XP, acertos, sequência) e botões. A nova versão conta uma pequena história em até 2,5 s, na ordem abaixo. Tocar em qualquer lugar pula tudo para o estado final.

| Tempo | O que acontece |
|---|---|
| 0 ms | A tela entra com um leve zoom (de 96% a 100%). O fundo ganha um brilho radial esmeralda. |
| 100 ms | O **mascote** salta de baixo com "pop" (pose 01 comemorando; se a precisão ficou abaixo de 50%, pose 02 joinha). |
| 300 ms | O título "Lição concluída!" desce e o nome da missão aparece embaixo. |
| 500 ms | **Estrelas** entram uma a uma, com 250 ms entre elas: cada uma cresce de 0 a 130% e assenta em 100%, com brilho (imagem 30) no estouro. Estrelas não ganhas ficam cinza (imagem 14). |
| 900 ms | **Barra de XP do nível**: a barra mostra o XP de antes e enche até o de depois, enquanto o número "+90" sobe contando de 0 a 90. Se cruzar o limite do nível, a barra enche, estoura, esvazia e continua (e dispara C3). |
| 1400 ms | **Acertos de cara** conta de 0% até o valor. Se for 100%, aparece o selo "Perfeita! +10" com brilho e começa o **confete**. |
| 1700 ms | **Sequência**: se é a primeira missão do dia, a chama apagada acende com brilho e o número sobe; senão, só pulsa. Marcos (3, 7, 14, 30) disparam C2. |
| 2000 ms | Botões (Próxima, Repetir, Voltar) sobem com fade. O convite para criar conta (`ConviteConta`) só abre depois disso, como hoje (900 ms depois do fim). |

Notas de implementação:

- O XP "antes" é `progresso.xp - resumo.xp`, que já existe. Nada novo no servidor.
- **Nível** não existe hoje. Proposta: `NIVEL = floor(xp / 300) + 1`, 300 XP por nível (cerca de quatro lições boas), sempre calculado do XP, sem campo novo. Distintivos por faixa: níveis 1 a 4 bronze, 5 a 9 prata, 10 a 14 ouro, 15 a 19 esmeralda, 20 em diante diamante. O número do nível é texto HTML sobre o distintivo.
- Componentes novos, todos em `src/components/caplingo/`: `Celebracao.tsx` (orquestra a linha do tempo), `ContadorAnimado.tsx` (número que sobe, em `requestAnimationFrame`), `Confete.tsx` (canvas leve, 60 peças em cores do app, sem imagem), `Mascote.tsx` (escolhe a pose pelo nome), `useMovimentoReduzido.ts`.
- As animações de CSS ficam em `src/index.css`, dentro do bloco `html.caplingo`, para não afetar o site.
- A tela de resumo de lição e a de história hoje têm código quase igual. Aproveitar para extrair um componente único `ResumoMissao`.

## 5. Estados e acessibilidade

- Com `prefers-reduced-motion: reduce`: sem confete, sem pulo, sem tremor. Os números aparecem já no valor final e as estrelas, sem fila. Só fica um fade curto de 150 ms.
- O resumo é anunciado a leitores de tela de uma vez (`role="status"`: "Lição concluída. Mais 90 XP, 3 estrelas, sequência de 2 dias"). As animações são decorativas (`aria-hidden`).
- Nenhuma animação pisca mais de 3 vezes por segundo.
- A tela do erro (B2) tremer é opcional e desligável junto com o movimento reduzido.

## 6. Imagens necessárias (folha única de 36 quadros)

Todas saem de **uma imagem**, em grade de **6 colunas × 6 linhas**, lida da esquerda para a direita e de cima para baixo. A numeração abaixo é a ordem dos quadros e também o nome do arquivo que eu vou gerar (`NN-nome.png`).

| # | Nome | O que é | Usada em |
|---|---|---|---|
| 01 | `mascote-comemorando` | Capivara com os dois braços para cima, boca aberta, olhos fechados de alegria | A1, A2, A6, C2, C3 |
| 02 | `mascote-joinha` | Capivara sorrindo com o polegar para cima | A1 (baixa precisão), A3 |
| 03 | `mascote-triste` | Capivara cabisbaixa, olhos grandes e brilhantes, uma lágrima pequena | B3 |
| 04 | `mascote-pensando` | Capivara com a mão no queixo e uma lâmpada acesa acima da cabeça | G3 |
| 05 | `mascote-acenando` | Capivara acenando com uma mão, sorriso aberto | F1, F2 |
| 06 | `mascote-apontando` | Capivara apontando para o lado com o dedo, como na logomarca | A5, convites |
| 07 | `mascote-trofeu` | Capivara segurando um troféu dourado acima da cabeça | A4 (recorde) |
| 08 | `mascote-relampago` | Capivara correndo, inclinada para a frente, com linhas de velocidade e um raio atrás | E2 |
| 09 | `mascote-dormindo` | Capivara sentada e cochilando, olhos fechados, sem texto de "zzz" | G3 |
| 10 | `mascote-surpreso` | Capivara de olhos arregalados, boca em "o", mãos nas bochechas | A4 |
| 11 | `mascote-estudando` | Capivara segurando um livro aberto e sorrindo | início de lição, A2 |
| 12 | `mascote-medalha` | Capivara com uma medalha dourada no peito, de cabeça erguida | A5 |
| 13 | `estrela-ouro` | Estrela de cinco pontas dourada, cantos arredondados, brilho interno | A1, D1 |
| 14 | `estrela-vazia` | Mesma estrela, em cinza claro, sem brilho | A1, D1 |
| 15 | `estrela-brilhante` | Estrela dourada maior, com raios curtos em volta | A1 |
| 16 | `raio-xp` | Raio amarelo de energia (símbolo do XP), contorno escuro | A1, A4, B1, E2 |
| 17 | `chama-acesa` | Chama laranja com núcleo amarelo (símbolo da sequência) | C1, C2 |
| 18 | `chama-apagada` | A mesma chama, em cinza, com um fiapo de fumaça | C1 |
| 19 | `coracao-cheio` | Coração vermelho brilhante | vidas |
| 20 | `coracao-partido` | Coração vermelho com rachadura em zigue-zague ao meio, as duas metades ainda unidas | B2 |
| 21 | `coracao-vazio` | Coração só de contorno, interior cinza claro | B3 |
| 22 | `trofeu` | Troféu dourado com duas alças, sem texto | A4, perfil |
| 23 | `medalha-1` | Medalha dourada com fita azul, sem número escrito (o número é HTML) | G1, G2 |
| 24 | `medalha-2` | Medalha prateada com fita azul | G1, G2 |
| 25 | `medalha-3` | Medalha de bronze com fita azul | G1, G2 |
| 26 | `cadeado-fechado` | Cadeado cinza-azulado fechado | D2 |
| 27 | `cadeado-aberto` | O mesmo cadeado com a argola levantada, mais colorido | D2 |
| 28 | `selo-certo` | Círculo verde com um visto branco grosso | B1, H1 |
| 29 | `selo-errado` | Círculo vermelho com um X branco grosso | B2 |
| 30 | `brilho` | Brilho de quatro pontas, branco-amarelado, com contorno leve | efeito geral |
| 31 | `nivel-bronze` | Distintivo em escudo, bronze, com o centro liso (o número é HTML) | C3 |
| 32 | `nivel-prata` | Mesmo escudo, prata | C3 |
| 33 | `nivel-ouro` | Mesmo escudo, ouro | C3 |
| 34 | `nivel-esmeralda` | Mesmo escudo, esmeralda | C3 |
| 35 | `nivel-diamante` | Mesmo escudo, azul-cristal com facetas | C3 |
| 36 | `dados` | Dois dados brancos de seis faces, vistos em perspectiva | F3 |

## 7. Prompt para gerar a folha

### Como usar

1. Abra a ferramenta de imagem que você prefere. Se ela aceita **imagem de referência**, anexe a `logo.jpeg` do CapLingo (para a capivara sair com o mesmo desenho) e as imagens de avatar que quiser como inspiração.
2. Cole o bloco abaixo **inteiro**, em inglês (os geradores seguem melhor). Peça a maior resolução possível, **quadrada**, de preferência 3072 × 3072. O mínimo útil é 2048 × 2048.
3. Antes de me mandar, confira a lista de verificação da seção 7.3. Quadros ruins podem ser refeitos sozinhos, sem repetir a folha toda.
4. Salve em `~/Downloads/CapLingo/animacoes.png` e me avise. Eu recorto, removo o fundo, nomeio e mostro uma folha de contato para você aprovar.

### 7.1 Prompt completo (cole tudo)

```
ROLE
You are a professional game-asset illustrator. Produce ONE single image: a sprite sheet with 36 separate assets for a children's learning app called CapLingo (kids aged 9 to 10). The app's mascot is a friendly capybara. If a reference image is attached, copy the mascot design from it exactly.

LAYOUT (very important, the image will be cut by a script)
- Square image, 1:1.
- An invisible grid of exactly 6 columns x 6 rows = 36 equal square cells. No grid lines, no borders, no frames, no cell backgrounds.
- Read order: left to right, top to bottom. Cell 1 is top-left, cell 6 is top-right, cell 36 is bottom-right.
- Exactly ONE asset per cell, centered, occupying at most 75% of the cell width and height, with at least 12% empty margin on every side. Assets must never touch or overlap each other or the cell edges.
- The WHOLE background is flat pure white (#FFFFFF). No gradient, no texture, no vignette, no floor, no cast shadow, no glow outside the asset, no confetti, no sparkles outside the assets.
- Every asset has a clean, closed, dark outline so it can be separated from the white background automatically. Do not use white or near-white for the outer edge of any asset.

STYLE
- Flat vector cartoon, like a polished mobile game. Chunky dark outline of uniform thickness (color #2B2B3A), rounded corners, simple cel shading with ONE soft highlight and ONE shade tone per color. Friendly, cute, high contrast.
- Palette: emerald green #059669 and light green #4ADE80 as the main colors; orange #F97316; sun yellow #FACC15; sky blue #38BDF8; violet #8B5CF6; red #EF4444; capybara fur in warm tan-brown #C58B52 with a darker brown #8A5A33 for the nose.
- Same lighting, same outline weight and same level of detail in all 36 assets, so they look like one family.

MASCOT (cells 1 to 12)
A cute capybara: barrel-shaped head, small round ears, big dark nose with two nostrils, expressive round eyes with a white highlight, short chubby body. Small tech touches: thin green circuit lines on one ear, a tiny gear on the cheek, silver robotic hands. It wears a green sports jersey with a small shield-shaped crest on the chest (the crest has NO letters). Show head and upper body, three-quarter view, same size and same proportions in all 12 cells.

CELLS (row-major order)
1  Mascot celebrating: both arms raised, mouth wide open, eyes closed with joy.
2  Mascot smiling with a thumbs-up.
3  Mascot sad: head down, big shiny eyes, one small tear.
4  Mascot thinking: hand on chin, a glowing yellow light bulb above its head.
5  Mascot waving hello with one hand, wide smile.
6  Mascot pointing to the side with one finger, confident smile.
7  Mascot holding a golden trophy above its head, proud.
8  Mascot running fast, leaning forward, with speed lines and a yellow lightning bolt behind it.
9  Mascot sitting and napping, eyes closed, peaceful (no letters).
10 Mascot surprised: eyes wide open, mouth a round "o", hands on cheeks.
11 Mascot holding an open book and smiling.
12 Mascot with a gold medal on its chest, chin up.
13 A five-point golden star with rounded tips and a soft inner shine.
14 The same star, but light gray, empty and dull.
15 A larger golden star with short radiating rays around it.
16 A yellow lightning bolt (energy / XP symbol), orange shade on one side.
17 A burning flame: orange with a yellow core (streak symbol).
18 The same flame in gray, extinguished, with a thin wisp of smoke.
19 A glossy red heart.
20 A red heart with a zigzag crack down the middle, both halves still joined.
21 An empty heart: outline only, light gray inside.
22 A golden trophy cup with two handles, no text or engraving.
23 A gold medal on a blue ribbon, plain face (no number).
24 A silver medal on a blue ribbon, plain face.
25 A bronze medal on a blue ribbon, plain face.
26 A closed padlock, blue-gray.
27 The same padlock opened, shackle lifted, slightly more colorful.
28 A green circle with a thick white check mark.
29 A red circle with a thick white X.
30 A four-point sparkle, warm white with a light yellow tint and a thin outline.
31 A shield-shaped level badge in bronze, with a plain empty center.
32 The same shield badge in silver.
33 The same shield badge in gold.
34 The same shield badge in emerald green.
35 The same shield badge in crystal blue with diamond facets.
36 Two white six-sided dice seen in perspective, black pips.

HARD RULES (do not break)
- NO text, letters, numbers or logos anywhere in the image, except the dots (pips) on the dice. Any number or word on a badge, medal or crest is forbidden.
- No watermark, no signature, no frame, no caption, no cell numbers.
- Do not merge, crop, skip, duplicate or reorder cells. If you cannot draw something, still leave the cell with your best attempt, never empty.
- Keep the mascot identical (face, colors, jersey, proportions) in cells 1 to 12.
```

### 7.2 Se a folha vier ruim: dividir em duas

Geradores de imagem erram mais quando precisam desenhar 36 itens. Se o resultado vier com quadros faltando, fora da grade ou com texto, rode o mesmo prompt trocando só estas duas partes:

- **Folha A, só a mascote:** em LAYOUT, use "4 columns x 3 rows = 12 cells". Em CELLS, deixe só os itens 1 a 12.
- **Folha B, só os ícones:** em LAYOUT, use "6 columns x 4 rows = 24 cells". Em CELLS, deixe só os itens 13 a 36 e renumere de 1 a 24. Apague o bloco MASCOT.

Salve como `animacoes-a.png` e `animacoes-b.png`. Eu junto os dois resultados.

### 7.3 Lista de verificação antes de me mandar

- [ ] A imagem é quadrada e tem pelo menos 2048 px de lado.
- [ ] Há 6 colunas e 6 linhas, com um item por quadro e o fundo branco liso.
- [ ] Nenhum item toca a borda do quadro ou outro item.
- [ ] Não há texto, letras ou números (a não ser os pontos dos dados).
- [ ] A capivara é a mesma nos 12 primeiros quadros.
- [ ] Os cinco distintivos de nível (31 a 35) têm o centro liso.
- [ ] A ordem está certa: se o quadro 9 não for a capivara dormindo, avise qual quadro mudou de lugar, que eu ajusto o nome na hora de cortar.

### 7.4 O que eu faço com a imagem

1. Recorto em 36 quadros iguais e meço o centro real de cada item (como fiz com os avatares), em vez de confiar só na grade.
2. Removo o fundo branco a partir das bordas (os brancos de dentro, como os olhos, ficam).
3. Corto cada item rente, dou margem de 4 px, converto para PNG transparente em 256 px (mascote) ou 128 px (ícones) e salvo em `public/caplingo/anim/NN-nome.png`.
4. Mostro uma folha de contato sobre fundo claro e outra sobre fundo escuro, para você ver se sobrou halo branco.
5. Quadros que não saíram bons, você pede só aqueles à IA e me passa de novo; eu substituo apenas esses arquivos.

## 8. Decisões em aberto

1. **Sons** (acerto, erro, estrela, conclusão): desligados por padrão, com um botão no Perfil? Precisamos escolher ou criar os efeitos.
2. **Vibração** no celular (`navigator.vibrate`) no erro e na conclusão: sim ou não?
3. **Níveis:** adotar `300 XP por nível` e os cinco distintivos? Isso cria um conceito novo para a criança e também aparece no Perfil e no placar. Se preferir não, o C3 e as imagens 31 a 35 saem, e a barra do fim da missão mostra só o XP do dia.
4. **Nome do mascote:** a capivara ganha um nome (aparece nas falas de convite e nos estados vazios)?
5. **Ordem de entrega sugerida:** primeiro P1 (A1, A2, A4, B1, B2, C1, F1), depois P2, por último P3.

## 9. Critérios de aceite

- [ ] O fim de lição e o fim de história mostram a sequência da seção 4 na ordem e no tempo indicados, a 360 px e sem rolagem lateral.
- [ ] Um toque em qualquer ponto da tela de resultado pula a animação e mostra o estado final.
- [ ] Os botões ficam clicáveis mesmo antes de a animação acabar.
- [ ] Com `prefers-reduced-motion`, não há confete, pulo nem tremor, e os valores aparecem finais.
- [ ] O número de XP que sobe termina exatamente no valor ganho, e a barra de nível termina no XP total correto, inclusive ao cruzar de nível.
- [ ] As estrelas mostradas coincidem com as ganhas (1, 2 ou 3).
- [ ] A chama só "acende" na primeira missão do dia.
- [ ] Nenhuma imagem carrega antes da primeira tela de resultado, e o peso total das imagens da folha fica abaixo de 400 KB.
- [ ] O convite para criar conta continua abrindo depois da animação, sem sobrepor a tela.
- [ ] O site fora do `/caplingo` não recebe nenhum dos novos estilos.
