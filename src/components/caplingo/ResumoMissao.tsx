import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Confete } from '@/components/caplingo/Confete';
import { ContadorAnimado } from '@/components/caplingo/ContadorAnimado';
import { IconeAnim, Mascote } from '@/components/caplingo/Mascote';
import { useMovimentoReduzido } from '@/hooks/useMovimentoReduzido';
import { MARCOS_SEQUENCIA, XP_POR_NIVEL, distintivoDoNivel, fracaoDoNivel, nivelDe, precarregar } from '@/lib/animacao';
import { cn } from '@/lib/utils';

type Props = {
  titulo: string;
  subtitulo?: string;
  /** XP total antes de ganhar os pontos desta missão */
  xpAntes: number;
  xpGanho: number;
  /** 1 a 3. Sem valor, não mostra estrelas (treino dos erros, por exemplo) */
  estrelas?: number;
  /** o cartão do meio: precisão, acertos, quantos saíram da lista... */
  meio: { rotulo: string; ate: number; formato?: (n: number) => string };
  perfeita?: boolean;
  sequencia: number;
  /** primeira missão do dia: a chama acende */
  primeiroDoDia: boolean;
  /** vai pouco bem: o mascote faz joinha em vez de comemorar */
  baixoDesempenho?: boolean;
  extra?: ReactNode;
  /** os botões (Próxima, Repetir, Voltar) */
  children: ReactNode;
};

// Hora, em ms, em que cada parte entra. Tocar em qualquer lugar pula tudo para o final.
const MARCAS = [100, 300, 500, 750, 1000, 1250, 1750, 2050, 2350];
const FINAL = MARCAS.length;

/**
 * Tela de fim de missão no estilo "festa": o mascote entra, as estrelas aparecem em fila, o XP sobe contando junto
 * com a barra do nível, a precisão conta, a chama acende. Dura cerca de 2,3 s e nunca atrasa os botões.
 */
