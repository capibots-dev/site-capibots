// Geradores de grade dos jogos de letras: caça-palavras e palavras cruzadas.
// Funções puras (só usam as palavras de jogo); a tela fica em CapLingoCaca.tsx e CapLingoCruzadas.tsx.
// Especificação: docs/caplingo/spec-jogos.md

import { embaralhar, type PalavraJogo } from '@/lib/caplingo';

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Letras da palavra de jogo sem hífen ("PRE-TESTE" vira "PRETESTE") */
export const letrasDe = (p: PalavraJogo) => p.letras.replace(/-/g, '');

const sorteio = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

// ---- Caça-palavras ----

export type PalavraNaGrade = { p: PalavraJogo; letras: string; r: number; c: number; dir: 'h' | 'v' };
export type CacaPalavras = { tamanho: number; grade: string[][]; palavras: PalavraNaGrade[] };

export const CACA_TENTATIVAS_POR_PALAVRA = 200;
export const CACA_RECOMECOS = 5;

const contarNaGrade = (grade: string[][], palavra: string) => {
  const n = grade.length;
  let total = 0;
  for (let r = 0; r < n; r++) {
    const linha = grade[r].join('');
    const coluna = grade.map((l) => l[r]).join('');
    for (let i = linha.indexOf(palavra); i >= 0; i = linha.indexOf(palavra, i + 1)) total++;
    for (let i = coluna.indexOf(palavra); i >= 0; i = coluna.indexOf(palavra, i + 1)) total++;
  }
  return total;
};

const montarCaca = (escolhidas: PalavraJogo[]): CacaPalavras | null => {
  const ordenadas = [...escolhidas].sort((a, b) => letrasDe(b).length - letrasDe(a).length);
  const maior = letrasDe(ordenadas[0]).length;
  const tamanho = Math.max(10, maior);
  const grade: string[][] = Array.from({ length: tamanho }, () => Array(tamanho).fill(''));
  const colocadas: PalavraNaGrade[] = [];
  for (const p of ordenadas) {
    const letras = letrasDe(p);
    let ok = false;
    for (let t = 0; t < CACA_TENTATIVAS_POR_PALAVRA && !ok; t++) {
      const dir: 'h' | 'v' = Math.random() < 0.5 ? 'h' : 'v';
      const r = sorteio(0, dir === 'v' ? tamanho - letras.length : tamanho - 1);
      const c = sorteio(0, dir === 'h' ? tamanho - letras.length : tamanho - 1);
      const cabe = [...letras].every((l, i) => {
        const atual = grade[dir === 'v' ? r + i : r][dir === 'h' ? c + i : c];
        return atual === '' || atual === l;
      });
      if (!cabe) continue;
      [...letras].forEach((l, i) => {
        grade[dir === 'v' ? r + i : r][dir === 'h' ? c + i : c] = l;
      });
      colocadas.push({ p, letras, r, c, dir });
      ok = true;
    }
    if (!ok) return null;
  }
  // enchimento: letras sorteadas sem formar por acaso outra cópia de uma palavra da lista
  const vazias: [number, number][] = [];
  grade.forEach((linha, r) => linha.forEach((l, c) => l === '' && vazias.push([r, c])));
  for (let t = 0; t < 60; t++) {
    for (const [r, c] of vazias) grade[r][c] = LETRAS[sorteio(0, 25)];
    if (colocadas.every((w) => contarNaGrade(grade, w.letras) === 1)) return { tamanho, grade, palavras: colocadas };
  }
  return null;
};

