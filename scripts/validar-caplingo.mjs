// Valida src/data/caplingo/trilhas/*.json (perguntas do CapLingo).
// Erros interrompem o build; mostram arquivo, unidade e número da pergunta.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pasta = path.join(root, 'src/data/caplingo/trilhas');
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TIPOS = ['escolha', 'vf', 'lacunas', 'ordem', 'pares', 'digite', 'melhor', 'erro', 'caixas', 'cartao'];

const erros = [];
const avisos = [];
const texto = (v) => typeof v === 'string' && v.trim().length > 0;
const lista = (v, min) => Array.isArray(v) && v.length >= min && v.every(texto);
const MAX_FRENTE = 60;
const MAX_VERSO = 80;
const MAX_FALA = 160;
const MIN_CARTOES = 4;
const norm = (x) => String(x).trim().toLowerCase();
const repetidos = (arr) => new Set(arr.map((x) => x.trim().toLowerCase())).size !== arr.length;

const arquivos = fs.existsSync(pasta) ? fs.readdirSync(pasta).filter((f) => f.endsWith('.json')) : [];
const trilhasVistas = new Set();

const validarPergunta = (q, onde, { emHistoria = false } = {}) => {
  const e = (msg) => erros.push(`${onde}: ${msg}`);
  const a = (msg) => avisos.push(`${onde}: ${msg}`);
  if (!TIPOS.includes(q.tipo)) return e(`tipo "${q.tipo}" inválido (use ${TIPOS.join(', ')})`);
  if (emHistoria && q.tipo === 'cartao') return e('o tipo "cartao" não pode ficar dentro de uma história (ele depende dos outros cartões da unidade)');
  if (q.explicacao !== undefined && !texto(q.explicacao)) e('"explicacao" vazia');
  if (q.dica !== undefined && !texto(q.dica)) e('"dica" vazia');

  switch (q.tipo) {
    case 'escolha':
      if (!texto(q.enunciado)) e('falta "enunciado"');
      if (!lista(q.opcoes, 2)) e('"opcoes" precisa ter pelo menos 2 textos');
      else {
        if (q.opcoes.length > 6) a('mais de 6 opções fica cansativo');
        if (repetidos(q.opcoes)) e('opções repetidas');
        if (!Number.isInteger(q.correta) || q.correta < 0 || q.correta >= q.opcoes.length)
          e(`"correta" deve ser a posição da opção certa, de 0 a ${q.opcoes.length - 1}`);
      }
      break;
    case 'vf':
      if (!texto(q.enunciado)) e('falta "enunciado"');
      if (typeof q.correta !== 'boolean') e('"correta" deve ser true ou false, sem aspas');
      break;
    case 'lacunas': {
      if (!texto(q.texto)) return e('falta "texto"');
      const n = q.texto.split('___').length - 1;
      if (n < 1) e('o "texto" precisa ter pelo menos um ___ (três underlines)');
      if (!lista(q.respostas, 1)) e('"respostas" precisa ter pelo menos 1 texto');
      else if (q.respostas.length !== n) e(`o texto tem ${n} lacuna(s) mas "respostas" tem ${q.respostas.length}`);
      if (q.distratores !== undefined && !lista(q.distratores, 0)) e('"distratores" deve ser uma lista de textos');
      // a mesma resposta pode se repetir (cada lacuna tem a sua); distrator igual a resposta ou a outro distrator, não
      if (lista(q.respostas, 1) && repetidos([...new Set(q.respostas.map((r) => r.trim().toLowerCase())), ...(q.distratores ?? [])]))
        e('palavra repetida entre respostas e distratores (a criança não teria como saber qual vale)');
      break;
    }
    case 'ordem':
      if (!texto(q.enunciado)) e('falta "enunciado"');
      if (!lista(q.passos, 2)) e('"passos" precisa ter pelo menos 2 textos');
      else {
        if (q.passos.length > 7) a('mais de 7 passos cansa');
        if (repetidos(q.passos)) e('passos repetidos');
      }
      break;
    case 'pares':
      if (!texto(q.enunciado)) e('falta "enunciado"');
      if (!Array.isArray(q.pares) || q.pares.length < 2) return e('"pares" precisa ter pelo menos 2 itens');
      if (!q.pares.every((p) => texto(p?.esquerda) && texto(p?.direita))) return e('cada par precisa de "esquerda" e "direita"');
      if (q.pares.length > 6) a('mais de 6 pares não cabe bem na tela');
      if (repetidos(q.pares.map((p) => p.esquerda)) || repetidos(q.pares.map((p) => p.direita))) e('texto repetido na mesma coluna');
      break;
    case 'digite':
      if (!texto(q.enunciado)) e('falta "enunciado"');
      if (!lista(q.respostas, 1)) e('"respostas" precisa ter pelo menos 1 texto');
      break;
    case 'cartao':
      if (!texto(q.frente)) e('falta "frente"');
      else if (q.frente.trim().length > MAX_FRENTE) e(`"frente" tem ${q.frente.trim().length} caracteres, o máximo é ${MAX_FRENTE}`);
      if (!texto(q.verso)) e('falta "verso"');
      else if (q.verso.trim().length > MAX_VERSO) e(`"verso" tem ${q.verso.trim().length} caracteres, o máximo é ${MAX_VERSO}`);
      if (q.palavra !== undefined) {
        if (typeof q.palavra !== 'string' || !/^\p{L}+(-\p{L}+)*$/u.test(q.palavra.trim())) e('"palavra" deve ter só letras (com ou sem acento) e hífen, sem espaço');
        else if (q.palavra.trim().replace(/-/g, '').length < 3 || q.palavra.trim().replace(/-/g, '').length > 14) e('"palavra" deve ter de 3 a 14 letras');
      }
      if (q.grupo !== undefined && !(typeof q.grupo === 'string' && SLUG.test(q.grupo))) e('"grupo" deve ter só minúsculas, números e hífens');
      if (q.id !== undefined && !(typeof q.id === 'string' && SLUG.test(q.id))) e('"id" deve ter só minúsculas, números e hífens');
      break;
    case 'melhor':
      if (!texto(q.enunciado)) e('falta "enunciado"');
      if (!lista(q.respostas, 2)) e('"respostas" precisa ter pelo menos 2 textos');
      else {
        if (repetidos(q.respostas)) e('respostas repetidas');
        if (!Number.isInteger(q.correta) || q.correta < 0 || q.correta >= q.respostas.length)
          e(`"correta" deve ser a posição da melhor resposta, de 0 a ${q.respostas.length - 1}`);
      }
      break;
    case 'erro':
      if (!texto(q.texto)) return e('falta "texto"');
      if (!/\[[^\]]+\]/.test(q.texto)) e('o "texto" precisa ter o trecho errado entre colchetes, como [5 cm]');
      if (!texto(q.correcao)) e('falta "correcao"');
      break;
    case 'caixas':
      if (!texto(q.enunciado)) e('falta "enunciado"');
      if (!lista(q.caixas, 2)) return e('"caixas" precisa ter pelo menos 2 textos');
      if (q.caixas.length > 4) a('mais de 4 caixas não cabe bem na tela');
      if (!Array.isArray(q.itens) || q.itens.length < 2) return e('"itens" precisa ter pelo menos 2 itens');
      if (!q.itens.every((it) => texto(it?.texto) && Number.isInteger(it.caixa) && it.caixa >= 0 && it.caixa < q.caixas.length))
        e(`cada item precisa de "texto" e "caixa" (posição de 0 a ${q.caixas.length - 1})`);
      break;
  }
};

