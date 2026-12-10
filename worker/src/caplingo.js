// CapLingo: contas, sincronização entre aparelhos e placar de pontos (XP) entre as crianças.
// A criança cria uma conta só com apelido, senha e avatar (sem nome real e sem e-mail). A senha nunca é guardada:
// só um hash PBKDF2 com sal. Cada aparelho que entra recebe a sua própria sessão (token), então sair de um aparelho
// não derruba os outros. O progresso (estrelas, XP, erros...) fica guardado na conta como um bloco JSON com número de
// versão: o app envia a versão que conhece, e se outro aparelho já gravou algo, o Worker devolve o que tem e o app
// junta os dois antes de tentar de novo. O ranking sai do XP do dia que vem nesse bloco.
// Os dados ficam no mesmo banco D1 da rifa (tabelas caplingo_*, criadas e atualizadas sozinhas na primeira chamada).
//
// Rotas (todas com prefixo /caplingo):
//   POST /caplingo/cadastrar  { apelido, senha, avatar, progresso, site } -> { id, token, apelido, avatar, versao, progresso }   (409 se o apelido já existe)
//   POST /caplingo/login      { apelido, senha }                         -> { id, token, apelido, avatar, versao, progresso }   (401 se errar)
//   POST /caplingo/sincronizar { id, token, versao, avatar, progresso }  -> { ok, versao }  ou  { conflito: true, versao, progresso }
//   POST /caplingo/senha      { id, token, senha }                       -> { ok }   (só para contas antigas, criadas sem senha)
//   POST /caplingo/sair       { id, token }                              -> { ok }   (encerra a sessão deste aparelho)
//   POST /caplingo/avatar     { id, token, avatar }                      -> { ok }
//   POST /caplingo/pontos     { id, token, avatar, dia, xp, licoes }     -> { ok }   (versão antiga do app; ainda aceita)
//   GET  /caplingo/placar                                                -> { hoje, total, dia }  (cada linha: apelido, avatar, xp, licoes, dias)
//   POST /caplingo/admin/senha { apelido, senha }  (Authorization: Bearer <RIFA_ADMIN_TOKEN>) -> { ok }   (criança esqueceu a senha)
//   GET  /caplingo/admin/jogadores  (idem)  -> { jogadores: [{ apelido, avatar, temSenha, xp, licoes, ultimoDia, ... }] }
//   GET  /caplingo/admin/erros      (idem)  -> { jogadores, perguntas: [{ chave, jogadores, erraram, erros }] }

const MAX_ENTRADAS_POR_HORA = 40; // a escola costuma sair do mesmo IP
const MAX_LOGINS_POR_HORA = 120;
const MAX_ERROS_DE_SENHA_POR_HORA = 20; // por apelido, de qualquer IP
const ITERACOES_SENHA = 100000; // o máximo que o Cloudflare Workers aceita no PBKDF2
const SENHA_MIN = 4;
const SENHA_MAX = 64;
const MAX_PROGRESSO_BYTES = 300000;
const MAX_ENVIOS_POR_HORA = 600;
const MAX_XP_DIA = 3000;
const MAX_LICOES_DIA = 150;
const TOP = 50;
const TOTAL_AVATARES = 84; // imagens em public/images/caplingo/avatares/01.png ... (ver src/lib/caplingo.ts)
// Fora da escolha (não são capivaras fantasiadas, ou é o diabo). Mesma lista de AVATARES_REMOVIDOS em src/lib/caplingo.ts.
const AVATARES_REMOVIDOS = [29, 30, 34, 35, 38, 39, 40, 41, 42, 44, 47, 48, 49, 50, 51, 55];
const AVATARES = Array.from({ length: TOTAL_AVATARES }, (_, i) => i + 1).filter((n) => !AVATARES_REMOVIDOS.includes(n));
const APELIDO = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,15}$/u;
const DIA = /^\d{4}-\d{2}-\d{2}$/;

