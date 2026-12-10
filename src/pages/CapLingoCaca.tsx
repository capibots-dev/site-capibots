import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Placar, Tela } from '@/components/caplingo/Comum';
import { Mascote } from '@/components/caplingo/Mascote';
import { usePageMeta } from '@/hooks/usePageMeta';
import { TRILHAS, cartoesDestravados, formatarTempo, lerProgresso, palavrasDeJogo, registrarJogo } from '@/lib/caplingo';
import { casasDaPalavra, gerarCacaPalavras, linhaEntre, type CacaPalavras } from '@/lib/caplingoGrades';
import { cn } from '@/lib/utils';

const meta = { title: 'Caça-palavras | CapLingo', description: 'Ache as palavras escondidas na grade.', noindex: true };

// uma cor para cada palavra achada (fundo da grade e traço na dica)
const CORES = ['#fca5a5', '#fdba74', '#fde047', '#86efac', '#7dd3fc', '#c4b5fd'];

type Casa = { r: number; c: number };
const igual = (a: Casa, b: Casa) => a.r === b.r && a.c === b.c;
const k = (c: Casa) => `${c.r},${c.c}`;

const CapLingoCaca = () => {
  usePageMeta(meta);
  const { trilha: trilhaId } = useParams();
  const [busca] = useSearchParams();
  const sufixo = busca.has('liberar') ? '?liberar' : '';
  const trilha = TRILHAS.find((t) => t.id === trilhaId);
  const palavras = useMemo(() => (trilha ? palavrasDeJogo(cartoesDestravados(trilha, lerProgresso(), busca.has('liberar'))) : []), [trilha, busca]);
  const voltar = `/caplingo/jogos/${trilhaId}${sufixo}`;
  const [rodada, setRodada] = useState(0);

  if (!trilha || palavras.length < 4) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg">Este jogo precisa de 4 palavras; {trilha ? `esta trilha tem ${palavras.length}` : 'a trilha não existe'}.</p>
        <Button asChild>
          <Link to={trilha ? voltar : `/caplingo${sufixo}`}>Voltar</Link>
        </Button>
      </div>
    );
  }
  return <Partida key={rodada} trilhaId={trilha.id} pool={palavras} voltar={voltar} outra={() => setRodada((r) => r + 1)} />;
};

type Estado = 'jogando' | 'ganhou' | 'desistiu';

