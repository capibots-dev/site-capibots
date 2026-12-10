// CapLingo: jogos para treinar as perguntas da banca. Tipos, carregamento do conteúdo, correção,
// registro de desempenho e progresso. Guia e modelos de cada tipo: src/data/caplingo/GUIA.md
// O conteúdo fica em src/data/caplingo/trilhas/*.json (um arquivo por trabalho).

import { WORKER_API } from '@/lib/api';
import team from '@/data/team.json';

export type Base = { id?: string; enunciado?: string; explicacao?: string; dica?: string };

export type Escolha = Base & { tipo: 'escolha'; enunciado: string; opcoes: string[]; correta: number };
export type VerdadeiroFalso = Base & { tipo: 'vf'; enunciado: string; correta: boolean };
export type Lacunas = Base & { tipo: 'lacunas'; texto: string; respostas: string[]; distratores?: string[] };
export type Ordem = Base & { tipo: 'ordem'; enunciado: string; passos: string[] };
export type Pares = Base & { tipo: 'pares'; enunciado: string; pares: { esquerda: string; direita: string }[] };
export type Digite = Base & { tipo: 'digite'; enunciado: string; respostas: string[] };
export type Melhor = Base & { tipo: 'melhor'; enunciado: string; respostas: string[]; correta: number };
export type ErroTexto = Base & { tipo: 'erro'; texto: string; correcao: string };
export type Caixas = Base & {
  tipo: 'caixas';
  enunciado: string;
  caixas: string[];
  itens: { texto: string; caixa: number }[];
};

/** Flashcard: na lição vira "o que tem no verso?" com 3 versos errados tirados de outros cartões; no Baralho é cartão de estudo */
export type Cartao = Base & { tipo: 'cartao'; frente: string; verso: string; grupo?: string; palavra?: string };

export type Pergunta = Escolha | VerdadeiroFalso | Lacunas | Ordem | Pares | Digite | Melhor | ErroTexto | Caixas | Cartao;

/** Tudo menos o cartão, que depende dos outros cartões da unidade: é o que cabe dentro de uma história */
export type PerguntaDeHistoria = Exclude<Pergunta, Cartao>;

type UnidadeBase = { id: string; titulo: string; descricao?: string };

export type UnidadePerguntas = UnidadeBase & {
  tipo?: undefined;
  /** quantas perguntas entram em cada lição (padrão 8) */
  licao?: number;
  perguntas: Pergunta[];
};

export type Personagem = { id: string; nome: string; emoji: string };
export type Cena = { quem: string; texto: string } | { pergunta: PerguntaDeHistoria };

/** Sequência fixa de cenas (falas e perguntas), contada como conversa */
export type Historia = UnidadeBase & { tipo: 'historia'; personagens: Personagem[]; cenas: Cena[] };

export type Unidade = UnidadePerguntas | Historia;

export const ehHistoria = (u: Unidade): u is Historia => u.tipo === 'historia';

export type Trilha = {
  id: string;
  titulo: string;
  /** nome curto para o resultado do simulado (MC, O&M, T&E) */
  sigla?: string;
  descricao: string;
  emoji: string;
  unidades: Unidade[];
};

const modulos = import.meta.glob<Trilha>('../data/caplingo/trilhas/*.json', { eager: true, import: 'default' });

// Ordem das trilhas: alfabética pelo nome do arquivo, mas o Desafio Prático vem por último
const ULTIMA = 'desafio-pratico';
const pesoDaTrilha = (arquivo: string) => (arquivo.includes(`/${ULTIMA}.json`) ? 1 : 0);

export const TRILHAS: Trilha[] = Object.entries(modulos)
  .sort(([a], [b]) => pesoDaTrilha(a) - pesoDaTrilha(b) || a.localeCompare(b))
  .map(([, trilha]) => trilha)
  .filter((t) => t.unidades?.length);

// De onde é cada cartão (para sortear os versos errados na unidade, e depois na trilha)
const origemCartao = new WeakMap<Cartao, { trilhaId: string; unidadeId: string }>();
const cartoesDaTrilha = new Map<string, { q: Cartao; unidadeId: string }[]>();
for (const t of TRILHAS) {
  const lista: { q: Cartao; unidadeId: string }[] = [];
  for (const u of t.unidades) {
    if (ehHistoria(u)) continue;
    for (const q of u.perguntas) {
      if (q.tipo !== 'cartao') continue;
      origemCartao.set(q, { trilhaId: t.id, unidadeId: u.id });
      lista.push({ q, unidadeId: u.id });
    }
  }
  cartoesDaTrilha.set(t.id, lista);
}

export const VIDAS = 5;
export const TAMANHO_LICAO = 8;
export const TAMANHO_DESAFIO = 10;
export const TAMANHO_ERROS = 8;
export const RELAMPAGO_SEGUNDOS = 60;
export const RELAMPAGO_MINIMO = 10;
export const SIMULADO_POR_TRILHA = 5;
export const ACERTOS_PARA_SAIR_DOS_ERROS = 2;
export const RODADAS_COM_XP_RELAMPAGO = 3;

export const embaralhar = <T,>(lista: T[]): T[] => {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
};

