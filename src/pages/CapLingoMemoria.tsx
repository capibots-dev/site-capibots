import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Placar, Tela } from '@/components/caplingo/Comum';
import { IconeAnim, Mascote } from '@/components/caplingo/Mascote';
import { usePageMeta } from '@/hooks/usePageMeta';
import { MINIMO_MEMORIA, TRILHAS, cartoesDestravados, cartoesParaMemoria, embaralhar, formatarTempo, lerProgresso, registrarJogo, type Cartao } from '@/lib/caplingo';
import { cn } from '@/lib/utils';

const meta = { title: 'Jogo da memória | CapLingo', description: 'Ache os pares frente e verso.', noindex: true };

const TAMANHO_COM_6 = 6;

type Carta = { id: number; par: number; lado: 'frente' | 'verso'; texto: string };

const montar = (cartoes: Cartao[], pares: number): { cartas: Carta[]; escolhidos: Cartao[] } => {
  const escolhidos = embaralhar(cartoes).slice(0, pares);
  const cartas = embaralhar(
    escolhidos.flatMap((c, par): Carta[] => [
      { id: par * 2, par, lado: 'frente', texto: c.frente },
      { id: par * 2 + 1, par, lado: 'verso', texto: c.verso },
    ]),
  );
  return { cartas, escolhidos };
};

const tamanhoDoTexto = (t: string) => (t.length <= 14 ? 'text-base' : t.length <= 40 ? 'text-xs' : t.length <= 80 ? 'text-[11px] leading-tight' : 'text-[10px] leading-tight');

const CapLingoMemoria = () => {
  usePageMeta(meta);
  const { trilha: trilhaId } = useParams();
  const [busca] = useSearchParams();
  const sufixo = busca.has('liberar') ? '?liberar' : '';
  const trilha = TRILHAS.find((t) => t.id === trilhaId);
  const disponiveis = useMemo(() => (trilha ? cartoesParaMemoria(cartoesDestravados(trilha, lerProgresso(), busca.has('liberar'))) : []), [trilha, busca]);
  const [pares, setPares] = useState<number | null>(null);
  const voltar = `/caplingo/jogos/${trilhaId}${sufixo}`;

  if (!trilha || disponiveis.length < MINIMO_MEMORIA) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg">Este jogo ainda não tem cartões suficientes.</p>
        <Button asChild>
          <Link to={trilha ? voltar : `/caplingo${sufixo}`}>Voltar</Link>
        </Button>
      </div>
    );
  }

  if (pares === null) {
    return (
      <Tela>
        <header className="flex items-center gap-3 py-4">
          <Link to={voltar} aria-label="Voltar aos jogos" className="text-muted-foreground hover:text-foreground">
            <X className="h-7 w-7" />
          </Link>
          <h1 className="text-xl font-extrabold">Jogo da memória</h1>
        </header>
        <div className="mx-auto flex max-w-sm flex-col gap-4 py-8 text-center">
          <p className="text-muted-foreground">Vire duas cartas por vez e ache os pares: uma azul (frente) com a verde (verso) do mesmo cartão.</p>
          <Button size="lg" onClick={() => setPares(4)}>
            4 pares (8 cartas)
          </Button>
          {disponiveis.length >= TAMANHO_COM_6 && (
            <Button size="lg" variant="outline" onClick={() => setPares(6)}>
              6 pares (12 cartas)
            </Button>
          )}
        </div>
      </Tela>
    );
  }

  return <Partida key={pares} trilhaId={trilha.id} disponiveis={disponiveis} pares={pares} voltar={voltar} jogarDeNovo={() => setPares(null)} />;
};

type Props = { trilhaId: string; disponiveis: Cartao[]; pares: number; voltar: string; jogarDeNovo: () => void };

const Partida = ({ trilhaId, disponiveis, pares, voltar, jogarDeNovo }: Props) => {
  const [rodada, setRodada] = useState(0);
  return <Rodada key={rodada} trilhaId={trilhaId} disponiveis={disponiveis} pares={pares} voltar={voltar} jogarDeNovo={jogarDeNovo} outra={() => setRodada((r) => r + 1)} />;
};

