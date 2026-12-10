import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tela } from '@/components/caplingo/Comum';
import { usePageMeta } from '@/hooks/usePageMeta';
import { CARTOES_PARA_BARALHO, MINIMO_MEMORIA, TRILHAS, formatarTempo, cartoesDestravados, cartoesParaMemoria, lerProgresso, palavrasDeJogo, recordeDoJogo } from '@/lib/caplingo';
import { cn } from '@/lib/utils';

const meta = { title: 'Jogos | CapLingo', description: 'Joguinhos com os cartões da trilha.', noindex: true };

const CapLingoJogos = () => {
  usePageMeta(meta);
  const { trilha: trilhaId } = useParams();
  const [busca] = useSearchParams();
  const sufixo = busca.has('liberar') ? '?liberar' : '';
  const trilha = TRILHAS.find((t) => t.id === trilhaId);

  if (!trilha) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg">Essa trilha não existe.</p>
        <Button asChild>
          <Link to={`/caplingo${sufixo}`}>Voltar ao CapLingo</Link>
        </Button>
      </div>
    );
  }

  const progresso = lerProgresso();
  // só conta cartões de baralhos (unidades com pelo menos 2 cartões) já destravados
  const cartoes = cartoesDestravados(trilha, progresso, busca.has('liberar'));
  const semBaralho = cartoes.length < CARTOES_PARA_BARALHO;
  const memoria = cartoesParaMemoria(cartoes).length;
  const palavras = palavrasDeJogo(cartoes).length;

  type Jogo = { id: string; nome: string; emoji: string; descricao: string; para?: string; motivo?: string; recorde?: string };
  const recMemoria = [4, 6].map((n) => ({ n, v: recordeDoJogo(`memoria-${n}`, trilha.id) })).filter((r) => r.v);
  const jogos: Jogo[] = [
    {
      id: 'memoria',
      nome: 'Jogo da memória',
      emoji: '🃏',
      descricao: 'Ache os pares frente e verso.',
      para: `/caplingo/jogos/${trilha.id}/memoria${sufixo}`,
      motivo: semBaralho ? 'Destrave um baralho de cartões para jogar.' : memoria < MINIMO_MEMORIA ? `Precisa de ${MINIMO_MEMORIA} cartões; esta trilha tem ${memoria}.` : undefined,
      recorde: recMemoria.length ? `Recorde: ${recMemoria.map((r) => `${r.v} jogadas (${r.n} pares)`).join(' · ')}` : undefined,
    },
    {
      id: 'forca',
      nome: 'Forca',
      emoji: '🤖',
      descricao: 'Descubra a palavra pela dica, antes de a capivara perder as peças.',
      para: `/caplingo/jogos/${trilha.id}/forca${sufixo}`,
      motivo: semBaralho ? 'Destrave um baralho de cartões para jogar.' : palavras < 1 ? 'Precisa de 1 palavra; esta trilha tem 0.' : undefined,
      recorde: recordeDoJogo('forca', trilha.id) ? `Recorde: ${recordeDoJogo('forca', trilha.id)} de 5 palavras` : undefined,
    },
    {
      id: 'embaralhada',
      nome: 'Palavra embaralhada',
      emoji: '🔀',
      descricao: 'Forme as palavras em 90 segundos.',
      para: `/caplingo/jogos/${trilha.id}/embaralhada${sufixo}`,
      motivo: semBaralho ? 'Destrave um baralho de cartões para jogar.' : palavras < 1 ? 'Precisa de 1 palavra; esta trilha tem 0.' : undefined,
      recorde: recordeDoJogo('embaralhada', trilha.id) ? `Recorde: ${recordeDoJogo('embaralhada', trilha.id)} palavras` : undefined,
    },
    {
      id: 'caca',
      nome: 'Caça-palavras',
      emoji: '🔎',
      descricao: 'Ache as palavras escondidas na grade.',
      para: `/caplingo/jogos/${trilha.id}/caca${sufixo}`,
      motivo: semBaralho ? 'Destrave um baralho de cartões para jogar.' : palavras < 4 ? `Precisa de 4 palavras; esta trilha tem ${palavras}.` : undefined,
      recorde: recordeDoJogo('caca', trilha.id) ? `Recorde: ${formatarTempo(recordeDoJogo('caca', trilha.id))}` : undefined,
    },
    {
      id: 'cruzadas',
      nome: 'Palavras cruzadas',
      emoji: '✏️',
      descricao: 'Complete a cruzadinha com as dicas.',
      para: `/caplingo/jogos/${trilha.id}/cruzadas${sufixo}`,
      motivo: semBaralho ? 'Destrave um baralho de cartões para jogar.' : palavras < 4 ? `Precisa de 4 palavras; esta trilha tem ${palavras}.` : undefined,
      recorde: recordeDoJogo('cruzadas', trilha.id) ? `Recorde sem dicas: ${formatarTempo(recordeDoJogo('cruzadas', trilha.id))}` : undefined,
    },
  ];

  return (
    <Tela>
      <header className="flex items-center gap-3 py-4">
        <Link to={`/caplingo${sufixo}`} aria-label="Voltar ao CapLingo" className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-7 w-7" />
        </Link>
        <h1 className="text-xl font-extrabold">
          <span aria-hidden>{trilha.emoji} </span>
          Jogos · {trilha.titulo}
        </h1>
      </header>
      <p className="mb-4 text-sm text-muted-foreground">Os jogos usam os cartões dos baralhos já destravados. Cada um dá 5 XP nas 3 primeiras partidas do dia, mas não dá estrela nem mexe no Treino dos erros.</p>
      <ul className="mx-auto max-w-xl space-y-3 pb-10">
        {jogos.map((j) => {
          const corpo = (
            <>
              <span className="text-3xl" aria-hidden>
                {j.emoji}
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block font-extrabold">{j.nome}</span>
                {j.motivo ? (
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    {j.motivo}
                  </span>
                ) : (
                  <>
                    <span className="block text-sm text-muted-foreground">{j.descricao}</span>
                    {j.recorde && <span className="block text-xs font-bold text-orange-600">{j.recorde}</span>}
                  </>
                )}
              </span>
            </>
          );
          const base = 'flex items-center gap-4 rounded-2xl border-2 border-b-4 p-4';
          return (
            <li key={j.id}>
              {j.motivo || !j.para ? (
                <div className={cn(base, 'border-muted bg-muted/60 text-muted-foreground')} aria-disabled>
                  {corpo}
                </div>
              ) : (
                <Link to={j.para} className={cn(base, 'border-orange-300 bg-orange-50 hover:bg-orange-100')}>
                  {corpo}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </Tela>
  );
};

export default CapLingoJogos;
