import { useEffect, useRef, useState } from 'react';
import { IconeAnim } from '@/components/caplingo/Mascote';
import { cn } from '@/lib/utils';

// As vidas da lição. Ao perder uma, o coração racha e treme antes de voltar ao normal.
export const CoracaoVidas = ({ vidas }: { vidas: number }) => {
  const anterior = useRef(vidas);
  const [quebrando, setQuebrando] = useState(false);

  useEffect(() => {
    if (vidas < anterior.current) {
      setQuebrando(true);
      const t = setTimeout(() => setQuebrando(false), 700);
      anterior.current = vidas;
      return () => clearTimeout(t);
    }
    anterior.current = vidas;
  }, [vidas]);

  return (
    <div className="flex items-center gap-1 font-bold text-red-500" aria-label={`${vidas} vidas`}>
      <IconeAnim nome={quebrando ? 'coracaoPartido' : vidas <= 0 ? 'coracaoVazio' : 'coracao'} className={cn('h-7 w-7', quebrando && 'cap-quebra')} />
      {vidas}
    </div>
  );
};