const Rodada = ({ trilhaId, disponiveis, pares, voltar, jogarDeNovo, outra }: Props & { outra: () => void }) => {
  const [{ cartas, escolhidos }] = useState(() => montar(disponiveis, pares));
  const [viradas, setViradas] = useState<number[]>([]);
  const [achados, setAchados] = useState<Set<number>>(new Set());
  const [jogadas, setJogadas] = useState(0);
  const [segundos, setSegundos] = useState(0);
  // refs evitam usar estado velho quando dois toques chegam antes de a tela atualizar
  const viradasRef = useRef<number[]>([]);
  const achadosRef = useRef<Set<number>>(new Set());
  const bloqueadoRef = useRef(false);
  const [resultado, setResultado] = useState<{ xp: number; novoRecorde: boolean; recorde: number } | null>(null);
  const inicio = useRef(Date.now());
  const fim = achados.size === pares;

  useEffect(() => {
    if (fim) return;
    const t = window.setInterval(() => setSegundos(Math.floor((Date.now() - inicio.current) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [fim]);

  useEffect(() => {
    if (fim && !resultado) setResultado(registrarJogo(`memoria-${pares}/${trilhaId}`, jogadas, true));
  }, [fim, resultado, pares, trilhaId, jogadas]);

  const tocar = (carta: Carta) => {
    if (bloqueadoRef.current || viradasRef.current.includes(carta.id) || achadosRef.current.has(carta.par)) return;
    viradasRef.current = [...viradasRef.current, carta.id];
    setViradas(viradasRef.current);
    if (viradasRef.current.length < 2) return;
    setJogadas((j) => j + 1);
    const [a, b] = viradasRef.current.map((id) => cartas.find((c) => c.id === id)!);
    if (a.par === b.par) {
      achadosRef.current = new Set(achadosRef.current).add(a.par);
      setAchados(achadosRef.current);
      viradasRef.current = [];
      setViradas([]);
    } else {
      bloqueadoRef.current = true;
      window.setTimeout(() => {
        viradasRef.current = [];
        setViradas([]);
        bloqueadoRef.current = false;
      }, 1000);
    }
  };

  if (fim) {
    return (
      <Tela>
        <div className="flex flex-col items-center gap-5 py-8 text-center">
          <div className="relative flex h-32 items-end justify-center">
            <Mascote pose="mascoteJoinha" className="cap-pop h-32 w-auto" />
            <IconeAnim nome="estrela" className="cap-pop absolute -right-6 top-0 h-10 w-10" />
          </div>
          <h1 className="text-3xl font-extrabold text-gradient">Todos os pares!</h1>
          <div className="grid w-full max-w-xs grid-cols-2 gap-3">
            <Placar rotulo="Jogadas" valor={jogadas} cor="text-orange-600" />
            <Placar rotulo="Tempo" valor={formatarTempo(segundos)} cor="text-sky-600" />
          </div>
          {resultado && (
            <p className="text-sm font-bold text-muted-foreground">
              {resultado.novoRecorde ? `Novo recorde: ${resultado.recorde} jogadas! ` : `Seu recorde: ${resultado.recorde} jogadas. `}
              {resultado.xp > 0 ? `+${resultado.xp} XP` : 'Hoje o XP deste jogo já foi todo ganho.'}
            </p>
          )}
          <section className="w-full max-w-md text-left" aria-label="Pares da partida">
            <h2 className="mb-2 font-extrabold">Os pares desta partida</h2>
            <ul className="space-y-2">
              {escolhidos.map((c) => (
                <li key={c.frente + c.verso} className="rounded-2xl border-2 p-3 text-sm">
                  <strong className="text-sky-800">{c.frente}</strong>
                  <span className="text-muted-foreground"> → </span>
                  <span className="text-green-800">{c.verso}</span>
                </li>
              ))}
            </ul>
          </section>
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={outra}>
              Jogar de novo
            </Button>
            <Button size="lg" variant="outline" onClick={jogarDeNovo}>
              Mudar tamanho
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
      <header className="flex items-center gap-4 py-4">
        <Link to={voltar} aria-label="Sair do jogo" className="text-muted-foreground hover:text-foreground">
          <X className="h-7 w-7" />
        </Link>
        <span className="flex-1 text-sm font-bold text-muted-foreground">Jogadas: {jogadas}</span>
        <span className="text-sm font-bold text-muted-foreground">{formatarTempo(segundos)}</span>
      </header>
      <div className={cn('mx-auto grid max-w-xl auto-rows-fr gap-2 pb-10', pares === 4 ? 'grid-cols-2' : 'grid-cols-3')}>
        {cartas.map((c) => {
          const aberta = viradas.includes(c.id) || achados.has(c.par);
          const certa = achados.has(c.par);
          const cor = c.lado === 'frente' ? 'border-sky-300 bg-sky-100 text-sky-950' : 'border-green-400 bg-green-100 text-green-950';
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => tocar(c)}
              aria-label={aberta ? `${c.lado === 'frente' ? 'Frente' : 'Verso'}: ${c.texto}` : 'Carta virada para baixo'}
              className={cn(
                'flex min-h-[5.5rem] min-w-0 items-center justify-center break-words rounded-2xl border-2 border-b-4 p-2 text-center font-bold transition-colors',
                aberta ? (certa ? 'border-green-600 bg-green-500 text-white' : cor) : 'border-orange-500 bg-orange-400 text-orange-50 hover:bg-orange-300',
                aberta && tamanhoDoTexto(c.texto),
              )}
            >
              {aberta ? c.texto : <span className="text-2xl" aria-hidden>?</span>}
            </button>
          );
        })}
      </div>
    </Tela>
  );
};

export default CapLingoMemoria;
