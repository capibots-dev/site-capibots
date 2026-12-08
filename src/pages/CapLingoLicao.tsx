import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { IconeResultado, PerguntaJogo, type Resultado } from '@/components/caplingo/Perguntas';
import { Tela } from '@/components/caplingo/Comum';
import { CoracaoVidas } from '@/components/caplingo/CoracaoVidas';
import { IconeAnim, Mascote } from '@/components/caplingo/Mascote';
import { ResumoMissao } from '@/components/caplingo/ResumoMissao';
import { ConviteConta } from '@/components/caplingo/ConviteConta';
import CapLingoHistoria from '@/pages/CapLingoHistoria';
import { usePageMeta } from '@/hooks/usePageMeta';
import { trackEvent } from '@/lib/analytics';
import {
  TRILHAS,
  VIDAS,
  ehHistoria,
  fotoAntes,
  lerProgresso,
  listaDeErros,
  registrarLicao,
  registrarTentativa,
  sequenciaAtual,
  sortearDesafio,
  sortearErros,
  sortearFoco,
  sortearLicao,
  type Item,
} from '@/lib/caplingo';

const meta = { title: 'CapLingo', description: 'Jogos para a equipe Capibots treinar as perguntas da banca.', noindex: true };

type Modo = 'unidade' | 'desafio' | 'erros' | 'foco';

const TITULOS: Record<Modo, string> = { unidade: '', desafio: 'Desafio da banca', erros: 'Treino dos erros', foco: 'Treino do que falta' };

const CapLingoLicao = ({ modo = 'unidade' }: { modo?: Modo }) => {
  usePageMeta(meta);
  const { trilha: trilhaId, unidade: unidadeId } = useParams();
  const [busca] = useSearchParams();
  const liberado = busca.has('liberar');
  const trilha = TRILHAS.find((t) => t.id === trilhaId);
  const unidade = trilha?.unidades.find((u) => u.id === unidadeId);
  const [tentativa, setTentativa] = useState(0);

  // "Repetir" (tentativa) sorteia de novo. Nos erros, guarda também a lista de antes da rodada.
  const { inicial, antes } = useMemo(() => {
    const p = lerProgresso();
    if (modo === 'desafio') return { inicial: sortearDesafio(), antes: new Set<string>() };
    if (modo === 'foco') return { inicial: sortearFoco(p), antes: new Set<string>() };
    if (modo === 'erros') return { inicial: sortearErros(p, liberado), antes: new Set(listaDeErros(p, liberado).map((i) => i.chave)) };
    return { inicial: unidade && trilha && !ehHistoria(unidade) ? sortearLicao(trilha, unidade) : [], antes: new Set<string>() };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo, unidade, trilha, liberado, tentativa]);

  const voltar = `/caplingo${liberado ? '?liberar' : ''}`;

  if (modo === 'unidade' && trilha && unidade && ehHistoria(unidade)) return <CapLingoHistoria key={`${trilha.id}/${unidade.id}`} trilha={trilha} historia={unidade} liberado={liberado} />;

  if ((modo === 'unidade' && !unidade) || inicial.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        {(modo === 'erros' || modo === 'foco') && <Mascote pose="mascoteComemorando" className="cap-pop h-36 w-auto" />}
        <p className="text-lg">{modo === 'erros' ? 'Sua lista de erros está vazia. Parabéns!' : modo === 'foco' ? 'Você já dominou todas as perguntas. Parabéns!' : 'Essa lição não existe.'}</p>
        <Button asChild>
          <Link to={voltar}>Voltar ao CapLingo</Link>
        </Button>
      </div>
    );
  }

  const indiceUnidade = trilha && unidade ? trilha.unidades.findIndex((u) => u.id === unidade.id) : -1;

  return (
    <Licao
      // reinicia a lição ao repetir, e também ao seguir para outra unidade (a rota é a mesma, só muda o parâmetro)
      key={`${modo}/${trilha?.id ?? ''}/${unidade?.id ?? ''}/${tentativa}`}
      modo={modo}
      inicial={inicial}
      antes={antes}
      liberado={liberado}
      titulo={modo === 'unidade' ? unidade!.titulo : TITULOS[modo]}
      chave={modo === 'unidade' ? `${trilha!.id}/${unidade!.id}` : null}
      proxima={modo === 'unidade' && trilha ? trilha.unidades[indiceUnidade + 1] : undefined}
      trilhaId={trilha?.id}
      voltar={voltar}
      repetir={() => setTentativa((t) => t + 1)}
    />
  );
};

type LicaoProps = {
  modo: Modo;
  inicial: Item[];
  antes: Set<string>;
  liberado: boolean;
  titulo: string;
  chave: string | null;
  proxima?: { id: string; titulo: string };
  trilhaId?: string;
  voltar: string;
  repetir: () => void;
};

