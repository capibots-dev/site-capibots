import { cn } from '@/lib/utils';

type Props = {
  frente: string;
  verso: string;
  /** texto menor sob o verso (a explicação, no Baralho) */
  detalhe?: string;
  virado: boolean;
  /** sem isso o cartão não é um botão (na lição, quem vira é a correção) */
  onVirar?: () => void;
  className?: string;
};

const face = 'flex min-w-0 flex-col items-center justify-center gap-2 rounded-3xl border-2 border-b-4 p-5 text-center break-words [backface-visibility:hidden]';

// As duas faces ocupam a mesma célula da grade, então o cartão tem a altura da maior e nunca corta texto
export const CartaoVirado = ({ frente, verso, detalhe, virado, onVirar, className }: Props) => {
  const corpo = (
    <span
      className="grid transition-transform duration-500 motion-reduce:transition-none [transform-style:preserve-3d]"
      style={{ transform: virado ? 'rotateY(180deg)' : undefined }}
    >
      <span className={cn(face, 'min-h-[11rem] border-sky-300 bg-sky-50 text-sky-950')} style={{ gridArea: '1 / 1' }} aria-hidden={virado}>
        <span className="text-xs font-bold uppercase tracking-wide text-sky-700">Frente</span>
        <span className="text-2xl font-extrabold leading-snug">{frente}</span>
      </span>
      <span
        className={cn(face, 'min-h-[11rem] border-green-400 bg-green-50 text-green-950')}
        style={{ gridArea: '1 / 1', transform: 'rotateY(180deg)' }}
        aria-hidden={!virado}
      >
        <span className="text-xs font-bold uppercase tracking-wide text-green-700">Verso</span>
        <span className="text-xl font-extrabold leading-snug">{verso}</span>
        {detalhe && <span className="text-sm font-normal">{detalhe}</span>}
      </span>
    </span>
  );
  return (
    <div className={className} style={{ perspective: '1000px' }}>
      {onVirar ? (
        <button type="button" onClick={onVirar} className="block w-full text-left" aria-label={virado ? `Verso: ${verso}. Tocar para ver a frente` : `Frente: ${frente}. Tocar para virar`}>
          {corpo}
        </button>
      ) : (
        corpo
      )}
    </div>
  );
};
