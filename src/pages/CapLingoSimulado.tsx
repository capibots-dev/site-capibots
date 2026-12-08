import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PerguntaJogo, type Resultado } from '@/components/caplingo/Perguntas';
import { Placar, Tela } from '@/components/caplingo/Comum';
import { Confete } from '@/components/caplingo/Confete';
import { ContadorAnimado } from '@/components/caplingo/ContadorAnimado';
import { Mascote } from '@/components/caplingo/Mascote';
import { useMovimentoReduzido } from '@/hooks/useMovimentoReduzido';
import { usePageMeta } from '@/hooks/usePageMeta';
import { trackEvent } from '@/lib/analytics';
import {
  SIMULADO_POR_TRILHA,
  TRILHAS,
  formatarTempo,
  registrarSimulado,
  registrarTentativa,
  simuladoDisponivel,
  sortearSimulado,
  trilhaDe,
  type Item,
  type ResultadoSimulado,
} from '@/lib/caplingo';

const meta = { title: 'CapLingo', description: 'Jogos para a equipe Capibots treinar as perguntas da banca.', noindex: true };

type Resposta = { item: Item; correto: boolean; resposta: string; certa: string };

const enunciadoDe = (item: Item) => {
  const q = item.q;
  if (q.tipo === 'cartao') return `Cartão: o que tem no verso de "${q.frente}"?`;
  return q.tipo === 'lacunas' ? q.texto.replace(/___/g, '____') : q.tipo === 'erro' ? q.enunciado ?? 'Toque na parte errada.' : q.enunciado;
};

// Barra que cresce de 0 até o valor depois de um pequeno atraso (sem movimento, já aparece cheia)
const BarraCrescente = ({ fracao, atraso }: { fracao: number; atraso: number }) => {
  const reduzido = useMovimentoReduzido();
  const [cheia, setCheia] = useState(reduzido);
  useEffect(() => {
    if (reduzido) return;
    const t = setTimeout(() => setCheia(true), atraso);
    return () => clearTimeout(t);
  }, [atraso, reduzido]);
  return (
    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
      <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-700 ease-out" style={{ width: cheia ? `${fracao * 100}%` : '0%' }} />
    </div>
  );
};