const Partida = ({ trilhaId, pool, voltar, outra }: { trilhaId: string; pool: ReturnType<typeof palavrasDeJogo>; voltar: string; outra: () => void }) => {
  const [jogo] = useState<CacaPalavras | null>(() => gerarCacaPalavras(pool));
  const [achadas, setAchadas] = useState<number[]>([]); // índices em jogo.palavras, na ordem em que foram achadas
  const [estado, setEstado] = useState<Estado>('jogando');
  const [segundos, setSegundos] = useState(0);
  const [previa, setPrevia] = useState<Casa[]>([]);
  const [errada, setErrada] = useState<Casa[]>([]);
  const [pendente, setPendente] = useState<Casa | null>(null); // primeira letra tocada, esperando a última
  const [resultado, setResultado] = useState<{ xp: number; novoRecorde: boolean; recorde: number } | null>(null);
  const inicio = useRef(Date.now());
  const desceu = useRef<Casa | null>(null);
  const arrastou = useRef(false);

  useEffect(() => {
    if (estado !== 'jogando') return;
    const t = window.setInterval(() => setSegundos(Math.floor((Date.now() - inicio.current) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [estado]);

  useEffect(() => {
    if (estado === 'ganhou' && !resultado) setResultado(registrarJogo(`caca/${trilhaId}`, segundos, true));
  }, [estado, resultado, trilhaId, segundos]);

  if (!jogo) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg">Não consegui montar a grade. Tente de novo.</p>
        <div className="flex gap-3">
          <Button onClick={outra}>Tentar de novo</Button>
          <Button asChild variant="outline">
            <Link to={voltar}>Voltar aos jogos</Link>
          </Button>
        </div>
      </div>
    );
  }

  const n = jogo.tamanho;
  const corDaCasa = new Map<string, string>();
  achadas.forEach((i, ordem) => casasDaPalavra(jogo.palavras[i]).forEach((c) => corDaCasa.set(k(c), CORES[ordem % CORES.length])));
  const faltaram = new Set<string>();
  if (estado === 'desistiu') jogo.palavras.forEach((w, i) => !achadas.includes(i) && casasDaPalavra(w).forEach((c) => faltaram.add(k(c))));
  const previaSet = new Set(previa.map(k));
  const erradaSet = new Set(errada.map(k));

  const casaEm = (x: number, y: number): Casa | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-r]');
    return el ? { r: Number(el.dataset.r), c: Number(el.dataset.c) } : null;
  };

  // confere a seleção de a até b (nos dois sentidos) com as palavras ainda não achadas
  const conferir = (a: Casa, b: Casa) => {
    const linha = linhaEntre(a, b);
    if (linha.length < 2) return;
    const chaves = new Set(linha.map(k));
    const i = jogo.palavras.findIndex((w, idx) => {
      if (achadas.includes(idx)) return false;
      const casas = casasDaPalavra(w);
      return casas.length === chaves.size && casas.every((c) => chaves.has(k(c)));
    });
    if (i >= 0) {
      const novas = [...achadas, i];
      setAchadas(novas);
      if (novas.length === jogo.palavras.length) setEstado('ganhou');
    } else {
      setErrada(linha);
      window.setTimeout(() => setErrada([]), 400);
    }
  };

  const aoApertar = (e: React.PointerEvent<HTMLDivElement>) => {
    if (estado !== 'jogando') return;
    const c = casaEm(e.clientX, e.clientY);
    if (!c) return;
    desceu.current = c;
    arrastou.current = false;
    setPrevia([c]);
  };
  const aoMover = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!desceu.current) return;
    const c = casaEm(e.clientX, e.clientY);
    if (!c) return;
    if (!igual(c, desceu.current)) arrastou.current = true;
    const linha = linhaEntre(desceu.current, c);
    setPrevia(linha.length ? linha : [desceu.current]);
  };
  const aoSoltar = (e: React.PointerEvent<HTMLDivElement>) => {
    const ini = desceu.current;
    desceu.current = null;
    setPrevia([]);
    if (!ini || estado !== 'jogando') return;
    const fim = casaEm(e.clientX, e.clientY) ?? ini;
    if (!igual(ini, fim)) {
      setPendente(null);
      conferir(ini, fim);
    } else if (pendente && !igual(pendente, ini)) {
      setPendente(null);
      conferir(pendente, ini);
    } else setPendente(pendente ? null : ini);
  };

  const desistir = () => {
    setPendente(null);
    setPrevia([]);
    setEstado('desistiu');
  };

  const acabou = estado !== 'jogando';
  const todas = jogo.palavras.map((w, i) => ({ w, i, ordem: achadas.indexOf(i) }));

  return (
    <Tela>
      <header className="flex items-center gap-4 py-3">
        <Link to={voltar} aria-label="Sair do jogo" className="text-muted-foreground hover:text-foreground">
          <X className="h-7 w-7" />
        </Link>
        <span className="flex-1 text-sm font-bold text-muted-foreground">
          {achadas.length} de {jogo.palavras.length} palavras
        </span>
        <span className="text-sm font-bold text-muted-foreground">{formatarTempo(segundos)}</span>
      </header>
      <main className="mx-auto flex max-w-md flex-col items-center gap-4 pb-10">
        {acabou && (
          <section className="flex w-full flex-col items-center gap-3 text-center" aria-label="Resultado">
            <Mascote pose={estado === 'ganhou' ? 'mascoteJoinha' : 'mascotePensando'} className="cap-pop h-24 w-auto" />
            <h1 className="text-2xl font-extrabold text-gradient">{estado === 'ganhou' ? 'Achou todas!' : 'Sem problema, veja onde estavam'}</h1>
            {estado === 'ganhou' && (
              <>
                <div className="grid w-full max-w-xs grid-cols-2 gap-3">
                  <Placar rotulo="Tempo" valor={formatarTempo(segundos)} cor="text-sky-600" />
                  <Placar rotulo="Recorde" valor={resultado ? formatarTempo(resultado.recorde) : '–'} cor="text-orange-600" />
                </div>
                {resultado && (
                  <p className="text-sm font-bold text-muted-foreground">
                    {resultado.novoRecorde ? 'Novo recorde! ' : ''}
                    {resultado.xp > 0 ? `+${resultado.xp} XP` : 'Hoje o XP deste jogo já foi todo ganho.'}
                  </p>
                )}
              </>
            )}
          </section>
        )}

        <div className="w-full overflow-x-auto">
          <div
            role="group"
            aria-label="Grade de letras"
            className="mx-auto grid touch-none select-none gap-px rounded-xl bg-slate-200 p-px"
            style={{ gridTemplateColumns: `repeat(${n}, minmax(30px, 1fr))`, maxWidth: `${n * 44}px` }}
            onPointerDown={aoApertar}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={() => {
              desceu.current = null;
              setPrevia([]);
            }}
          >
            {jogo.grade.flatMap((linha, r) =>
              linha.map((letra, c) => {
                const chave = k({ r, c });
                const cor = corDaCasa.get(chave);
                return (
                  <div
                    key={chave}
                    data-r={r}
                    data-c={c}
                    className={cn(
                      'flex aspect-square items-center justify-center text-lg font-extrabold',
                      !cor && 'bg-background',
                      erradaSet.has(chave) && 'bg-red-200',
                      previaSet.has(chave) && 'bg-sky-300',
                      faltaram.has(chave) && 'bg-slate-300 ring-2 ring-inset ring-slate-500',
                      pendente && pendente.r === r && pendente.c === c && 'bg-sky-300 ring-2 ring-inset ring-sky-600',
                    )}
                    style={cor && !previaSet.has(chave) ? { backgroundColor: cor } : undefined}
                  >
                    {letra}
                  </div>
                );
              }),
            )}
          </div>
        </div>

        {!acabou && <p className="text-center text-xs text-muted-foreground">Arraste o dedo sobre as letras, ou toque na primeira e depois na última. As palavras estão na horizontal (→) ou na vertical (↓).</p>}

        <section className="w-full" aria-label="Dicas">
          <h2 className="mb-2 font-extrabold">Dicas</h2>
          <ul className="space-y-2">
            {todas.map(({ w, i, ordem }) => {
              const achou = ordem >= 0;
              const cor = CORES[ordem % CORES.length];
              return (
                <li key={w.letras} className="rounded-2xl border-2 p-3 text-sm" style={achou ? { borderColor: cor } : undefined}>
                  {achou || acabou ? (
                    <>
                      <strong className={cn(!achou && 'text-slate-700')}>{w.p.palavra}</strong>
                      <span className={cn('text-muted-foreground', achou && 'line-through')} style={achou ? { textDecorationColor: cor, textDecorationThickness: '3px' } : undefined}>
                        {' '}
                        · {w.p.dica}
                      </span>
                      {acabou && w.p.explicacao && <span className="mt-1 block text-xs text-muted-foreground">{w.p.explicacao}</span>}
                    </>
                  ) : (
                    <span aria-label={`Dica ${i + 1}`}>{w.p.dica}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {acabou ? (
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={outra}>
              Jogar de novo
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to={voltar}>Voltar aos jogos</Link>
            </Button>
          </div>
        ) : (
          <Button variant="outline" onClick={desistir}>
            Desistir
          </Button>
        )}
      </main>
    </Tela>
  );
};

export default CapLingoCaca;
