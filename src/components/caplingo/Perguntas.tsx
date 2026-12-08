import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { CartaoVirado } from '@/components/caplingo/Cartao';
import { urlAnim } from '@/lib/animacao';
import {
  embaralhar,
  opcoesDoCartao,
  estaCerta,
  dividirErro,
  type Caixas,
  type Cartao,
  type Digite,
  type Escolha,
  type ErroTexto,
  type Lacunas,
  type Melhor,
  type Ordem,
  type Pares,
  type Pergunta,
  type VerdadeiroFalso,
} from '@/lib/caplingo';

// Cada pergunta avisa a lição do estado dela: se já dá para verificar (`pronto`), se está certa
// (`correto`) e qual é a resposta certa para mostrar quando erra (`certa`). Em `auto` (ligar pares)
// a correção é imediata, sem botão de verificar.
// `troca` (tipo erro) aparece sempre na barra; `detalhe` é a resposta certa para revisão no fim do
// simulado, quando a tela do próprio jogo já mostra a certa (melhor, erro, caixas); `resposta` é o
// que a criança respondeu, em texto.
export type Resultado = {
  pronto: boolean;
  correto: boolean;
  certa?: string;
  troca?: string;
  detalhe?: string;
  resposta?: string;
  auto?: boolean;
};

type Props<T> = { q: T; travado: boolean; onMudar: (r: Resultado) => void };

const botao =
  'w-full rounded-2xl border-2 border-b-4 px-4 py-3 text-left text-base font-medium transition active:translate-y-0.5 active:border-b-2 disabled:cursor-default';
const neutro = 'border-border bg-card hover:bg-muted';
const marcado = 'border-sky-400 bg-sky-50 text-sky-900';
const acerto = 'border-green-500 bg-green-100 text-green-900';
const erro = 'border-red-500 bg-red-100 text-red-900';

const Enunciado = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mb-6 text-xl font-bold leading-snug sm:text-2xl">{children}</h2>
);

