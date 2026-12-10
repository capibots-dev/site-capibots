import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Placar, Tela } from '@/components/caplingo/Comum';
import { CapivaraForca } from '@/components/caplingo/CapivaraForca';
import { IconeAnim, Mascote } from '@/components/caplingo/Mascote';
import { usePageMeta } from '@/hooks/usePageMeta';
import { TRILHAS, cartoesDestravados, embaralhar, lerProgresso, palavrasDeJogo, registrarJogo, type PalavraJogo } from '@/lib/caplingo';
import { cn } from '@/lib/utils';

const meta = { title: 'Forca | CapLingo', description: 'Descubra a palavra pela dica.', noindex: true };

const PALAVRAS_POR_PARTIDA = 5;
const PECAS = 6;
const TECLADO = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

const CapLingoForca = () => {
  usePageMeta(meta);
  const { trilha: trilhaId } = useParams();
  const [busca] = useSearchParams();
  const sufixo = busca.has('liberar') ? '?liberar' : '';
  const trilha = TRILHAS.find((t) => t.id === trilhaId);
  const palavras = useMemo(() => (trilha ? palavrasDeJogo(cartoesDestravados(trilha, lerProgresso(), busca.has('liberar'))) : []), [trilha, busca]);
  const voltar = `/caplingo/jogos/${trilhaId}${sufixo}`;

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
  return <Outra trilhaId={trilha.id} palavras={palavras} voltar={voltar} />;
};

const Outra = (props: { trilhaId: string; palavras: PalavraJogo[]; voltar: string }) => {
  const [rodada, setRodada] = useState(0);
  return <Partida key={rodada} {...props} outra={() => setRodada((r) => r + 1)} />;
};

