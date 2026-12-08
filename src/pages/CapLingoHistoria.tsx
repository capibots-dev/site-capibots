import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { IconeResultado, PerguntaJogo, type Resultado } from '@/components/caplingo/Perguntas';
import { Tela } from '@/components/caplingo/Comum';
import { ResumoMissao } from '@/components/caplingo/ResumoMissao';
import { useMovimentoReduzido } from '@/hooks/useMovimentoReduzido';
import { ConviteConta } from '@/components/caplingo/ConviteConta';
import { trackEvent } from '@/lib/analytics';
import { fotoAntes, fotoDaCrianca, registrarLicao, sequenciaAtual, type Historia, type Personagem, type Trilha } from '@/lib/caplingo';
import { cn } from '@/lib/utils';

type Props = { trilha: Trilha; historia: Historia; liberado: boolean };

type Resumo = { xp: number; acertos: number; total: number; precisao: number; sequencia: number; xpAntes: number; primeiroDoDia: boolean };

// A história é lida em ordem fixa, como uma conversa. Não tem vidas, a pergunta errada não volta, e as
// perguntas não entram no registro de desempenho (dependem das cenas e ficam fora dos sorteios).
const CapLingoHistoria = ({ trilha, historia, liberado }: Props) => {
  const [leitura, setLeitura] = useState(0);
  return <Leitura key={leitura} trilha={trilha} historia={historia} liberado={liberado} lerDeNovo={() => setLeitura((n) => n + 1)} />;
};