const EscolhaJogo = ({ q, travado, onMudar }: Props<Escolha>) => {
  const opcoes = useMemo(() => embaralhar(q.opcoes.map((texto, i) => ({ texto, i }))), [q]);
  const [sel, setSel] = useState<number | null>(null);

  const escolher = (i: number) => {
    setSel(i);
    onMudar({ pronto: true, correto: i === q.correta, certa: q.opcoes[q.correta], resposta: q.opcoes[i] });
  };

  return (
    <div>
      <Enunciado>{q.enunciado}</Enunciado>
      <div className="grid gap-3">
        {opcoes.map(({ texto, i }) => {
          const estado = travado ? (i === q.correta ? acerto : i === sel ? erro : neutro) : i === sel ? marcado : neutro;
          return (
            <button key={i} type="button" disabled={travado} onClick={() => escolher(i)} className={cn(botao, estado)}>
              {texto}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const CartaoJogo = ({ q, travado, onMudar }: Props<Cartao>) => {
  const opcoes = useMemo(() => opcoesDoCartao(q), [q]);
  const [sel, setSel] = useState<string | null>(null);

  const escolher = (verso: string) => {
    setSel(verso);
    onMudar({ pronto: true, correto: verso === q.verso, certa: q.verso, resposta: verso });
  };

  return (
    <div>
      <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Cartão</p>
      <CartaoVirado frente={q.frente} verso={q.verso} virado={travado} className="mb-5" />
      <Enunciado>O que tem no verso?</Enunciado>
      <div className="grid gap-3">
        {opcoes.map((texto) => {
          const estado = travado ? (texto === q.verso ? acerto : texto === sel ? erro : neutro) : texto === sel ? marcado : neutro;
          return (
            <button key={texto} type="button" disabled={travado} onClick={() => escolher(texto)} className={cn(botao, estado)}>
              {texto}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const VerdadeiroFalsoJogo = ({ q, travado, onMudar }: Props<VerdadeiroFalso>) => {
  const [sel, setSel] = useState<boolean | null>(null);

  const escolher = (valor: boolean) => {
    setSel(valor);
    onMudar({ pronto: true, correto: valor === q.correta, certa: q.correta ? 'Verdadeiro' : 'Falso', resposta: valor ? 'Verdadeiro' : 'Falso' });
  };

  return (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Verdadeiro ou falso?</p>
      <Enunciado>{q.enunciado}</Enunciado>
      <div className="grid grid-cols-2 gap-3">
        {[true, false].map((valor) => {
          const estado = travado ? (valor === q.correta ? acerto : valor === sel ? erro : neutro) : valor === sel ? marcado : neutro;
          return (
            <button key={String(valor)} type="button" disabled={travado} onClick={() => escolher(valor)} className={cn(botao, estado, 'text-center text-lg')}>
              {valor ? 'Verdadeiro' : 'Falso'}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const LacunasJogo = ({ q, travado, onMudar }: Props<Lacunas>) => {
  const partes = useMemo(() => q.texto.split('___'), [q]);
  const banco = useMemo(
    () => embaralhar([...q.respostas, ...(q.distratores ?? [])].map((texto, id) => ({ texto, id }))),
    [q]
  );
  // slots[i] guarda o id da palavra do banco que está na lacuna i
  const [slots, setSlots] = useState<(number | null)[]>(() => q.respostas.map(() => null));

  const textoDe = (id: number | null) => (id === null ? '' : banco.find((b) => b.id === id)!.texto);

  const atualizar = (novos: (number | null)[]) => {
    setSlots(novos);
    const pronto = novos.every((s) => s !== null);
    const correto = pronto && novos.every((s, i) => textoDe(s) === q.respostas[i]);
    const certa = partes.map((p, i) => p + (i < q.respostas.length ? q.respostas[i] : '')).join('');
    const resposta = partes.map((p, i) => p + (i < novos.length ? textoDe(novos[i]) || '___' : '')).join('');
    onMudar({ pronto, correto, certa, resposta });
  };

  const usar = (id: number) => {
    const livre = slots.indexOf(null);
    if (livre === -1) return;
    atualizar(slots.map((s, i) => (i === livre ? id : s)));
  };

  const devolver = (i: number) => atualizar(slots.map((s, j) => (j === i ? null : s)));

  return (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Complete a frase</p>
      <div className="mb-6 text-xl font-bold leading-[2.6rem] sm:text-2xl">
        {partes.map((parte, i) => (
          <span key={i}>
            {parte}
            {i < q.respostas.length && (
              <button
                type="button"
                disabled={travado || slots[i] === null}
                onClick={() => devolver(i)}
                className={cn(
                  'mx-1 inline-block min-w-[6rem] rounded-xl border-b-4 px-3 py-0.5 align-middle text-base font-semibold',
                  slots[i] === null ? 'border-muted-foreground/40 bg-muted' : marcado,
                  travado && slots[i] !== null && (textoDe(slots[i]) === q.respostas[i] ? acerto : erro)
                )}
              >
                {slots[i] === null ? ' ' : textoDe(slots[i])}
              </button>
            )}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {banco.map((b) => {
          const usada = slots.includes(b.id);
          return (
            <button
              key={b.id}
              type="button"
              disabled={travado || usada}
              onClick={() => usar(b.id)}
              className={cn(
                'rounded-2xl border-2 border-b-4 px-4 py-2 font-medium transition active:translate-y-0.5',
                usada ? 'border-transparent bg-muted text-transparent' : neutro
              )}
            >
              {b.texto}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const OrdemJogo = ({ q, travado, onMudar }: Props<Ordem>) => {
  const passos = useMemo(() => {
    // evita que o sorteio devolva a ordem certa de cara
    for (let t = 0; t < 10; t++) {
      const sorteio = embaralhar(q.passos.map((texto, id) => ({ texto, id })));
      if (q.passos.length < 2 || sorteio.some((p, i) => p.texto !== q.passos[i])) return sorteio;
    }
    return embaralhar(q.passos.map((texto, id) => ({ texto, id })));
  }, [q]);
  const [fila, setFila] = useState<number[]>([]);

  const textoDe = (id: number) => passos.find((p) => p.id === id)!.texto;

  const atualizar = (nova: number[]) => {
    setFila(nova);
    const pronto = nova.length === q.passos.length;
    const correto = pronto && nova.every((id, i) => textoDe(id) === q.passos[i]);
    onMudar({
      pronto,
      correto,
      certa: q.passos.map((p, i) => `${i + 1}. ${p}`).join('  '),
      resposta: nova.map((id, i) => `${i + 1}. ${textoDe(id)}`).join('  '),
    });
  };

  return (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Coloque na ordem</p>
      <Enunciado>{q.enunciado}</Enunciado>
      <ol className="mb-4 min-h-[4rem] space-y-2 rounded-2xl border-2 border-dashed border-muted-foreground/30 p-3">
        {fila.length === 0 && <li className="text-sm text-muted-foreground">Toque nos passos abaixo, do primeiro ao último.</li>}
        {fila.map((id, i) => {
          const certo = textoDe(id) === q.passos[i];
          return (
            <li key={id}>
              <button
                type="button"
                disabled={travado}
                onClick={() => atualizar(fila.filter((f) => f !== id))}
                className={cn(botao, travado ? (certo ? acerto : erro) : marcado, 'flex items-center gap-3')}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/70 text-sm font-bold">{i + 1}</span>
                {textoDe(id)}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="grid gap-2">
        {passos
          .filter((p) => !fila.includes(p.id))
          .map((p) => (
            <button key={p.id} type="button" disabled={travado} onClick={() => atualizar([...fila, p.id])} className={cn(botao, neutro)}>
              {p.texto}
            </button>
          ))}
      </div>
    </div>
  );
};

const ParesJogo = ({ q, travado, onMudar }: Props<Pares>) => {
  const esquerda = useMemo(() => embaralhar(q.pares.map((p, i) => ({ texto: p.esquerda, i }))), [q]);
  const direita = useMemo(() => embaralhar(q.pares.map((p, i) => ({ texto: p.direita, i }))), [q]);
  const [sel, setSel] = useState<number | null>(null);
  const [feitos, setFeitos] = useState<number[]>([]);
  const [errado, setErrado] = useState<number | null>(null);
  const errou = useRef(false);
  const aviso = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(aviso.current), []);

  const tocarDireita = (i: number) => {
    if (sel === null) return;
    if (i === sel) {
      const novos = [...feitos, i];
      setFeitos(novos);
      setSel(null);
      if (novos.length === q.pares.length) {
        onMudar({ pronto: true, correto: !errou.current, auto: true, resposta: '', certa: q.pares.map((p) => `${p.esquerda} = ${p.direita}`).join(' · ') });
      }
    } else {
      errou.current = true;
      setErrado(i);
      setSel(null);
      clearTimeout(aviso.current);
      aviso.current = setTimeout(() => setErrado(null), 700);
    }
  };

  return (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Ligue os pares</p>
      <Enunciado>{q.enunciado}</Enunciado>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid content-start gap-3">
          {esquerda.map((e) => {
            const feito = feitos.includes(e.i);
            return (
              <button
                key={e.i}
                type="button"
                disabled={travado || feito}
                onClick={() => setSel(e.i)}
                className={cn(botao, feito ? 'border-transparent bg-green-100 text-green-900/50' : sel === e.i ? marcado : neutro)}
              >
                {e.texto}
              </button>
            );
          })}
        </div>
        <div className="grid content-start gap-3">
          {direita.map((d) => {
            const feito = feitos.includes(d.i);
            return (
              <button
                key={d.i}
                type="button"
                disabled={travado || feito || sel === null}
                onClick={() => tocarDireita(d.i)}
                className={cn(botao, feito ? 'border-transparent bg-green-100 text-green-900/50' : errado === d.i ? erro : neutro)}
              >
                {d.texto}
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Toque num item da esquerda e depois no par dele, na direita.</p>
    </div>
  );
};

const DigiteJogo = ({ q, travado, onMudar }: Props<Digite>) => {
  const [valor, setValor] = useState('');

  const mudar = (v: string) => {
    setValor(v);
    onMudar({ pronto: v.trim().length > 0, correto: estaCerta(v, q.respostas), certa: q.respostas[0], resposta: v.trim() });
  };

  return (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Escreva a resposta</p>
      <Enunciado>{q.enunciado}</Enunciado>
      <input
        autoFocus
        value={valor}
        disabled={travado}
        onChange={(e) => mudar(e.target.value)}
        placeholder="Digite aqui"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className={cn(
          'w-full rounded-2xl border-2 border-b-4 bg-card px-4 py-3 text-lg outline-none focus:border-sky-400',
          travado && (estaCerta(valor, q.respostas) ? acerto : erro)
        )}
      />
    </div>
  );
};

const MelhorJogo = ({ q, travado, onMudar }: Props<Melhor>) => {
  const opcoes = useMemo(() => embaralhar(q.respostas.map((texto, i) => ({ texto, i }))), [q]);
  const [sel, setSel] = useState<number | null>(null);

  const escolher = (i: number) => {
    setSel(i);
    onMudar({ pronto: true, correto: i === q.correta, detalhe: q.respostas[q.correta], resposta: q.respostas[i] });
  };

  return (
    <div>
      <Enunciado>{q.enunciado}</Enunciado>
      <p className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Qual resposta o jurado gostaria de ouvir?</p>
      <div className="grid gap-3">
        {opcoes.map(({ texto, i }) => {
          const estado = travado ? (i === q.correta ? acerto : i === sel ? erro : neutro) : i === sel ? marcado : neutro;
          return (
            <button key={i} type="button" disabled={travado} onClick={() => escolher(i)} className={cn(botao, estado, 'break-words leading-snug')}>
              {texto}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const ErroJogo = ({ q, travado, onMudar }: Props<ErroTexto>) => {
  const palavras = useMemo(() => dividirErro(q.texto), [q]);
  const [sel, setSel] = useState<number | null>(null);
  const trecho = palavras.find((p) => p.marcado)?.texto ?? '';

  const escolher = (i: number) => {
    setSel(i);
    onMudar({
      pronto: true,
      correto: palavras[i].marcado,
      troca: `${trecho.replace(/[.,;:!?]+$/, '')} → ${q.correcao}`,
      detalhe: `${trecho} → ${q.correcao}`,
      resposta: palavras[i].texto,
    });
  };

  return (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Encontre o erro</p>
      <Enunciado>{q.enunciado ?? 'Toque na parte errada.'}</Enunciado>
      <p className="flex flex-wrap gap-x-1 gap-y-2 text-lg leading-snug">
        {palavras.map((p, i) => {
          const estado = travado ? (p.marcado ? acerto : i === sel ? erro : '') : i === sel ? marcado : 'hover:bg-muted';
          return (
            <button key={i} type="button" disabled={travado} onClick={() => escolher(i)} className={cn('rounded-lg border-2 border-transparent px-1.5 py-0.5 break-words text-left', estado)}>
              {p.texto}
            </button>
          );
        })}
      </p>
    </div>
  );
};

const CaixasJogo = ({ q, travado, onMudar }: Props<Caixas>) => {
  const ordem = useMemo(() => embaralhar(q.itens.map((_, i) => i)), [q]);
  // destino[i] = caixa em que o item i está (null = ainda na fila)
  const [destino, setDestino] = useState<(number | null)[]>(() => q.itens.map(() => null));

  const proximo = ordem.find((i) => destino[i] === null);

  const atualizar = (novo: (number | null)[]) => {
    setDestino(novo);
    const pronto = novo.every((d) => d !== null);
    onMudar({
      pronto,
      correto: pronto && novo.every((d, i) => d === q.itens[i].caixa),
      detalhe: q.caixas.map((c, ci) => `${c}: ${q.itens.filter((it) => it.caixa === ci).map((it) => it.texto).join(', ')}`).join(' | '),
      resposta: pronto ? q.caixas.map((c, ci) => `${c}: ${q.itens.filter((_, i) => novo[i] === ci).map((it) => it.texto).join(', ')}`).join(' | ') : '',
    });
  };

  const colocar = (caixa: number) => {
    if (proximo === undefined) return;
    atualizar(destino.map((d, i) => (i === proximo ? caixa : d)));
  };

  const devolver = (i: number) => atualizar(destino.map((d, j) => (j === i ? null : d)));

  return (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Separe nas caixas</p>
      <Enunciado>{q.enunciado}</Enunciado>

      <div className="mb-5 min-h-[4.5rem]">
        {proximo !== undefined ? (
          <div className="rounded-2xl border-2 border-b-4 border-sky-400 bg-sky-50 px-4 py-3 text-center text-lg font-bold text-sky-900 break-words">
            {q.itens[proximo].texto}
          </div>
        ) : (
          !travado && <p className="py-3 text-center text-sm text-muted-foreground">Tudo nas caixas. Toque em Verificar.</p>
        )}
      </div>

      <div className={cn('grid gap-3', q.caixas.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2')}>
        {q.caixas.map((nome, ci) => (
          <div key={ci} className="min-w-0 rounded-2xl border-2 border-dashed border-muted-foreground/40 p-2">
            <button
              type="button"
              disabled={travado || proximo === undefined}
              onClick={() => colocar(ci)}
              className={cn(
                'mb-2 w-full rounded-xl border-2 border-b-4 px-2 py-2 text-center font-bold break-words transition active:translate-y-0.5',
                proximo === undefined || travado ? 'border-border bg-muted' : 'border-sky-300 bg-card hover:bg-sky-50'
              )}
            >
              {nome}
            </button>
            <ul className="grid min-h-[2.5rem] gap-2">
              {q.itens.map((it, i) =>
                destino[i] === ci ? (
                  <li key={i}>
                    <button
                      type="button"
                      disabled={travado}
                      onClick={() => devolver(i)}
                      className={cn(
                        'w-full rounded-xl border-2 px-2 py-1.5 text-left text-sm font-medium break-words',
                        travado ? (it.caixa === ci ? acerto : erro) : marcado
                      )}
                    >
                      {it.texto}
                      {travado && it.caixa !== ci && <span className="mt-0.5 block text-xs font-bold">→ {q.caixas[it.caixa]}</span>}
                    </button>
                  </li>
                ) : null
              )}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PerguntaJogo = ({ q, travado, onMudar }: Props<Pergunta>) => {
  switch (q.tipo) {
    case 'escolha':
      return <EscolhaJogo q={q} travado={travado} onMudar={onMudar} />;
    case 'vf':
      return <VerdadeiroFalsoJogo q={q} travado={travado} onMudar={onMudar} />;
    case 'lacunas':
      return <LacunasJogo q={q} travado={travado} onMudar={onMudar} />;
    case 'ordem':
      return <OrdemJogo q={q} travado={travado} onMudar={onMudar} />;
    case 'pares':
      return <ParesJogo q={q} travado={travado} onMudar={onMudar} />;
    case 'digite':
      return <DigiteJogo q={q} travado={travado} onMudar={onMudar} />;
    case 'melhor':
      return <MelhorJogo q={q} travado={travado} onMudar={onMudar} />;
    case 'erro':
      return <ErroJogo q={q} travado={travado} onMudar={onMudar} />;
    case 'caixas':
      return <CaixasJogo q={q} travado={travado} onMudar={onMudar} />;
    case 'cartao':
      return <CartaoJogo q={q} travado={travado} onMudar={onMudar} />;
  }
};

export const IconeResultado = ({ certo }: { certo: boolean }) => (
  <img src={urlAnim(certo ? 'certo' : 'errado')} alt="" aria-hidden draggable={false} className="cap-pop h-9 w-9 select-none" />
);