// O Worker cria e atualiza as próprias tabelas na primeira chamada (uma vez por instância). Assim não depende de ter
// rodado o schema.sql, e um banco criado antes dos avatares ganha a coluna que faltava.
let esquema;
const COLUNAS_NOVAS = [
  ['avatar', 'INTEGER NOT NULL DEFAULT 1'],
  ['senha_hash', 'TEXT'],
  ['senha_sal', 'TEXT'],
  ['progresso', 'TEXT'],
  ['versao', 'INTEGER NOT NULL DEFAULT 0'],
  ['atualizado_em', 'TEXT'],
];
const garantirEsquema = (env) => {
  esquema ??= (async () => {
    await env.RIFA.batch([
      env.RIFA.prepare(
        "CREATE TABLE IF NOT EXISTS caplingo_jogadores (id TEXT PRIMARY KEY, apelido TEXT NOT NULL UNIQUE COLLATE NOCASE, avatar INTEGER NOT NULL DEFAULT 1, token_hash TEXT NOT NULL DEFAULT '', senha_hash TEXT, senha_sal TEXT, progresso TEXT, versao INTEGER NOT NULL DEFAULT 0, criado_em TEXT NOT NULL, atualizado_em TEXT)",
      ),
      env.RIFA.prepare(
        'CREATE TABLE IF NOT EXISTS caplingo_pontos (jogador_id TEXT NOT NULL, dia TEXT NOT NULL, xp INTEGER NOT NULL DEFAULT 0, licoes INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (jogador_id, dia))',
      ),
      env.RIFA.prepare('CREATE TABLE IF NOT EXISTS caplingo_sessoes (token_hash TEXT PRIMARY KEY, jogador_id TEXT NOT NULL, criado_em TEXT NOT NULL)'),
      env.RIFA.prepare('CREATE INDEX IF NOT EXISTS caplingo_sessoes_jogador ON caplingo_sessoes (jogador_id)'),
    ]);
    // banco criado em versões anteriores: acrescenta as colunas que faltam
    const existentes = (await env.RIFA.prepare('PRAGMA table_info(caplingo_jogadores)').all()).results.map((c) => c.name);
    for (const [nome, tipo] of COLUNAS_NOVAS) {
      if (existentes.includes(nome)) continue;
      try {
        await env.RIFA.prepare(`ALTER TABLE caplingo_jogadores ADD COLUMN ${nome} ${tipo}`).run();
      } catch (e) {
        if (!/duplicate column/i.test(String(e?.message ?? e))) throw e; // outra instância já criou
      }
    }
  })().catch((e) => {
    esquema = undefined; // tenta de novo na próxima chamada
    throw e;
  });
  return esquema;
};

const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const aleatorio = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const resumo = async (texto) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))));

const bytesDeHex = (h) => Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
const iguais = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
};
const derivarSenha = async (senha, salHex) => {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytesDeHex(salHex), iterations: ITERACOES_SENHA }, chave, 256);
  return hex(new Uint8Array(bits));
};
const senhaValida = (v) => typeof v === 'string' && v.length >= SENHA_MIN && v.length <= SENHA_MAX;

const novaSessao = async (env, jogadorId) => {
  const token = aleatorio(24);
  await env.RIFA.prepare('INSERT INTO caplingo_sessoes (token_hash, jogador_id, criado_em) VALUES (?, ?, ?)').bind(await resumo(token), jogadorId, new Date().toISOString()).run();
  return token;
};

// Confere o token do aparelho: sessão nova, ou o token antigo que contas criadas antes das senhas guardam na própria linha
const autenticar = async (env, id, token) => {
  if (!/^[0-9a-f]{12}$/.test(String(id ?? '')) || !/^[0-9a-f]{48}$/.test(String(token ?? ''))) return null;
  const jogador = await env.RIFA.prepare('SELECT * FROM caplingo_jogadores WHERE id = ?').bind(id).first();
  if (!jogador) return null;
  const h = await resumo(token);
  if (jogador.token_hash && iguais(jogador.token_hash, h)) return jogador;
  const sessao = await env.RIFA.prepare('SELECT 1 AS ok FROM caplingo_sessoes WHERE token_hash = ? AND jogador_id = ?').bind(h, id).first();
  return sessao ? jogador : null;
};

const apelidoLimpo = (v) => String(v ?? '').trim().replace(/\s+/g, ' ');

// Só o necessário do progresso vai para o banco: nunca o token do aparelho
const progressoParaGuardar = (p) => {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const { jogador: _ignorado, ...resto } = p;
  const texto = JSON.stringify(resto);
  return texto.length <= MAX_PROGRESSO_BYTES ? texto : false;
};

