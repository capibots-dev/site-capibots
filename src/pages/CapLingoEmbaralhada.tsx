import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Placar, Tela } from '@/components/caplingo/Comum';
import { IconeAnim, Mascote } from '@/components/caplingo/Mascote';
import { usePageMeta } from '@/hooks/usePageMeta';
import { TRILHAS, cartoesDestravados, embaralhar, lerProgresso, palavrasDeJogo, registrarJogo, type PalavraJogo } from '@/lib/caplingo';
import { cn } from '@/lib/utils';

const meta = { title: 'Palavra embaralhada | CapLingo', description: 'Forme a palavra com as letras misturadas.', noindex: true };

const SEGUNDOS = 90;
const MS_PULO = 1500;
const MS_ACERTO = 900;

type Peca = { id: number; letra: string };

/** Letras da palavra (sem hífen) misturadas; nunca sai igual à palavra certa */
const misturar = (letras: string): Peca[] => {
  const base = [...letras.replace(/-/g, '')];
  let mistura = base;
  for (let i = 0; i < 30; i++) {
    mistura = embaralhar(base);
    if (mistura.join('') !== base.join('')) break;
  }
  return mistura.map((letra, id) => ({ id, letra }));
};

const CapLingoEmbaralhada = () => {
  usePageMeta(meta);
  const { trilha: trilhaId } = useParams();
  const [busca] = useSearchParams();
  const sufixo = busca.has('liberar') ? '?liberar' : '';
  const trilha = TRILHAS.find((t) => t.id === trilhaId);
  const palavras = useMemo(() => (trilha ? palavrasDeJogo(cartoesDestravados(trilha, lerProgresso(), busca.has('liberar'))) : []), [trilha, busca]);
  const voltar = `/caplingo/jogos/${trilhaId}${sufixo}`;
  const [comecou, setComecou] = useState(false);
  const [rodada, setRodada] = useState(0);

  if (!trilha || palavras.length < 1) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg">Este jogo ainda não tem palavras.</p>
        <Button asChild>
          <Link to={trilha ? voltar : `/caplingo${sufixo}`}>Voltar</Link>
        </Button>
      </div>
    );
  }

  if (!comecou) {
    return (
      <Tela>
        <header className="flex items-center gap-3 py-4">
          <Link to={voltar} aria-label="Voltar aos jogos" className="text-muted-foreground hover:text-foreground">
            <X className="h-7 w-7" />
          </Link>
          <h1 className="text-xl font-extrabold">Palavra embaralhada</h1>
        </header>
        <div className="mx-auto flex max-w-sm flex-col gap-4 py-8 text-center">
          <p className="text-muted-foreground">Você tem {SEGUNDOS} segundos. Leia a dica e toque nas letras na ordem certa para formar a palavra. Quantas você consegue?</p>
          <Button size="lg" onClick={() => setComecou(true)}>
            Começar
          </Button>
        </div>
      </Tela>
    );
  }

  return <Partida key={rodada} trilhaId={trilha.id} palavras={palavras} voltar={voltar} outra={() => setRodada((r) => r + 1)} />;
};

type Fase = 'jogando' | 'certo' | 'pulou';

