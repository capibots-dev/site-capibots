import { Delete } from 'lucide-react';
import { cn } from '@/lib/utils';

const LINHAS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** Teclado A–Z na tela (forca e palavras cruzadas). `aoApagar` acrescenta a tecla de apagar. */
export const TecladoLetras = ({ aoTocar, aoApagar, desabilitadas }: { aoTocar: (letra: string) => void; aoApagar?: () => void; desabilitadas?: Set<string> }) => (
  <div className="flex w-full flex-col items-center gap-1.5" role="group" aria-label="Teclado">
    {LINHAS.map((linha, i) => (
      <div key={linha} className="flex w-full justify-center gap-1">
        {[...linha].map((l) => {
          const off = desabilitadas?.has(l);
          return (
            <button
              key={l}
              type="button"
              disabled={off}
              onClick={() => aoTocar(l)}
              className={cn('h-11 min-w-0 flex-1 rounded-lg border-2 border-b-4 text-base font-extrabold', off ? 'border-muted bg-muted text-muted-foreground' : 'border-orange-300 bg-orange-50 text-orange-950 active:translate-y-0.5')}
            >
              {l}
            </button>
          );
        })}
        {aoApagar && i === LINHAS.length - 1 && (
          <button type="button" onClick={aoApagar} aria-label="Apagar" className="flex h-11 min-w-0 flex-[1.5] items-center justify-center rounded-lg border-2 border-b-4 border-slate-300 bg-slate-100 text-slate-700 active:translate-y-0.5">
            <Delete className="h-5 w-5" />
          </button>
        )}
      </div>
    ))}
  </div>
);