/** De 4 a 6 palavras (3 a 12 letras), grade 10×10 (até 12×12), só horizontal e vertical. null se não houver palavras para 4. */
export const gerarCacaPalavras = (pool: PalavraJogo[]): CacaPalavras | null => {
  const usaveis = pool.filter((p) => letrasDe(p).length >= 3 && letrasDe(p).length <= 12);
  // uma palavra dentro da outra apareceria duas vezes na grade
  const separadas = (a: PalavraJogo, b: PalavraJogo) => !letrasDe(a).includes(letrasDe(b)) && !letrasDe(b).includes(letrasDe(a));
  const alvo = Math.min(sorteio(4, 6), usaveis.length);
  let escolhidas: PalavraJogo[] = [];
  for (const p of embaralhar(usaveis)) {
    if (escolhidas.length < alvo && escolhidas.every((e) => separadas(e, p))) escolhidas.push(p);
  }
  let falhas = 0;
  while (escolhidas.length >= 4) {
    const grade = montarCaca(escolhidas);
    if (grade) return grade;
    if (++falhas < CACA_RECOMECOS) continue;
    // depois de 5 grades que não deram certo, tira a palavra mais longa
    falhas = 0;
    const maior = escolhidas.reduce((a, b) => (letrasDe(b).length > letrasDe(a).length ? b : a));
    escolhidas = escolhidas.filter((e) => e !== maior);
  }
  return null;
};

/** Casas da linha reta entre duas casas (mesma linha ou mesma coluna); vazio se não estiverem alinhadas */
export const linhaEntre = (a: { r: number; c: number }, b: { r: number; c: number }): { r: number; c: number }[] => {
  if (a.r !== b.r && a.c !== b.c) return [];
  const n = Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c)) + 1;
  const dr = Math.sign(b.r - a.r);
  const dc = Math.sign(b.c - a.c);
  return Array.from({ length: n }, (_, i) => ({ r: a.r + dr * i, c: a.c + dc * i }));
};

export const casasDaPalavra = (w: { letras: string; r: number; c: number; dir: 'h' | 'v' }) =>
  [...w.letras].map((_, i) => ({ r: w.dir === 'v' ? w.r + i : w.r, c: w.dir === 'h' ? w.c + i : w.c }));

// ---- Palavras cruzadas ----

export type PalavraCruzada = { num: number; dir: 'h' | 'v'; r: number; c: number; letras: string; p: PalavraJogo };
export type Cruzada = { linhas: number; colunas: number; palavras: PalavraCruzada[] };

export const CRUZADAS_TENTATIVAS = 300;
export const CRUZADAS_RECOMECOS = 5;
export const CRUZADAS_MAX = 12;

type Cel = { letra: string; h?: number; v?: number };
type Posicionada = { letras: string; p: PalavraJogo; r: number; c: number; dir: 'h' | 'v' };

const chave = (r: number, c: number) => `${r},${c}`;

