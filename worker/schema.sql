-- Banco da rifa digital. Aplicar uma vez: npx wrangler d1 execute capibots-rifa --remote --file schema.sql

CREATE TABLE IF NOT EXISTS rifa_contador (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  proximo INTEGER NOT NULL
);

-- Cada pedido ocupa uma faixa contínua de números: inicio .. inicio + quantidade - 1
CREATE TABLE IF NOT EXISTS rifa_pedidos (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  whatsapp INTEGER NOT NULL DEFAULT 1,
  email TEXT,
  inicio INTEGER NOT NULL,
  quantidade INTEGER NOT NULL,
  valor_centavos INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'aguardando',
  criado_em TEXT NOT NULL,
  pago_em TEXT,
  vendedor TEXT
);

-- 'vendedor' é a criança que leva o crédito do pedido digital (slug de team.json); a equipe pode trocar no admin.
-- Em banco já existente a coluna não nasce sozinha, rode uma vez:
--   npx wrangler d1 execute capibots-rifa --remote --command "ALTER TABLE rifa_pedidos ADD COLUMN vendedor TEXT"

-- Meta e vendas dos bloquinhos físicos (1 a 500), lançadas à mão no admin
CREATE TABLE IF NOT EXISTS rifa_vendedores (
  slug TEXT PRIMARY KEY,
  meta INTEGER NOT NULL DEFAULT 56,
  fisico INTEGER NOT NULL DEFAULT 0
);

-- Ajustes feitos pelo admin (hoje só 'ultimo': último número digital à venda)
CREATE TABLE IF NOT EXISTS rifa_config (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);

-- CapLingo (contas, sessões, progresso e placar): as tabelas caplingo_* são criadas e atualizadas pelo próprio Worker
-- na primeira chamada (worker/src/caplingo.js). Não é preciso rodar nada aqui para o CapLingo.