const Partida = ({ trilhaId, palavras, voltar, outra }: { trilhaId: string; palavras: PalavraJogo[]; voltar: string; outra: () => void }) => {
  const [sorteadas] = useState(() => embaralhar(palavras).slice(0, PALAVRAS_POR_PARTIDA));
  const [indice, setIndice] = useState(0);
  const [tocadas, setTocadas] = useState<Set<string>>(new Set());
  const [resultados, setResultados] = useState<boolean[]>([]);
  const [recorde, setRecorde] = useState<{ xp: number; novoRecorde: boolean; recorde: number } | null>(null);

  const fim = indice >= sorteadas.length;
  const atual = sorteadas[indice];
  const letrasDaPalavra = atual ? new Set(atual.letras.replace(/-/g, '')) : new Set<string>();
  const erros = [...tocadas].filter((l) => !letrasDaPalavra.has(l)).length;
  const descoberta = !!atual && [...letrasDaPalavra].every((l) => tocadas.has(l));
  const perdeu = erros >= PECAS;
  const resolvida = descoberta || perdeu;
  const acertos = resultados.filter(Boolean).length;

  // Quando a rodada de palavras termina, guarda o resultado uma vez só
  useEffect(() => {
    if (fim && !recorde) setRecorde(registrarJogo(`forca/${trilhaId}`, acertos));
  }, [fim, recorde, trilhaId, acertos]);

  // O mesmo vale para o teclado do computador
  useEffect(() => {
    const aoDigitar = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !/^[a-z]$/i.test(e.key)) return;
      tocar(e.key.toUpperCase());
    };
    window.addEventListener('keydown', aoDigitar);
    return () => window.removeEventListener('keydown', aoDigitar);
  });

  const tocar = (letra: string) => {
    if (fim || resolvida || tocadas.has(letra)) return;
    setTocadas((s) => new Set(s).add(letra));
  };

  const proxima = () => {
    setResultados((r) => [...r, descoberta]);
    setTocadas(new Set());
    setIndice((i) => i + 1);
  };

  if (fim) {
    return (
      <Tela>
        <div className="flex flex-col items-center gap-5 py-8 text-center">
          <Mascote pose={acertos >= 3 ? 'mascoteJoinha' : 'mascotePensando'} className="cap-pop h-32 w-auto" />
          <h1 className="text-3xl font-extrabold text-gradient">Fim da partida!</h1>
          <div className="grid w-full max-w-xs grid-cols-2 gap-3">
            <Placar rotulo="Palavras descobertas" valor={`${acertos} de ${sorteadas.length}`} cor="text-green-600" />
            <Placar rotulo="Recorde" valor={recorde?.recorde ?? '–'} cor="text-orange-600" />
          </div>
          {recorde && (
            <p className="flex items-center gap-1 text-sm font-bold text-muted-foreground">
              {recorde.novoRecorde && <IconeAnim nome="brilho" className="h-5 w-5" />}
              {recorde.novoRecorde ? 'Novo recorde! ' : ''}
              {recorde.xp > 0 ? `+${recorde.xp} XP` : 'Hoje o XP deste jogo já foi todo ganho.'}
            </p>
          )}
          <section className="w-full max-w-md text-left" aria-label="Palavras da partida">
            <h2 className="mb-2 font-extrabold">As palavras</h2>
            <ul className="space-y-2">
              {sorteadas.map((p, i) => (
                <li key={p.letras} className={cn('rounded-2xl border-2 p-3 text-sm', resultados[i] ? 'border-green-300 bg-green-50' : 'border-red-200 bg-red-50')}>
                  <strong>{p.palavra}</strong>
                  <span className="text-muted-foreground"> · {p.dica}</span>
                </li>
              ))}
            </ul>
          </section>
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

  return (
    <Tela>
      <header className="flex items-center gap-4 py-3">
        <Link to={voltar} aria-label="Sair do jogo" className="text-muted-foreground hover:text-foreground">
          <X className="h-7 w-7" />
        </Link>
        <span className="flex-1 text-sm font-bold text-muted-foreground">
          Palavra {indice + 1} de {sorteadas.length}
        </span>
        <span className="text-sm font-bold text-green-700">{acertos} descobertas</span>
      </header>
      <main className="mx-auto flex max-w-md flex-col items-center gap-3 pb-8">
        <CapivaraForca pecas={PECAS - erros} className="h-28 w-28" />
        <p className="rounded-2xl bg-sky-50 p-3 text-center text-sm text-sky-950">
          <span className="font-bold">Dica: </span>
          {atual.dica}
        </p>
        <p className="flex flex-wrap justify-center gap-1.5" aria-label={`Palavra com ${atual.letras.length} caracteres`}>
          {[...atual.letras].map((l, i) => {
            const mostra = l === '-' || tocadas.has(l) || perdeu;
            return (
              <span
                key={i}
                className={cn(
                  'flex h-9 w-7 items-end justify-center border-b-4 text-xl font-extrabold',
                  l === '-' ? 'border-transparent' : 'border-slate-400',
                  perdeu && !tocadas.has(l) && l !== '-' && 'text-red-600',
                )}
              >
                {mostra ? l : ''}
              </span>
            );
          })}
        </p>
        {resolvida ? (
          <div role="status" className={cn('w-full rounded-2xl border-2 p-3 text-center', descoberta ? 'border-green-300 bg-green-50' : 'border-red-200 bg-red-50')}>
            <p className="font-extrabold">{descoberta ? 'Você descobriu!' : 'A capivara ficou sem peças.'}</p>
            <p className="text-lg font-extrabold">{atual.palavra}</p>
            {atual.explicacao && <p className="mt-1 text-sm">{atual.explicacao}</p>}
            <Button size="lg" className="mt-3" onClick={proxima}>
              {indice + 1 === sorteadas.length ? 'Ver resultado' : 'Próxima palavra'}
            </Button>
          </div>
        ) : (
          <div className="flex w-full flex-col items-center gap-1.5" role="group" aria-label="Teclado">
            {TECLADO.map((linha) => (
              <div key={linha} className="flex w-full justify-center gap-1">
                {[...linha].map((l) => (
                  <button
                    key={l}
                    type="button"
                    disabled={tocadas.has(l)}
                    onClick={() => tocar(l)}
                    className={cn(
                      'h-11 min-w-0 flex-1 rounded-lg border-2 border-b-4 text-base font-extrabold',
                      tocadas.has(l) ? 'border-muted bg-muted text-muted-foreground' : 'border-orange-300 bg-orange-50 text-orange-950 active:translate-y-0.5',
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">Peças restantes: {PECAS - erros} de {PECAS}</p>
      </main>
    </Tela>
  );
};

export default CapLingoForca;