const validarHistoria = (u, ondeU) => {
  const e = (msg) => erros.push(`${ondeU}: ${msg}`);
  const ids = new Set();
  const personagens = Array.isArray(u.personagens) ? u.personagens : [];
  if (personagens.length < 1 || personagens.length > 5) e(`"personagens" precisa ter de 1 a 5 itens (tem ${personagens.length})`);
  personagens.forEach((pe, i) => {
    if (!SLUG.test(pe?.id ?? '')) e(`personagem ${i + 1}: "id" deve ter só minúsculas, números e hífens`);
    else if (ids.has(pe.id)) e(`personagem ${i + 1}: id "${pe.id}" repetido`);
    else ids.add(pe.id);
    if (!texto(pe?.nome)) e(`personagem ${i + 1}: falta "nome"`);
    if (!texto(pe?.emoji)) e(`personagem ${i + 1}: falta "emoji"`);
  });
  if (!Array.isArray(u.cenas) || u.cenas.length < 6 || u.cenas.length > 24) return e(`"cenas" precisa ter de 6 a 24 itens${Array.isArray(u.cenas) ? ` (tem ${u.cenas.length})` : ''}`);

  let falas = 0;
  let perguntas = 0;
  let falasAntesDaPrimeira = null;
  u.cenas.forEach((c, i) => {
    const onde = `${ondeU} > cena ${i + 1}`;
    const temPergunta = c && typeof c === 'object' && 'pergunta' in c;
    const temFala = c && typeof c === 'object' && ('quem' in c || 'texto' in c);
    if (temPergunta && temFala) return erros.push(`${onde}: a cena é fala ou pergunta, nunca as duas`);
    if (temPergunta) {
      perguntas += 1;
      if (falasAntesDaPrimeira === null) falasAntesDaPrimeira = falas;
      if (!c.pergunta || typeof c.pergunta !== 'object') return erros.push(`${onde}: "pergunta" inválida`);
      return validarPergunta(c.pergunta, `${onde} > pergunta`, { emHistoria: true });
    }
    falas += 1;
    if (!ids.has(c?.quem)) erros.push(`${onde}: personagem "${c?.quem}" não existe em "personagens"`);
    if (!texto(c?.texto)) erros.push(`${onde}: falta "texto"`);
    else if (c.texto.trim().length > MAX_FALA) erros.push(`${onde}: fala com ${c.texto.trim().length} caracteres, o máximo é ${MAX_FALA}`);
  });
  if (perguntas < 3 || perguntas > 8) e(`a história tem ${perguntas} pergunta(s), o certo é de 3 a 8`);
  if (falasAntesDaPrimeira !== null && falasAntesDaPrimeira < 2) e(`a primeira pergunta vem depois de ${falasAntesDaPrimeira} fala(s), precisa de pelo menos 2`);
};

