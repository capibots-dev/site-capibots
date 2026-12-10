// Lista as questões que um jogador do CapLingo errou, da mais errada para a menos errada.
// Lê o progresso guardado na conta (banco D1 do Worker) e cruza com as trilhas em src/data/caplingo/trilhas.
//
//   node scripts/erros-do-jogador.mjs Carlos            # banco de produção (precisa do wrangler logado)
//   node scripts/erros-do-jogador.mjs Carlos --local    # banco do `wrangler dev` local
//   node scripts/erros-do-jogador.mjs Carlos --json     # saída em JSON
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const apelido = args.find((a) => !a.startsWith('--'));
const local = args.includes('--local');
const json = args.includes('--json');
const persistir = args.find((a) => a.startsWith('--persist-to='))?.slice(13); // pasta do banco local, se o wrangler dev usou --persist-to
if (!apelido || !/^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,15}$/u.test(apelido)) {
  console.error('Uso: node scripts/erros-do-jogador.mjs <apelido> [--local] [--json]');
  process.exit(1);
}

// Mesma chave do app (src/lib/caplingo.ts): trilha/unidade/<id ou hash de 6 caracteres do conteúdo>
const canonico = (v) => {
  if (Array.isArray(v)) return `[${v.map(canonico).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonico(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
};
const hashPergunta = (q) => {
  const { explicacao: _e, dica: _d, id: _i, ...conteudo } = q;
  const texto = canonico(conteudo);
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0').slice(0, 6);
};

const resposta = (q) => {
  switch (q.tipo) {
    case 'escolha': return q.opcoes[q.correta];
    case 'vf': return q.correta ? 'Verdadeiro' : 'Falso';
    case 'lacunas': return q.respostas.join(' | ');
    case 'ordem': return q.passos.map((p, i) => `${i + 1}. ${p}`).join('  ');
    case 'pares': return q.pares.map((p) => `${p.esquerda} = ${p.direita}`).join('; ');
    case 'digite': return q.respostas.join(' / ');
    case 'melhor': return q.respostas[q.correta];
    case 'erro': return q.correcao;
    case 'caixas': return q.itens.map((i) => `${i.texto} → ${q.caixas[i.caixa]}`).join('; ');
    case 'cartao': return q.verso;
    default: return '';
  }
};
const enunciado = (q) => (q.tipo === 'lacunas' || q.tipo === 'erro' ? q.texto : q.tipo === 'cartao' ? q.frente : q.enunciado);

const indice = new Map();
const pasta = path.join(root, 'src/data/caplingo/trilhas');
for (const arquivo of fs.readdirSync(pasta).filter((f) => f.endsWith('.json'))) {
  const t = JSON.parse(fs.readFileSync(path.join(pasta, arquivo), 'utf-8'));
  for (const u of t.unidades ?? []) {
    if (u.tipo === 'historia') continue;
    for (const q of u.perguntas) indice.set(`${t.id}/${u.id}/${q.id ?? hashPergunta(q)}`, { trilha: t.titulo, unidade: u.titulo, q });
  }
}

const sql = `SELECT progresso FROM caplingo_jogadores WHERE apelido = '${apelido}'`;
let saida;
try {
  saida = execFileSync('npx', ['wrangler', 'd1', 'execute', 'capibots-rifa', ...(local || persistir ? ['--local', ...(persistir ? ['--persist-to', persistir] : [])] : ['--remote']), '--json', '--command', sql], {
    cwd: path.join(root, 'worker'),
    encoding: 'utf-8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
} catch (e) {
  console.error('Não consegui consultar o banco:', (e.stderr || e.message).toString().slice(0, 400));
  process.exit(1);
}
const linha = JSON.parse(saida.slice(saida.indexOf('[')))[0]?.results?.[0];
if (!linha) {
  console.error(`Nenhuma conta com o apelido "${apelido}".`);
  process.exit(1);
}
const registros = JSON.parse(linha.progresso || '{}').perguntas ?? {};

const erradas = Object.entries(registros)
  .filter(([, r]) => r.erros > 0)
  .map(([chave, r]) => ({ chave, erros: r.erros, acertosSeguidos: r.acertosSeguidos, ultimaVez: r.ultimaVez, item: indice.get(chave) }))
  .sort((a, b) => b.erros - a.erros);
const naoEncontradas = erradas.filter((e) => !e.item).length;
const lista = erradas.filter((e) => e.item).map((e) => ({
  erros: e.erros,
  acertosSeguidos: e.acertosSeguidos,
  ultimaVez: e.ultimaVez,
  trilha: e.item.trilha,
  unidade: e.item.unidade,
  tipo: e.item.q.tipo,
  pergunta: enunciado(e.item.q),
  resposta: resposta(e.item.q),
}));

if (json) {
  console.log(JSON.stringify({ apelido, total: lista.length, perguntas: lista }, null, 2));
} else {
  console.log(`\n${apelido}: ${lista.length} questões com erro (${Object.keys(registros).length} respondidas).\n`);
  lista.forEach((e, i) => {
    console.log(`${i + 1}. [${e.erros} ${e.erros === 1 ? 'erro' : 'erros'}] ${e.trilha} > ${e.unidade} (${e.tipo}), última vez ${e.ultimaVez || '—'}`);
    console.log(`   ${e.pergunta}`);
    console.log(`   Resposta certa: ${e.resposta}\n`);
  });
  if (naoEncontradas) console.log(`(${naoEncontradas} registro(s) de perguntas que foram alteradas ou removidas ficaram de fora.)`);
}