// Minúsculas, sem acento, sem pontuação e sem espaço sobrando: "1.200 " vira "1200"
export const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[.,;:!?'"()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export const estaCerta = (resposta: string, aceitas: string[]) => aceitas.some((a) => normalizar(a) === normalizar(resposta));

// ---- Chave estável de cada pergunta ----
// <trilha>/<unidade>/<id da pergunta, ou hash de 6 caracteres do conteúdo>. Mudar a posição da pergunta
// ou a explicação não altera a chave; mudar o enunciado ou as opções cria uma pergunta nova.
// (scripts/validar-caplingo.mjs repete esta conta para avisar de perguntas iguais.)

const canonico = (v: unknown): string => {
  if (Array.isArray(v)) return `[${v.map(canonico).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonico(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v);
};

export const hashPergunta = (q: Pergunta) => {
  const { explicacao: _e, dica: _d, id: _i, ...conteudo } = q;
  const texto = canonico(conteudo);
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0').slice(0, 6);
};

export type Item = { q: Pergunta; chave: string; trilhaId: string; unidadeId: string };

// As histórias ficam de fora: as perguntas dependem das cenas e não entram em nenhum sorteio nem no registro
export const INDICE: Item[] = TRILHAS.flatMap((t) =>
  t.unidades.flatMap((u) =>
    (ehHistoria(u) ? [] : u.perguntas).map((q) => ({ q, chave: `${t.id}/${u.id}/${q.id ?? hashPergunta(q)}`, trilhaId: t.id, unidadeId: u.id }))
  )
);

export const trilhaDe = (id: string) => TRILHAS.find((t) => t.id === id);

// ---- Progresso e registro por pergunta (fica só no navegador da criança) ----

export type Registro = { erros: number; acertosSeguidos: number; ultimaVez: string };

export type ResultadoSimulado = {
  data: string;
  total: number;
  de: number;
  segundos: number;
  porTrilha: { trilhaId: string; acertos: number; total: number }[];
};

export type Progresso = {
  xp: number;
  sequencia: { atual: number; melhor: number; ultimoDia: string };
  /** chave "trilha/unidade" */
  unidades: Record<string, { vezes: number; melhor: number }>;
  /** chave "trilha/unidade/codigo" */
  perguntas: Record<string, Registro>;
  relampago: { recorde: number; xpDia: string; rodadasHoje: number };
  simulado: { ultimo?: ResultadoSimulado; melhor?: ResultadoSimulado; xpDia: string };
  /** dia do último Baralho estudado, por unidade ("trilha/unidade") */
  baralhos: Record<string, string>;
  /** joguinhos de cartões, por "jogo/trilha": recorde e partidas com XP do dia */
  jogos: Record<string, { recorde: number; xpDia: string; partidasHoje: number }>;
  /** XP e lições de hoje, que vão para o placar */
  hoje: { dia: string; xp: number; licoes: number };
  /** identidade no placar (só apelido); ausente até a criança entrar */
  jogador?: {
    id: string;
    token: string;
    apelido: string;
    avatar: number;
    /** versão do progresso guardada na conta que este aparelho conhece (-1 = ainda não sincronizou) */
    versao: number;
    /** a conta tem senha (contas antigas, criadas só com apelido, não têm até a pessoa criar uma) */
    senha?: boolean;
  };
  /** a sessão deste aparelho deixou de valer; o progresso continua guardado aqui até a pessoa entrar de novo */
  aviso?: 'sessao';
};

const CHAVE = 'capibots-caplingo-v1';

const vazio = (): Progresso => ({
  xp: 0,
  sequencia: { atual: 0, melhor: 0, ultimoDia: '' },
  unidades: {},
  perguntas: {},
  relampago: { recorde: 0, xpDia: '', rodadasHoje: 0 },
  simulado: { xpDia: '' },
  baralhos: {},
  jogos: {},
  hoje: { dia: '', xp: 0, licoes: 0 },
});

export const dia = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Aceita o que veio do navegador ou do servidor (campos que faltam ganham o valor padrão)
export const normalizarProgresso = (salvo: unknown): Progresso => {
  const base = vazio();
  if (!salvo || typeof salvo !== 'object') return base;
  const s = salvo as Partial<Progresso>;
  return {
    ...base,
    ...s,
    sequencia: { ...base.sequencia, ...s.sequencia },
    unidades: s.unidades ?? {},
    perguntas: s.perguntas ?? {},
    relampago: { ...base.relampago, ...s.relampago },
    simulado: { ...base.simulado, ...s.simulado },
    baralhos: s.baralhos ?? {},
    jogos: s.jogos ?? {},
    hoje: { ...base.hoje, ...s.hoje },
  };
};

export const lerProgresso = (): Progresso => {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return vazio();
    const p = normalizarProgresso(JSON.parse(bruto));
    if (p.jogador) {
      let mudou = false;
      if (AVATARES_REMOVIDOS.includes(p.jogador.avatar)) {
        p.jogador.avatar = sortearAvatar();
        mudou = true;
      }
      if (typeof p.jogador.versao !== 'number') {
        p.jogador.versao = -1; // conta de antes da sincronização
        mudou = true;
      }
      if (mudou) salvar(p);
    }
    return p;
  } catch {
    return vazio();
  }
};
// Soma XP no total e no placar de hoje (o dia zera quando vira)
const somarXp = (p: Progresso, xp: number, licao = false) => {
  p.xp += xp;
  if (p.hoje.dia !== dia()) p.hoje = { dia: dia(), xp: 0, licoes: 0 };
  p.hoje.xp += xp;
  if (licao) p.hoje.licoes += 1;
};

const salvar = (p: Progresso) => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(p));
  } catch {
    // sem armazenamento (janela privada): o jogo funciona, só não guarda
  }
};

/** Apaga o progresso deste aparelho (inclusive o apelido do placar). Os pontos já enviados continuam no placar. */
export const apagarProgresso = () => {
  try {
    localStorage.removeItem(CHAVE);
    localStorage.removeItem(CHAVE_PLACAR);
  } catch {
    // sem armazenamento: não há o que apagar
  }
};

// A sequência só vale se o último treino foi hoje ou ontem; senão volta para 0
export const sequenciaAtual = (p: Progresso) => {
  const { ultimoDia, atual } = p.sequencia;
  if (!ultimoDia) return 0;
  const ontem = new Date();
  ontem.setDate(ontem.getDate() - 1);
  return ultimoDia === dia() || ultimoDia === dia(ontem) ? atual : 0;
};

const contarDia = (p: Progresso) => {
  const base = sequenciaAtual(p);
  const hoje = dia();
  if (p.sequencia.ultimoDia !== hoje) {
    p.sequencia.atual = base + 1;
    p.sequencia.ultimoDia = hoje;
    p.sequencia.melhor = Math.max(p.sequencia.melhor, p.sequencia.atual);
  }
};

/** O que a celebração de fim de missão mostra como "antes": XP total e se esta é a primeira missão do dia */
export const fotoAntes = () => {
  const p = lerProgresso();
  return { xpAntes: p.xp, primeiroDoDia: p.sequencia.ultimoDia !== dia() };
};

/** Registra uma lição, desafio ou treino dos erros concluído. `chave` é "trilha/unidade", ou null nos demais. */
export const registrarLicao = (chave: string | null, xpGanho: number, precisao: number): Progresso => {
  const p = lerProgresso();
  // para a capa animar o que mudou: a unidade que acabou de ser concluída e a que acabou de abrir
  const [trilhaId, unidadeId] = (chave ?? '').split('/');
  const trilha = TRILHAS.find((t) => t.id === trilhaId);
  const indice = trilha ? trilha.unidades.findIndex((u) => u.id === unidadeId) : -1;
  const eraConcluida = !!(chave && p.unidades[chave]?.vezes);
  const seguinte = trilha && indice >= 0 ? trilha.unidades[indice + 1] : undefined;
  const seguinteAbertaAntes = trilha && seguinte ? unidadeAberta(trilha, indice + 1, p) : true;
  contarDia(p);
  somarXp(p, xpGanho, true);
  if (chave) {
    const antes = p.unidades[chave] ?? { vezes: 0, melhor: 0 };
    p.unidades[chave] = { vezes: antes.vezes + 1, melhor: Math.max(antes.melhor, precisao) };
  }
  salvar(p);
  if (chave && trilha && indice >= 0) {
    const evento: EventoDaCapa = {
      concluida: eraConcluida ? null : chave,
      liberada: seguinte && !seguinteAbertaAntes && unidadeAberta(trilha, indice + 1, p) ? `${trilha.id}/${seguinte.id}` : null,
    };
    if (evento.concluida || evento.liberada) {
      try {
        sessionStorage.setItem(CHAVE_EVENTO, JSON.stringify(evento));
      } catch {
        // sem armazenamento: a capa só não anima
      }
    }
  }
  sincronizarDepois();
  return p;
};

export type EventoDaCapa = { concluida: string | null; liberada: string | null };
const CHAVE_EVENTO = 'capibots-caplingo-evento';

/** O que mudou na última missão, para a capa animar uma vez só. Ler apaga. */
export const lerEventoDaCapa = (): EventoDaCapa | null => {
  try {
    const bruto = sessionStorage.getItem(CHAVE_EVENTO);
    if (!bruto) return null;
    sessionStorage.removeItem(CHAVE_EVENTO);
    return JSON.parse(bruto) as EventoDaCapa;
  } catch {
    return null;
  }
};

/** 0 a 3 estrelas: concluiu = 1, 80% ou mais = 2, 100% = 3 */
export const estrelas = (u?: { vezes: number; melhor: number }) => {
  if (!u || !u.vezes) return 0;
  if (u.melhor >= 100) return 3;
  if (u.melhor >= 80) return 2;
  return 1;
};

/** Conta só a primeira tentativa de cada pergunta em cada sessão: quem chama controla isso. */
export const registrarTentativa = (chave: string, correto: boolean) => {
  const p = lerProgresso();
  const r = p.perguntas[chave] ?? { erros: 0, acertosSeguidos: 0, ultimaVez: '' };
  if (correto) r.acertosSeguidos += 1;
  else {
    r.erros += 1;
    r.acertosSeguidos = 0;
  }
  r.ultimaVez = dia();
  p.perguntas[chave] = r;
  salvar(p);
};

// Apaga registros de perguntas que não existem mais no conteúdo
export const limparRegistros = () => {
  if (INDICE.length === 0) return;
  const p = lerProgresso();
  const validas = new Set(INDICE.map((i) => i.chave));
  let mudou = false;
  for (const chave of Object.keys(p.perguntas)) {
    if (!validas.has(chave)) {
      delete p.perguntas[chave];
      mudou = true;
    }
  }
  if (mudou) salvar(p);
};

// ---- Destravar ----

// Abre quando a anterior foi concluída. Também abre se alguma unidade mais adiante já foi concluída: assim,
// quem já tinha passado por aqui não fica trancado quando entra um baralho ou uma história no meio do caminho.
export const unidadeAberta = (trilha: Trilha, indice: number, p: Progresso, liberado = false) => {
  if (liberado || indice === 0) return true;
  return trilha.unidades.slice(indice - 1).some((u) => !!p.unidades[`${trilha.id}/${u.id}`]?.vezes);
};

/** Perguntas das unidades já destravadas */
export const itensAbertos = (p: Progresso, liberado = false): Item[] => {
  const abertas = new Set<string>();
  for (const t of TRILHAS) t.unidades.forEach((u, i) => unidadeAberta(t, i, p, liberado) && abertas.add(`${t.id}/${u.id}`));
  return INDICE.filter((i) => abertas.has(`${i.trilhaId}/${i.unidadeId}`));
};

// ---- Sorteios de cada modo ----

export const itensDaUnidade = (trilhaId: string, unidadeId: string) =>
  INDICE.filter((i) => i.trilhaId === trilhaId && i.unidadeId === unidadeId);

export const sortearLicao = (trilha: Trilha, unidade: UnidadePerguntas): Item[] =>
  embaralhar(itensDaUnidade(trilha.id, unidade.id)).slice(0, unidade.licao ?? TAMANHO_LICAO);

export const sortearDesafio = (): Item[] => embaralhar(INDICE).slice(0, TAMANHO_DESAFIO);

/** Lista de erros: errou ao menos uma vez e ainda não acertou 2 de primeira seguidas. Mais erros primeiro; empate, a que apareceu há mais tempo. */
export const listaDeErros = (p: Progresso, liberado = false): Item[] =>
  itensAbertos(p, liberado)
    .filter((i) => {
      const r = p.perguntas[i.chave];
      return r && r.erros >= 1 && r.acertosSeguidos < ACERTOS_PARA_SAIR_DOS_ERROS;
    })
    .sort((a, b) => {
      const ra = p.perguntas[a.chave];
      const rb = p.perguntas[b.chave];
      return rb.erros - ra.erros || ra.ultimaVez.localeCompare(rb.ultimaVez);
    });

export const sortearErros = (p: Progresso, liberado = false): Item[] =>
  embaralhar(listaDeErros(p, liberado).slice(0, TAMANHO_ERROS));

export const elegiveisRelampago = (p: Progresso, liberado = false) =>
  itensAbertos(p, liberado).filter((i) => i.q.tipo === 'vf' || i.q.tipo === 'escolha');

// O Relâmpago fica só com verdadeiro/falso e escolha (rápidos de responder); o cartão entra nos demais modos.
// O simulado não usa "pares": ele corrige na hora e entregaria a resposta
const elegiveisSimulado = (trilhaId: string) => INDICE.filter((i) => i.trilhaId === trilhaId && i.q.tipo !== 'pares');

export const simuladoDisponivel = () => TRILHAS.length > 0 && TRILHAS.every((t) => elegiveisSimulado(t.id).length >= SIMULADO_POR_TRILHA);

/** 5 perguntas por trilha (de todas as unidades, inclusive as trancadas), de unidades diferentes sempre que der */
export const sortearSimulado = (): Item[] =>
  TRILHAS.flatMap((t) => {
    const porUnidade = embaralhar(t.unidades.map((u) => embaralhar(elegiveisSimulado(t.id).filter((i) => i.unidadeId === u.id)))).filter(
      (l) => l.length > 0
    );
    const escolhidas: Item[] = [];
    for (let rodada = 0; escolhidas.length < SIMULADO_POR_TRILHA && rodada < 50; rodada++) {
      for (const lista of porUnidade) {
        if (escolhidas.length < SIMULADO_POR_TRILHA && lista[rodada]) escolhidas.push(lista[rodada]);
      }
    }
    return escolhidas;
  });

// ---- Registro dos modos ----

export const registrarRelampago = (acertos: number) => {
  const p = lerProgresso();
  const hoje = dia();
  if (p.relampago.xpDia !== hoje) p.relampago = { ...p.relampago, xpDia: hoje, rodadasHoje: 0 };
  const xp = p.relampago.rodadasHoje < RODADAS_COM_XP_RELAMPAGO ? acertos * 2 : 0;
  p.relampago.rodadasHoje += 1;
  const novoRecorde = acertos > p.relampago.recorde;
  if (novoRecorde) p.relampago.recorde = acertos;
  somarXp(p, xp);
  salvar(p);
  sincronizarDepois();
  return { xp, novoRecorde, recorde: p.relampago.recorde };
};

export const registrarSimulado = (resultado: ResultadoSimulado) => {
  const p = lerProgresso();
  contarDia(p);
  const hoje = dia();
  const xp = p.simulado.xpDia !== hoje ? resultado.total * 10 : 0;
  p.simulado.xpDia = hoje;
  somarXp(p, xp, true);
  const melhor = p.simulado.melhor;
  p.simulado.ultimo = resultado;
  if (!melhor || resultado.total > melhor.total || (resultado.total === melhor.total && resultado.segundos < melhor.segundos)) {
    p.simulado.melhor = resultado;
  }
  salvar(p);
  sincronizarDepois();
  return { xp };
};

export const formatarTempo = (segundos: number) =>
  `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;

// ---- Tipo "erro": o trecho errado vem entre colchetes ----

export type PalavraErro = { texto: string; marcado: boolean };

export const dividirErro = (texto: string): PalavraErro[] => {
  const partes = texto.split(/(\[[^\]]*\])/);
  const palavras: PalavraErro[] = [];
  partes.forEach((parte, i) => {
    if (i % 2 === 1) {
      palavras.push({ texto: parte.slice(1, -1).trim(), marcado: true });
      return;
    }
    // pontuação colada no trecho marcado ("[3º ano],") vai junto com ele
    let resto = parte;
    if (i > 0) {
      const colada = resto.match(/^\S+/);
      if (colada) {
        palavras[palavras.length - 1].texto += colada[0];
        resto = resto.slice(colada[0].length);
      }
    }
    if (i < partes.length - 1) {
      const colada = resto.match(/\S+$/);
      if (colada) {
        resto = resto.slice(0, resto.length - colada[0].length);
        palavras.push(...resto.split(/\s+/).filter(Boolean).map((t) => ({ texto: t, marcado: false })));
        partes[i + 1] = `[${colada[0]}${partes[i + 1].slice(1)}`;
        return;
      }
    }
    palavras.push(...resto.split(/\s+/).filter(Boolean).map((t) => ({ texto: t, marcado: false })));
  });
  return palavras;
};

// ---- Mapa de cobertura ----
// Cada pergunta está em um de quatro estados, pelo registro da primeira tentativa de cada sessão:
// nova (nunca apareceu), fraca (a última tentativa foi erro), em treino (1 acerto seguido) e dominada (2 ou mais).

export type Estado = 'nova' | 'fraca' | 'treino' | 'dominada';

export const estadoDe = (p: Progresso, chave: string): Estado => {
  const r = p.perguntas[chave];
  if (!r) return 'nova';
  if (r.acertosSeguidos >= ACERTOS_PARA_SAIR_DOS_ERROS) return 'dominada';
  return r.acertosSeguidos >= 1 ? 'treino' : 'fraca';
};

export type Cobertura = Record<Estado, number> & { total: number };

export const coberturaDe = (p: Progresso, itens: Item[]): Cobertura => {
  const c: Cobertura = { nova: 0, fraca: 0, treino: 0, dominada: 0, total: itens.length };
  for (const i of itens) c[estadoDe(p, i.chave)] += 1;
  return c;
};

export const TAMANHO_FOCO = 10;

/** Lição do que falta: primeiro as fracas, depois as novas, depois as em treino. Ignora o que já está dominado e as unidades trancadas. */
export const sortearFoco = (p: Progresso): Item[] => {
  const grupo = (e: Estado) => embaralhar(INDICE.filter((i) => estadoDe(p, i.chave) === e));
  return [...grupo('fraca'), ...grupo('nova'), ...grupo('treino')].slice(0, TAMANHO_FOCO);
};

// ---- Placar (mini competição entre as crianças; o servidor está em worker/src/caplingo.js) ----

export type LinhaPlacar = { apelido: string; avatar: number; xp: number; licoes: number; dias: number };
export type Placar = { dia: string; hoje: LinhaPlacar[]; total: LinhaPlacar[] };

/** Avatares: recortes de public/images/caplingo/avatares/01.png até NN.png. 01 a 60 vêm da primeira folha (scripts/recortar-avatares.mjs) e 61 a 84 da segunda. */
export const TOTAL_AVATARES = 84;

/**
 * Saíram da escolha por não serem capivaras fantasiadas (capacete sem rosto, abóbora, fantasma, coelho, palhaço,
 * esqueleto, dinossauro, tubarão, unicórnio, sapo, urso, flor, árvore de Natal, robô) ou por serem o diabo.
 * Os números não são reaproveitados, para o avatar de quem já jogou não mudar de figura. A mesma lista está em
 * worker/src/caplingo.js.
 */
export const AVATARES_REMOVIDOS = [29, 30, 34, 35, 38, 39, 40, 41, 42, 44, 47, 48, 49, 50, 51, 55];

export const AVATARES = Array.from({ length: TOTAL_AVATARES }, (_, i) => i + 1).filter((n) => !AVATARES_REMOVIDOS.includes(n));

export const caminhoAvatar = (n: number) => `/images/caplingo/avatares/${String(n).padStart(2, '0')}.png`;

/** Sorteia um avatar entre os que existem, diferente do `atual` quando houver outro */
export const sortearAvatar = (atual?: number) => {
  const opcoes = AVATARES.filter((n) => n !== atual);
  return opcoes[Math.floor(Math.random() * opcoes.length)];
};

export const trocarAvatar = (avatar: number): boolean => {
  const p = lerProgresso();
  if (!p.jogador) return false;
  p.jogador.avatar = avatar;
  salvar(p);
  buscarComPrazo(`${WORKER_API}/caplingo/avatar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: p.jogador.id, token: p.jogador.token, avatar }),
  }).catch(() => undefined);
  return true;
};

// ---- Conta e sincronização entre aparelhos ----
// A conta guarda o progresso inteiro no servidor. Cada aparelho tem a própria sessão (token). Quando dois aparelhos
// mexeram no progresso, o servidor devolve o dele e o app junta os dois com `mesclar`.

const maiorN = (a?: number, b?: number) => Math.max(a ?? 0, b ?? 0);
const depois = (a = '', b = '') => (a >= b ? a : b);

/** Junta dois progressos sem perder nada de nenhum dos dois: o que ficou melhor em cada aparelho vale. */
export const mesclar = (a: Progresso, b: Progresso): Progresso => {
  const unidades: Progresso['unidades'] = {};
  for (const k of new Set([...Object.keys(a.unidades), ...Object.keys(b.unidades)])) {
    unidades[k] = { vezes: maiorN(a.unidades[k]?.vezes, b.unidades[k]?.vezes), melhor: maiorN(a.unidades[k]?.melhor, b.unidades[k]?.melhor) };
  }

  const perguntas: Progresso['perguntas'] = {};
  for (const k of new Set([...Object.keys(a.perguntas), ...Object.keys(b.perguntas)])) {
    const x = a.perguntas[k];
    const y = b.perguntas[k];
    if (!x || !y) perguntas[k] = { ...(x ?? y) };
    // vale o registro da tentativa mais recente; no mesmo dia, o melhor de cada campo
    else if (x.ultimaVez !== y.ultimaVez) perguntas[k] = { ...(x.ultimaVez > y.ultimaVez ? x : y) };
    else perguntas[k] = { erros: maiorN(x.erros, y.erros), acertosSeguidos: maiorN(x.acertosSeguidos, y.acertosSeguidos), ultimaVez: x.ultimaVez };
  }

  const sa = a.sequencia;
  const sb = b.sequencia;
  const maisNova = sa.ultimoDia === sb.ultimoDia ? { ...sa, atual: maiorN(sa.atual, sb.atual) } : sa.ultimoDia > sb.ultimoDia ? { ...sa } : { ...sb };
  const sequencia = { ...maisNova, melhor: Math.max(sa.melhor, sb.melhor, maisNova.atual) };

  const ra = a.relampago;
  const rb = b.relampago;
  const relampago = {
    recorde: maiorN(ra.recorde, rb.recorde),
    xpDia: depois(ra.xpDia, rb.xpDia),
    rodadasHoje: ra.xpDia === rb.xpDia ? maiorN(ra.rodadasHoje, rb.rodadasHoje) : ra.xpDia > rb.xpDia ? ra.rodadasHoje : rb.rodadasHoje,
  };

  const melhorDe = (x?: ResultadoSimulado, y?: ResultadoSimulado) => {
    if (!x || !y) return x ?? y;
    return x.total !== y.total ? (x.total > y.total ? x : y) : x.segundos <= y.segundos ? x : y;
  };
  const ultimoDe = (x?: ResultadoSimulado, y?: ResultadoSimulado) => (!x || !y ? x ?? y : x.data >= y.data ? x : y);
  const simulado = { xpDia: depois(a.simulado.xpDia, b.simulado.xpDia), melhor: melhorDe(a.simulado.melhor, b.simulado.melhor), ultimo: ultimoDe(a.simulado.ultimo, b.simulado.ultimo) };

  const baralhos: Progresso['baralhos'] = {};
  for (const k of new Set([...Object.keys(a.baralhos), ...Object.keys(b.baralhos)])) baralhos[k] = depois(a.baralhos[k], b.baralhos[k]);

  const jogos: Progresso['jogos'] = {};
  for (const k of new Set([...Object.keys(a.jogos), ...Object.keys(b.jogos)])) {
    const x = a.jogos[k];
    const y = b.jogos[k];
    if (!x || !y) jogos[k] = { ...(x ?? y) };
    else
      jogos[k] = {
        recorde: x.recorde && y.recorde ? (/^(memoria|caca|cruzadas)/.test(k) ? Math.min(x.recorde, y.recorde) : Math.max(x.recorde, y.recorde)) : x.recorde || y.recorde,
        xpDia: depois(x.xpDia, y.xpDia),
        partidasHoje: x.xpDia === y.xpDia ? maiorN(x.partidasHoje, y.partidasHoje) : x.xpDia > y.xpDia ? x.partidasHoje : y.partidasHoje,
      };
  }

  // XP do dia: se os dois aparelhos jogaram hoje, vale o maior (não dá para saber o que cada um somou sozinho)
  const hoje = a.hoje.dia === b.hoje.dia ? { dia: a.hoje.dia, xp: maiorN(a.hoje.xp, b.hoje.xp), licoes: maiorN(a.hoje.licoes, b.hoje.licoes) } : a.hoje.dia > b.hoje.dia ? { ...a.hoje } : { ...b.hoje };

  return { xp: maiorN(a.xp, b.xp), sequencia, unidades, perguntas, relampago, simulado, baralhos, jogos, hoje, jogador: a.jogador ?? b.jogador, aviso: a.aviso };
};

const semJogador = (p: Progresso) => {
  const { jogador: _jogador, aviso: _aviso, ...resto } = p;
  return resto;
};

type RespostaConta = { ok: true } | { ok: false; erro: string };

/** fetch que desiste depois de um tempo: com sinal ruim a conexão fica pendurada e o jogo não pode esperar por ela */
const buscarComPrazo = async (url: string, init?: RequestInit, ms = 12000) => {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controle.signal });
  } finally {
    clearTimeout(relogio);
  }
};

const chamar = async (rota: string, corpo: unknown) => {
  const resposta = await buscarComPrazo(`${WORKER_API}/caplingo/${rota}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  const dados = await resposta.json().catch(() => ({}));
  return { ok: resposta.ok, status: resposta.status, dados };
};

/**
 * Cria a conta (apelido, senha e avatar). O que a criança já fez neste aparelho, como a primeira missão, vai junto
 * para a conta e já conta no ranking.
 */
export const cadastrar = async (apelido: string, senha: string, avatar: number): Promise<RespostaConta> => {
  try {
    const p = lerProgresso();
    const r = await chamar('cadastrar', { apelido, senha, avatar, progresso: semJogador(p) });
    if (!r.ok) return { ok: false, erro: r.dados.erro ?? 'Não deu para criar a conta agora. Tente de novo.' };
    const q = lerProgresso();
    q.jogador = { id: r.dados.id, token: r.dados.token, apelido: r.dados.apelido, avatar: r.dados.avatar, versao: r.dados.versao, senha: true };
    delete q.aviso;
    salvar(q);
    return { ok: true };
  } catch {
    return { ok: false, erro: 'Sem internet agora. O jogo continua; tente de novo quando o sinal voltar.' };
  }
};

/** Entra numa conta que já existe (em outro aparelho, por exemplo). O progresso deste aparelho se junta ao da conta. */
export const entrarNaConta = async (apelido: string, senha: string): Promise<RespostaConta> => {
  try {
    const r = await chamar('login', { apelido, senha });
    if (!r.ok) return { ok: false, erro: r.dados.erro ?? 'Não deu para entrar agora. Tente de novo.' };
    const junto = mesclar(lerProgresso(), normalizarProgresso(r.dados.progresso));
    junto.jogador = { id: r.dados.id, token: r.dados.token, apelido: r.dados.apelido, avatar: r.dados.avatar, versao: r.dados.versao, senha: true };
    delete junto.aviso;
    salvar(junto);
    await sincronizar();
    return { ok: true };
  } catch {
    return { ok: false, erro: 'Sem internet agora. O jogo continua; tente de novo quando o sinal voltar.' };
  }
};

/** Contas antigas (criadas só com apelido) criam a senha aqui, para poder entrar em outros aparelhos. */
export const definirSenha = async (senha: string): Promise<RespostaConta> => {
  const p = lerProgresso();
  if (!p.jogador) return { ok: false, erro: 'Entre numa conta primeiro.' };
  try {
    const r = await chamar('senha', { id: p.jogador.id, token: p.jogador.token, senha });
    if (!r.ok) return { ok: false, erro: r.dados.erro ?? 'Não deu para guardar a senha agora. Tente de novo.' };
    const q = lerProgresso();
    if (q.jogador) q.jogador.senha = true;
    salvar(q);
    return { ok: true };
  } catch {
    return { ok: false, erro: 'Sem internet agora. O jogo continua; tente de novo quando o sinal voltar.' };
  }
};

/**
 * Sai da conta neste aparelho e apaga o progresso daqui (ele fica guardado na conta). Assim a próxima pessoa que usar
 * o aparelho começa do zero. Antes de apagar, confere se tudo foi guardado; se não deu, devolve o motivo e não apaga.
 */
export const sairDaConta = async (): Promise<RespostaConta> => {
  const p = lerProgresso();
  if (!p.jogador) return { ok: true };
  if (!p.jogador.senha) return { ok: false, erro: 'Crie uma senha antes de sair, senão você não consegue voltar a esta conta.' };
  const guardou = await sincronizar();
  if (!guardou) return { ok: false, erro: 'Não deu para guardar seu progresso na conta agora (sem internet?). Tente de novo com conexão.' };
  const { id, token } = p.jogador;
  buscarComPrazo(`${WORKER_API}/caplingo/sair`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, token }) }).catch(() => undefined);
  apagarProgresso();
  return { ok: true };
};

