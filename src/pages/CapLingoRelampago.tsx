import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PerguntaJogo, type Resultado } from '@/components/caplingo/Perguntas';
import { Placar, Tela } from '@/components/caplingo/Comum';
import { Confete } from '@/components/caplingo/Confete';
import { ContadorAnimado } from '@/components/caplingo/ContadorAnimado';
import { IconeAnim, Mascote } from '@/components/caplingo/Mascote';
import { usePageMeta } from '@/hooks/usePageMeta';
import { trackEvent } from '@/lib/analytics';
import {
  RELAMPAGO_MINIMO,
  RELAMPAGO_SEGUNDOS,
  elegiveisRelampago,
  embaralhar,
  lerProgresso,
  registrarRelampago,
  registrarTentativa,
  type Item,
} from '@/lib/caplingo';

const meta = { title: 'CapLingo', description: 'Jogos para a equipe Capibots treinar as perguntas da banca.', noindex: true };

type Erro = { item: Item; certa: string };

const CapLingoRelampago = () => {
  usePageMeta(meta);
  const [busca] = useSearchParams();
  const liberado = busca.has('liberar');
  const [partida, setPartida] = useState(0);
  return <Relampago key={partida} liberado={liberado} outra={() => setPartida((n) => n + 1)} />;
};

const Relampago = ({ liberado, outra }: { liberado: boolean; outra: () => void }) => {
  const voltar = `/caplingo${liberado ? '?liberar' : ''}`;
  const pool = useMemo(() => elegiveisRelampago(lerProgresso(), liberado), [liberado]);
  const [fase, setFase] = useState<'contagem' | 'jogando' | 'fim'>('contagem');
  const [contagem, setContagem] = useState(3);
  const [restante, setRestante] = useState(RELAMPAGO_SEGUNDOS * 1000);
  const [atual, setAtual] = useState<Item | null>(null);
  const [indice, setIndice] = useState(0);
  const [res, setRes] = useState<Resultado | null>(null);
  const [travado, setTravado] = useState(false);
  const [placar, setPlacar] = useState({ acertos: 0, erros: 0 });
  const [resumo, setResumo] = useState<{ xp: number; novoRecorde: boolean; recorde: number } | null>(null);

  const fila = useRef<Item[]>([]);
  const erros = useRef<Erro[]>([]);
  const acertos = useRef(0);
  const tentadas = useRef(new Set<string>());
  const proximaPergunta = useRef<ReturnType<typeof setTimeout>>();
  const fimEm = useRef(0);

  const sortear = () => {
    if (fila.current.length === 0) fila.current = embaralhar(pool);
    return fila.current.shift()!;
  };

  // 3, 2, 1
  useEffect(() => {
    if (fase !== 'contagem') return;
    if (contagem === 0) {
      fimEm.current = Date.now() + RELAMPAGO_SEGUNDOS * 1000;
      setAtual(sortear());
      setFase('jogando');
      return;
    }
    const t = setTimeout(() => setContagem((c) => c - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, contagem]);

  // cronômetro de 60 s: o tempo acabando no meio de uma pergunta não conta essa pergunta
  useEffect(() => {
    if (fase !== 'jogando') return;
    const t = setInterval(() => {
      const falta = Math.max(0, fimEm.current - Date.now());
      setRestante(falta);
      if (falta === 0) setFase('fim');
    }, 100);
    return () => clearInterval(t);
  }, [fase]);

  useEffect(() => () => clearTimeout(proximaPergunta.current), []);

  // o toque na opção já é a resposta
  useEffect(() => {
    if (fase !== 'jogando' || travado || !res?.pronto || !atual) return;
    setTravado(true);
    if (!tentadas.current.has(atual.chave)) {
      tentadas.current.add(atual.chave);
      registrarTentativa(atual.chave, res.correto);
    }
    if (res.correto) acertos.current += 1;
    else erros.current.push({ item: atual, certa: res.certa ?? '' });
    setPlacar({ acertos: acertos.current, erros: erros.current.length });
    proximaPergunta.current = setTimeout(
      () => {
        setAtual(sortear());
        setIndice((n) => n + 1);
        setRes(null);
        setTravado(false);
      },
      res.correto ? 500 : 1500
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res, fase, travado, atual]);

  // fim da rodada: guarda recorde e XP uma vez
  useEffect(() => {
    if (fase !== 'fim' || resumo) return;
    clearTimeout(proximaPergunta.current);
    setResumo(registrarRelampago(acertos.current));
    trackEvent('caplingo_relampago', { acertos: acertos.current });
  }, [fase, resumo]);

  if (pool.length < RELAMPAGO_MINIMO) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg">O Relâmpago precisa de mais perguntas de verdadeiro ou falso e de múltipla escolha.</p>
        <Button asChild>
          <Link to={voltar}>Voltar ao CapLingo</Link>
        </Button>
      </div>
    );
  }

  if (fase === 'contagem') {
    return (
      <Tela>
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
          <Mascote pose="mascoteRelampago" className="cap-respira h-40 w-auto" />
          <p className="flex items-center gap-2 text-lg font-semibold text-muted-foreground">
            <IconeAnim nome="raio" className="h-6 w-6" />
            Relâmpago: 60 segundos
          </p>
          <div key={contagem} className="cap-pulso text-9xl font-extrabold text-orange-500" aria-live="assertive">
            {contagem > 0 ? contagem : 'Já!'}
          </div>
        </div>
      </Tela>
    );
  }

  if (fase === 'fim') {
    return (
      <Tela>
        <div className="flex flex-col items-center gap-6 py-10 text-center">
          {resumo?.novoRecorde && <Confete />}
          <Mascote pose={resumo?.novoRecorde ? 'mascoteTrofeu' : placar.acertos >= 10 ? 'mascoteComemorando' : 'mascoteJoinha'} className="cap-pop h-40 w-auto" />
          <h1 className="text-3xl font-extrabold text-primary">Tempo!</h1>
          {resumo?.novoRecorde && (
            <p className="cap-pop inline-flex items-center gap-2 rounded-full bg-yellow-100 px-4 py-1 font-extrabold text-yellow-800">
              <IconeAnim nome="trofeu" className="h-6 w-6" />
              Novo recorde!
            </p>
          )}
          <div className="grid w-full max-w-sm grid-cols-3 gap-3">
            <Placar rotulo="Acertos" valor={<ContadorAnimado ate={placar.acertos} duracao={900} />} cor="text-green-600" />
            <Placar rotulo="Erros" valor={String(placar.erros)} cor="text-red-600" />
            <Placar rotulo="Recorde" valor={String(resumo?.recorde ?? 0)} cor="text-yellow-600" />
          </div>
          <p className="text-sm text-muted-foreground">{resumo?.xp ? `+${resumo.xp} XP` : 'Sem XP: só as 3 primeiras rodadas do dia dão pontos.'}</p>

          {erros.current.length > 0 && (
            <section className="w-full max-w-xl text-left">
              <h2 className="mb-2 text-lg font-bold">Para rever</h2>
              <ul className="space-y-2">
                {erros.current.map(({ item, certa }, i) => (
                  <li key={i} className="rounded-xl border-2 border-red-200 bg-red-50 p-3 text-sm">
                    <p className="font-semibold break-words">{'enunciado' in item.q ? item.q.enunciado : ''}</p>
                    <p className="mt-1 text-green-800 break-words">Resposta certa: {certa}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={outra}>
              Jogar de novo
            </Button>
            {erros.current.length > 0 && (
              <Button asChild size="lg" variant="outline">
                <Link to={`/caplingo/erros${liberado ? '?liberar' : ''}`}>Treinar os erros</Link>
              </Button>
            )}
            <Button asChild size="lg" variant="outline">
              <Link to={voltar}>Voltar ao CapLingo</Link>
            </Button>
          </div>
        </div>
      </Tela>
    );
  }

  return (
    <Tela>
      <header className="flex items-center gap-4 py-4">
        <Link to={voltar} aria-label="Sair do Relâmpago" className="text-muted-foreground hover:text-foreground">
          <X className="h-7 w-7" />
        </Link>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-muted" role="timer" aria-label="Tempo restante">
          <div
            className={`h-full rounded-full transition-[width] duration-100 ease-linear ${restante < 10000 ? 'bg-red-500' : 'bg-orange-500'}`}
            style={{ width: `${(restante / (RELAMPAGO_SEGUNDOS * 1000)) * 100}%` }}
          />
        </div>
        <div className="w-16 text-right font-extrabold text-green-600">✔ {placar.acertos}</div>
      </header>
      <main className="mx-auto max-w-2xl px-1 pb-10 pt-4">
        {atual && <PerguntaJogo key={indice} q={atual.q} travado={travado} onMudar={setRes} />}
      </main>
    </Tela>
  );
};

export default CapLingoRelampago;
