import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound, RefreshCw } from 'lucide-react';
import { Avatar } from '@/components/caplingo/Avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePageMeta } from '@/hooks/usePageMeta';
import { WORKER_API } from '@/lib/api';
import { INDICE, TRILHAS, trilhaDe } from '@/lib/caplingo';

// Painel interno da equipe (não aparece em menu nem em link): lista as contas, define senha nova e mostra
// as perguntas que mais derrubam as crianças. A senha de administração vive só na memória desta aba;
// quem confere de verdade é o Worker (mesmo segredo da rifa).
type Jogador = {
  apelido: string;
  avatar: number;
  temSenha: boolean;
  criadoEm: string;
  atualizadoEm: string | null;
  xp: number;
  licoes: number;
  diasJogados: number;
  ultimoDia: string | null;
  aparelhos: number;
  unidadesConcluidas: number;
  perguntasRespondidas: number;
  erros: number;
  sequencia: number;
};
type ErroPergunta = { chave: string; jogadores: number; erraram: number; erros: number };

const chamar = async <T,>(caminho: string, senha: string, corpo?: unknown): Promise<T> => {
  const resposta = await fetch(`${WORKER_API}/caplingo/admin/${caminho}`, {
    method: corpo ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${senha}`, ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(dados.erro ?? 'Não foi possível falar com o servidor. Tente de novo.');
  return dados as T;
};

const dataCurta = (iso: string | null) => (iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('pt-BR') : '—');

const tituloDaPergunta = (q: (typeof INDICE)[number]['q']) => {
  if (q.tipo === 'lacunas' || q.tipo === 'erro') return q.texto;
  if (q.tipo === 'cartao') return `${q.frente} → ?`;
  return q.enunciado;
};

const ROTULO_TIPO: Record<string, string> = {
  escolha: 'Escolha', vf: 'Verdadeiro ou falso', lacunas: 'Lacunas', ordem: 'Ordem', pares: 'Pares', digite: 'Digite',
  melhor: 'Melhor resposta', erro: 'Ache o erro', caixas: 'Caixas', cartao: 'Cartão',
};

const CapLingoAdmin = () => {
  usePageMeta({ title: 'Administração | CapLingo', description: 'Área interna da equipe Capibots.', noindex: true });

  const [senha, setSenha] = useState('');
  const [logado, setLogado] = useState(false);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [aba, setAba] = useState<'usuarios' | 'erros'>('usuarios');
  const [jogadores, setJogadores] = useState<Jogador[]>([]);
  const [erros, setErros] = useState<ErroPergunta[]>([]);
  const [contas, setContas] = useState(0);
  const [trilha, setTrilha] = useState('todas');
  const [busca, setBusca] = useState('');
  const [alvo, setAlvo] = useState<Jogador | null>(null);
  const [novaSenha, setNovaSenha] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async (s: string) => {
    setOcupado(true);
    try {
      const [a, b] = await Promise.all([chamar<{ jogadores: Jogador[] }>('jogadores', s), chamar<{ jogadores: number; perguntas: ErroPergunta[] }>('erros', s)]);
      setJogadores(a.jogadores);
      setErros(b.perguntas);
      setContas(b.jogadores);
      setLogado(true);
      setErro('');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível entrar.');
      setLogado(false);
    } finally {
      setOcupado(false);
    }
  }, []);

  const trocarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alvo) return;
    setSalvando(true);
    try {
      await chamar('senha', senha, { apelido: alvo.apelido, senha: novaSenha });
      toast.success(`Senha de ${alvo.apelido} trocada. Os aparelhos dele(a) precisam entrar de novo.`);
      setAlvo(null);
      setNovaSenha('');
      await carregar(senha);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível trocar a senha.');
    } finally {
      setSalvando(false);
    }
  };

  const relatorio = useMemo(() => {
    const porChave = new Map(INDICE.map((i) => [i.chave, i]));
    return erros
      .map((e) => ({ ...e, item: porChave.get(e.chave) }))
      .filter((e) => e.item && e.erros > 0 && (trilha === 'todas' || e.item.trilhaId === trilha));
  }, [erros, trilha]);

  const visiveis = jogadores.filter((j) => j.apelido.toLowerCase().includes(busca.trim().toLowerCase()));

  if (!logado) {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-4">
        <img src="/caplingo/logo.png" alt="CapLingo" className="mx-auto h-20 w-auto" />
        <h1 className="text-center text-2xl font-black">Administração do CapLingo</h1>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void carregar(senha);
          }}
        >
          <Input type="password" placeholder="Senha de administração" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" />
          {erro && <p role="alert" className="text-sm font-bold text-red-700">{erro}</p>}
          <Button type="submit" disabled={ocupado || !senha}>{ocupado ? 'Entrando…' : 'Entrar'}</Button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 pt-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img src="/caplingo/logo.png" alt="" className="h-10 w-auto" />
          <h1 className="text-xl font-black">Administração do CapLingo</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void carregar(senha)} disabled={ocupado}>
            <RefreshCw className={`mr-1.5 h-4 w-4 ${ocupado ? 'animate-spin' : ''}`} /> Atualizar
          </Button>
          <Button variant="outline" size="sm" asChild><Link to="/caplingo">Ir ao jogo</Link></Button>
          <Button variant="ghost" size="sm" onClick={() => { setLogado(false); setSenha(''); }}>Sair</Button>
        </div>
      </header>

      <div className="mb-4 flex gap-2" role="tablist">
        {([['usuarios', `Usuários (${jogadores.length})`], ['erros', 'Questões mais erradas']] as const).map(([id, rotulo]) => (
          <button key={id} role="tab" aria-selected={aba === id} onClick={() => setAba(id)}
            className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold ${aba === id ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
            {rotulo}
          </button>
        ))}
      </div>

      {aba === 'usuarios' ? (
        <section aria-label="Usuários">
          <Input className="mb-3 max-w-xs" placeholder="Buscar apelido" value={busca} onChange={(e) => setBusca(e.target.value)} />
          {visiveis.length === 0 ? (
            <p className="rounded-2xl border-2 p-4 text-center text-muted-foreground">Nenhuma conta {busca ? 'com esse apelido' : 'ainda'}.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border-2">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="p-2">Jogador</th><th className="p-2 text-right">XP</th><th className="p-2 text-right">Missões</th>
                    <th className="p-2 text-right">Erros</th><th className="p-2">Último dia</th><th className="p-2">Criada</th><th className="p-2" />
                  </tr>
                </thead>
                <tbody>
                  {visiveis.map((j) => (
                    <tr key={j.apelido} className="border-t">
                      <td className="p-2">
                        <span className="flex items-center gap-2 font-bold">
                          <Avatar n={j.avatar} className="h-8 w-8" />
                          <span className="break-all">{j.apelido}</span>
                          {!j.temSenha && <span className="rounded bg-amber-100 px-1.5 text-xs text-amber-900">sem senha</span>}
                        </span>
                      </td>
                      <td className="p-2 text-right font-bold">{j.xp}</td>
                      <td className="p-2 text-right">{j.unidadesConcluidas}</td>
                      <td className="p-2 text-right">{j.erros}</td>
                      <td className="p-2">{dataCurta(j.ultimoDia)}</td>
                      <td className="p-2">{dataCurta(j.criadoEm)}</td>
                      <td className="p-2 text-right">
                        <Button size="sm" variant="outline" onClick={() => { setAlvo(j); setNovaSenha(''); }}>
                          <KeyRound className="mr-1.5 h-4 w-4" /> Mudar senha
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section aria-label="Questões mais erradas">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <select className="rounded-md border-2 bg-background px-3 py-1.5 text-sm" value={trilha} onChange={(e) => setTrilha(e.target.value)} aria-label="Trilha">
              <option value="todas">Todas as trilhas</option>
              {TRILHAS.map((t) => <option key={t.id} value={t.id}>{t.titulo}</option>)}
            </select>
            <p className="text-sm text-muted-foreground">Com base em {contas} {contas === 1 ? 'conta' : 'contas'}. Só entram jogadores com conta (o jogo sem conta fica no aparelho).</p>
          </div>
          {relatorio.length === 0 ? (
            <p className="rounded-2xl border-2 p-4 text-center text-muted-foreground">Ainda não há erros registrados.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {relatorio.slice(0, 50).map((e, i) => (
                <li key={e.chave} className="rounded-2xl border-2 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-bold"><span className="mr-2 text-muted-foreground">{i + 1}.</span>{tituloDaPergunta(e.item!.q)}</p>
                    <div className="shrink-0 text-right">
                      <p className="text-lg font-black text-red-700">{e.erros} {e.erros === 1 ? 'erro' : 'erros'}</p>
                      <p className="text-xs text-muted-foreground">{e.erraram} de {e.jogadores} {e.jogadores === 1 ? 'jogador' : 'jogadores'} ({Math.round((e.erraram / e.jogadores) * 100)}%)</p>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {trilhaDe(e.item!.trilhaId)?.titulo} · {trilhaDe(e.item!.trilhaId)?.unidades.find((u) => u.id === e.item!.unidadeId)?.titulo} · {ROTULO_TIPO[e.item!.q.tipo]}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      <Dialog open={!!alvo} onOpenChange={(aberto) => !aberto && setAlvo(null)}>
        <DialogContent>
          <form onSubmit={trocarSenha}>
            <DialogHeader>
              <DialogTitle>Mudar a senha de {alvo?.apelido}</DialogTitle>
              <DialogDescription>A senha nova vale já. Os aparelhos que estavam logados saem da conta e o progresso continua guardado nela.</DialogDescription>
            </DialogHeader>
            <Input className="my-4" type="text" autoFocus placeholder="Senha nova (4 a 64 caracteres)" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAlvo(null)}>Cancelar</Button>
              <Button type="submit" disabled={salvando || novaSenha.length < 4 || novaSenha.length > 64}>{salvando ? 'Salvando…' : 'Trocar senha'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
};

export default CapLingoAdmin;