export type EstadoSincronizacao = 'parada' | 'sincronizando' | 'ok' | 'erro';
let estadoSync: EstadoSincronizacao = 'parada';
export const estadoDaSincronizacao = () => estadoSync;

let emVoo: Promise<boolean> | null = null;
let outraRodada = false;

/**
 * Manda o progresso para a conta e traz o que outros aparelhos fizeram. Devolve true se terminou com o progresso
 * guardado. Sem conta, não faz nada (devolve true). Falhar por falta de internet é normal: tenta de novo na próxima.
 */
export const sincronizar = (): Promise<boolean> => {
  if (emVoo) {
    outraRodada = true;
    return emVoo;
  }
  emVoo = (async () => {
    let resultado = false;
    estadoSync = 'sincronizando';
    try {
      for (let tentativa = 0; tentativa < 4; tentativa++) {
        const p = lerProgresso();
        if (!p.jogador) {
          resultado = true;
          estadoSync = 'parada';
          break;
        }
        const r = await chamar('sincronizar', { id: p.jogador.id, token: p.jogador.token, versao: p.jogador.versao, avatar: p.jogador.avatar, progresso: semJogador(p) });
        if (r.status === 401) {
          // sessão encerrada (senha trocada pela equipe, por exemplo): o aparelho vira "sem conta" e guarda o progresso
          const q = lerProgresso();
          delete q.jogador;
          q.aviso = 'sessao';
          salvar(q);
          estadoSync = 'erro';
          break;
        }
        if (!r.ok) {
          estadoSync = 'erro';
          break;
        }
        if (r.dados.conflito) {
          // outro aparelho gravou antes: junta o dele com o que este aparelho tem agora (relê, pois pode ter mudado no caminho)
          const q = mesclar(lerProgresso(), normalizarProgresso(r.dados.progresso));
          if (q.jogador) q.jogador.versao = r.dados.versao;
          salvar(q);
          continue;
        }
        const q = lerProgresso();
        if (q.jogador) {
          q.jogador.versao = r.dados.versao;
          salvar(q);
        }
        resultado = true;
        estadoSync = 'ok';
        break;
      }
    } catch {
      estadoSync = 'erro';
    }
    return resultado;
  })().finally(() => {
    emVoo = null;
    if (outraRodada) {
      outraRodada = false;
      void sincronizar();
    }
  });
  return emVoo;
};