const Leitura = ({ trilha, historia, liberado, lerDeNovo }: Props & { lerDeNovo: () => void }) => {
  const navigate = useNavigate();
  const { cenas, personagens } = historia;
  const voltar = `/caplingo${liberado ? '?liberar' : ''}`;
  const totalPerguntas = useMemo(() => cenas.filter((c) => 'pergunta' in c).length, [cenas]);
  const indiceUnidade = trilha.unidades.findIndex((u) => u.id === historia.id);
  const proxima = trilha.unidades[indiceUnidade + 1];

  const [n, setN] = useState(1); // cenas já mostradas
  const [res, setRes] = useState<Resultado | null>(null);
  const [verificado, setVerificado] = useState(false);
  const [respondidas, setRespondidas] = useState<Record<number, Resultado>>({});
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const salvou = useRef(false);
  const fimDaConversa = useRef<HTMLDivElement>(null);

  const cena = cenas[n - 1];
  const perguntaAtual = 'pergunta' in cena ? cena.pergunta : null;
  const ultima = n === cenas.length;
  const porId = useMemo(() => new Map<string, { p: Personagem; cor: number }>(personagens.map((p, i) => [p.id, { p, cor: i }])), [personagens]);

  // antes de cada fala de personagem aparecer, três pontinhos "digitando" por um instante (fora para quem pediu menos movimento)
  const reduzido = useMovimentoReduzido();
  const [digitando, setDigitando] = useState(false);
  useEffect(() => {
    const falaDeAlguem = !('pergunta' in cena) && cena.quem !== 'narrador';
    if (reduzido || n === 1 || !falaDeAlguem) {
      setDigitando(false);
      return;
    }
    setDigitando(true);
    const t = setTimeout(() => setDigitando(false), 380);
    return () => clearTimeout(t);
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  const verificar = useCallback(
    (r: Resultado) => {
      if (verificado) return;
      setVerificado(true);
      setRespondidas((m) => ({ ...m, [n - 1]: r }));
    },
    [verificado, n]
  );

  const concluir = useCallback(
    (todas: Record<number, Resultado>) => {
      if (salvou.current) return;
      salvou.current = true;
      const acertos = Object.values(todas).filter((r) => r.correto).length;
      const xp = acertos * 10 + (acertos === totalPerguntas ? 10 : 0);
      const precisao = Math.round((acertos / totalPerguntas) * 100);
      const { xpAntes, primeiroDoDia } = fotoAntes();
      const p = registrarLicao(`${trilha.id}/${historia.id}`, xp, precisao);
      setResumo({ xp, acertos, total: totalPerguntas, precisao, sequencia: sequenciaAtual(p), xpAntes, primeiroDoDia });
      trackEvent('caplingo_licao_concluida', { licao: `${trilha.id}/${historia.id}`, precisao });
    },
    [totalPerguntas, trilha.id, historia.id]
  );

  const continuar = useCallback(() => {
    if (perguntaAtual && !verificado) return;
    if (ultima) return concluir(respondidas);
    setN((v) => v + 1);
    setRes(null);
    setVerificado(false);
  }, [perguntaAtual, verificado, ultima, concluir, respondidas]);

  // ligar pares corrige sozinho
  useEffect(() => {
    if (res?.auto && res.pronto) verificar(res);
  }, [res, verificar]);

  // Enter verifica e continua
  useEffect(() => {
    if (resumo) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      if (!perguntaAtual || verificado) continuar();
      else if (res?.pronto) verificar(res);
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [resumo, perguntaAtual, verificado, res, verificar, continuar]);

  // a cena nova aparece sempre à vista
  useEffect(() => {
    const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    fimDaConversa.current?.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth', block: 'end' });
  }, [n, verificado]);

  const sair = () => {
    if (n > 1 && !window.confirm('Sair da história? O ponto em que você parou não fica guardado.')) return;
    navigate(voltar);
  };

  if (resumo) {
    const estrelas = resumo.precisao >= 100 ? 3 : resumo.precisao >= 80 ? 2 : 1;
    return (
      <Tela>
        <ConviteConta ativo atraso={3200} />
        <ResumoMissao
          titulo="História concluída!"
          subtitulo={historia.titulo}
          xpAntes={resumo.xpAntes}
          xpGanho={resumo.xp}
          estrelas={estrelas}
          meio={{ rotulo: 'acertos de cara', ate: resumo.acertos, formato: (v) => `${v} de ${resumo.total}` }}
          perfeita={resumo.acertos === resumo.total}
          sequencia={resumo.sequencia}
          primeiroDoDia={resumo.primeiroDoDia}
          baixoDesempenho={resumo.precisao < 50}
        >
          {proxima && (
            <Button asChild size="lg">
              <Link to={`/caplingo/${trilha.id}/${proxima.id}${liberado ? '?liberar' : ''}`}>Próxima: {proxima.titulo}</Link>
            </Button>
          )}
          <Button size="lg" variant="outline" onClick={lerDeNovo}>
            Ler de novo
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to={voltar}>Voltar à trilha</Link>
          </Button>
        </ResumoMissao>
      </Tela>
    );
  }

  const progresso = (n / cenas.length) * 100;

  return (
    <Tela>
      <header className="flex items-center gap-4 py-4">
        <button type="button" onClick={sair} aria-label="Sair da história" className="text-muted-foreground hover:text-foreground">
          <X className="h-7 w-7" />
        </button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(progresso)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-violet-500 transition-all duration-500" style={{ width: `${Math.max(progresso, 4)}%` }} />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-1 pb-56 pt-2">
        <h1 className="mb-5 text-center text-lg font-extrabold">📖 {historia.titulo}</h1>
        <div className="space-y-4">
          {cenas.slice(0, n).map((c, i) => {
            if ('pergunta' in c) {
              const r = respondidas[i];
              if (i === n - 1) {
                return (
                  <div key={i} className="rounded-3xl border-2 border-violet-200 bg-card p-4 sm:p-5">
                    <PerguntaJogo key={i} q={c.pergunta} travado={verificado} onMudar={setRes} />
                    {!verificado && c.pergunta.dica && <p className="mt-6 text-sm text-muted-foreground">💡 {c.pergunta.dica}</p>}
                  </div>
                );
              }
              return (
                <p key={i} className={cn('rounded-2xl px-3 py-2 text-center text-sm font-semibold break-words', r?.correto ? 'bg-green-100 text-green-900' : 'bg-red-100 text-red-900')}>
                  {r?.correto ? '✅ Você acertou' : `❌ Resposta certa: ${r?.certa ?? r?.troca ?? r?.detalhe ?? ''}`}
                </p>
              );
            }
            const quem = porId.get(c.quem);
            if (!quem || quem.p.id === 'narrador') {
              return (
                <p key={i} className="cap-aparece px-4 text-center text-base italic text-muted-foreground break-words">
                  {c.texto}
                </p>
              );
            }
            const escrevendo = digitando && i === n - 1;
            return (
              <div key={i} className="cap-aparece flex items-end gap-2">
                <Rosto id={quem.p.id} emoji={quem.p.emoji} />
                <div className={cn('min-w-0 max-w-[85%] rounded-2xl rounded-bl-sm px-4 py-2', BALOES[quem.cor % BALOES.length])}>
                  <p className="text-xs font-bold opacity-70">{quem.p.nome}</p>
                  {escrevendo ? (
                    <p className="flex h-6 items-center gap-1" aria-label={`${quem.p.nome} está escrevendo`}>
                      {[0, 1, 2].map((k) => (
                        <span key={k} className="cap-ponto h-2 w-2 rounded-full bg-current" style={{ animationDelay: `${k * 150}ms` }} />
                      ))}
                    </p>
                  ) : (
                    <p className="break-words">{c.texto}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div ref={fimDaConversa} />
      </main>

      <footer
        className={cn(
          'fixed inset-x-0 bottom-0 border-t-2 px-4 py-4',
          !perguntaAtual || !verificado ? 'bg-background' : cn('cap-sobe', res?.correto ? 'border-green-300 bg-green-100' : 'border-red-300 bg-red-100')
        )}
      >
        <div className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {perguntaAtual && verificado && res ? (
            <div className={`flex items-start gap-3 ${res.correto ? 'text-green-900' : 'text-red-900'}`} role="status">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white">
                <IconeResultado certo={res.correto} />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-extrabold">{res.correto ? 'Muito bem!' : 'Quase lá!'}</p>
                {res.troca && <p className="text-sm font-semibold break-words">Troca certa: {res.troca}</p>}
                {!res.correto && res.certa && <p className="text-sm break-words">Resposta certa: {res.certa}</p>}
                {perguntaAtual.explicacao && <p className="mt-1 max-h-24 overflow-y-auto text-sm break-words">{perguntaAtual.explicacao}</p>}
              </div>
            </div>
          ) : (
            <span />
          )}
          {perguntaAtual && !verificado ? (
            <Button size="lg" disabled={!res?.pronto || res.auto} onClick={() => res && verificar(res)} className="sm:min-w-40">
              Verificar
            </Button>
          ) : (
            <Button
              size="lg"
              onClick={continuar}
              className={cn('sm:min-w-40', perguntaAtual && (res?.correto ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'))}
            >
              {ultima ? 'Ver resultado' : 'Continuar'}
            </Button>
          )}
        </div>
      </footer>
    </Tela>
  );
};

// Criança da equipe: foto cartoon do site. Sem foto (ou se ela não carregar), cai no emoji do personagem.
const Rosto = ({ id, emoji }: { id: string; emoji: string }) => {
  const foto = fotoDaCrianca(id);
  const [falhou, setFalhou] = useState(false);
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-xl" aria-hidden>
      {foto && !falhou ? <img src={foto} alt="" onError={() => setFalhou(true)} className="h-full w-full object-cover" draggable={false} /> : emoji}
    </span>
  );
};

const BALOES = ['bg-sky-100 text-sky-950', 'bg-amber-100 text-amber-950', 'bg-pink-100 text-pink-950', 'bg-emerald-100 text-emerald-950', 'bg-violet-100 text-violet-950'];

export default CapLingoHistoria;
