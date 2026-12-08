import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppShell } from '@/components/caplingo/AppShell';
import { Button } from '@/components/ui/button';
import { usePageMeta } from '@/hooks/usePageMeta';
import { INDICE, TRILHAS, coberturaDe, ehHistoria, itensDaUnidade, lerProgresso, sortearFoco, type Cobertura } from '@/lib/caplingo';

const meta = { title: 'Mapa de cobertura | CapLingo', description: 'Onde cada criança já domina as perguntas da banca.', noindex: true };

const LEGENDA = [
  { estado: 'dominada', rotulo: 'Dominada', dica: '2 acertos seguidos', cor: 'bg-green-500' },
  { estado: 'treino', rotulo: 'Em treino', dica: '1 acerto', cor: 'bg-yellow-400' },
  { estado: 'fraca', rotulo: 'Fraca', dica: 'errou da última vez', cor: 'bg-red-500' },
  { estado: 'nova', rotulo: 'Ainda não vista', dica: '', cor: 'bg-muted-foreground/25' },
] as const;

const Barra = ({ c }: { c: Cobertura }) => (
  <div
    className="flex h-3 overflow-hidden rounded-full bg-muted"
    role="img"
    aria-label={`${c.dominada} dominadas, ${c.treino} em treino, ${c.fraca} fracas e ${c.nova} ainda não vistas, de ${c.total}`}
  >
    {LEGENDA.map(({ estado, cor }) => (c[estado] > 0 ? <div key={estado} className={cor} style={{ width: `${(c[estado] / c.total) * 100}%` }} /> : null))}
  </div>
);

const CapLingoMapa = () => {
  usePageMeta(meta);
  const [busca] = useSearchParams();
  const sufixo = busca.has('liberar') ? '?liberar' : '';
  const progresso = useMemo(() => lerProgresso(), []);
  const geral = coberturaDe(progresso, INDICE);
  const pendentes = sortearFoco(progresso).length;
  const pct = geral.total ? Math.round((geral.dominada / geral.total) * 100) : 0;

  return (
    <AppShell>
        <h1 className="text-2xl font-black">Mapa de cobertura</h1>
        <p className="text-muted-foreground">Veja o que você já domina e onde ainda falta treinar antes do torneio.</p>

        <section className="mt-6 rounded-3xl border-2 p-4" aria-label="Resumo geral">
          <div className="mb-2 flex items-end justify-between gap-3">
            <div>
              <div className="text-3xl font-extrabold text-green-600">{pct}%</div>
              <div className="text-sm text-muted-foreground">
                {geral.dominada} de {geral.total} perguntas dominadas
              </div>
            </div>
            {pendentes > 0 && (
              <Button asChild size="lg">
                <Link to={`/caplingo/foco${sufixo}`}>Treinar o que falta</Link>
              </Button>
            )}
          </div>
          <Barra c={geral} />
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {LEGENDA.map((l) => (
              <li key={l.estado} className="flex items-center gap-1.5">
                <span className={`h-3 w-3 rounded-full ${l.cor}`} aria-hidden />
                {l.rotulo}
                {l.dica && ` (${l.dica})`}: {geral[l.estado]}
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-8 space-y-10">
          {TRILHAS.map((trilha) => {
            const c = coberturaDe(progresso, INDICE.filter((i) => i.trilhaId === trilha.id));
            return (
              <section key={trilha.id} aria-labelledby={`m-${trilha.id}`}>
                <h2 id={`m-${trilha.id}`} className="mb-1 flex items-center gap-2 text-xl font-extrabold">
                  <span aria-hidden>{trilha.emoji}</span>
                  {trilha.titulo}
                  <span className="text-sm font-semibold text-muted-foreground">
                    {c.dominada}/{c.total}
                  </span>
                </h2>
                <ul className="space-y-2">
                  {trilha.unidades.map((u) => {
                    if (ehHistoria(u)) {
                      const lida = !!progresso.unidades[`${trilha.id}/${u.id}`]?.vezes;
                      return (
                        <li key={u.id}>
                          <Link to={`/caplingo/${trilha.id}/${u.id}${sufixo}`} className="flex justify-between gap-3 rounded-2xl p-2 text-sm hover:bg-muted">
                            <span className="font-semibold">📖 {u.titulo}</span>
                            <span className={lida ? 'shrink-0 font-semibold text-green-600' : 'shrink-0 text-muted-foreground'}>{lida ? 'Lida' : 'Ainda não lida'}</span>
                          </Link>
                        </li>
                      );
                    }
                    const cu = coberturaDe(progresso, itensDaUnidade(trilha.id, u.id));
                    return (
                      <li key={u.id}>
                        <Link to={`/caplingo/${trilha.id}/${u.id}${sufixo}`} className="block rounded-2xl p-2 hover:bg-muted">
                          <div className="mb-1 flex justify-between gap-3 text-sm">
                            <span className="font-semibold">{u.titulo}</span>
                            <span className="shrink-0 text-muted-foreground">
                              {cu.dominada}/{cu.total}
                              {cu.fraca > 0 && <span className="ml-2 font-semibold text-red-600">{cu.fraca} fraca{cu.fraca > 1 ? 's' : ''}</span>}
                            </span>
                          </div>
                          <Barra c={cu} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
        <p className="mt-10 text-center text-xs text-muted-foreground">O mapa usa só o que você já respondeu neste aparelho.</p>
    </AppShell>
  );
};

export default CapLingoMapa;