let temporizador: ReturnType<typeof setTimeout> | undefined;
/** Sincroniza daqui a pouco; várias chamadas seguidas viram uma só */
export const sincronizarDepois = (ms = 900) => {
  if (typeof window === 'undefined') return;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => void sincronizar(), ms);
};

const CHAVE_PLACAR = 'capibots-caplingo-placar';

/** O último placar que deu para baixar (para mostrar sem internet) */
export const placarGuardado = (): Placar | null => {
  try {
    const bruto = localStorage.getItem(CHAVE_PLACAR);
    return bruto ? (JSON.parse(bruto) as Placar) : null;
  } catch {
    return null;
  }
};

export const buscarPlacar = async (): Promise<Placar | null> => {
  try {
    const resposta = await buscarComPrazo(`${WORKER_API}/caplingo/placar`);
    if (!resposta.ok) return null;
    const placar = (await resposta.json()) as Placar;
    try {
      localStorage.setItem(CHAVE_PLACAR, JSON.stringify(placar));
    } catch {
      /* sem espaço: só não guarda */
    }
    return placar;
  } catch {
    return null;
  }
};

// ---- Cartões ----

/** Os 4 versos da pergunta: o certo e 3 de outros cartões (primeiro da unidade, depois da trilha; com `grupo`, só do mesmo grupo). Muda a cada chamada. */
export const opcoesDoCartao = (q: Cartao): string[] => {
  const origem = origemCartao.get(q);
  const todos = origem ? (cartoesDaTrilha.get(origem.trilhaId) ?? []) : [];
  const candidatos = todos.filter((c) => c.q !== q && c.q.grupo === q.grupo && c.q.verso !== q.verso);
  const daUnidade = embaralhar(candidatos.filter((c) => c.unidadeId === origem?.unidadeId));
  const deFora = embaralhar(candidatos.filter((c) => c.unidadeId !== origem?.unidadeId));
  const erradas: string[] = [];
  for (const c of [...daUnidade, ...deFora]) {
    if (erradas.length === 3) break;
    if (!erradas.includes(c.q.verso)) erradas.push(c.q.verso);
  }
  return embaralhar([q.verso, ...erradas]);
};

