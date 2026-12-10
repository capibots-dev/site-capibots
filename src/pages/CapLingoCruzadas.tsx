import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Placar, Tela } from '@/components/caplingo/Comum';
import { Mascote } from '@/components/caplingo/Mascote';
import { TecladoLetras } from '@/components/caplingo/TecladoLetras';
import { usePageMeta } from '@/hooks/usePageMeta';
import { TRILHAS, cartoesDestravados, formatarTempo, lerProgresso, palavrasDeJogo, registrarJogo } from '@/lib/caplingo';
import { casasDaCruzada, gerarCruzada, type Cruzada, type PalavraCruzada } from '@/lib/caplingoGrades';
import { cn } from '@/lib/utils';

const meta = { title: 'Palavras cruzadas | CapLingo', description: 'Complete a cruzadinha com as dicas.', noindex: true };

type Dir = 'h' | 'v';
type Cursor = { r: number; c: number; dir: Dir };
const k = (r: number, c: number) => `${r},${c}`;

const CapLingoCruzadas = () => {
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
  const [jogo] = useState<Cruzada | null>(() => gerarCruzada(pool));
  if (!jogo) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg">Tente de novo: não consegui montar a cruzadinha.</p>
        <div className="flex gap-3">
          <Button onClick={outra}>Tentar de novo</Button>
          <Button asChild variant="outline">
            <Link to={voltar}>Voltar aos jogos</Link>
          </Button>
        </div>
      </div>
    );
  }
  return <Jogo jogo={jogo} trilhaId={trilhaId} voltar={voltar} outra={outra} />;
};

