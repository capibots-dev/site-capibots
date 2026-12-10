# CapLingo: guia completo para criar o conteúdo

Documento de repasse. Explica o que é o CapLingo, como a criança joga, quais tipos de pergunta existem, o modelo de JSON de cada um e como escrever perguntas boas. No fim há um passo a passo para entregar o conteúdo para ser colocado no site.

## Sumário

1. [O que é](#1-o-que-é)
2. [Como a criança joga](#2-como-a-criança-joga)
3. [Como o conteúdo se organiza](#3-como-o-conteúdo-se-organiza)
4. [Os 10 tipos de pergunta e os modelos de JSON](#4-os-10-tipos-de-pergunta-e-os-modelos-de-json)
5. [Como escolher o tipo certo](#5-como-escolher-o-tipo-certo)
6. [Como escrever boas perguntas](#6-como-escrever-boas-perguntas)
7. [Sugestão de unidades para cada trabalho](#7-sugestão-de-unidades-para-cada-trabalho)
8. [Exemplo de arquivo completo](#8-exemplo-de-arquivo-completo)
9. [Erros mais comuns no JSON](#9-erros-mais-comuns-no-json)
10. [Como entregar o conteúdo](#10-como-entregar-o-conteúdo)
11. [Histórias: unidades de conversa](#11-histórias-unidades-de-conversa)
12. [Limites e cuidados](#12-limites-e-cuidados)

---

## 1. O que é

O CapLingo é um jogo no estilo Duolingo para as crianças da Capibots treinarem as perguntas que a banca faz sobre os trabalhos:

- **Mérito Científico**
- **Organização e Método**
- **Tecnologia e Engenharia**
- **Desafio Prático** (missões, pontos e regras do tapete)

Funciona no navegador, no celular ou no computador, em `https://capibots.com.br/caplingo`. Todas as perguntas são **corrigidas na hora pelo próprio site**, sem professor e sem internet além de abrir a página.

A página é `noindex` (não aparece no Google), não tem link em nenhum menu e não está no sitemap. O endereço deve ser passado só para as crianças da equipe. Veja os cuidados na [seção 12](#12-limites-e-cuidados).

## 2. Como a criança joga

### A tela inicial (`/caplingo`)

- No topo, a **sequência** 🔥 (dias seguidos treinando) e o **XP** ⚡ (pontos).
- O botão **Desafio da banca**: 10 perguntas sorteadas dos três trabalhos misturados, como se fosse na hora da apresentação.
- Uma **trilha por trabalho**, com as unidades em sequência, num desenho de caminho em zigue-zague.

### Uma lição

1. A criança toca numa unidade e começa uma lição de **8 perguntas** (esse número pode ser mudado por unidade).
2. As perguntas são **sorteadas** do conjunto da unidade e vêm em ordem aleatória. Cada vez que a criança repete a lição, o sorteio muda.
3. Cada pergunta tem um botão **Verificar** (no *ligue os pares* a correção é automática).
4. Depois de verificar aparece uma barra embaixo:
   - **verde**, "Muito bem!", se acertou;
   - **vermelha**, "Quase lá!", com a **resposta certa**, se errou.
   - Nas duas, aparece a `explicacao` da pergunta, se você escreveu uma.
5. A criança toca em **Continuar** (ou aperta Enter no computador).

### As regras do jogo

| Elemento | Como funciona |
|---|---|
| **Vidas** ❤️ | 5 por lição. Cada erro tira uma. Zerou, a lição acaba e a criança pode tentar de novo. As vidas voltam cheias a cada lição nova. |
| **Pergunta errada volta** | A pergunta errada vai para o fim da fila e reaparece até a criança acertar. A lição só termina quando tudo foi acertado. |
| **XP** ⚡ | 10 pontos por pergunta acertada **de primeira**. Bônus de 10 pontos se a lição for perfeita (nenhum erro). |
| **Estrelas** ⭐ | Por unidade, pelo melhor resultado: 1 estrela ao concluir, 2 com 80% ou mais de acertos de primeira, 3 estrelas com 100%. |
| **Sequência** 🔥 | Conta os dias seguidos em que a criança concluiu pelo menos uma lição. Se pular um dia, volta a zero. |
| **Barra de progresso** | Verde, no topo. Sobe a cada pergunta acertada. |
| **Destravar** 🔒 | A primeira unidade de cada trilha já vem aberta. As outras abrem quando a anterior foi concluída pelo menos uma vez. |
| **Desafio da banca** | Mistura de todas as trilhas. Só aparece quando existem pelo menos 5 perguntas no total. |
| **Cartões** 🗂️ | Em toda unidade com **2 ou mais cartões** (tipo `cartao`), ao tocar nela abre uma janela com dois botões: **Começar lição** e **Cartões (N)**, com o total de cartões. O **Baralho** é estudo livre: a criança vira cada cartão, diz **Já sabia** ou **Ainda não** (esse volta para o fim da rodada) e a rodada acaba quando todos saíram. Não tem vidas, **não dá XP nem estrela, não conta como lição do dia e não mexe no registro de desempenho**. Só guarda o dia, para mostrar "Estudado hoje". Unidade trancada, baralho trancado. |
| **Histórias** 📖 | Unidade com ícone de livro. A criança lê uma conversa, uma cena por toque, e responde às perguntas que aparecem no meio. **Sem vidas, e a pergunta errada não volta**: a resposta certa aparece e a história segue. Dá 10 XP por pergunta acertada de primeira (mais 10 se acertar todas), estrelas pelas mesmas regras das outras unidades, destrava a próxima unidade e conta para a sequência. As perguntas **não entram** no Desafio da banca, no Treino dos erros, no Relâmpago, no Simulado nem no registro de desempenho. Veja a [seção 11](#11-histórias-unidades-de-conversa). |

> Para quem está revisando o conteúdo e quer ver todas as unidades abertas, use o endereço `/caplingo?liberar`.

### Conta, progresso e outros aparelhos

- **Sem conta:** a criança joga e o progresso fica guardado só no navegador do aparelho. A primeira missão não pede nada.
- **Convite:** no fim de **cada** missão concluída, quem ainda não tem conta vê o convite "Guarde seu progresso". "Agora não" deixa seguir jogando só neste aparelho; o convite volta na missão seguinte.
- **Criar conta:** só **apelido, senha e avatar** (sorteado, dá para sortear outro). Sem nome real e sem e-mail. O que já foi feito no aparelho, como a primeira missão, vai para a conta e já conta no placar.
- **Outro aparelho:** a aba Perfil tem "Já tenho conta". O progresso do aparelho se junta ao da conta, sem perder nada de nenhum dos dois.
- **Sair da conta** (Perfil): o progresso fica guardado na conta e o aparelho recomeça do zero para a próxima pessoa.
- **Esqueceu a senha:** peça a um adulto da equipe, que define uma nova (veja `worker/README.md`).
- **Placar:** o XP do dia vai para o placar de quem tem conta. Quem usa dois aparelhos no mesmo dia conta o maior valor, não a soma.

## 3. Como o conteúdo se organiza

Há **um arquivo JSON por trabalho**, na pasta `src/data/caplingo/trilhas/`:

```
src/data/caplingo/trilhas/
├── desafio-pratico.json
├── merito-cientifico.json
├── organizacao-e-metodo.json
└── tecnologia-e-engenharia.json
```

Cada arquivo tem uma **trilha**, que tem várias **unidades** (assuntos), e cada unidade tem várias **perguntas**:

```
Trilha (um trabalho)
└── Unidade (um assunto, ex.: "O tema e como escolhemos")
    └── Perguntas (de 10 a 20 por unidade, de tipos variados)
```

### Estrutura de uma trilha

```json
{
  "id": "merito-cientifico",
  "titulo": "Mérito Científico",
  "descricao": "A pesquisa da temporada, do tema à solução.",
  "emoji": "🔬",
  "unidades": [
    {
      "id": "tema-e-escolha",
      "titulo": "O tema e como escolhemos",
      "descricao": "Frase curta que aparece embaixo do título.",
      "licao": 8,
      "perguntas": []
    }
  ]
}
```

### Campos da trilha e da unidade

| Campo | Onde | Obrigatório | Regra |
|---|---|---|---|
| `id` | trilha e unidade | sim | Só letras minúsculas sem acento, números e hífens (`tema-e-escolha`). Não pode repetir. |
| `titulo` | trilha e unidade | sim | O nome que a criança vê. |
| `descricao` | trilha | sim | Frase curta sob o nome da trilha. |
| `emoji` | trilha | sim | Um emoji (🔬 📋 🤖). |
| `descricao` | unidade | não | Frase curta sob o título da unidade. |
| `licao` | unidade | não | Quantas perguntas entram em cada lição. Padrão: 8. |
| `perguntas` | unidade | sim, menos nas histórias | Lista de perguntas (seção 4). |
| `tipo` | unidade | só nas histórias | Escreva `"historia"` numa unidade de história (seção 11). Nas demais, não escreva. |

**Importante sobre os `id`:** eles aparecem na URL e guardam o progresso das crianças. **Não mude o `id` de uma unidade** depois que elas começarem a jogar, senão perdem as estrelas daquela unidade. O `titulo` pode mudar à vontade.

### Quantas perguntas por unidade

Escreva **mais perguntas do que o tamanho da lição**. Com `licao: 8`, escreva de 12 a 20. Assim cada lição é diferente da anterior e a criança pratica o assunto em vez de decorar a ordem. Se a unidade tiver menos perguntas que o tamanho da lição, entram todas. O validador avisa quando faltam perguntas.

### A ordem das unidades

As unidades aparecem na ordem em que estão no arquivo e destravam uma a uma (a unidade também abre se alguma unidade mais adiante já foi concluída, para ninguém ficar trancado quando entra uma unidade nova no meio do caminho). Unidades só de cartões e histórias entram na mesma lista, no ponto em que fazem sentido. Coloque primeiro o que a criança precisa saber primeiro (fatos básicos) e depois o que exige explicar (por quê e como).

## 4. Os 10 tipos de pergunta e os modelos de JSON

Todas as perguntas ficam dentro da lista `perguntas` de uma unidade. Cada uma é um objeto com `"tipo"` e os campos daquele tipo.

### Campos que valem para todos os tipos

| Campo | Obrigatório | O que faz |
|---|---|---|
| `tipo` | sim | `escolha`, `vf`, `lacunas`, `ordem`, `pares`, `digite`, `melhor`, `erro`, `caixas` ou `cartao` |
| `id` | não | Código estável da pergunta (minúsculas, números e hífens, por exemplo `cartao-ods-4`). Mantém o registro de desempenho da criança mesmo se o texto mudar. |
| `explicacao` | não | Texto que aparece na barra verde ou vermelha depois de responder. É o lugar certo para a **resposta completa que a banca espera**. Recomendado. |
| `dica` | não | Texto em letra pequena que aparece **antes** de responder. Use para ajudar sem entregar a resposta. |

Todos os textos são **texto simples** (pode usar emoji). Não use negrito, links nem formatação.

---

### 4.1 `escolha`: múltipla escolha

**Como joga:** a criança lê a pergunta e toca numa das opções. Depois toca em Verificar. As opções são embaralhadas a cada vez, então a resposta certa muda de lugar.

**Modelo:**

```json
{
  "tipo": "escolha",
  "enunciado": "Qual foi o tema da pesquisa da Capibots em 2026?",
  "opcoes": ["Conectividade", "Energia solar", "Reciclagem", "Mobilidade urbana"],
  "correta": 0,
  "explicacao": "Escolhemos conectividade porque muitas crianças não têm internet de qualidade para estudar.",
  "dica": "Pense no que o Capi-Aprende resolve."
}
```

**Campos:**

| Campo | Regra |
|---|---|
| `enunciado` | A pergunta. |
| `opcoes` | De 2 a 6 textos (o ideal são 3 ou 4). Sem repetir. |
| `correta` | A **posição** da opção certa, **começando em 0**. A primeira opção é `0`, a segunda é `1`, a terceira é `2`. É um número, sem aspas. |

**Dica de escrita:** como o site embaralha, não escreva opções como "todas as anteriores" ou "nenhuma das alternativas", porque perdem o sentido.

---

### 4.2 `vf`: verdadeiro ou falso

**Como joga:** aparece uma afirmação e dois botões grandes, **Verdadeiro** e **Falso**.

**Modelo:**

```json
{
  "tipo": "vf",
  "enunciado": "A pesquisa foi feita só com crianças da escola da equipe.",
  "correta": false,
  "explicacao": "Também visitamos outra escola para ouvir crianças de fora da equipe."
}
```

**Campos:**

| Campo | Regra |
|---|---|
| `enunciado` | Uma **afirmação** (não uma pergunta). |
| `correta` | `true` ou `false`, **sem aspas**. |

**Dica de escrita:** as melhores afirmações falsas parecem verdadeiras. Troque um número, um nome ou a ordem de um fato. É assim que a criança aprende o detalhe que a banca pode cobrar. Equilibre: nem tudo pode ser verdadeiro.

---

### 4.3 `lacunas`: complete a frase

**Como joga:** a frase aparece com espaços em branco. Embaixo há um **banco de palavras**. A criança toca numa palavra e ela vai para a primeira lacuna livre. Se errar, toca na lacuna preenchida para devolver a palavra ao banco.

**Modelo:**

```json
{
  "tipo": "lacunas",
  "texto": "Criamos o ___ para ajudar crianças que não têm ___ de qualidade.",
  "respostas": ["Capi-Aprende", "internet"],
  "distratores": ["Robôvara", "energia"],
  "explicacao": "O aplicativo funciona mesmo sem conexão."
}
```

**Campos:**

| Campo | Regra |
|---|---|
| `texto` | A frase. Cada `___` (**três underlines seguidos**) é uma lacuna. Precisa ter pelo menos uma. |
| `respostas` | As palavras certas, **na ordem em que as lacunas aparecem**. A quantidade tem que ser igual à de `___`. |
| `distratores` | Opcional. Palavras erradas que entram no banco para confundir. |

**Dicas de escrita:**

- Use palavras ou expressões **curtas** (1 a 3 palavras). O banco mistura certas e erradas.
- Use de 1 a 3 lacunas por frase. Mais que isso vira quebra-cabeça.
- Não repita a mesma palavra entre `respostas` e `distratores` (a criança não teria como saber qual vale). O validador bloqueia.
- Escolha como lacuna a palavra que **a criança precisa saber dizer**: o termo técnico, o número, o nome.

---

### 4.4 `ordem`: coloque na ordem

**Como joga:** os passos aparecem embaralhados. A criança toca neles **do primeiro ao último** e eles vão formando a lista numerada. Para desfazer um passo, toca nele de novo.

**Modelo:**

```json
{
  "tipo": "ordem",
  "enunciado": "Coloque as etapas da pesquisa na ordem em que aconteceram.",
  "passos": [
    "Escolher o tema",
    "Pesquisar dados públicos",
    "Entrevistar crianças",
    "Criar o protótipo"
  ],
  "explicacao": "Começamos pelo tema e só depois fomos a campo."
}
```

**Campos:**

| Campo | Regra |
|---|---|
| `enunciado` | O que deve ser ordenado. |
| `passos` | Os passos **já na ordem certa**. O site embaralha sozinho. De 3 a 7 passos. Sem repetir. |

**Dicas de escrita:** passos curtos (uma linha). Funciona muito bem para: etapas do método, fases da pesquisa, ciclo de melhoria, o dia do torneio, sequência de uma explicação ("primeiro falamos de..., depois de...").

---

Se a ordem estiver errada, a barra vermelha mostra a sequência correta numerada, e a pergunta volta no fim da lição.

---

### 4.5 `pares`: ligue os pares

**Como joga:** duas colunas. A criança toca num item da **esquerda** e depois no **par dele**, na direita. Quando acerta, o par fica verde e some da disputa. A correção é **imediata**, sem botão Verificar.

**Modelo:**

```json
{
  "tipo": "pares",
  "enunciado": "Ligue cada palavra ao seu significado.",
  "pares": [
    { "esquerda": "Protótipo", "direita": "Primeira versão para testar" },
    { "esquerda": "Questionário", "direita": "Perguntas feitas às pessoas" },
    { "esquerda": "Conectividade", "direita": "Acesso à internet" }
  ]
}
```

**Campos:**

| Campo | Regra |
|---|---|
| `enunciado` | A instrução. |
| `pares` | Lista de objetos com `esquerda` e `direita`. De 3 a 5 pares (mínimo 2, máximo recomendado 6). |

**Regras do jogo:** se a criança errar **qualquer** ligação, a pergunta conta como erro (perde um coração, **uma vez só**) e volta no fim da lição. Ela ainda precisa terminar de ligar tudo para seguir. Os dois lados são embaralhados.

**Dicas de escrita:**

- Não repita o mesmo texto em dois itens da mesma coluna.
- Textos curtos, para caber lado a lado no celular.
- Bom para: palavra e significado, pessoa e função, peça e função, sigla e nome, etapa e o que se fez nela.

---

### 4.6 `digite`: resposta escrita

**Como joga:** a criança **digita** a resposta num campo de texto e toca em Verificar. O site compara com as respostas que você aceitou.

**Modelo:**

```json
{
  "tipo": "digite",
  "enunciado": "Quantas crianças responderam à pesquisa?",
  "respostas": ["120", "cento e vinte"],
  "dica": "É um número.",
  "explicacao": "Foram 120 respostas ao todo."
}
```

**Campos:**

| Campo | Regra |
|---|---|
| `enunciado` | A pergunta. |
| `respostas` | **Todas as formas aceitas**, de 1 em diante. A **primeira** é a que aparece como "Resposta certa" quando a criança erra. |

**Como o site compara (a criança não precisa se preocupar com isso):** ele ignora maiúsculas e minúsculas, acentos, espaços sobrando e os sinais `. , ; : ! ? ' " ( )`.

| A criança digitou | Resposta cadastrada | Vale? |
|---|---|---|
| `minas gerais` | `Minas Gerais` | sim |
| `Uberlandia` | `Uberlândia` | sim |
| `1.200` | `1200` | sim |
| `mil e duzentos` | `1200` | **não** (cadastre as duas formas) |
| `Capi Aprende` | `Capi-Aprende` | **não** (o hífen conta; cadastre as duas formas) |

**Dicas de escrita:**

- Use para **números, siglas e nomes curtos**. Evite frases: uma palavra diferente e a criança perde, mesmo sabendo.
- Pense em todas as formas que uma criança pode escrever e cadastre cada uma (`"9"`, `"nove"`, `"9 pessoas"`).
- A pergunta deve ter **uma resposta só** que dê para conferir. Perguntas de opinião não funcionam aqui.

### 4.7 `melhor`: qual é a melhor resposta

**Como joga:** a criança lê uma pergunta da banca e escolhe, entre várias respostas, **a que o jurado gostaria de ouvir**. Treina a resposta falada completa, e não só o fato solto.

**Modelo:**

```json
{
  "tipo": "melhor",
  "enunciado": "Como vocês escolheram o tema?",
  "respostas": [
    "Cada um pesquisou sozinho e listamos 11 problemas. Depois votamos com 4 critérios e a conectividade ganhou.",
    "Votamos e a conectividade ganhou.",
    "A gente achou o tema mais legal."
  ],
  "correta": 0,
  "explicacao": "A melhor resposta mostra o caminho todo: pesquisa, lista, critérios e voto."
}
```

**Campos:** `enunciado`; `respostas` (de 2 em diante, sem repetir); `correta` (a posição da melhor, começando em 0). As opções são embaralhadas.

**Dicas de escrita:** as respostas erradas devem ser **incompletas, vagas ou fora do ponto**, e não falsas. Uma errada longa e bonita, mas que não responde à pergunta, ensina bem.

### 4.8 `erro`: ache o erro

**Como joga:** a criança lê uma frase com **um trecho errado** e toca nele. A barra mostra a troca certa.

**Modelo:**

```json
{
  "tipo": "erro",
  "texto": "A Capibots compete na categoria Kids 2, que é para crianças de [11 a 14] anos.",
  "correcao": "7 a 10",
  "explicacao": "O Kids 2 é de 7 a 10 anos."
}
```

**Campos:** `texto` (a frase, com o trecho errado **entre colchetes**); `correcao` (o que deveria estar no lugar); `enunciado` (opcional, o padrão é "Toque na parte errada."). Só **um** trecho entre colchetes por pergunta.

### 4.9 `caixas`: coloque em cada caixa

**Como joga:** aparecem 2 a 4 caixas e uma fila de itens. A criança toca numa caixa para colocar o próximo item, e toca num item já colocado para tirá-lo. Corrige ao verificar.

**Modelo:**

```json
{
  "tipo": "caixas",
  "enunciado": "Cada característica é do Robôvara 1.0 ou do 2.0?",
  "caixas": ["Robôvara 1.0", "Robôvara 2.0"],
  "itens": [
    { "texto": "Hub inclinado", "caixa": 0 },
    { "texto": "Uma alavanca única", "caixa": 1 }
  ],
  "explicacao": "O 2.0 foi reconstruído por completo."
}
```

**Campos:** `enunciado`; `caixas` (nomes, de 2 a 4); `itens` (cada um com `texto` e `caixa`, a posição da caixa certa, começando em 0).

### 4.10 `cartao`: flashcard

Cada cartão tem uma **frente** (o termo, a sigla, o número ou uma pergunta curta) e um **verso** (o significado ou a resposta). Ele é escrito uma vez só e serve a dois usos:

- **Na lição**, vira uma pergunta corrigida na hora. O cartão aparece grande, com a frente à vista e a frase "O que tem no verso?". Embaixo, 4 opções: o verso certo e **3 versos de outros cartões** da mesma unidade, sorteados e embaralhados. A criança escolhe, toca em Verificar e o cartão vira mostrando o verso. Errou: a pergunta volta no fim da lição, como nos outros tipos. Conta para XP, estrelas, vidas e registro de desempenho.
- **No Baralho**, vira um cartão de estudo livre (veja a [seção 2](#2-como-a-criança-joga)).

**Modelo:**

```json
{
  "tipo": "cartao",
  "frente": "ENEC",
  "verso": "Estratégia Nacional de Escolas Conectadas",
  "explicacao": "Programa do governo que quer conectar mais de 138 mil escolas públicas."
}
```

**Campos:**

| Campo | Obrigatório | Regra |
|---|---|---|
| `frente` | sim | Até 60 caracteres. Termo, sigla, número ou pergunta curta. |
| `verso` | sim | Até 80 caracteres. A resposta que a criança deve lembrar. |
| `grupo` | não | Minúsculas, números e hífens (`siglas`, `numeros`). Veja abaixo. |
| `explicacao`, `dica`, `id` | não | Iguais aos outros tipos. |

**Regras:**

- As opções erradas saem **primeiro dos outros cartões da mesma unidade** e, se faltarem, dos cartões das outras unidades da mesma trilha. Por isso cada trilha com cartões precisa ter **pelo menos 4**, e uma unidade pode ter só 2 ou 3.
- Dentro da trilha, **nenhuma frente e nenhum verso podem se repetir**.
- Os versos de uma mesma unidade devem ser **do mesmo tipo de coisa** (todos nomes de siglas, ou todos números, ou todos funções). Misturar tipos entrega a resposta. Para isso use o campo `grupo`: quando existir, as opções erradas saem só do mesmo grupo, e **cada grupo precisa de pelo menos 4 cartões** na trilha.
- O cartão **não pode ser usado dentro de uma história**.
- **Campo opcional `palavra`:** a palavra usada nos jogos de letras (forca) quando a frente não serve (de 3 a 14 letras, só letras com ou sem acento e hífen). Sem esse campo, a frente vale se for uma palavra só (3 a 14 letras, sem número nem outro sinal além do hífen). Cartão sem nenhuma das duas fica só no jogo da memória. Duas palavras de jogo iguais (sem acento) na mesma trilha são erro. Escolha uma palavra que a criança reconheça pela dica do verso.
- **Jogos (botão 🎮 Jogos no topo de cada trilha):** usam só os cartões das unidades já destravadas. O **jogo da memória** aceita qualquer cartão (mínimo 4, sem dois versos iguais na mesma partida); a **forca** usa a palavra de jogo e o verso como dica. Cada jogo dá 5 XP nas 3 primeiras partidas do dia, não dá estrela, não conta como lição e não altera o Treino dos erros.
- No Relâmpago o cartão não aparece (ele usa só verdadeiro ou falso e múltipla escolha). Nos demais modos aparece como qualquer pergunta.

**Bons usos** (cada linha vem de uma unidade ou grupo diferente):

| Frente | Verso |
|---|---|
| PDCA | Planejar, Fazer, Verificar e Agir |
| Guinada | Ângulo que o giroscópio mede |
| Missão 7 | Inauguração da Universidade |
| Missão Maker | 75 pontos |

**Dica:** uma unidade só de cartões (um "baralho") é um bom jeito de fixar termos antes da lição. Deixe de 3 a 8 cartões por baralho.

---

## 5. Como escolher o tipo certo

| Quero treinar... | Use |
|---|---|
| Um fato que a criança precisa saber de cor (nome, data, número, termo) | `escolha` ou `digite` |
| Corrigir uma confusão comum (números trocados, quem fez o quê) | `vf` |
| O **termo técnico** dentro de uma frase que a criança deve saber dizer | `lacunas` |
| **Como fizemos** algo, passo a passo (muito cobrado em Organização e Método) | `ordem` |
| Vocabulário, siglas, funções, quem faz o quê | `pares` |
| Um número ou sigla que ela tem que saber de cabeça | `digite` |
| Um termo, sigla ou número para lembrar de cabeça | `cartao` |
| A sequência de um fato, contada como conversa | [história](#11-histórias-unidades-de-conversa) |
| A resposta falada completa que o jurado espera | `melhor` |
| Pegar o erro numa frase que parece certa | `erro` |
| Separar coisas em dois ou três grupos (1.0 e 2.0, 2025 e 2026) | `caixas` |

**Mistura ideal por unidade de 15 perguntas** (só uma sugestão):

| Tipo | Quantidade |
|---|---|
| `escolha` | 4 |
| `vf` | 3 |
| `lacunas` | 3 |
| `ordem` | 2 |
| `pares` | 2 |
| `digite` | 1 |

A mistura mantém o jogo variado, e cada tipo treina uma habilidade diferente.

## 6. Como escrever boas perguntas

1. **Escreva do jeito que a banca pergunta.** Se o jurado pergunta "Por que vocês escolheram esse tema?", a pergunta do jogo deve ser parecida, e a `explicacao` deve ser a resposta que a criança vai dar em voz alta.
2. **Uma ideia por pergunta.** Se a pergunta tem dois fatos, a criança que acertou um e errou o outro não sabe o que aprender.
3. **Use linguagem de criança de 9 e 10 anos.** Frases curtas, sem termo difícil que a própria criança não usaria.
4. **Preencha a `explicacao`.** É o que a criança lê depois de errar, e é onde o aprendizado acontece.
5. **Erros plausíveis.** As opções erradas devem ser coisas que uma criança poderia confundir, não absurdos.
6. **Cuidado com perguntas com resposta que muda.** Números e fatos do caderno têm que bater com o caderno **final** entregue.
7. **Varie a dificuldade** dentro da unidade: algumas fáceis (para dar confiança) e algumas difíceis.
8. **Revise por outra pessoa.** Um adulto da equipe deve conferir fatos e números antes de distribuir.

## 7. Sugestão de unidades para cada trabalho

Só um ponto de partida. Adapte aos cadernos.

### Mérito Científico

1. O tema e como escolhemos
2. O problema que encontramos
3. Como pesquisamos (método, perguntas, quem ouvimos)
4. O que descobrimos (números e resultados)
5. A solução (o Capi-Aprende)
6. Como testamos a solução
7. Palavras da ciência (vocabulário em pares)

### Organização e Método

1. Quem somos e o que cada um faz
2. Como a equipe se organiza (reuniões, funções, registros)
3. O diário de bordo e a lição de cada treino
4. Como resolvemos problemas e melhoramos
5. Como dividimos o tempo
6. Como nos preparamos para a apresentação

### Tecnologia e Engenharia

1. O robô: o que ele faz e como foi pensado
2. As funções e como se complementam
3. Programação: como o robô sabe o que fazer
4. Como testamos e melhoramos (ciclo de engenharia)
5. O que deu certo e o que mudamos
6. Resultados e aprendizados

## 8. Exemplo de arquivo completo

Um arquivo de trilha com uma unidade e uma pergunta de cada tipo. É o formato exato que o site lê. **Os conteúdos aqui são só ilustrativos.**

```json
{
  "id": "merito-cientifico",
  "titulo": "Mérito Científico",
  "descricao": "A pesquisa da temporada, do tema à solução.",
  "emoji": "🔬",
  "unidades": [
    {
      "id": "tema-e-escolha",
      "titulo": "O tema e como escolhemos",
      "descricao": "Por que conectividade?",
      "licao": 8,
      "perguntas": [
        {
          "tipo": "escolha",
          "enunciado": "Qual foi o tema da pesquisa da Capibots em 2026?",
          "opcoes": ["Conectividade", "Energia solar", "Reciclagem"],
          "correta": 0,
          "explicacao": "Escolhemos conectividade."
        },
        {
          "tipo": "vf",
          "enunciado": "O Capi-Aprende funciona só para quem tem internet de qualidade.",
          "correta": false,
          "explicacao": "Ele foi pensado para quem não tem."
        },
        {
          "tipo": "lacunas",
          "texto": "Criamos o ___ para ajudar crianças sem ___ de qualidade.",
          "respostas": ["Capi-Aprende", "internet"],
          "distratores": ["Robôvara", "energia"]
        },
        {
          "tipo": "ordem",
          "enunciado": "Coloque as etapas na ordem.",
          "passos": ["Escolher o tema", "Pesquisar dados", "Entrevistar crianças", "Criar o protótipo"]
        },
        {
          "tipo": "pares",
          "enunciado": "Ligue cada palavra ao seu significado.",
          "pares": [
            { "esquerda": "Protótipo", "direita": "Primeira versão para testar" },
            { "esquerda": "Questionário", "direita": "Perguntas feitas às pessoas" },
            { "esquerda": "Conectividade", "direita": "Acesso à internet" }
          ]
        },
        {
          "tipo": "digite",
          "enunciado": "Em que estado fica Uberlândia? (sigla)",
          "respostas": ["MG", "Minas Gerais"]
        }
      ]
    }
  ]
}
```

Os arquivos de conteúdo que estão no projeto (em `src/data/caplingo/trilhas/`) servem de exemplo real: veja neles unidades só de cartões (`cartoes-...`) e histórias (`historia-...`).

## 9. Erros mais comuns no JSON

O JSON é exigente com pontuação. Um erro de vírgula quebra o arquivo inteiro. Os mais comuns:

| Erro | Errado | Certo |
|---|---|---|
| Vírgula sobrando no último item | `"opcoes": ["A", "B",]` | `"opcoes": ["A", "B"]` |
| Faltou vírgula entre itens | `"correta": 0 "explicacao": "..."` | `"correta": 0, "explicacao": "..."` |
| Aspas curvas copiadas do Word ou WhatsApp | `“texto”` | `"texto"` (aspas retas) |
| Aspas dentro do texto | `"Ele disse "oi""` | `"Ele disse \"oi\""` ou use aspas simples: `"Ele disse 'oi'"` |
| `correta` com aspas | `"correta": "0"` ou `"correta": "true"` | `"correta": 0` ou `"correta": true` |
| `correta` contando a partir de 1 | primeira opção como `1` | primeira opção é `0` |
| Quantidade de `___` diferente de `respostas` | 2 lacunas e 1 resposta | mesma quantidade |
| Palavra repetida em `respostas` e `distratores` | `"respostas": ["internet"]`, `"distratores": ["internet"]` | palavras diferentes |
| `id` com acento, espaço ou maiúscula | `"id": "Tema e Escolha"` | `"id": "tema-e-escolha"` |
| Frente ou verso de cartão repetido na trilha | dois cartões com o verso `"75 pontos"` | um verso diferente para cada cartão |
| Menos de 4 cartões na trilha (ou no grupo) | 3 cartões no total | pelo menos 4 |
| Cartão dentro de uma história | `"pergunta": { "tipo": "cartao", ... }` | use outro tipo na história |
| Fala de personagem que não existe | `"quem": "lu"` sem o `lu` em `personagens` | cadastre o personagem ou corrija o `id` |

**Tem um validador.** Depois de colar o conteúdo no arquivo, rode:

```
npm run validate:caplingo
```

Ele aponta o arquivo, a unidade e o número da pergunta com problema, por exemplo:

```
merito-cientifico.json > tema-e-escolha > pergunta 3: o texto tem 2 lacuna(s) mas "respostas" tem 1
```

Ele também roda sozinho antes de cada build, então um arquivo com erro nunca vai ao ar.

## 10. Como entregar o conteúdo

Você não precisa mexer em arquivo nenhum do projeto.

1. Para cada trabalho, monte o conteúdo seguindo os modelos acima. Pode ser unidade por unidade.
2. Cole o JSON na conversa com o Claude. Pode colar:
   - um arquivo de trilha inteiro, ou
   - só uma unidade (o objeto `{ "id": ..., "titulo": ..., "perguntas": [...] }`), dizendo em qual trabalho ela entra e em que posição.
3. O Claude valida o JSON, corrige o que for erro de formato, coloca no arquivo certo e roda o validador.
4. Você abre o site em `/caplingo?liberar`, joga as lições e confere os fatos.
5. Aprovou? É só publicar (push na `main`, como no resto do site).

**Para ir mais rápido**, você pode pedir a qualquer assistente de IA para gerar os JSON a partir do caderno. Use um pedido assim e cole depois o que ele devolver:

> Você vai criar perguntas para um jogo de treino de crianças de 9 e 10 anos, no estilo Duolingo, sobre o texto abaixo. Gere uma **unidade** em JSON com 15 perguntas, usando estes tipos: `escolha` (4), `vf` (3), `lacunas` (3), `ordem` (2), `pares` (2), `digite` (1). Siga **exatamente** o formato dos modelos que vou colar. Use linguagem simples, escreva uma `explicacao` em cada pergunta com a resposta completa que um jurado esperaria, e use só fatos que estão no texto. Devolva só o JSON. Texto: [cole o trecho do caderno] Modelos: [cole os modelos da seção 4]

**Modelo para gerar cartões:**

> Crie cartões de estudo (flashcards) para crianças de 9 e 10 anos sobre o texto abaixo. Devolva uma **unidade** em JSON, sem o campo `tipo` na unidade, com `id`, `titulo` e `perguntas`, onde cada pergunta é `{ "tipo": "cartao", "frente": "...", "verso": "...", "explicacao": "..." }`. Faça de 4 a 8 cartões. A `frente` tem até 60 caracteres (termo, sigla, número ou pergunta curta) e o `verso` até 80 (a resposta). Nenhuma frente nem verso podem se repetir, e **todos os versos de uma unidade devem ser do mesmo tipo de coisa** (todos siglas, ou todos números, ou todos funções). Use só fatos do texto. Devolva só o JSON. Texto: [cole o trecho do caderno]

**Modelo para gerar uma história:**

> Crie uma **história** em JSON no formato abaixo, sobre o fato do texto, para crianças de 9 e 10 anos. Use de 2 a 4 personagens (integrantes da equipe, a técnica, a mentora e um Narrador; pessoas de fora só pelo cargo e só nas falas do Narrador). Faça de 10 a 18 cenas, cada fala com até 160 caracteres e linguagem de conversa entre crianças. Coloque de 3 a 8 perguntas no meio (qualquer tipo, **menos `cartao`**), a primeira só depois de pelo menos 2 falas, cobrando só o que já apareceu nas falas ou está no texto. Cada cena é ou uma fala `{ "quem": "<id do personagem>", "texto": "..." }` ou uma pergunta `{ "pergunta": { ... } }`. Devolva só o JSON. Formato: [cole o modelo da seção 11] Texto: [cole o trecho do caderno]

Sempre confira os fatos e os números contra o caderno. Uma IA pode inventar um detalhe que parece certo.

## 11. Histórias: unidades de conversa

Uma **história** é uma unidade especial da trilha: em vez de uma lista de perguntas sorteadas, ela tem uma **sequência fixa de cenas**, como uma conversa de aplicativo de mensagens. Os personagens são integrantes da equipe e um narrador, e as perguntas aparecem no meio da conversa. Serve para a criança treinar o **encadeamento de um fato**, que é como a banca ouve a apresentação.

### Como joga

1. As falas aparecem em balões, com o emoji e o nome do personagem. O **Narrador** aparece em texto centralizado, sem balão.
2. Cada toque em **Continuar** (ou Enter) mostra a cena seguinte. As anteriores continuam visíveis acima.
3. Quando chega uma pergunta, ela aparece no lugar do Continuar, com as mesmas regras do tipo dela.
4. Acertou: barra verde e a história segue. Errou: barra vermelha com a resposta certa e a `explicacao`, e a história segue mesmo assim. **A pergunta não volta no fim**, porque depende das cenas anteriores. Não existem vidas.
5. No fim, aparece quantas perguntas a criança acertou de primeira, com **Ler de novo** e **Voltar à trilha**.

| Regra | Valor |
|---|---|
| XP | 10 por pergunta acertada de primeira, mais 10 se acertar todas |
| Estrelas | 1 ao concluir, 2 com 80% ou mais, 3 com 100% |
| Destrava a próxima unidade | Sim, ao concluir pela primeira vez |
| Sequência | Concluir conta como lição do dia |
| Registro de desempenho | Não registra. Fica fora do Treino dos erros, do Desafio da banca, do Relâmpago e do Simulado |
| Ordem das cenas | Fixa. As opções das perguntas continuam embaralhadas |
| Sair no meio | Pede confirmação e não guarda o ponto em que parou |

### Formato

```json
{
  "id": "historia-visita-dom-bosco",
  "tipo": "historia",
  "titulo": "Um dia na Dom Bosco",
  "descricao": "A visita de 7 de outubro.",
  "personagens": [
    { "id": "narrador", "nome": "Narrador", "emoji": "📖" },
    { "id": "joao", "nome": "João Gomes", "emoji": "🔬" },
    { "id": "gabi", "nome": "Gabriela", "emoji": "💻" }
  ],
  "cenas": [
    { "quem": "narrador", "texto": "É 7 de outubro. A equipe chega à escola, na zona rural de Uberlândia." },
    { "quem": "joao", "texto": "Hoje a gente vai aplicar o questionário com os alunos." },
    { "quem": "gabi", "texto": "E ninguém escreve o nome. Cada folha só tem um código." },
    {
      "pergunta": {
        "tipo": "vf",
        "enunciado": "O questionário pedia o nome das crianças.",
        "correta": false,
        "explicacao": "Cada questionário tinha só um código, para proteger as crianças."
      }
    },
    { "quem": "narrador", "texto": "No fim do dia, 26 questionários estavam preenchidos." },
    {
      "pergunta": {
        "tipo": "digite",
        "enunciado": "Quantos alunos responderam?",
        "respostas": ["26", "vinte e seis"]
      }
    }
  ]
}
```

(Um exemplo completo precisa de pelo menos 6 cenas e 3 perguntas. Veja as histórias reais em `src/data/caplingo/trilhas/`.)

### Campos da unidade de história

| Campo | Obrigatório | Regra |
|---|---|---|
| `id` | sim | Igual ao das outras unidades. Recomendado começar com `historia-`. |
| `tipo` | sim | Sempre `"historia"`. |
| `titulo` e `descricao` | título sim, descrição não | Iguais aos das outras unidades. |
| `personagens` | sim | De 1 a 5 objetos com `id`, `nome` e `emoji`, sem `id` repetido. |
| `cenas` | sim | De 6 a 24 cenas, na ordem em que aparecem. |

### Os dois tipos de cena

| Cena | Formato | Regra |
|---|---|---|
| Fala | `{ "quem": "<id do personagem>", "texto": "..." }` | `quem` precisa existir em `personagens`. Texto de até 160 caracteres. |
| Pergunta | `{ "pergunta": { ... } }` | Qualquer tipo de pergunta, com os mesmos campos e regras, **menos `cartao`**. |

Uma cena é fala **ou** pergunta, nunca as duas.

### Regras de conteúdo

- Cada história tem de **3 a 8 perguntas**, e a primeira só pode vir depois de **pelo menos 2 falas**.
- Uma pergunta só pode cobrar o que **já apareceu nas falas anteriores** ou o que está nos cadernos e já foi treinado na trilha.
- Personagens: só integrantes da equipe, a técnica, a mentora e o Narrador. Pessoas de fora aparecem **pelo cargo** (a analista pedagógica, a professora da turma) e só nas falas do narrador. Veja a [seção 12](#12-limites-e-cuidados).
- Linguagem de conversa, com frases curtas, do jeito que as crianças falam entre si.
- Uma trilha pode ter quantas histórias quiser, mas o ideal é **uma por trilha, logo depois da unidade do mesmo assunto**.
- Só texto e emoji: sem áudio, imagem ou personagem animado.

## 12. Limites e cuidados

- **O conteúdo é público.** `noindex` esconde do Google, mas **não é segredo**: quem tem o link, ou lê o código do site e o repositório, consegue ver as perguntas. Por decisão da equipe, o CapLingo pode ter o conteúdo completo dos cadernos, inclusive estratégia de mesa e detalhes do robô. Por isso:
  - passe o endereço só para as crianças da equipe;
  - nunca coloque link para `/caplingo` no site, no blog, em posts ou no press kit;
  - o texto de cada pergunta nunca deve conter o nome de crianças de outras escolas, nomes de voluntários ou funcionários sem autorização, nem informação que a escola não liberou.
- **Só texto.** Ainda não há imagem, áudio nem vídeo nas perguntas.
- **Sem formatação.** Negrito, links e quebra de linha não funcionam nos textos das perguntas.
- **Progresso no aparelho.** O progresso é individual e fica guardado no navegador de cada aparelho. O único dado que sai dele é o XP do dia, e só para quem entra no placar com um apelido (sem nome real).
- **Os cadernos oficiais** (`trabalhos/` e os PDFs) continuam fora do repositório e fora do site. Só o conteúdo das perguntas entra.
- **Atualizações.** Se um fato mudar no caderno, é só pedir a troca da pergunta. Os `id` das unidades não mudam, então o progresso das crianças é preservado.

---

*Este documento fica em `src/data/caplingo/GUIA.md`, junto com os arquivos de conteúdo.*