export const cartoesDaUnidade = (unidade: Unidade): Cartao[] =>
  ehHistoria(unidade) ? [] : unidade.perguntas.filter((q): q is Cartao => q.tipo === 'cartao');

/** O Baralho aparece a partir de 2 cartões */
export const CARTOES_PARA_BARALHO = 2;

/** Só guarda o dia: o Baralho não dá XP, não conta como lição e não mexe no registro de desempenho */
export const registrarBaralho = (chave: string) => {
  const p = lerProgresso();
  p.baralhos[chave] = dia();
  salvar(p);
};

// ---- Joguinhos com os cartões (memória, forca) ----

export const PARTIDAS_COM_XP_JOGO = 3;
export const XP_PARTIDA_JOGO = 5;

/** Letras sem acento, em maiúsculas: "Giroscópio" vira "GIROSCOPIO" */
export const semAcento = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

const PALAVRA_VALIDA = /^[\p{L}]+(-[\p{L}]+)*$/u;

/** Palavra de jogo do cartão: o campo `palavra`, senão a frente se for uma palavra só de 3 a 14 letras; senão nada */
export const palavraDeJogo = (c: Cartao): string | null => {
  const serve = (t?: string) => {
    const x = t?.trim();
    if (!x || !PALAVRA_VALIDA.test(x)) return false;
    const letras = x.replace(/-/g, '').length;
    return letras >= 3 && letras <= 14;
  };
  if (c.palavra !== undefined) return serve(c.palavra) ? c.palavra.trim() : null;
  return serve(c.frente) ? c.frente.trim() : null;
};