// O XP do dia vem dentro do progresso; o ranking usa o maior valor já visto de cada dia
const registrarPontosDoDia = async (env, id, hoje) => {
  const xp = Number(hoje?.xp);
  const licoes = Number(hoje?.licoes);
  const dia = String(hoje?.dia ?? '');
  if (!DIA.test(dia) || ![hojeBrasilia(-1), hojeBrasilia(), hojeBrasilia(1)].includes(dia)) return;
  if (!Number.isInteger(xp) || xp <= 0 || xp > MAX_XP_DIA || !Number.isInteger(licoes) || licoes < 0 || licoes > MAX_LICOES_DIA) return;
  await env.RIFA
    .prepare(
      `INSERT INTO caplingo_pontos (jogador_id, dia, xp, licoes) VALUES (?, ?, ?, ?)
       ON CONFLICT(jogador_id, dia) DO UPDATE SET xp = MAX(xp, excluded.xp), licoes = MAX(licoes, excluded.licoes)`,
    )
    .bind(id, dia, xp, licoes)
    .run();
};

// Data de hoje em Brasília (UTC-3), no formato AAAA-MM-DD
const hojeBrasilia = (deslocarDias = 0) => new Date(Date.now() - 3 * 3600 * 1000 + deslocarDias * 86400 * 1000).toISOString().slice(0, 10);

const avatarValido = (v) => Number.isInteger(Number(v)) && AVATARES.includes(Number(v));

const lerCorpo = async (request) => {
  try {
    return await request.json();
  } catch {
    return null;
  }
};

const respostaConta = (jogador, token, progresso) => ({
  id: jogador.id,
  token,
  apelido: jogador.apelido,
  avatar: jogador.avatar,
  versao: jogador.versao,
  progresso,
});

async function cadastrar(request, env, { cors, json, dentroDoLimite }) {
  const headers = cors(request, env);
  const corpo = await lerCorpo(request);
  if (!corpo || corpo.site) return json({ erro: 'Pedido inválido.' }, 400, headers);

  const apelido = apelidoLimpo(corpo.apelido);
  if (!APELIDO.test(apelido)) return json({ erro: 'Use de 2 a 16 letras ou números, sem símbolos.' }, 400, headers);
  if (!senhaValida(corpo.senha)) return json({ erro: `A senha precisa ter de ${SENHA_MIN} a ${SENHA_MAX} caracteres.` }, 400, headers);
  const progresso = corpo.progresso === undefined || corpo.progresso === null ? null : progressoParaGuardar(corpo.progresso);
  if (progresso === false) return json({ erro: 'Progresso grande demais.' }, 413, headers);
  if (!(await dentroDoLimite(request, env, 'limite-caplingo-entrar', MAX_ENTRADAS_POR_HORA))) return json({ erro: 'Muitas tentativas. Tente de novo mais tarde.' }, 429, headers);

  const avatar = avatarValido(corpo.avatar) ? Number(corpo.avatar) : AVATARES[Math.floor(Math.random() * AVATARES.length)];
  const id = aleatorio(6);
  const sal = aleatorio(16);
  const agora = new Date().toISOString();
  const res = await env.RIFA
    .prepare(
      "INSERT OR IGNORE INTO caplingo_jogadores (id, apelido, avatar, token_hash, senha_hash, senha_sal, progresso, versao, criado_em, atualizado_em) VALUES (?, ?, ?, '', ?, ?, ?, 1, ?, ?)",
    )
    .bind(id, apelido, avatar, await derivarSenha(corpo.senha, sal), sal, progresso, agora, agora)
    .run();
  if (!res.meta.changes) return json({ erro: 'Esse apelido já está em uso. Escolha outro.' }, 409, headers);

  const token = await novaSessao(env, id);
  if (progresso) await registrarPontosDoDia(env, id, JSON.parse(progresso).hoje);
  return json(respostaConta({ id, apelido, avatar, versao: 1 }, token, progresso ? JSON.parse(progresso) : null), 200, headers);
}