const CapLingoSimulado = () => {
  usePageMeta(meta);
  const [busca] = useSearchParams();
  const voltar = `/caplingo${busca.has('liberar') ? '?liberar' : ''}`;
  const [fase, setFase] = useState<'inicio' | 'prova' | 'resultado'>('inicio');
  const [itens, setItens] = useState<Item[]>([]);
  const [indice, setIndice] = useState(0);
  const [res, setRes] = useState<Resultado | null>(null);
  const [respostas, setRespostas] = useState<Resposta[]>([]);
  const [segundos, setSegundos] = useState(0);
  const [resultado, setResultado] = useState<{ dados: ResultadoSimulado; xp: number } | null>(null);
  const inicioEm = useRef(0);
  const salvou = useRef(false);

  const total = itens.length;
  const disponivel = useMemo(simuladoDisponivel, []);

  const comecar = () => {
    setItens(sortearSimulado());
    setIndice(0);
    setRes(null);
    setRespostas([]);
    setSegundos(0);
    salvou.current = false;
    inicioEm.current = Date.now();
    setFase('prova');
  };

  // cronômetro crescente: só informa, não encerra a prova
  useEffect(() => {
    if (fase !== 'prova') return;
    const t = setInterval(() => setSegundos(Math.round((Date.now() - inicioEm.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [fase]);

  const responder = () => {
    if (!res?.pronto) return;
    const item = itens[indice];
    registrarTentativa(item.chave, res.correto);
    const novas = [...respostas, { item, correto: res.correto, resposta: res.resposta ?? '', certa: res.certa ?? res.detalhe ?? '' }];
    setRespostas(novas);
    setRes(null);
    if (indice + 1 < total) {
      setIndice(indice + 1);
    } else {
      finalizar(novas);
    }
  };

  const finalizar = (lista: Resposta[]) => {
    if (salvou.current) return;
    salvou.current = true;
    const tempo = Math.round((Date.now() - inicioEm.current) / 1000);
    const dados: ResultadoSimulado = {
      data: new Date().toISOString().slice(0, 10),
      total: lista.filter((r) => r.correto).length,
      de: lista.length,
      segundos: tempo,
      porTrilha: TRILHAS.map((t) => {
        const dela = lista.filter((r) => r.item.trilhaId === t.id);
        return { trilhaId: t.id, acertos: dela.filter((r) => r.correto).length, total: dela.length };
      }),
    };
    const { xp } = registrarSimulado(dados);
    setSegundos(tempo);
    setResultado({ dados, xp });
    setFase('resultado');
    trackEvent('caplingo_simulado_concluido', { nota: dados.total });
  };

  // Enter responde
  useEffect(() => {
    if (fase !== 'prova') return;
    const aoTeclar = (e: KeyboardEvent) => e.key === 'Enter' && res?.pronto && responder();
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, res, indice, respostas]);

  if (!disponivel) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg">O Simulado precisa de pelo menos {SIMULADO_POR_TRILHA} perguntas (sem ligar pares) em cada trabalho.</p>
        <Button asChild>
          <Link to={voltar}>Voltar ao CapLingo</Link>
        </Button>
      </div>
    );
  }

  if (fase === 'inicio') {
    return (
      <Tela>
        <div className="flex flex-col items-center gap-6 py-16 text-center">
          <Mascote pose="mascoteEstudando" className="cap-respira h-36 w-auto" />
          <h1 className="text-3xl font-extrabold text-primary">Simulado da banca</h1>
          <ul className="max-w-sm space-y-2 text-left text-muted-foreground">
            <li>📋 {SIMULADO_POR_TRILHA * TRILHAS.length} perguntas, {SIMULADO_POR_TRILHA} de cada trabalho.</li>
            <li>🙈 Sem vidas e sem ver se acertou. O resultado vem no fim.</li>
            <li>⏱️ O tempo só informa, não encerra a prova.</li>
            <li>🚪 Se sair no meio, a tentativa é descartada.</li>
          </ul>
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={comecar}>
              Começar
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to={voltar}>Voltar</Link>
            </Button>
          </div>
        </div>
      </Tela>
    );
  }

  if (fase === 'resultado' && resultado) {
    const { dados } = resultado;
    const menor = Math.min(...dados.porTrilha.map((t) => t.acertos / Math.max(t.total, 1)));
    const maior = Math.max(...dados.porTrilha.map((t) => t.acertos / Math.max(t.total, 1)));
    const reforcar = (t: { acertos: number; total: number }) => menor < maior && t.acertos / Math.max(t.total, 1) === menor;
    const nome = (id: string) => trilhaDe(id)?.sigla ?? trilhaDe(id)?.titulo ?? id;
    const fracas = dados.porTrilha.filter(reforcar);

    return (
      <Tela>
        <div className="flex flex-col items-center gap-6 py-10 text-center">
          {dados.total === dados.de && <Confete />}
          <Mascote pose={dados.total === dados.de ? 'mascoteTrofeu' : dados.total / dados.de >= 0.7 ? 'mascoteMedalha' : 'mascoteJoinha'} className="cap-pop h-40 w-auto" />
          <h1 className="text-3xl font-extrabold text-primary">Resultado do simulado</h1>
          <div className="grid w-full max-w-sm grid-cols-3 gap-3">
            <Placar rotulo="Nota" valor={<ContadorAnimado ate={dados.total} duracao={900} formato={(n) => `${n} de ${dados.de}`} />} cor="text-green-600" />
            <Placar rotulo="Tempo" valor={formatarTempo(dados.segundos)} cor="text-sky-600" />
            <Placar rotulo="XP" valor={resultado.xp ? `+${resultado.xp}` : '0'} cor="text-yellow-600" />
          </div>
          {!resultado.xp && <p className="-mt-3 text-xs text-muted-foreground">O XP vale só no primeiro simulado do dia.</p>}

          <section className="w-full max-w-md text-left">
            <h2 className="mb-2 text-lg font-bold">Nota por trabalho</h2>
            <ul className="space-y-2">
              {dados.porTrilha.map((t, i) => (
                <li key={t.trilhaId} className={`cap-aparece rounded-xl border-2 p-3 ${reforcar(t) ? 'border-orange-400 bg-orange-50' : ''}`} style={{ animationDelay: `${300 + i * 250}ms` }}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      {trilhaDe(t.trilhaId)?.emoji} {nome(t.trilhaId)}
                    </span>
                    <span className="font-extrabold">
                      {t.acertos} de {t.total}
                      {reforcar(t) && <span className="ml-2 text-xs font-bold text-orange-700">reforçar</span>}
                    </span>
                  </div>
                  <BarraCrescente fracao={t.acertos / Math.max(t.total, 1)} atraso={500 + i * 250} />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted-foreground">
              {fracas.length > 0
                ? `Para reforçar: ${fracas.map((t) => trilhaDe(t.trilhaId)?.titulo).join(' e ')}.`
                : dados.total === dados.de
                  ? 'Nota máxima em todos os trabalhos. Mandou bem!'
                  : 'Os trabalhos ficaram parelhos. Revise as perguntas erradas abaixo.'}
            </p>
          </section>

          {respostas.some((r) => !r.correto) && (
            <section className="w-full max-w-xl text-left">
              <h2 className="mb-2 text-lg font-bold">Para rever</h2>
              {TRILHAS.map((t) => {
                const erradas = respostas.filter((r) => !r.correto && r.item.trilhaId === t.id);
                if (erradas.length === 0) return null;
                return (
                  <div key={t.id} className="mb-4">
                    <h3 className="mb-2 font-semibold text-muted-foreground">
                      {t.emoji} {t.titulo}
                    </h3>
                    <ul className="space-y-2">
                      {erradas.map((r, i) => (
                        <li key={i} className="rounded-xl border-2 border-red-200 bg-red-50 p-3 text-sm">
                          <p className="font-semibold break-words">{enunciadoDe(r.item)}</p>
                          <p className="mt-1 text-red-800 break-words">Sua resposta: {r.resposta || '(sem resposta)'}</p>
                          <p className="text-green-800 break-words">Resposta certa: {r.certa}</p>
                          {r.item.q.explicacao && <p className="mt-1 text-muted-foreground break-words">{r.item.q.explicacao}</p>}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </section>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            {respostas.some((r) => !r.correto) && (
              <Button asChild size="lg">
                <Link to={`/caplingo/erros${busca.has('liberar') ? '?liberar' : ''}`}>Treinar os erros</Link>
              </Button>
            )}
            <Button asChild size="lg" variant="outline">
              <Link to={voltar}>Voltar ao início</Link>
            </Button>
          </div>
        </div>
      </Tela>
    );
  }

  const item = itens[indice];
  if (!item) return null;
  const primeiroDoBloco = indice % SIMULADO_POR_TRILHA === 0;
  const trilha = trilhaDe(item.trilhaId);

  return (
    <Tela>
      <header className="flex items-center gap-4 py-4">
        <Link
          to={voltar}
          aria-label="Sair do simulado"
          onClick={(e) => {
            if (!window.confirm('Sair agora? A tentativa será descartada.')) e.preventDefault();
          }}
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="h-7 w-7" />
        </Link>
        <div className="flex-1 text-center font-bold">
          {indice + 1} de {total}
        </div>
        <div className="w-14 text-right font-mono text-sm text-muted-foreground" aria-label="Tempo gasto">
          {formatarTempo(segundos)}
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-1 pb-40 pt-2">
        {primeiroDoBloco && (
          <div className="mb-6 rounded-2xl border-2 border-sky-300 bg-sky-50 p-3 text-center font-bold text-sky-900">
            {trilha?.emoji} Começa o bloco de {trilha?.titulo}
          </div>
        )}
        {!primeiroDoBloco && (
          <p className="mb-4 text-sm font-semibold text-muted-foreground">
            {trilha?.emoji} {trilha?.titulo}
          </p>
        )}
        <PerguntaJogo key={indice} q={item.q} travado={false} onMudar={setRes} />
      </main>

      <footer className="fixed inset-x-0 bottom-0 border-t-2 bg-background px-4 py-4">
        <div className="mx-auto flex max-w-2xl justify-end">
          <Button size="lg" disabled={!res?.pronto} onClick={responder} className="w-full sm:w-auto sm:min-w-40">
            {indice + 1 === total ? 'Responder e ver o resultado' : 'Responder'}
          </Button>
        </div>
      </footer>
    </Tela>
  );
};

export default CapLingoSimulado;