export const ResumoMissao = ({ titulo, subtitulo, xpAntes, xpGanho, estrelas, meio, perfeita, sequencia, primeiroDoDia, baixoDesempenho, extra, children }: Props) => {
  const reduzido = useMovimentoReduzido();
  const [fase, setFase] = useState(reduzido ? FINAL : 0);
  const [pulou, setPulou] = useState(reduzido);

  const xpDepois = xpAntes + xpGanho;
  const nivelAntes = nivelDe(xpAntes);
  const nivelDepois = nivelDe(xpDepois);
  const cruza = nivelDepois > nivelAntes;
  const pctAntes = fracaoDoNivel(xpAntes) * 100;
  const pctDepois = fracaoDoNivel(xpDepois) * 100;
  const marco = primeiroDoDia && MARCOS_SEQUENCIA.includes(sequencia);
  const festa = !!perfeita || estrelas === 3 || cruza || marco;

  const [barra, setBarra] = useState({ pct: reduzido ? pctDepois : pctAntes, transicao: false });
  const [nivelMostrado, setNivelMostrado] = useState(reduzido ? nivelDepois : nivelAntes);

  useEffect(() => {
    precarregar(['estrela', 'estrelaVazia', 'brilho', 'raio', 'chama', 'chamaApagada', baixoDesempenho ? 'mascoteJoinha' : 'mascoteComemorando', distintivoDoNivel(nivelDepois)]);
  }, [baixoDesempenho, nivelDepois]);

  useEffect(() => {
    if (pulou) return;
    const ids = MARCAS.map((ms, i) => setTimeout(() => setFase(i + 1), ms));
    return () => ids.forEach(clearTimeout);
  }, [pulou]);

  // a barra do nível: enche até o novo valor; se passou de nível, enche até o fim, esvazia já no nível novo e continua
  useEffect(() => {
    if (pulou) {
      setBarra({ pct: pctDepois, transicao: false });
      setNivelMostrado(nivelDepois);
      return;
    }
    if (fase < 6) return;
    if (!cruza) {
      setBarra({ pct: pctDepois, transicao: true });
      return;
    }
    setBarra({ pct: 100, transicao: true });
    const a = setTimeout(() => {
      setNivelMostrado(nivelDepois);
      setBarra({ pct: 0, transicao: false });
    }, 750);
    const b = setTimeout(() => setBarra({ pct: pctDepois, transicao: true }), 830);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [fase >= 6, pulou]); // eslint-disable-line react-hooks/exhaustive-deps

  const pular = () => {
    if (pulou) return;
    setPulou(true);
    setFase(FINAL);
  };

  const mostra = (minimo: number) => fase >= minimo;
  const oculto = 'opacity-0';
  const resumoParaLeitor = `${titulo}. ${xpGanho > 0 ? `Mais ${xpGanho} XP.` : ''} ${estrelas ? `${estrelas} de 3 estrelas.` : ''} Sequência de ${sequencia} ${sequencia === 1 ? 'dia' : 'dias'}.`;
  const sequenciaEmFesta = useMemo(() => marco, [marco]);

  return (
    <div className="relative flex flex-col items-center gap-5 py-8 text-center" onClick={pular} role="status">
      <p className="sr-only">{resumoParaLeitor}</p>
      {festa && mostra(7) && <Confete key="confete" />}

      <div className="flex h-36 items-end justify-center">
        <Mascote pose={baixoDesempenho ? 'mascoteJoinha' : 'mascoteComemorando'} className={cn('h-36 w-auto', mostra(1) ? 'cap-pop' : oculto)} />
      </div>

      <div className={cn('space-y-1', mostra(2) ? 'cap-aparece' : oculto)}>
        <h1 className="text-3xl font-black text-primary">{titulo}</h1>
        {subtitulo && <p className="text-muted-foreground">{subtitulo}</p>}
      </div>

      {estrelas !== undefined && (
        <div className="flex items-end gap-2" aria-hidden>
          {[0, 1, 2].map((i) => {
            const ganha = i < estrelas;
            return (
              <span key={i} className="relative inline-block h-16 w-16">
                <IconeAnim nome={ganha ? 'estrela' : 'estrelaVazia'} className={cn('h-16 w-16', mostra(3 + i) ? 'cap-pop' : oculto)} />
                {ganha && mostra(3 + i) && !pulou && <IconeAnim nome="brilho" className="cap-brilha pointer-events-none absolute -right-3 -top-3 h-8 w-8" />}
              </span>
            );
          })}
        </div>
      )}

      {/* XP e nível */}
      <div className={cn('flex w-full max-w-sm items-center gap-3 rounded-3xl border-2 p-3', mostra(6) ? 'cap-aparece' : oculto)}>
        <span className="relative inline-flex h-14 w-14 shrink-0 items-center justify-center" aria-hidden>
          <IconeAnim nome={distintivoDoNivel(nivelMostrado)} className="h-14 w-14" />
          <span className="absolute inset-0 flex items-center justify-center pb-1 text-lg font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]">{nivelMostrado}</span>
        </span>
        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-bold text-muted-foreground">Nível {nivelMostrado}</span>
            <span className="flex items-center gap-1 text-xl font-black text-yellow-600">
              <IconeAnim nome="raio" className="h-5 w-5" />
              +<ContadorAnimado ate={xpGanho} ativo={mostra(6)} duracao={pulou ? 1 : 700} />
            </span>
          </div>
          <div className="mt-1 h-3.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Progresso no nível" aria-valuenow={Math.round(barra.pct)} aria-valuemin={0} aria-valuemax={100}>
            <div className={cn('h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-400', barra.transicao && 'transition-[width] duration-700 ease-out')} style={{ width: `${Math.max(barra.pct, 3)}%` }} />
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {Math.round((barra.pct / 100) * XP_POR_NIVEL)} de {XP_POR_NIVEL} XP
          </p>
        </div>
      </div>

      <div className="grid w-full max-w-sm grid-cols-2 gap-3">
        <div className={cn('rounded-2xl border-2 p-3', mostra(7) ? 'cap-aparece' : oculto)}>
          <div className="text-2xl font-extrabold text-green-600">
            <ContadorAnimado ate={meio.ate} ativo={mostra(7)} duracao={pulou ? 1 : 600} formato={meio.formato} />
          </div>
          <div className="text-xs text-muted-foreground">{meio.rotulo}</div>
        </div>
        <div className={cn('rounded-2xl border-2 p-3', mostra(8) ? 'cap-aparece' : oculto)}>
          <div className="flex items-center justify-center gap-1.5 text-2xl font-extrabold text-orange-600">
            <IconeAnim nome={primeiroDoDia || sequencia > 0 ? 'chama' : 'chamaApagada'} className={cn('h-8 w-8', primeiroDoDia && mostra(8) && !pulou && 'cap-acende')} />
            <ContadorAnimado de={primeiroDoDia ? Math.max(0, sequencia - 1) : sequencia} ate={sequencia} ativo={mostra(8)} duracao={pulou ? 1 : 500} />
          </div>
          <div className="text-xs text-muted-foreground">{sequencia === 1 ? 'dia seguido' : 'dias seguidos'}</div>
        </div>
      </div>

      {perfeita && mostra(7) && (
        <p className="cap-pop inline-flex items-center gap-2 rounded-full bg-yellow-100 px-4 py-1.5 font-extrabold text-yellow-800">
          <IconeAnim nome="brilho" className="h-5 w-5" />
          Perfeita! +10 XP
        </p>
      )}
      {sequenciaEmFesta && mostra(8) && (
        <p className="cap-pop inline-flex items-center gap-2 rounded-full bg-orange-100 px-4 py-1.5 font-extrabold text-orange-800">
          <IconeAnim nome="chama" className="h-6 w-6" />
          {sequencia} dias seguidos!
        </p>
      )}
      {cruza && mostra(8) && (
        <p className="cap-pop inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-1.5 font-extrabold text-emerald-800">
          <IconeAnim nome={distintivoDoNivel(nivelDepois)} className="h-6 w-6" />
          Você chegou ao nível {nivelDepois}!
        </p>
      )}

      {extra}

      <div className={cn('flex flex-wrap justify-center gap-3', mostra(5) ? 'cap-aparece' : oculto)} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
};
