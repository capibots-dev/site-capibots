# CapLingo: especificação dos joguinhos

Especificação de 10 dez. 2026 (Carlos Henrique). Os joguinhos usam os cartões (`tipo: "cartao"`) que já existem nos baralhos, sem conteúdo novo. Todos são corrigidos pelo site, funcionam no celular e sem servidor.

## Estado da implementação

| Jogo | Estado | Onde |
|---|---|---|
| Base comum (botão Jogos, lista, palavra de jogo, XP, recordes) | feito | `src/lib/caplingo.ts` (seção "Joguinhos com os cartões"), `CapLingoJogos.tsx`, botão em `CapLingo.tsx` |
| 1. Jogo da memória | feito | `CapLingoMemoria.tsx` |
| 2. Forca | feito | `CapLingoForca.tsx`, `CapivaraForca.tsx` |
| 3. Palavra embaralhada | feito | `CapLingoEmbaralhada.tsx` |
| 4. Caça-palavras | feito | `CapLingoCaca.tsx`, gerador `gerarCacaPalavras` em `src/lib/caplingoGrades.ts` |
| 5. Palavras cruzadas | feito | `CapLingoCruzadas.tsx`, gerador `gerarCruzada` em `src/lib/caplingoGrades.ts`; teclado `TecladoLetras.tsx` (compartilhado com a forca) |
| Validador (`palavra`, palavras repetidas, aviso de < 4 palavras) | feito | `scripts/validar-caplingo.mjs` |
| GUIA.md (campo `palavra` e jogos) | feito | `src/data/caplingo/GUIA.md`, seção 4.10 |

Fora do escopo: "Monte o round", que terá especificação própria.

Rotas: `/caplingo/jogos/:trilha`, `/caplingo/jogos/:trilha/memoria`, `/caplingo/jogos/:trilha/forca` (as novas seguem o mesmo padrão, rotas em `App.tsx` dentro de `/caplingo`). `?liberar` destrava tudo para testes.

Ao implementar um jogo novo: criar a página, registrar a rota, trocar a entrada "Em breve" em `CapLingoJogos.tsx` (com o motivo de ficar cinza), guardar o recorde com `registrarJogo("<jogo>/<trilha>", resultado, menorEhMelhor)` (que já dá os 5 XP das 3 primeiras partidas do dia e sincroniza), e mexer na mesclagem de `jogos` em `lib/caplingo.ts` se o recorde for "menor é melhor" (hoje só chaves começando com `memoria` usam o menor). Teste: headless Chrome em 360 px (scripts em scratchpad, `cdp.mjs`), com `?liberar`.

## Regras comuns

| Jogo | Usa | Mínimo de palavras | Esforço |
|---|---|---|---|
| Memória | Frente e verso de qualquer cartão | 4 cartões | Baixo |
| Forca | Palavra de jogo + verso como dica | 1 palavra | Baixo |
| Embaralhada | Palavra de jogo + verso como dica | 1 palavra | Baixo |
| Caça-palavras | Palavras de jogo + versos como dicas | 4 palavras | Médio |
| Cruzadas | Palavras de jogo + versos como dicas | 4 palavras | Alto |

**Onde aparecem:** botão Jogos no topo de cada trilha, ao lado do nome, abre a lista dos 5 jogos. Cada jogo usa os cartões dos baralhos já destravados da trilha. Primeiro baralho trancado: botão cinza com "Destrave um baralho de cartões para jogar." Jogo sem palavras suficientes: cinza na lista, com o motivo (ex.: "Precisa de 4 palavras; esta trilha tem 3").

**Palavra de jogo** (forca, embaralhada, caça-palavras, cruzadas; uma palavra só, sem espaço nem número), por ordem:
1. campo opcional `palavra` do cartão;
2. senão a frente, se for uma palavra só, de 3 a 14 letras, sem número e sem outro sinal além do hífen (Pré-teste entra);
3. senão o cartão fica de fora desses 4 jogos e entra só na memória.

Acento e cedilha valem como a letra simples ao jogar (Ç = C, Ã = A), mas a palavra aparece certinha, com acento, no fim de cada rodada. Hífen já aparece preenchido. Implementado em `palavraDeJogo`, `palavrasDeJogo`, `semAcento`.

**Pontuação comum:** XP 5 por partida concluída, nas 3 primeiras do dia de cada jogo. Sem estrelas (continuam das unidades). Vidas só na forca. Não conta como lição do dia (sequência). Não altera o Treino dos erros. Recorde: melhor resultado por jogo e trilha, guardado no progresso (`jogos`).

## 1. Jogo da memória (feito)