async function login(request, env, { cors, json, dentroDoLimite }) {
  const headers = cors(request, env);
  const corpo = await lerCorpo(request);
  if (!corpo) return json({ erro: 'Pedido inválido.' }, 400, headers);

  const apelido = apelidoLimpo(corpo.apelido);
  const senha = corpo.senha;
  if (!APELIDO.test(apelido) || typeof senha !== 'string' || senha.length > SENHA_MAX) return json({ erro: 'Apelido ou senha incorretos.' }, 401, headers);
  if (!(await dentroDoLimite(request, env, 'limite-caplingo-login', MAX_LOGINS_POR_HORA))) return json({ erro: 'Muitas tentativas. Tente de novo mais tarde.' }, 429, headers);

  // erros de senha por apelido, de qualquer lugar: trava por um tempo quem tenta adivinhar
  const chaveErros = `caplingo-erros:${apelido.toLowerCase()}`;
  const erros = Number(await env.CADASTROS.get(chaveErros)) || 0;
  if (erros >= MAX_ERROS_DE_SENHA_POR_HORA) return json({ erro: 'Muitas tentativas com essa conta. Tente de novo mais tarde.' }, 429, headers);

  const jogador = await env.RIFA.prepare('SELECT * FROM caplingo_jogadores WHERE apelido = ?').bind(apelido).first();
  if (jogador && !jogador.senha_hash)
    return json({ erro: 'Essa conta ainda não tem senha. Abra o CapLingo no aparelho em que você criou o apelido, vá em Perfil e crie uma senha.' }, 409, headers);

  // com apelido que não existe, faz a mesma conta mesmo assim, para a resposta não demorar menos
  const sal = jogador?.senha_sal ?? aleatorio(16);
  const calculado = await derivarSenha(senha, sal);
  if (!jogador || !iguais(calculado, jogador.senha_hash)) {
    await env.CADASTROS.put(chaveErros, String(erros + 1), { expirationTtl: 3600 });
    return json({ erro: 'Apelido ou senha incorretos.' }, 401, headers);
  }

  await env.CADASTROS.delete(chaveErros);
  const token = await novaSessao(env, jogador.id);
  return json(respostaConta(jogador, token, jogador.progresso ? JSON.parse(jogador.progresso) : null), 200, headers);
}

async function sincronizar(request, env, { cors, json, dentroDoLimite }) {
  const headers = { ...cors(request, env), 'Cache-Control': 'no-store' };
  const corpo = await lerCorpo(request);
  if (!corpo) return json({ erro: 'Pedido inválido.' }, 400, headers);
  if (!(await dentroDoLimite(request, env, 'limite-caplingo-pontos', MAX_ENVIOS_POR_HORA))) return json({ erro: 'Muitas tentativas. Tente de novo mais tarde.' }, 429, headers);

  const jogador = await autenticar(env, corpo.id, corpo.token);
  if (!jogador) return json({ erro: 'Sessão inválida. Entre de novo.' }, 401, headers);
  const progresso = progressoParaGuardar(corpo.progresso);
  if (progresso === null) return json({ erro: 'Pedido inválido.' }, 400, headers);
  if (progresso === false) return json({ erro: 'Progresso grande demais.' }, 413, headers);

  // outro aparelho gravou antes: devolve o que existe para o app juntar e tentar de novo
  if (Number(corpo.versao) !== jogador.versao) return json({ conflito: true, versao: jogador.versao, progresso: jogador.progresso ? JSON.parse(jogador.progresso) : null }, 200, headers);

  const avatar = avatarValido(corpo.avatar) ? Number(corpo.avatar) : jogador.avatar;
  const res = await env.RIFA
    .prepare('UPDATE caplingo_jogadores SET progresso = ?, avatar = ?, versao = versao + 1, atualizado_em = ? WHERE id = ? AND versao = ?')
    .bind(progresso, avatar, new Date().toISOString(), jogador.id, jogador.versao)
    .run();
  if (!res.meta.changes) {
    const atual = await env.RIFA.prepare('SELECT versao, progresso FROM caplingo_jogadores WHERE id = ?').bind(jogador.id).first();
    return json({ conflito: true, versao: atual.versao, progresso: atual.progresso ? JSON.parse(atual.progresso) : null }, 200, headers);
  }
  await registrarPontosDoDia(env, jogador.id, JSON.parse(progresso).hoje);
  return json({ ok: true, versao: jogador.versao + 1 }, 200, headers);
}

async function definirSenha(request, env, { cors, json, dentroDoLimite }) {
  const headers = cors(request, env);
  const corpo = await lerCorpo(request);
  if (!corpo) return json({ erro: 'Pedido inválido.' }, 400, headers);
  if (!senhaValida(corpo.senha)) return json({ erro: `A senha precisa ter de ${SENHA_MIN} a ${SENHA_MAX} caracteres.` }, 400, headers);
  if (!(await dentroDoLimite(request, env, 'limite-caplingo-pontos', MAX_ENVIOS_POR_HORA))) return json({ erro: 'Muitas tentativas. Tente de novo mais tarde.' }, 429, headers);
  const jogador = await autenticar(env, corpo.id, corpo.token);
  if (!jogador) return json({ erro: 'Sessão inválida. Entre de novo.' }, 401, headers);
  if (jogador.senha_hash) return json({ erro: 'Essa conta já tem senha.' }, 409, headers);
  const sal = aleatorio(16);
  await env.RIFA.prepare('UPDATE caplingo_jogadores SET senha_hash = ?, senha_sal = ? WHERE id = ?').bind(await derivarSenha(corpo.senha, sal), sal, jogador.id).run();
  return json({ ok: true }, 200, headers);
}

