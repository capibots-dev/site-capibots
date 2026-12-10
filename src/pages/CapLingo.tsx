import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Check, ClipboardCheck, Lock, Map as MapaIcone, RotateCcw, Star, Swords, Trophy, Zap } from 'lucide-react';
import { AppShell } from '@/components/caplingo/AppShell';
import { Button } from '@/components/ui/button';
import { IconeAnim } from '@/components/caplingo/Mascote';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  CARTOES_PARA_BARALHO,
  INDICE,
  RELAMPAGO_MINIMO,
  SIMULADO_POR_TRILHA,
  TRILHAS,
  cartoesDaUnidade,
  cartoesDestravados,
  dia,
  ehHistoria,
  elegiveisRelampago,
  estrelas,
  lerProgresso,
  lerEventoDaCapa,
  limparRegistros,
  listaDeErros,
  simuladoDisponivel,
  unidadeAberta,
  type Unidade,
} from '@/lib/caplingo';
import { cn } from '@/lib/utils';

const meta = {
  title: 'CapLingo',
  description: 'Jogos para a equipe Capibots treinar as perguntas da banca.',
  noindex: true,
};

const CORES = {
  orange: ['border-orange-300 bg-orange-50 hover:bg-orange-100', 'bg-orange-500'],
  yellow: ['border-yellow-300 bg-yellow-50 hover:bg-yellow-100', 'bg-yellow-500'],
  sky: ['border-sky-300 bg-sky-50 hover:bg-sky-100', 'bg-sky-500'],
  red: ['border-red-300 bg-red-50 hover:bg-red-100', 'bg-red-500'],
  green: ['border-green-300 bg-green-50 hover:bg-green-100', 'bg-green-500'],
  violet: ['border-violet-300 bg-violet-50 hover:bg-violet-100', 'bg-violet-500'],
} as const;

const Atalho = ({ to, icone, titulo, texto, cor }: { to: string; icone: React.ReactNode; titulo: string; texto: string; cor: keyof typeof CORES }) => (
  <Link to={to} className={cn('flex items-center gap-4 rounded-3xl border-2 border-b-4 p-4 transition active:translate-y-0.5', CORES[cor][0])}>
    <span className={cn('flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white', CORES[cor][1])}>{icone}</span>
    <span className="min-w-0">
      <span className="block text-lg font-extrabold leading-tight">{titulo}</span>
      <span className="block text-sm text-muted-foreground">{texto}</span>
    </span>
  </Link>
);

