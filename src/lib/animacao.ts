// Imagens e regras das animações do CapLingo (spec: docs/caplingo/spec-animacoes.md).
// As imagens são recortes de uma folha única, em public/caplingo/anim/NN-nome.webp.

export const ANIM = {
  mascoteComemorando: '01-mascote-comemorando',
  mascoteJoinha: '02-mascote-joinha',
  mascoteTriste: '03-mascote-triste',
  mascotePensando: '04-mascote-pensando',
  mascoteAcenando: '05-mascote-acenando',
  mascoteApontando: '06-mascote-apontando',
  mascoteTrofeu: '07-mascote-trofeu',
  mascoteRelampago: '08-mascote-relampago',
  mascoteDormindo: '09-mascote-dormindo',
  mascoteSurpreso: '10-mascote-surpreso',
  mascoteEstudando: '11-mascote-estudando',
  mascoteMedalha: '12-mascote-medalha',
  estrela: '13-estrela-ouro',
  estrelaVazia: '14-estrela-vazia',
  estrelaBrilhante: '15-estrela-brilhante',
  raio: '16-raio-xp',
  chama: '17-chama-acesa',
  chamaApagada: '18-chama-apagada',
  coracao: '19-coracao-cheio',
  coracaoPartido: '20-coracao-partido',
  coracaoVazio: '21-coracao-vazio',
  trofeu: '22-trofeu',
  medalha1: '23-medalha-1',
  medalha2: '24-medalha-2',
  medalha3: '25-medalha-3',
  cadeadoFechado: '26-cadeado-fechado',
  cadeadoAberto: '27-cadeado-aberto',
  certo: '28-selo-certo',
  errado: '29-selo-errado',
  brilho: '30-brilho',
  nivelBronze: '31-nivel-bronze',
  nivelPrata: '32-nivel-prata',
  nivelOuro: '33-nivel-ouro',
  nivelEsmeralda: '34-nivel-esmeralda',
  nivelDiamante: '35-nivel-diamante',
  dados: '36-dados',
} as const;

export type AnimNome = keyof typeof ANIM;

export const urlAnim = (nome: AnimNome) => `/caplingo/anim/${ANIM[nome]}.webp`;

/** Baixa as imagens antes de elas aparecerem, para a animação não começar com buracos */
export const precarregar = (nomes: AnimNome[]) => {
  if (typeof window === 'undefined') return;
  for (const n of nomes) new Image().src = urlAnim(n);
};

// ---- Nível: calculado só do XP total, sem campo novo ----
export const XP_POR_NIVEL = 300;
export const nivelDe = (xp: number) => Math.floor(xp / XP_POR_NIVEL) + 1;
/** de 0 a 1: quanto falta para o próximo nível */
export const fracaoDoNivel = (xp: number) => (xp % XP_POR_NIVEL) / XP_POR_NIVEL;
export const distintivoDoNivel = (nivel: number): AnimNome =>
  nivel < 5 ? 'nivelBronze' : nivel < 10 ? 'nivelPrata' : nivel < 15 ? 'nivelOuro' : nivel < 20 ? 'nivelEsmeralda' : 'nivelDiamante';

/** Dias seguidos que merecem uma comemoração à parte */
export const MARCOS_SEQUENCIA = [3, 7, 14, 30];

/** Cor de cada peça do confete: as do app */
export const CORES_CONFETE = ['#059669', '#4ADE80', '#F97316', '#FACC15', '#38BDF8', '#8B5CF6', '#EF4444'];