const Jogo = ({ jogo, trilhaId, voltar, outra }: { jogo: Cruzada; trilhaId: string; voltar: string; outra: () => void }) => {
  const [letras, setLetras] = useState<Record<string, string>>({});
  const [travadas, setTravadas] = useState<number[]>([]);
  const [vermelhas, setVermelhas] = useState<number[]>([]);
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [dicas, setDicas] = useState(0);
  const [estado, setEstado] = useState<Estado>('jogando');
  const [segundos, setSegundos] = useState(0);
  const [resultado, setResultado] = useState<{ xp: number; novoRecorde: boolean; recorde: number } | null>(null);
  const inicio = useRef(Date.now());

  // mapa de casas: letra certa e quais palavras (horizontal/vertical) passam por ela
  const mapa = useMemo(() => {
    const m = new Map<string, { letra: string; h?: number; v?: number; num?: number }>();
    jogo.palavras.forEach((w, idx) => {
      casasDaCruzada(w).forEach((c, i) => {
        const cel = m.get(k(c.r, c.c)) ?? { letra: w.letras[i] };
        cel[w.dir] = idx;
        if (i === 0) cel.num = w.num;
        m.set(k(c.r, c.c), cel);
      });
    });
    return m;
  }, [jogo]);

  useEffect(() => {
    if (estado !== 'jogando') return;
    const t = window.setInterval(() => setSegundos(Math.floor((Date.now() - inicio.current) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [estado]);

  useEffect(() => {
    if (estado === 'ganhou' && !resultado) setResultado(registrarJogo(`cruzadas/${trilhaId}`, segundos, true, dicas === 0));
  }, [estado, resultado, trilhaId, segundos, dicas]);

  const ativa = cursor ? mapa.get(k(cursor.r, cursor.c))?.[cursor.dir] : undefined;
  const palavraAtiva: PalavraCruzada | undefined = ativa !== undefined ? jogo.palavras[ativa] : undefined;
  const casasAtivas = palavraAtiva ? casasDaCruzada(palavraAtiva) : [];
  const casaTravada = (r: number, c: number, tr = travadas) => {
    const cel = mapa.get(k(r, c));
    return !!cel && ((cel.h !== undefined && tr.includes(cel.h)) || (cel.v !== undefined && tr.includes(cel.v)));
  };

  // confere as palavras que passam por casas mexidas: certa trava, errada fica vermelha por 1 s
  const verificar = (atuais: Record<string, string>, indices: (number | undefined)[]) => {
    let novas = travadas;
    for (const i of new Set(indices)) {
      if (i === undefined || novas.includes(i)) continue;
      const casas = casasDaCruzada(jogo.palavras[i]);
      if (!casas.every((c) => atuais[k(c.r, c.c)])) continue;
      if (casas.every((c) => atuais[k(c.r, c.c)] === mapa.get(k(c.r, c.c))!.letra)) novas = [...novas, i];
      else {
        setVermelhas((v) => [...v, i]);
        window.setTimeout(() => setVermelhas((v) => v.filter((x) => x !== i)), 1000);
      }
    }
    if (novas !== travadas) {
      setTravadas(novas);
      if (novas.length === jogo.palavras.length) setEstado('ganhou');
    }
  };

  const digitar = (letra: string) => {
    if (estado !== 'jogando' || !cursor || !palavraAtiva) return;
    let idx = casasAtivas.findIndex((c) => c.r === cursor.r && c.c === cursor.c);
    if (casaTravada(cursor.r, cursor.c)) {
      const prox = casasAtivas.findIndex((c, i) => i > idx && !casaTravada(c.r, c.c));
      if (prox < 0) return;
      idx = prox;
    }
    const alvo = casasAtivas[idx];
    const atuais = { ...letras, [k(alvo.r, alvo.c)]: letra };
    setLetras(atuais);
    const seguinte = casasAtivas.findIndex((c, i) => i > idx && !casaTravada(c.r, c.c));
    const para = seguinte >= 0 ? casasAtivas[seguinte] : alvo;
    setCursor({ r: para.r, c: para.c, dir: cursor.dir });
    const cel = mapa.get(k(alvo.r, alvo.c))!;
    verificar(atuais, [cel.h, cel.v]);
  };

  const apagar = () => {
    if (estado !== 'jogando' || !cursor || !palavraAtiva) return;
    const idx = casasAtivas.findIndex((c) => c.r === cursor.r && c.c === cursor.c);
    const limpa = (r: number, c: number) =>
      setLetras((l) => {
        const { [k(r, c)]: _tira, ...resto } = l;
        return resto;
      });
    if (letras[k(cursor.r, cursor.c)] && !casaTravada(cursor.r, cursor.c)) {
      limpa(cursor.r, cursor.c);
      return;
    }
    for (let i = idx - 1; i >= 0; i--) {
      const c = casasAtivas[i];
      if (casaTravada(c.r, c.c)) continue;
      limpa(c.r, c.c);
      setCursor({ r: c.r, c: c.c, dir: cursor.dir });
      return;
    }
  };

  // teclado do computador
  useEffect(() => {
    const aoDigitar = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Backspace') apagar();
      else if (/^[a-z]$/i.test(e.key)) digitar(e.key.toUpperCase());
    };
    window.addEventListener('keydown', aoDigitar);
    return () => window.removeEventListener('keydown', aoDigitar);
  });

  const dica = () => {
    if (estado !== 'jogando' || !palavraAtiva || ativa === undefined || travadas.includes(ativa)) return;
    const i = casasAtivas.findIndex((c, j) => letras[k(c.r, c.c)] !== palavraAtiva.letras[j]);
    if (i < 0) return;
    const alvo = casasAtivas[i];
    const atuais = { ...letras, [k(alvo.r, alvo.c)]: palavraAtiva.letras[i] };
    setLetras(atuais);
    setDicas((d) => d + 1);
    const cel = mapa.get(k(alvo.r, alvo.c))!;
    verificar(atuais, [cel.h, cel.v]);
  };

  const tocarCasa = (r: number, c: number) => {
    if (estado !== 'jogando') return;
    const cel = mapa.get(k(r, c));
    if (!cel) return;
    let dir: Dir;
    if (cursor && cursor.r === r && cursor.c === c && cel.h !== undefined && cel.v !== undefined) dir = cursor.dir === 'h' ? 'v' : 'h';
    else if (cursor && cel[cursor.dir] !== undefined) dir = cursor.dir;
    else dir = cel.h !== undefined ? 'h' : 'v';
    setCursor({ r, c, dir });
  };

  const escolherPalavra = (i: number) => {
    if (estado !== 'jogando') return;
    const w = jogo.palavras[i];
    setCursor({ r: w.r, c: w.c, dir: w.dir });
  };

  const desistir = () => {
    const todas: Record<string, string> = {};
    mapa.forEach((cel, chave) => (todas[chave] = cel.letra));
    setLetras(todas);
    setTravadas(jogo.palavras.map((_, i) => i));
    setCursor(null);
    setEstado('desistiu');
  };

  const acabou = estado !== 'jogando';
  const ativasSet = new Set(casasAtivas.map((c) => k(c.r, c.c)));
  const vermelhasSet = new Set(vermelhas.flatMap((i) => casasDaCruzada(jogo.palavras[i]).map((c) => k(c.r, c.c))));
  const horizontais = jogo.palavras.map((w, i) => ({ w, i })).filter(({ w }) => w.dir === 'h');
  const verticais = jogo.palavras.map((w, i) => ({ w, i })).filter(({ w }) => w.dir === 'v');

  const Lista = ({ titulo, itens }: { titulo: string; itens: { w: PalavraCruzada; i: number }[] }) => (
    <div>
      <h3 className="mb-1 font-extrabold">{titulo}</h3>
      <ul className="space-y-1">
        {itens.map(({ w, i }) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => escolherPalavra(i)}
              className={cn('w-full rounded-xl border-2 p-2 text-left text-sm', ativa === i && cursor?.dir === w.dir ? 'border-sky-400 bg-sky-50' : 'border-transparent', travadas.includes(i) && 'text-green-800')}
            >
              <strong>{w.num}.</strong> {w.p.dica}
              {acabou && (
                <span className="mt-0.5 block text-xs">
                  <strong>{w.p.palavra}</strong>
                  {w.p.explicacao && <span className="text-muted-foreground"> · {w.p.explicacao}</span>}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <Tela>
      <header className="flex items-center gap-4 py-3">
        <Link to={voltar} aria-label="Sair do jogo" className="text-muted-foreground hover:text-foreground">
          <X className="h-7 w-7" />
        </Link>
        <span className="flex-1 text-sm font-bold text-muted-foreground">
          {travadas.length} de {jogo.palavras.length} palavras · {dicas} {dicas === 1 ? 'dica' : 'dicas'}
        </span>
        <span className="text-sm font-bold text-muted-foreground">{formatarTempo(segundos)}</span>
      </header>
      <main className="mx-auto flex max-w-md flex-col items-center gap-3 pb-6">
        {acabou && (
          <section className="flex w-full flex-col items-center gap-3 text-center" aria-label="Resultado">
            <Mascote pose={estado === 'ganhou' ? 'mascoteJoinha' : 'mascotePensando'} className="cap-pop h-24 w-auto" />
            <h1 className="text-2xl font-extrabold text-gradient">{estado === 'ganhou' ? 'Cruzadinha completa!' : 'Esta era a cruzadinha resolvida'}</h1>
            {estado === 'ganhou' && (
              <>
                <div className="grid w-full max-w-xs grid-cols-2 gap-3">
                  <Placar rotulo="Tempo" valor={formatarTempo(segundos)} cor="text-sky-600" />
                  <Placar rotulo="Dicas usadas" valor={dicas} cor="text-orange-600" />
                </div>
                {resultado && (
                  <p className="text-sm font-bold text-muted-foreground">
                    {resultado.novoRecorde ? 'Novo recorde (sem dicas)! ' : dicas > 0 ? 'Só vale recorde sem nenhuma dica. ' : resultado.recorde ? `Seu recorde: ${formatarTempo(resultado.recorde)}. ` : ''}
                    {resultado.xp > 0 ? `+${resultado.xp} XP` : 'Hoje o XP deste jogo já foi todo ganho.'}
                  </p>
                )}
              </>
            )}
          </section>
        )}

        {!acabou && (
          <p className="min-h-[2.5rem] w-full rounded-2xl bg-sky-50 p-2 text-center text-sm text-sky-950" aria-live="polite">
            {palavraAtiva ? (
              <>
                <strong>
                  {palavraAtiva.num} {palavraAtiva.dir === 'h' ? 'Horizontal' : 'Vertical'} ({palavraAtiva.letras.length}):
                </strong>{' '}
                {palavraAtiva.p.dica}
              </>
            ) : (
              'Toque numa casa para começar.'
            )}
          </p>
        )}

        <div
          role="group"
          aria-label="Cruzadinha"
          className="mx-auto grid w-full gap-0.5"
          style={{ gridTemplateColumns: `repeat(${jogo.colunas}, minmax(0, 1fr))`, maxWidth: `${jogo.colunas * 44}px` }}
        >
          {Array.from({ length: jogo.linhas }, (_, r) =>
            Array.from({ length: jogo.colunas }, (_, c) => {
              const chave = k(r, c);
              const cel = mapa.get(chave);
              if (!cel) return <div key={chave} className="aspect-square" aria-hidden />;
              const travada = casaTravada(r, c);
              const noCursor = cursor?.r === r && cursor?.c === c;
              return (
                <button
                  key={chave}
                  type="button"
                  data-r={r}
                  data-c={c}
                  onClick={() => tocarCasa(r, c)}
                  aria-label={`Casa ${cel.num ? `${cel.num}, ` : ''}${letras[chave] ?? 'vazia'}`}
                  className={cn(
                    'relative flex aspect-square min-w-0 items-center justify-center rounded-md border-2 text-base font-extrabold leading-none',
                    travada ? 'border-green-500 bg-green-100 text-green-900' : vermelhasSet.has(chave) ? 'border-red-400 bg-red-50 text-red-700' : ativasSet.has(chave) ? 'border-sky-400 bg-sky-100' : 'border-slate-300 bg-background',
                    noCursor && !acabou && 'ring-2 ring-sky-600',
                  )}
                >
                  {cel.num && <span className="absolute left-0.5 top-0 text-[9px] font-bold leading-none text-slate-500">{cel.num}</span>}
                  {letras[chave] ?? ''}
                </button>
              );
            }),
          )}
        </div>

        {!acabou && (
          <div className="flex gap-3">
            <Button variant="outline" onClick={dica} disabled={!palavraAtiva || (ativa !== undefined && travadas.includes(ativa))}>
              Dica (revela uma letra)
            </Button>
            <Button variant="outline" onClick={desistir}>
              Desistir
            </Button>
          </div>
        )}

        <section className="grid w-full gap-3" aria-label="Dicas">
          <Lista titulo="Horizontais →" itens={horizontais} />
          <Lista titulo="Verticais ↓" itens={verticais} />
        </section>

        {acabou && (
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={outra}>
              Jogar de novo
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to={voltar}>Voltar aos jogos</Link>
            </Button>
          </div>
        )}
      </main>
      {!acabou && (
        <div className="sticky bottom-0 -mx-4 border-t-2 bg-background px-3 py-2">
          <div className="mx-auto max-w-md">
            <TecladoLetras aoTocar={digitar} aoApagar={apagar} />
          </div>
        </div>
      )}
    </Tela>
  );
};

export default CapLingoCruzadas;