const Partida = ({ trilhaId, palavras, voltar, outra }: { trilhaId: string; palavras: PalavraJogo[]; voltar: string; outra: () => void }) => {
  const [fila, setFila] = useState<PalavraJogo[]>(() => embaralhar(palavras));
  const [indice, setIndice] = useState(0);
  const atual = fila[indice];
  const [pecas, setPecas] = useState<Peca[]>(() => misturar(fila[0].letras));
  const [colocadas, setColocadas] = useState<number[]>([]);
  const [fase, setFase] = useState<Fase>('jogando');
  const [tremendo, setTremendo] = useState(false);
  const [formadas, setFormadas] = useState<PalavraJogo[]>([]);
  const [puladas, setPuladas] = useState<PalavraJogo[]>([]);
  const [restante, setRestante] = useState(SEGUNDOS);
  const [resultado, setResultado] = useState<{ xp: number; novoRecorde: boolean; recorde: number } | null>(null);
  const fim = restante <= 0;
  const inicio = useRef(Date.now());

  useEffect(() => {
    if (fim) return;
    const t = window.setInterval(() => setRestante(Math.max(0, SEGUNDOS - (Date.now() - inicio.current) / 1000)), 200);
    return () => window.clearInterval(t);
  }, [fim]);

  useEffect(() => {
    if (fim && !resultado) setResultado(registrarJogo(`embaralhada/${trilhaId}`, formadas.length));
  }, [fim, resultado, trilhaId, formadas.length]);

  const proxima = () => {
    // quando as palavras acabam, reembaralha (sem repetir a mesma duas vezes seguidas)
    let novaFila = fila;
    let i = indice + 1;
    if (i >= fila.length) {
      novaFila = embaralhar(palavras);
      if (palavras.length > 1 && novaFila[0].letras === atual.letras) novaFila = [...novaFila.slice(1), novaFila[0]];
      setFila(novaFila);
      i = 0;
    }
    setIndice(i);
    setPecas(misturar(novaFila[i].letras));
    setColocadas([]);
    setFase('jogando');
  };

  const total = pecas.length;
  const letraDe = (id: number) => pecas.find((p) => p.id === id)!.letra;

  const conferir = (ids: number[]) => {
    const palavra = ids.map(letraDe).join('');
    if (palavra === atual.letras.replace(/-/g, '')) {
      setFase('certo');
      setFormadas((l) => [...l, atual]);
      window.setTimeout(proxima, MS_ACERTO);
    } else {
      setTremendo(true);
      window.setTimeout(() => {
        setTremendo(false);
        setColocadas([]);
      }, 450);
    }
  };

  const tocarPeca = (id: number) => {
    if (fim || fase !== 'jogando' || tremendo || colocadas.includes(id)) return;
    const novas = [...colocadas, id];
    setColocadas(novas);
    if (novas.length === total) conferir(novas);
  };

  const devolver = (posicao: number) => {
    if (fim || fase !== 'jogando' || tremendo) return;
    setColocadas((c) => c.filter((_, i) => i !== posicao));
  };

  const pular = () => {
    if (fim || fase !== 'jogando' || tremendo) return;
    setFase('pulou');
    setPuladas((l) => [...l, atual]);
    window.setTimeout(proxima, MS_PULO);
  };

  if (fim) {
    return (
      <Tela>
        <div className="flex flex-col items-center gap-5 py-8 text-center">
          <Mascote pose={formadas.length >= 3 ? 'mascoteJoinha' : 'mascotePensando'} className="cap-pop h-32 w-auto" />
          <h1 className="text-3xl font-extrabold text-gradient">Acabou o tempo!</h1>
          <div className="grid w-full max-w-xs grid-cols-2 gap-3">
            <Placar rotulo="Palavras formadas" valor={formadas.length} cor="text-green-600" />
            <Placar rotulo="Recorde" valor={resultado?.recorde ?? '–'} cor="text-orange-600" />
          </div>
          {resultado && (
            <p className="flex items-center gap-1 text-sm font-bold text-muted-foreground">
              {resultado.novoRecorde && <IconeAnim nome="brilho" className="h-5 w-5" />}
              {resultado.novoRecorde ? 'Novo recorde! ' : ''}
              {resultado.xp > 0 ? `+${resultado.xp} XP` : 'Hoje o XP deste jogo já foi todo ganho.'}
            </p>
          )}
          {formadas.length > 0 && (
            <section className="w-full max-w-md text-left" aria-label="Palavras formadas">
              <h2 className="mb-2 font-extrabold">Você formou</h2>
              <ul className="space-y-2">
                {formadas.map((p, i) => (
                  <li key={`${p.letras}-${i}`} className="rounded-2xl border-2 border-green-300 bg-green-50 p-3 text-sm">
                    <strong>{p.palavra}</strong>
                    <span className="text-muted-foreground"> · {p.dica}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {puladas.length > 0 && (
            <section className="w-full max-w-md text-left" aria-label="Palavras puladas">
              <h2 className="mb-2 font-extrabold">Você pulou</h2>
              <ul className="space-y-2">
                {puladas.map((p, i) => (
                  <li key={`${p.letras}-${i}`} className="rounded-2xl border-2 border-orange-200 bg-orange-50 p-3 text-sm">
                    <strong>{p.palavra}</strong>
                    <span className="text-muted-foreground"> · {p.dica}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={outra}>
              Jogar de novo
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to={voltar}>Voltar aos jogos</Link>
            </Button>
          </div>
        </div>
      </Tela>
    );
  }

  // espaços da palavra: o hífen já vem preenchido, as demais casas recebem as letras tocadas
  let proximoEspaco = 0;
  const espacos = [...atual.letras].map((l) => {
    if (l === '-') return { fixa: true as const, letra: '-', pos: -1 };
    const pos = proximoEspaco++;
    return { fixa: false as const, letra: colocadas[pos] !== undefined ? letraDe(colocadas[pos]) : '', pos };
  });
  const mostraResposta = fase !== 'jogando';

  return (
    <Tela>
      <header className="flex items-center gap-4 py-3">
        <Link to={voltar} aria-label="Sair do jogo" className="text-muted-foreground hover:text-foreground">
          <X className="h-7 w-7" />
        </Link>
        <div
          className="h-4 flex-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Tempo"
          aria-valuenow={Math.ceil(restante)}
          aria-valuemin={0}
          aria-valuemax={SEGUNDOS}
        >
          <div className={cn('h-full rounded-full transition-[width] duration-200 ease-linear', restante <= 15 ? 'bg-red-500' : 'bg-sky-500')} style={{ width: `${(restante / SEGUNDOS) * 100}%` }} />
        </div>
        <span className="w-12 text-right text-sm font-bold text-muted-foreground">{Math.ceil(restante)} s</span>
      </header>
      <main className="mx-auto flex max-w-md flex-col items-center gap-5 pb-8 pt-2">
        <p className="text-sm font-bold text-green-700">{formadas.length} formadas</p>
        <p className="w-full rounded-2xl bg-sky-50 p-3 text-center text-sm text-sky-950">
          <span className="font-bold">Dica: </span>
          {atual.dica}
        </p>
        <div
          className={cn('flex flex-wrap justify-center gap-1.5', tremendo && 'cap-balanca')}
          role="group"
          aria-label={mostraResposta ? `Resposta: ${atual.palavra}` : 'Espaços da palavra'}
        >
          {mostraResposta
            ? [...atual.palavra].map((l, i) => (
                <span key={i} className={cn('flex h-11 w-9 items-center justify-center rounded-lg border-2 text-xl font-extrabold', fase === 'certo' ? 'border-green-500 bg-green-100 text-green-900' : 'border-orange-400 bg-orange-100 text-orange-900')}>
                  {l.toUpperCase()}
                </span>
              ))
            : espacos.map((e, i) =>
                e.fixa ? (
                  <span key={i} className="flex h-11 w-5 items-center justify-center text-xl font-extrabold">
                    -
                  </span>
                ) : (
                  <button
                    key={i}
                    type="button"
                    disabled={e.letra === ''}
                    onClick={() => devolver(e.pos)}
                    aria-label={e.letra ? `Letra ${e.letra}, toque para devolver` : 'Espaço vazio'}
                    className={cn('flex h-11 w-9 items-center justify-center rounded-lg border-2 text-xl font-extrabold', tremendo ? 'border-red-400 bg-red-50 text-red-700' : e.letra ? 'border-sky-400 bg-sky-100 text-sky-950' : 'border-dashed border-slate-300 bg-background')}
                  >
                    {e.letra}
                  </button>
                ),
              )}
        </div>
        {mostraResposta ? (
          <p role="status" className={cn('text-center font-extrabold', fase === 'certo' ? 'text-green-700' : 'text-orange-700')}>
            {fase === 'certo' ? 'Isso!' : 'A resposta era essa.'}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Letras">
              {pecas.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={colocadas.includes(p.id)}
                  onClick={() => tocarPeca(p.id)}
                  className={cn('h-12 w-11 rounded-xl border-2 border-b-4 text-xl font-extrabold', colocadas.includes(p.id) ? 'border-muted bg-muted text-transparent' : 'border-orange-300 bg-orange-50 text-orange-950 active:translate-y-0.5')}
                >
                  {p.letra}
                </button>
              ))}
            </div>
            <Button variant="outline" onClick={pular}>
              Pular
            </Button>
          </>
        )}
      </main>
    </Tela>
  );
};

export default CapLingoEmbaralhada;