// Cartões: nada repetido na trilha e pelo menos MIN_CARTOES por trilha (ou por grupo, quando ele existe)
const validarCartoes = (arquivo, trilha) => {
  const todos = [];
  for (const u of trilha.unidades) {
    if (u.tipo === 'historia' || !Array.isArray(u.perguntas)) continue;
    u.perguntas.forEach((q, i) => q?.tipo === 'cartao' && todos.push({ q, unidade: u.id, n: i + 1 }));
  }
  if (todos.length === 0) return;
  for (const campo of ['frente', 'verso']) {
    const vistos = new Map();
    for (const { q, unidade, n } of todos) {
      if (!texto(q[campo])) continue;
      const chave = norm(q[campo]);
      if (vistos.has(chave)) erros.push(`${arquivo} > ${unidade} > pergunta ${n}: ${campo} "${q[campo].trim()}" repetido na trilha (já aparece em ${vistos.get(chave)})`);
      else vistos.set(chave, unidade);
    }
  }
  // Palavras de jogo (forca e demais jogos de letras): iguais na mesma trilha, sem acento, confundem o jogo
  const semAcento = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const palavraDe = (q) => {
    const ok = (t) => typeof t === 'string' && /^\p{L}+(-\p{L}+)*$/u.test(t.trim()) && t.trim().replace(/-/g, '').length >= 3 && t.trim().replace(/-/g, '').length <= 14;
    if (q.palavra !== undefined) return ok(q.palavra) ? q.palavra.trim() : null;
    return ok(q.frente) ? q.frente.trim() : null;
  };
  const palavrasVistas = new Map();
  for (const { q, unidade, n } of todos) {
    const w = palavraDe(q);
    if (!w) continue;
    const chave = semAcento(w);
    if (palavrasVistas.has(chave)) erros.push(`${arquivo} > ${unidade} > pergunta ${n}: palavra de jogo "${w}" repetida na trilha (já aparece em ${palavrasVistas.get(chave)})`);
    else palavrasVistas.set(chave, unidade);
  }
  if (palavrasVistas.size < 4) avisos.push(`${arquivo}: só ${palavrasVistas.size} palavra(s) de jogo; os jogos que precisam de 4 palavras ficarão cinza`);

  const grupos = new Map();
  for (const c of todos) {
    const g = c.q.grupo ?? null;
    if (!grupos.has(g)) grupos.set(g, []);
    grupos.get(g).push(c);
  }
  for (const [g, lista] of grupos) {
    if (lista.length >= MIN_CARTOES) continue;
    const onde = `${arquivo} > ${lista[0].unidade}`;
    erros.push(g === null ? `${onde}: só ${lista.length} cartão(ões) na trilha, o mínimo é ${MIN_CARTOES}` : `${onde}: só ${lista.length} cartão(ões) no grupo "${g}", o mínimo é ${MIN_CARTOES}`);
  }
};