async function sair(request, env, { cors, json }) {
  const headers = cors(request, env);
  const corpo = await lerCorpo(request);
  if (corpo && /^[0-9a-f]{48}$/.test(String(corpo.token ?? '')) && /^[0-9a-f]{12}$/.test(String(corpo.id ?? '')))
    await env.RIFA.prepare('DELETE FROM caplingo_sessoes WHERE token_hash = ? AND jogador_id = ?').bind(await resumo(corpo.token), corpo.id).run();
  return json({ ok: true }, 200, headers);
}

// ---- Administração (Authorization: Bearer <RIFA_ADMIN_TOKEN>, o mesmo segredo da rifa) ----

// Devolve null se a senha de administração confere; senão, a resposta de erro pronta
async function negarSeNaoAdmin(request, env, { cors, json, dentroDoLimite }) {
  const headers = { ...cors(request, env), 'Cache-Control': 'no-store' };
  if (!env.RIFA_ADMIN_TOKEN) return json({ erro: 'Administração não configurada.' }, 503, headers);
  const enviado = (request.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  if (enviado && iguais(enviado, env.RIFA_ADMIN_TOKEN)) return null;
  // senha errada conta no limite por IP
  if (!(await dentroDoLimite(request, env, 'limite-rifa-admin', 10))) return json({ erro: 'Muitas tentativas. Tente de novo mais tarde.' }, 429, headers);
  return json({ erro: 'Senha incorreta.' }, 401, headers);
}

const lerProgressoSalvo = (texto) => {
  try {
    const p = JSON.parse(texto ?? '');
    return p && typeof p === 'object' ? p : {};
  } catch {
    return {};
  }
};

// Criança esqueceu a senha: a equipe define outra e as sessões antigas deixam de valer
async function adminSenha(request, env, ajudantes) {
  const negado = await negarSeNaoAdmin(request, env, ajudantes);
  if (negado) return negado;
  const { cors, json } = ajudantes;
  const headers = cors(request, env);
  const corpo = await lerCorpo(request);
  if (!corpo || !senhaValida(corpo.senha)) return json({ erro: 'Pedido inválido. A senha precisa ter de 4 a 64 caracteres.' }, 400, headers);
  const jogador = await env.RIFA.prepare('SELECT id FROM caplingo_jogadores WHERE apelido = ?').bind(apelidoLimpo(corpo.apelido)).first();
  if (!jogador) return json({ erro: 'Apelido não encontrado.' }, 404, headers);
  const sal = aleatorio(16);
  await env.RIFA.batch([
    env.RIFA.prepare('UPDATE caplingo_jogadores SET senha_hash = ?, senha_sal = ?, token_hash = ? WHERE id = ?').bind(await derivarSenha(corpo.senha, sal), sal, '', jogador.id),
    env.RIFA.prepare('DELETE FROM caplingo_sessoes WHERE jogador_id = ?').bind(jogador.id),
  ]);
  return json({ ok: true }, 200, headers);
}

// Lista de jogadores com o resumo de cada um (nunca devolve senha, hash nem token)
async function adminJogadores(request, env, ajudantes) {
  const negado = await negarSeNaoAdmin(request, env, ajudantes);
  if (negado) return negado;
  const { cors, json } = ajudantes;
  const headers = { ...cors(request, env), 'Cache-Control': 'no-store' };
  const [jogadores, pontos, sessoes] = await Promise.all([
    env.RIFA.prepare('SELECT id, apelido, avatar, criado_em, atualizado_em, progresso, (senha_hash IS NOT NULL AND senha_hash <> \'\') AS tem_senha FROM caplingo_jogadores').all(),
    env.RIFA.prepare('SELECT jogador_id, SUM(xp) AS xp, SUM(licoes) AS licoes, COUNT(*) AS dias, MAX(dia) AS ultimo_dia FROM caplingo_pontos GROUP BY jogador_id').all(),
    env.RIFA.prepare('SELECT jogador_id, COUNT(*) AS aparelhos FROM caplingo_sessoes GROUP BY jogador_id').all(),
  ]);
  const porPontos = new Map(pontos.results.map((r) => [r.jogador_id, r]));
  const porSessao = new Map(sessoes.results.map((r) => [r.jogador_id, r.aparelhos]));
  const lista = jogadores.results.map((j) => {
    const p = lerProgressoSalvo(j.progresso);
    const registros = Object.values(p.perguntas ?? {});
    const pt = porPontos.get(j.id);
    return {
      apelido: j.apelido,
      avatar: j.avatar,
      temSenha: !!j.tem_senha,
      criadoEm: j.criado_em,
      atualizadoEm: j.atualizado_em,
      xp: Number(pt?.xp ?? 0),
      licoes: Number(pt?.licoes ?? 0),
      diasJogados: Number(pt?.dias ?? 0),
      ultimoDia: pt?.ultimo_dia ?? null,
      aparelhos: Number(porSessao.get(j.id) ?? 0),
      unidadesConcluidas: Object.values(p.unidades ?? {}).filter((u) => u && u.vezes > 0).length,
      perguntasRespondidas: registros.length,
      erros: registros.reduce((soma, r) => soma + (Number(r?.erros) || 0), 0),
      sequencia: Number(p.sequencia?.atual ?? 0),
    };
  });
  lista.sort((a, b) => b.xp - a.xp || a.apelido.localeCompare(b.apelido));
  return json({ jogadores: lista }, 200, headers);
}

// Relatório de erros: soma o registro por pergunta (chave "trilha/unidade/código") de todas as contas.
// Cada conta só guarda quantos erros teve em cada pergunta, então a taxa é "jogadores que já erraram ÷ jogadores que já responderam".
async function adminErros(request, env, ajudantes) {
  const negado = await negarSeNaoAdmin(request, env, ajudantes);
  if (negado) return negado;
  const { cors, json } = ajudantes;
  const headers = { ...cors(request, env), 'Cache-Control': 'no-store' };
  const { results } = await env.RIFA.prepare('SELECT progresso FROM caplingo_jogadores').all();
  const porPergunta = new Map();
  for (const linha of results) {
    for (const [chave, r] of Object.entries(lerProgressoSalvo(linha.progresso).perguntas ?? {})) {
      if (!r || typeof r !== 'object') continue;
      const item = porPergunta.get(chave) ?? { chave, jogadores: 0, erraram: 0, erros: 0 };
      const erros = Number(r.erros) || 0;
      item.jogadores += 1;
      if (erros > 0) item.erraram += 1;
      item.erros += erros;
      porPergunta.set(chave, item);
    }
  }
  return json({ jogadores: results.length, perguntas: [...porPergunta.values()].sort((a, b) => b.erros - a.erros || b.erraram - a.erraram) }, 200, headers);
}

async function trocarAvatar(request, env, { cors, json, dentroDoLimite }) {
  const headers = cors(request, env);
  const corpo = await lerCorpo(request);
  if (!corpo) return json({ erro: 'Pedido inválido.' }, 400, headers);
  const id = String(corpo.id ?? '');
  const token = String(corpo.token ?? '');
  if (!/^[0-9a-f]{12}$/.test(id) || !/^[0-9a-f]{48}$/.test(token) || !avatarValido(corpo.avatar)) return json({ erro: 'Pedido inválido.' }, 400, headers);
  if (!(await dentroDoLimite(request, env, 'limite-caplingo-pontos', MAX_ENVIOS_POR_HORA))) return json({ erro: 'Muitas tentativas. Tente de novo mais tarde.' }, 429, headers);

  const jogador = await autenticar(env, id, token);
  if (!jogador) return json({ erro: 'Jogador não encontrado.' }, 403, headers);
  await env.RIFA.prepare('UPDATE caplingo_jogadores SET avatar = ? WHERE id = ?').bind(Number(corpo.avatar), id).run();
  return json({ ok: true }, 200, headers);
}

async function pontos(request, env, { cors, json, dentroDoLimite }) {
  const headers = cors(request, env);
  const corpo = await lerCorpo(request);
  if (!corpo) return json({ erro: 'Pedido inválido.' }, 400, headers);

  const id = String(corpo.id ?? '');
  const token = String(corpo.token ?? '');
  const dia = String(corpo.dia ?? '');
  const xp = Number(corpo.xp);
  const licoes = Number(corpo.licoes);
  if (!/^[0-9a-f]{12}$/.test(id) || !/^[0-9a-f]{48}$/.test(token)) return json({ erro: 'Pedido inválido.' }, 400, headers);
  if (!DIA.test(dia) || ![hojeBrasilia(-1), hojeBrasilia(), hojeBrasilia(1)].includes(dia)) return json({ erro: 'Dia inválido.' }, 400, headers);
  if (!Number.isInteger(xp) || xp < 0 || xp > MAX_XP_DIA || !Number.isInteger(licoes) || licoes < 0 || licoes > MAX_LICOES_DIA)
    return json({ erro: 'Pontos inválidos.' }, 400, headers);
  if (!(await dentroDoLimite(request, env, 'limite-caplingo-pontos', MAX_ENVIOS_POR_HORA))) return json({ erro: 'Muitas tentativas. Tente de novo mais tarde.' }, 429, headers);

  const jogador = await autenticar(env, id, token);
  if (!jogador) return json({ erro: 'Jogador não encontrado.' }, 403, headers);

  // o avatar também viaja aqui, então uma troca que não chegou antes é corrigida no próximo envio
  if (avatarValido(corpo.avatar)) await env.RIFA.prepare('UPDATE caplingo_jogadores SET avatar = ? WHERE id = ?').bind(Number(corpo.avatar), id).run();

  // MAX: reenviar um total menor (aparelho que perdeu dados) nunca tira pontos
  await env.RIFA
    .prepare(
      `INSERT INTO caplingo_pontos (jogador_id, dia, xp, licoes) VALUES (?, ?, ?, ?)
       ON CONFLICT(jogador_id, dia) DO UPDATE SET xp = MAX(xp, excluded.xp), licoes = MAX(licoes, excluded.licoes)`,
    )
    .bind(id, dia, xp, licoes)
    .run();
  return json({ ok: true }, 200, headers);
}

async function placar(request, env, { cors, json }) {
  const headers = { ...cors(request, env), 'Cache-Control': 'no-store' };
  const dia = hojeBrasilia();
  const consulta = (filtro) =>
    env.RIFA
      .prepare(
        `SELECT j.apelido AS apelido, j.avatar AS avatar, SUM(p.xp) AS xp, SUM(p.licoes) AS licoes, COUNT(*) AS dias
         FROM caplingo_pontos p JOIN caplingo_jogadores j ON j.id = p.jogador_id
         ${filtro} GROUP BY p.jogador_id HAVING SUM(p.xp) > 0 ORDER BY xp DESC, licoes DESC, j.apelido LIMIT ${TOP}`,
      );
  const [hoje, total] = await Promise.all([consulta('WHERE p.dia = ?').bind(dia).all(), consulta('').all()]);
  return json({ dia, hoje: hoje.results, total: total.results }, 200, headers);
}

export async function caplingo(request, env, ajudantes) {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith('/caplingo/')) return null;

  const origem = request.headers.get('Origin');
  if (!origem || !ajudantes.origensPermitidas(env).includes(origem)) return ajudantes.json({ erro: 'Origem não permitida.' }, 403, ajudantes.cors(request, env));

  const rota = `${request.method} ${pathname}`;
  const tratar = {
    'POST /caplingo/cadastrar': cadastrar,
    'POST /caplingo/login': login,
    'POST /caplingo/sincronizar': sincronizar,
    'POST /caplingo/senha': definirSenha,
    'POST /caplingo/sair': sair,
    'POST /caplingo/avatar': trocarAvatar,
    'POST /caplingo/pontos': pontos,
    'GET /caplingo/placar': placar,
    'POST /caplingo/admin/senha': adminSenha,
    'GET /caplingo/admin/jogadores': adminJogadores,
    'GET /caplingo/admin/erros': adminErros,
  }[rota];
  if (!tratar) return null;
  // Qualquer falha vira uma resposta JSON com os cabeçalhos de CORS (um erro solto do Worker some atrás de "Sem conexão" no navegador)
  try {
    await garantirEsquema(env);
    return await tratar(request, env, ajudantes);
  } catch (e) {
    console.error('caplingo:', rota, e?.message ?? e);
    return ajudantes.json({ erro: 'O CapLingo está com problema agora. Tente de novo em instantes.' }, 500, ajudantes.cors(request, env));
  }
}