/** Cartões dos baralhos já destravados da trilha (unidades abertas) */
export const cartoesDestravados = (trilha: Trilha, p: Progresso, liberado = false): Cartao[] =>
  trilha.unidades.flatMap((u, i) => (unidadeAberta(trilha, i, p, liberado) ? cartoesDaUnidade(u) : []));

export const MINIMO_MEMORIA = 4;

/** Qualquer cartão serve, mas dois cartões com o mesmo verso não podem estar na mesma partida */
export const cartoesParaMemoria = (cartoes: Cartao[]): Cartao[] => {
  const versos = new Set<string>();
  return cartoes.filter((c) => {
    const v = c.verso.trim().toLowerCase();
    if (versos.has(v)) return false;
    versos.add(v);
    return true;
  });
};

export type PalavraJogo = { palavra: string; letras: string; dica: string; explicacao?: string };

/** Palavras de jogo dos cartões destravados (letras sem acento em `letras`; sem repetir a mesma palavra) */
export const palavrasDeJogo = (cartoes: Cartao[]): PalavraJogo[] => {
  const vistas = new Set<string>();
  const lista: PalavraJogo[] = [];
  for (const c of cartoes) {
    const palavra = palavraDeJogo(c);
    if (!palavra) continue;
    const letras = semAcento(palavra);
    if (vistas.has(letras)) continue;
    vistas.add(letras);
    lista.push({ palavra, letras, dica: c.verso, explicacao: c.explicacao });
  }
  return lista;
};