for (const arquivo of arquivos) {
  let trilha;
  try {
    trilha = JSON.parse(fs.readFileSync(path.join(pasta, arquivo), 'utf-8'));
  } catch (err) {
    erros.push(`${arquivo}: JSON inválido (${err.message})`);
    continue;
  }
  if (!SLUG.test(trilha.id ?? '')) erros.push(`${arquivo}: "id" deve ter só minúsculas, números e hífens`);
  if (trilhasVistas.has(trilha.id)) erros.push(`${arquivo}: id de trilha repetido`);
  trilhasVistas.add(trilha.id);
  for (const campo of ['titulo', 'descricao', 'emoji']) if (!texto(trilha[campo])) erros.push(`${arquivo}: falta "${campo}"`);
  if (!Array.isArray(trilha.unidades) || trilha.unidades.length === 0) {
    erros.push(`${arquivo}: "unidades" vazio`);
    continue;
  }
  const unidadesVistas = new Set();
  for (const u of trilha.unidades) {
    const ondeU = `${arquivo} > ${u.id ?? '(sem id)'}`;
    if (!SLUG.test(u.id ?? '')) erros.push(`${ondeU}: "id" deve ter só minúsculas, números e hífens`);
    if (unidadesVistas.has(u.id)) erros.push(`${ondeU}: id de unidade repetido`);
    unidadesVistas.add(u.id);
    if (!texto(u.titulo)) erros.push(`${ondeU}: falta "titulo"`);
    if (u.licao !== undefined && (!Number.isInteger(u.licao) || u.licao < 1)) erros.push(`${ondeU}: "licao" deve ser um número inteiro maior que 0`);
    if (u.tipo === 'historia') {
      validarHistoria(u, ondeU);
      continue;
    }
    if (!Array.isArray(u.perguntas) || u.perguntas.length === 0) {
      erros.push(`${ondeU}: sem perguntas`);
      continue;
    }
    const soCartoes = u.perguntas.every((q) => q?.tipo === 'cartao');
    if (!u.id?.startsWith('exemplo') && !soCartoes && u.perguntas.length < (u.licao ?? 8)) {
      avisos.push(`${ondeU}: só ${u.perguntas.length} pergunta(s); escreva mais que o tamanho da lição (${u.licao ?? 8}) para o sorteio variar`);
    }
    u.perguntas.forEach((q, i) => validarPergunta(q, `${ondeU} > pergunta ${i + 1}`));
  }
  validarCartoes(arquivo, trilha);
}

for (const a of avisos) console.warn(`aviso: ${a}`);
if (erros.length) {
  console.error(`\nCapLingo: ${erros.length} erro(s)\n` + erros.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log(`CapLingo ok: ${arquivos.length} trilha(s).`);
