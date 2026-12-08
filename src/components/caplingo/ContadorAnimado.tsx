import { useEffect, useState } from 'react';
import { useMovimentoReduzido } from '@/hooks/useMovimentoReduzido';

// Número que sobe contando, de `de` até `ate`. Com `ativo` falso mostra `de`. Termina sempre exatamente em `ate`.
export const ContadorAnimado = ({
  de = 0,
  ate,
  duracao = 700,
  ativo = true,
  formato = (n: number) => String(n),
}: {
  de?: number;
  ate: number;
  duracao?: number;
  ativo?: boolean;
  formato?: (n: number) => string;
}) => {
  const reduzido = useMovimentoReduzido();
  const [valor, setValor] = useState(reduzido && ativo ? ate : de);

  useEffect(() => {
    if (!ativo) {
      setValor(de);
      return;
    }
    if (reduzido || de === ate) {
      setValor(ate);
      return;
    }
    let quadro = 0;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / duracao);
      const suave = 1 - Math.pow(1 - t, 3); // começa rápido e desacelera
      setValor(t >= 1 ? ate : Math.round(de + (ate - de) * suave));
      if (t < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [ativo, de, ate, duracao, reduzido]);

  return <span aria-hidden>{formato(valor)}</span>;
};