const tentarCruzada = (candidatas: PalavraJogo[], alvo: number): Posicionada[] | null => {
  const grade = new Map<string, Cel>();
  const colocadas: Posicionada[] = [];
  let minR = 0, maxR = 0, minC = 0, maxC = 0;

  const valida = (letras: string, r: number, c: number, dir: 'h' | 'v', exigeCruzamento: boolean) => {
    const dr = dir === 'v' ? 1 : 0;
    const dc = dir === 'h' ? 1 : 0;
    const n = letras.length;
    if (grade.has(chave(r - dr, c - dc)) || grade.has(chave(r + dr * n, c + dc * n))) return false;
    const nR = Math.max(maxR, r + dr * (n - 1)) - Math.min(minR, r) + 1;
    const nC = Math.max(maxC, c + dc * (n - 1)) - Math.min(minC, c) + 1;
    if (nR > CRUZADAS_MAX || nC > CRUZADAS_MAX) return false;
    let cruza = 0;
    for (let i = 0; i < n; i++) {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const cel = grade.get(chave(rr, cc));
      if (cel) {
        if (cel.letra !== letras[i] || cel[dir] !== undefined) return false;
        cruza++;
      } else if (grade.has(chave(rr + dc, cc + dr)) || grade.has(chave(rr - dc, cc - dr))) return false; // encostaria em outra palavra
    }
    return exigeCruzamento ? cruza >= 1 : true;
  };

  const colocar = (w: Posicionada) => {
    const idx = colocadas.length;
    colocadas.push(w);
    [...w.letras].forEach((l, i) => {
      const rr = w.dir === 'v' ? w.r + i : w.r;
      const cc = w.dir === 'h' ? w.c + i : w.c;
      const cel = grade.get(chave(rr, cc)) ?? { letra: l };
      cel[w.dir] = idx;
      grade.set(chave(rr, cc), cel);
      minR = Math.min(minR, rr); maxR = Math.max(maxR, rr); minC = Math.min(minC, cc); maxC = Math.max(maxC, cc);
    });
  };

  // a mais longa das sorteadas abre a grade, na horizontal
  const primeiras = candidatas.slice(0, alvo);
  const maior = primeiras.reduce((a, b) => (letrasDe(b).length > letrasDe(a).length ? b : a));
  colocar({ letras: letrasDe(maior), p: maior, r: 0, c: 0, dir: 'h' });
  for (const p of candidatas) {
    if (colocadas.length >= alvo) break;
    if (p === maior) continue;
    const letras = letrasDe(p);
    const opcoes: Posicionada[] = [];
    for (const [k, cel] of grade) {
      const [r0, c0] = k.split(',').map(Number);
      const dir: 'h' | 'v' = cel.h !== undefined ? 'v' : 'h'; // direção contrária à da palavra que já passa ali
      if (cel.h !== undefined && cel.v !== undefined) continue;
      for (let i = 0; i < letras.length; i++) {
        if (letras[i] !== cel.letra) continue;
        const r = dir === 'v' ? r0 - i : r0;
        const c = dir === 'h' ? c0 - i : c0;
        if (valida(letras, r, c, dir, true)) opcoes.push({ letras, p, r, c, dir });
      }
    }
    // sem cruzamento possível: "troca por outra palavra" (segue para a próxima candidata)
    if (opcoes.length) colocar(opcoes[sorteio(0, opcoes.length - 1)]);
  }
  return colocadas.length >= Math.min(4, alvo) && colocadas.length >= 4 ? colocadas : null;
};

/** De 4 a 6 palavras (3 a 12 letras) ligadas numa grade só, até 12×12; null se não conseguir (a tela mostra "Tente de novo") */
export const gerarCruzada = (pool: PalavraJogo[]): Cruzada | null => {
  const usaveis = pool.filter((p) => letrasDe(p).length >= 3 && letrasDe(p).length <= CRUZADAS_MAX);
  if (usaveis.length < 4) return null;
  const alvo = Math.min(sorteio(4, 6), usaveis.length);
  for (let recomeco = 0; recomeco < CRUZADAS_RECOMECOS; recomeco++) {
    for (let t = 0; t < CRUZADAS_TENTATIVAS; t++) {
      const colocadas = tentarCruzada(embaralhar(usaveis), alvo);
      if (!colocadas) continue;
      const minR = Math.min(...colocadas.map((w) => w.r));
      const minC = Math.min(...colocadas.map((w) => w.c));
      const norm = colocadas.map((w) => ({ ...w, r: w.r - minR, c: w.c - minC }));
      const fim = (w: Posicionada) => ({ r: w.dir === 'v' ? w.r + w.letras.length : w.r + 1, c: w.dir === 'h' ? w.c + w.letras.length : w.c + 1 });
      const linhas = Math.max(...norm.map((w) => fim(w).r));
      const colunas = Math.max(...norm.map((w) => fim(w).c));
      // numeração na ordem de leitura; casa que abre uma horizontal e uma vertical tem um número só
      const inicios = [...new Set(norm.map((w) => chave(w.r, w.c)))]
        .map((k) => k.split(',').map(Number))
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const numero = new Map(inicios.map(([r, c], i) => [chave(r, c), i + 1]));
      const palavras = norm
        .map((w) => ({ ...w, num: numero.get(chave(w.r, w.c))! }))
        .sort((a, b) => a.num - b.num || (a.dir === 'h' ? -1 : 1));
      return { linhas, colunas, palavras };
    }
  }
  return null;
};

export const casasDaCruzada = (w: PalavraCruzada) => casasDaPalavra(w);