const CapLingo = () => {
  usePageMeta(meta);
  const [janela, setJanela] = useState<{ trilhaId: string; unidade: Unidade } | null>(null);
  const [busca] = useSearchParams();
  // ?liberar abre todas as unidades (para quem está revisando o conteúdo)
  const liberado = busca.has('liberar');
  // registros de perguntas que saíram do conteúdo são apagados ao abrir
  const progresso = useMemo(() => {
    limparRegistros();
    return lerProgresso();
  }, []);
  const total = INDICE.length;
  const sufixo = liberado ? '?liberar' : '';
  // o que acabou de mudar na última missão (unidade concluída, unidade liberada): anima uma vez e some
  const evento = useMemo(() => lerEventoDaCapa(), []);
  const erros = listaDeErros(progresso, liberado).length;
  const relampago = elegiveisRelampago(progresso, liberado).length >= RELAMPAGO_MINIMO;
  const simulado = simuladoDisponivel();
  const ultimo = progresso.simulado.ultimo;

  return (
    <AppShell>
      <div className="mb-6 flex flex-col items-center text-center">
        <img src="/caplingo/logo.png" alt="CapLingo: aprendizado dos Capibots" className="h-44 w-auto" draggable={false} />
        <p className="mt-2 text-muted-foreground">Responda, erre, tente de novo. Todo dia um pouquinho.</p>
      </div>

        <div className="mb-10 grid gap-3 sm:grid-cols-2">
          <Atalho to={`/caplingo/mapa${sufixo}`} icone={<MapaIcone className="h-7 w-7" />} titulo="Mapa de cobertura" texto="Veja o que você já domina e onde falta treinar." cor="green" />
          <Atalho
            to={`/caplingo/placar${sufixo}`}
            icone={<Trophy className="h-7 w-7" />}
            titulo="Placar da Capibots"
            texto={progresso.jogador ? `Você é ${progresso.jogador.apelido}. Veja quem lidera.` : 'Escolha um apelido e dispute pontos com a turma.'}
            cor="violet"
          />
          {total >= 5 && (
            <Atalho to={`/caplingo/desafio${sufixo}`} icone={<Swords className="h-7 w-7" />} titulo="Desafio da banca" texto="10 perguntas sorteadas de todas as trilhas, com correção na hora." cor="orange" />
          )}
          {relampago && (
            <Atalho
              to={`/caplingo/relampago${sufixo}`}
              icone={<Zap className="h-7 w-7" />}
              titulo={`Relâmpago${progresso.relampago.recorde > 0 ? ` (recorde ${progresso.relampago.recorde})` : ''}`}
              texto="60 segundos de verdadeiro ou falso e múltipla escolha. Aquecimento rápido."
              cor="yellow"
            />
          )}
          {simulado && (
            <Atalho
              to={`/caplingo/simulado${sufixo}`}
              icone={<ClipboardCheck className="h-7 w-7" />}
              titulo={`Simulado da banca${ultimo ? ` (último: ${ultimo.total} de ${ultimo.de})` : ''}`}
              texto={`${SIMULADO_POR_TRILHA * TRILHAS.length} perguntas sem correção durante a prova. A nota vem no fim, por trabalho.`}
              cor="sky"
            />
          )}
          {erros > 0 && (
            <Atalho
              to={`/caplingo/erros${sufixo}`}
              icone={<RotateCcw className="h-7 w-7" />}
              titulo={`Treino dos erros (${erros})`}
              texto="Uma lição só com o que você mais errou."
              cor="red"
            />
          )}
        </div>

        {TRILHAS.length === 0 && <p className="text-muted-foreground">Ainda não há trilhas cadastradas.</p>}

        <div className="space-y-12">
          {TRILHAS.map((trilha) => (
            <section key={trilha.id} aria-labelledby={`t-${trilha.id}`}>
              <div className="mb-5 flex items-center gap-3">
                <span className="text-4xl" aria-hidden>
                  {trilha.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 id={`t-${trilha.id}`} className="text-xl font-extrabold">
                    {trilha.titulo}
                  </h2>
                  <p className="text-sm text-muted-foreground">{trilha.descricao}</p>
                </div>
                {cartoesDestravados(trilha, progresso, liberado).length >= CARTOES_PARA_BARALHO ? (
                  <Button asChild size="sm" variant="outline" className="shrink-0">
                    <Link to={`/caplingo/jogos/${trilha.id}${sufixo}`}>🎮 Jogos</Link>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" disabled className="shrink-0" title="Destrave um baralho de cartões para jogar.">
                    🎮 Jogos
                  </Button>
                )}
              </div>
              <ol className="space-y-4">
                {trilha.unidades.map((unidade, i) => {
                  const chaveUnidade = `${trilha.id}/${unidade.id}`;
                  const dados = progresso.unidades[chaveUnidade];
                  const aberta = unidadeAberta(trilha, i, progresso, liberado);
                  const estrelasGanhas = estrelas(dados);
                  const feita = !!dados?.vezes;
                  const historia = ehHistoria(unidade);
                  const totalCartoes = cartoesDaUnidade(unidade).length;
                  // unidade com cartões ou história abre uma janelinha; as demais vão direto para a lição
                  const comJanela = historia || totalCartoes >= CARTOES_PARA_BARALHO;
                  // zigue-zague, como a trilha do Duolingo
                  const desloc = ['ml-0', 'ml-8', 'ml-16', 'ml-8'][i % 4];
                  const cartao = (
                    <div className={cn('flex items-center gap-4', desloc)}>
                      <span
                        className={cn(
                          'relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-b-4 text-white',
                          !aberta ? 'border-gray-400 bg-gray-300' : feita ? 'border-yellow-600 bg-yellow-400' : historia ? 'border-violet-700 bg-violet-500' : 'border-green-700 bg-green-500',
                          evento?.concluida === chaveUnidade && 'cap-pop',
                          evento?.liberada === chaveUnidade && 'cap-destaque'
                        )}
                      >
                        {!aberta ? <Lock className="h-7 w-7" /> : feita ? <Check className="h-8 w-8" /> : historia ? <BookOpen className="h-8 w-8" /> : <Star className="h-8 w-8 fill-white" />}
                        {evento?.liberada === chaveUnidade && <IconeAnim nome="cadeadoAberto" className="cap-abre pointer-events-none absolute -top-2 left-1/2 h-12 w-12 -translate-x-1/2" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-bold">
                          {historia && <span className="mr-1.5 rounded-full bg-violet-100 px-2 py-0.5 align-middle text-xs font-bold text-violet-800">História</span>}
                          {unidade.titulo}
                        </span>
                        {unidade.descricao && <span className="block text-sm text-muted-foreground">{unidade.descricao}</span>}
                        {feita && (
                          <span className="mt-1 flex gap-0.5" aria-label={`${estrelasGanhas} de 3 estrelas`}>
                            {[1, 2, 3].map((n) => (
                              <Star key={n} className={cn('h-4 w-4', n <= estrelasGanhas ? 'fill-yellow-400 text-yellow-500' : 'text-muted-foreground/30')} />
                            ))}
                          </span>
                        )}
                      </span>
                    </div>
                  );
                  return (
                    <li key={unidade.id}>
                      {aberta && comJanela ? (
                        <button type="button" onClick={() => setJanela({ trilhaId: trilha.id, unidade })} className="block w-full rounded-2xl p-2 text-left hover:bg-muted">
                          {cartao}
                        </button>
                      ) : aberta ? (
                        <Link to={`/caplingo/${trilha.id}/${unidade.id}${sufixo}`} className="block rounded-2xl p-2 hover:bg-muted">
                          {cartao}
                        </Link>
                      ) : (
                        <div className="rounded-2xl p-2 opacity-70" aria-disabled>
                          {cartao}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>

        <Dialog open={!!janela} onOpenChange={(aberto) => !aberto && setJanela(null)}>
          <DialogContent className="max-w-sm">
            {janela && (
              <>
                <DialogHeader>
                  <DialogTitle>{janela.unidade.titulo}</DialogTitle>
                  <DialogDescription>{janela.unidade.descricao ?? (ehHistoria(janela.unidade) ? 'Uma história curta com perguntas no meio.' : 'Escolha como quer estudar.')}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-3">
                  {ehHistoria(janela.unidade) ? (
                    <Button asChild size="lg">
                      <Link to={`/caplingo/${janela.trilhaId}/${janela.unidade.id}${sufixo}`}>Ler história</Link>
                    </Button>
                  ) : (
                    <>
                      <Button asChild size="lg">
                        <Link to={`/caplingo/${janela.trilhaId}/${janela.unidade.id}${sufixo}`}>Começar lição</Link>
                      </Button>
                      <Button asChild size="lg" variant="outline">
                        <Link to={`/caplingo/${janela.trilhaId}/${janela.unidade.id}/cartoes${sufixo}`}>
                          Cartões ({cartoesDaUnidade(janela.unidade).length})
                          {progresso.baralhos[`${janela.trilhaId}/${janela.unidade.id}`] === dia() && (
                            <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-800">Estudado hoje</span>
                          )}
                        </Link>
                      </Button>
                    </>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

      <p className="mt-12 text-center text-xs text-muted-foreground">Seu progresso fica salvo só neste aparelho.</p>
    </AppShell>
  );
};

export default CapLingo;