Metade das cartas mostra a frente de um cartão e metade o verso; a criança vira duas por vez e acha os pares frente-verso. Aceita qualquer cartão. Tamanhos: 4 pares (2×4) ou 6 pares (3×4; com menos de 6 cartões só o de 4). Par certo fica aberto e verde; errado desvira após 1 s; toques nas outras são ignorados enquanto há 2 viradas. Frente e verso com cores diferentes (azul e verde). Textos longos usam letra menor; nada sai da carta em 360 px. Contador de jogadas e cronômetro; recorde = menor número de jogadas por tamanho e trilha; tela de fim com jogadas, tempo e lista dos pares. Nunca dois cartões com o mesmo verso na mesma partida. Sem limite de jogadas.

## 2. Forca (feito)

A criança vê o verso como dica e descobre a palavra de jogo letra por letra. No lugar do boneco, uma capivara robô perde peças (6: antena, cabeça, corpo, braços, rodas, hub). Partida = 5 palavras seguidas (ou todas, se houver menos), teclado A–Z na tela; letra tocada fica cinza. Acertou: mostra a palavra com acento e a `explicacao` do cartão. 6 erros: mostra a palavra e segue. Tocar A revela A, Á, Â, Ã, À; C revela C e Ç. Siglas entram (PDCA, DOI, Hub). Pontuação: palavras descobertas (0 a 5), recorde por trilha. Fim: quantas descobriu e lista das 5 palavras com a dica; botões Jogar de novo e Voltar aos jogos.

## 3. Palavra embaralhada (feito)

Mostra a dica (verso) e as letras da palavra misturadas; a criança toca nas letras na ordem certa. Contra o relógio.

1. Partida de **90 segundos**, barra de tempo no topo.
2. Dica + letras da palavra de jogo embaralhadas em botões.
3. Cada letra tocada vai para o próximo espaço vazio; tocar numa já colocada devolve ao monte.
4. Com todos os espaços cheios o site confere sozinho (sem botão Verificar).
5. Certo: palavra verde, com acento correto, vem a próxima. Errado: letras tremem e voltam ao monte; tenta de novo.
6. Botão **Pular** troca de palavra, sem ponto; a pulada mostra a resposta por 1,5 s.
7. Quando o tempo acaba, a palavra do momento não conta.

Regras: o embaralhamento nunca sai igual à palavra certa. Letras repetidas são intercambiáveis (os dois O de Cronograma valem igual). Botões sem acento; a palavra certa aparece com acento no fim. Palavras sorteadas sem repetir; se acabarem, reembaralha. Pontuação: palavras formadas em 90 s, recorde por trilha. Fim: quantas formou e quais pulou, com a dica de cada uma.

## 4. Caça-palavras (feito)

Grade de letras esconde de 4 a 6 palavras de jogo. As dicas (versos) ficam numa lista embaixo, sem a palavra; a criança liga dica e palavra arrastando o dedo sobre as letras.

1. Sorteia 4 a 6 palavras de jogo destravadas e monta a grade na hora (grade nova a cada partida).
2. Arrasta o dedo/mouse da primeira à última letra. Também vale **tocar na primeira e depois na última** (quem tem dificuldade de arrastar).
3. Seleção certa: palavra pintada e a dica mostra a palavra com acento. Errada: pisca e some, sem penalidade.
4. Termina quando acha todas. Botão **Desistir** mostra as que faltaram.

Grade: 10×10 no celular; se a palavra mais longa tiver 11 ou 12 letras, cresce até 12×12; palavras com mais de 12 letras (ex.: Sincronização) ficam de fora. Direções: só horizontal (esquerda→direita) e vertical (cima→baixo); nada de diagonal nem de trás para frente. Duas palavras podem dividir uma letra se for a mesma. Enchimento: letras A–Z sorteadas, sem formar por acaso outra palavra da lista. Grade só com letras sem acento, maiúsculas. Se uma palavra não couber em 200 tentativas, recomeça a grade; se falhar 5 vezes, tira a palavra mais longa.

Pontuação: cronômetro até achar todas; recorde = menor tempo por trilha, só em partidas completas sem desistir. Tela: cada palavra achada ganha uma cor, e a dica da lista fica riscada com a mesma cor. Em 360 px cada letra precisa de pelo menos 30 px de toque.

## 5. Palavras cruzadas (feito)

Cruzadinha pequena de 4 a 6 palavras, montada na hora. Dicas = versos dos cartões, separadas em Horizontais e Verticais. É o jogo mais difícil, porque a grade é gerada automaticamente.