type Resumo = { xp: number; precisao: number; sequencia: number; sairam: number; faltam: number; xpAntes: number; primeiroDoDia: boolean };

const Licao = ({ modo, inicial, antes, liberado, titulo, chave, proxima, trilhaId, voltar, repetir }: LicaoProps) => {
  const total = inicial.length;
  const [fila, setFila] = useState(inicial);
  const [vidas, setVidas] = useState(VIDAS);
  const [rodada, setRodada] = useState(0);
  const [res, setRes] = useState<Resultado | null>(null);
  const [verificado, setVerificado] = useState(false);
  const [erradas, setErradas] = useState<Set<Item>>(new Set());
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [encerrada, setEncerrada] = useState(false);
  const salvou = useRef(false);
  // só a primeira tentativa de cada pergunta entra no registro de desempenho
  const tentadas = useRef(new Set<string>());

  const atual = fila[0];
  const acertosDeCara = total - erradas.size;
  const fim = fila.length === 0;
  const semVidas = vidas <= 0;

  const verificar = useCallback(
    (r: Resultado) => {
      if (verificado) return;
      setVerificado(true);
      if (!tentadas.current.has(atual.chave)) {
        tentadas.current.add(atual.chave);
        registrarTentativa(atual.chave, r.correto);
      }
      if (!r.correto) {
        setVidas((v) => v - 1);
        setErradas((s) => new Set(s).add(atual));
      }
    },
    [verificado, atual]
  );

  const continuar = useCallback(() => {
    if (!verificado || !res) return;
    if (semVidas) {
      setEncerrada(true);
      return;
    }
    setFila((f) => (res.correto ? f.slice(1) : [...f.slice(1), f[0]]));
    setRes(null);
    setVerificado(false);
    setRodada((n) => n + 1);
  }, [verificado, res, semVidas]);

  // ligar pares corrige sozinho, sem botão de verificar
  useEffect(() => {
    if (res?.auto && res.pronto) verificar(res);
  }, [res, verificar]);

  // Enter verifica e depois continua
  useEffect(() => {
    if (fim || encerrada) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      if (verificado) continuar();
      else if (res?.pronto) verificar(res);
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [fim, encerrada, verificado, res, verificar, continuar]);

  // Lição concluída: soma XP e sequência uma única vez
  useEffect(() => {
    if (!fim || salvou.current) return;
    salvou.current = true;
    const precisao = Math.round((acertosDeCara / total) * 100);
    const xp = acertosDeCara * 10 + (erradas.size === 0 ? 10 : 0);
    const { xpAntes, primeiroDoDia } = fotoAntes();
    const p = registrarLicao(chave, xp, precisao);
    const depois = new Set(listaDeErros(p, liberado).map((i) => i.chave));
    const sairam = inicial.filter((i) => antes.has(i.chave) && !depois.has(i.chave)).length;
    setResumo({ xp, precisao, sequencia: sequenciaAtual(p), sairam, faltam: depois.size, xpAntes, primeiroDoDia });
    trackEvent('caplingo_licao_concluida', { licao: chave ?? modo, precisao });
  }, [fim, acertosDeCara, total, erradas.size, chave, inicial, antes, liberado, modo]);

  const botaoVoltar = (
    <Button asChild variant="outline" size="lg">
      <Link to={voltar}>Voltar ao CapLingo</Link>
    </Button>
  );

  if (fim && resumo) {
    const estrelas = resumo.precisao >= 100 ? 3 : resumo.precisao >= 80 ? 2 : 1;
    const zerou = modo === 'erros' && resumo.faltam === 0;
    return (
      <Tela>
        <ConviteConta ativo atraso={3200} />
        <ResumoMissao
          titulo={zerou ? 'Lista de erros zerada!' : 'Lição concluída!'}
          subtitulo={titulo}
          xpAntes={resumo.xpAntes}
          xpGanho={resumo.xp}
          estrelas={modo === 'erros' ? undefined : estrelas}
          meio={modo === 'erros' ? { rotulo: 'saíram da lista', ate: resumo.sairam } : { rotulo: 'acertos de cara', ate: resumo.precisao, formato: (n) => `${n}%` }}
          perfeita={resumo.precisao >= 100 && modo !== 'erros'}
          sequencia={resumo.sequencia}
          primeiroDoDia={resumo.primeiroDoDia}
          baixoDesempenho={modo !== 'erros' && resumo.precisao < 50}
          extra={
            modo === 'erros' ? (
              zerou ? (
                <p className="max-w-sm text-muted-foreground">Parabéns! Você acertou de primeira tudo o que tinha errado. O treino dos erros some da tela inicial até a próxima vez que alguma pergunta escapar.</p>
              ) : (
                <p className="max-w-sm text-muted-foreground">
                  Ainda {resumo.faltam === 1 ? 'falta 1 pergunta' : `faltam ${resumo.faltam} perguntas`} na lista. Cada uma sai depois de 2 acertos de primeira seguidos.
                </p>
              )
            ) : undefined
          }
        >
          {proxima && trilhaId && (
            <Button asChild size="lg">
              <Link to={`/caplingo/${trilhaId}/${proxima.id}${liberado ? '?liberar' : ''}`}>Próxima: {proxima.titulo}</Link>
            </Button>
          )}
          {(modo !== 'erros' || resumo.faltam > 0) && (
            <Button size="lg" variant="outline" onClick={repetir}>
              {modo === 'erros' ? 'Treinar de novo' : 'Repetir'}
            </Button>
          )}
          {botaoVoltar}
        </ResumoMissao>
      </Tela>
    );
  }

  if (encerrada) {
    return (
      <Tela>
        <div className="flex flex-col items-center gap-6 py-16 text-center">
          <div className="flex items-end gap-2">
            <Mascote pose="mascoteTriste" className="cap-pop h-36 w-auto" />
            <IconeAnim nome="coracaoVazio" className="cap-pulso mb-2 h-12 w-12" />
          </div>
          <h1 className="text-3xl font-extrabold">Acabaram as vidas</h1>
          <p className="max-w-sm text-muted-foreground">Sem problema, é treinando que a gente aprende. Respire fundo e tente de novo, as perguntas mudam de ordem.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={repetir}>
              Tentar de novo
            </Button>
            {botaoVoltar}
          </div>
        </div>
      </Tela>
    );
  }

  if (!atual) return null;

  const progresso = ((total - fila.length) / total) * 100;
  const q = atual.q;

  return (
    <Tela>
      <header className="flex items-center gap-4 py-4">
        <Link to={voltar} aria-label="Sair da lição" className="text-muted-foreground hover:text-foreground">
          <X className="h-7 w-7" />
        </Link>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(progresso)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-green-500 transition-all duration-500" style={{ width: `${Math.max(progresso, 4)}%` }} />
        </div>
        <CoracaoVidas vidas={vidas} />
      </header>

      <main className={`mx-auto max-w-2xl px-1 pb-52 pt-4 ${verificado && res && !res.correto ? 'cap-balanca' : ''}`}>
        <div key={rodada} className="cap-entra">
          <PerguntaJogo q={q} travado={verificado} onMudar={setRes} />
        </div>
        {!verificado && q.dica && <p className="mt-6 text-sm text-muted-foreground">💡 {q.dica}</p>}
      </main>

      <footer
        className={`fixed inset-x-0 bottom-0 border-t-2 px-4 py-4 ${
          !verificado ? 'bg-background' : `cap-sobe ${res?.correto ? 'border-green-300 bg-green-100' : 'border-red-300 bg-red-100'}`
        }`}
      >
        <div className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {verificado && res ? (
            <div className={`flex items-start gap-3 ${res.correto ? 'text-green-900' : 'text-red-900'}`} role="status">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white">
                <IconeResultado certo={res.correto} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg font-extrabold">{res.correto ? 'Muito bem!' : 'Quase lá!'}</p>
                  {/* o XP da pergunta fica na barra enquanto ela estiver na tela; só vale o acerto de primeira */}
                  {res.correto && !erradas.has(atual) && (
                    <span key={rodada} className="cap-pop inline-flex">
                      <span className="cap-respira inline-flex items-center gap-1 rounded-full bg-yellow-300 px-3 py-0.5 text-lg font-black text-yellow-900 shadow-sm" aria-label="mais 10 XP">
                        <IconeAnim nome="raio" className="h-6 w-6" />
                        +10 XP
                      </span>
                    </span>
                  )}
                </div>
                {res.troca && <p className="text-sm font-semibold break-words">Troca certa: {res.troca}</p>}
                {!res.correto && res.certa && <p className="text-sm break-words">Resposta certa: {res.certa}</p>}
                {q.explicacao && <p className="mt-1 text-sm break-words">{q.explicacao}</p>}
              </div>
            </div>
          ) : (
            <span />
          )}
          {verificado ? (
            <Button size="lg" onClick={continuar} className={`sm:min-w-40 ${res?.correto ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
              {semVidas ? 'Ver resultado' : 'Continuar'}
            </Button>
          ) : (
            <Button size="lg" disabled={!res?.pronto || res.auto} onClick={() => res && verificar(res)} className="sm:min-w-40">
              Verificar
            </Button>
          )}
        </div>
      </footer>
    </Tela>
  );
};

export default CapLingoLicao;