export const recordeDoJogo = (jogo: string, trilhaId: string): number => lerProgresso().jogos[`${jogo}/${trilhaId}`]?.recorde ?? 0;

/**
 * Fecha uma partida: dá 5 XP nas 3 primeiras do dia (de cada jogo), guarda o recorde e não mexe em estrelas,
 * sequência, vidas nem no registro de desempenho. `chave` é "jogo/trilha" ("memoria-4/..." guarda o menor número de jogadas).
 */
export const registrarJogo = (chave: string, resultado: number, menorEhMelhor = false, valeRecorde = true) => {
  const p = lerProgresso();
  const hoje = dia();
  const antes = p.jogos[chave] ?? { recorde: 0, xpDia: '', partidasHoje: 0 };
  const j = antes.xpDia === hoje ? { ...antes } : { ...antes, xpDia: hoje, partidasHoje: 0 };
  const xp = j.partidasHoje < PARTIDAS_COM_XP_JOGO ? XP_PARTIDA_JOGO : 0;
  j.partidasHoje += 1;
  const novoRecorde = valeRecorde && (menorEhMelhor ? !j.recorde || resultado < j.recorde : resultado > j.recorde);
  if (novoRecorde) j.recorde = resultado;
  p.jogos[chave] = j;
  somarXp(p, xp);
  salvar(p);
  sincronizarDepois();
  return { xp, novoRecorde, recorde: j.recorde };
};

// ---- Fotos das crianças nas histórias ----
// O personagem aponta para um integrante pelo `id` (o slug de team.json, ou só o primeiro nome: "joao" é "joao-gomes").
// As miniaturas do rosto (public/caplingo/criancas/<slug>.png) vêm das fotos cartoon do site. Quem não é
// integrante (o Narrador) não tem foto.
export const fotoDaCrianca = (personagemId: string): string | undefined => {
  const membro = team.find((m) => m.slug === personagemId || m.slug.startsWith(`${personagemId}-`));
  return membro ? `/caplingo/criancas/${membro.slug}.png` : undefined;
};