Como joga:
1. Grade com casas numeradas e, embaixo, as dicas numeradas.
2. Tocar numa casa destaca a palavra inteira e mostra a dica no topo; tocar de novo na mesma casa alterna horizontal/vertical nos cruzamentos.
3. Digita no teclado da tela (A–Z, sem acentos; reaproveitar o teclado da forca). O cursor avança sozinho; apagar volta uma casa.
4. Palavra completa é conferida sozinha: certa fica verde e trava; errada fica vermelha por 1 s e continua lá para corrigir.
5. Botão **Dica** revela uma letra da palavra destacada; cada dica conta no resultado.
6. Termina quando todas estão verdes. **Desistir** mostra a grade resolvida.

Montagem da grade:
1. Sorteia 4 a 6 palavras de jogo destravadas, com 3 a 12 letras.
2. A mais longa vai na horizontal, no meio.
3. Para cada próxima, procura letra em comum com uma já colocada e cruza na direção contrária.
4. Só vale se não encostar lado a lado em outra palavra (senão formaria palavras inexistentes) e se couber em até 12×12.
5. Se uma palavra não cruzar com nenhuma, troca por outra sorteada. Se em 300 tentativas não sair grade com pelo menos 4 palavras, recomeça com outra ordem; após 5 recomeços, mostra "Tente de novo" e volta à lista.
6. Todas as palavras ligadas numa grade só, sem palavras soltas.
7. Numeração na ordem de leitura (cima→baixo, esquerda→direita).

Casas sem acento; na tela de fim as palavras aparecem com acento. Pontuação: tempo e número de dicas. Recorde: menor tempo **sem nenhuma dica**, por trilha. Em 360 px casas de pelo menos 26 px; se a grade passar de 12 colunas, descarta e monta outra. Fim: tempo, dicas usadas e lista das palavras com dica e `explicacao` de cada cartão.

## Decisões de implementação dos jogos 4 e 5

- **Desistir** (caça-palavras e cruzadas) mostra a solução e **não dá XP nem recorde** (a spec só dá XP por partida concluída).
- **Cruzadas:** completar a partida com dicas dá os 5 XP, mas o recorde (menor tempo) só vale sem nenhuma dica (`registrarJogo(..., valeRecorde=false)`). Casas de palavras já travadas (verdes) são puladas pelo cursor; quem digita só as letras que faltam.
- **Caça-palavras:** aceita a seleção nos dois sentidos (a palavra fica só da esquerda para a direita e de cima para baixo na grade). Em 12×12 a grade rola dentro da própria caixa em telas de 360 px (casa mínima de 30 px).
- Recordes de tempo/jogadas usam o menor valor na mesclagem entre aparelhos (prefixos `memoria`, `caca`, `cruzadas` em `mesclar`).
- Os geradores foram testados com 300 gerações por trilha e por jogo (palavras achadas uma vez só, sem palavras encostadas, tudo ligado, ≤ 12×12).

## Conteúdo: palavras disponíveis

Na especificação (50 cartões, nenhum `palavra` preenchido, todos os baralhos destravados): Mérito Científico 6 palavras (Critério, Hipótese, PDCA, DOI, Sincronização, Pré-teste); Organização e Método 8; Tecnologia e Engenharia 10; Desafio Prático 6. Todas alcançam o mínimo de 4, mas Mérito e Desafio repetem palavras com frequência. Para variar: cartões novos de uma palavra só nos baralhos dessas trilhas, ou preencher `palavra`. Hoje há mais cartões; `npm run validate:caplingo` avisa trilhas com menos de 4 palavras.

## Critérios de aceite (todos os jogos)

- [ ] O botão Jogos só usa cartões de baralhos destravados; jogo sem palavras suficientes fica cinza com o motivo.
- [ ] Palavra de jogo: campo `palavra`, depois a frente válida; sem nenhuma, só na memória.
- [ ] Jogos de letras: acento e cedilha valem como letra simples; a palavra aparece com acento no fim.
- [ ] Memória: cores diferentes, pares certos abertos, recorde de jogadas por tamanho. (feito)
- [ ] Forca: 6 erros por palavra, 5 palavras, tocar A revela Á, Â, Ã, À. (feito)
- [x] Embaralhada: nunca sai igual; confere sozinha; 90 s por partida.
- [x] Caça-palavras: só horizontal e vertical; arrastar ou tocar primeira e última; grade nova a cada partida.
- [x] Cruzadas: todas as palavras numa grade só, sem encostar formando outras; confere cada palavra ao completar.
- [ ] 5 XP só nas 3 primeiras partidas do dia, sem estrela, sem alterar o Treino dos erros.
- [ ] Todos funcionam em 360 px, toque confortável, sem rolagem lateral.
- [ ] Validador bloqueia `palavra` inválida e palavras de jogo repetidas na trilha. (feito)
