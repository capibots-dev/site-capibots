import { useState } from 'react';
import { caminhoAvatar } from '@/lib/caplingo';
import { cn } from '@/lib/utils';

// Enquanto a imagem de um avatar não existe (ou não carrega), cada número ganha uma carinha e uma cor própria,
// para o sorteio sempre mudar algo na tela.
const CARINHAS = ['🦫', '🐻', '🦊', '🐸', '🐵', '🐼', '🐯', '🦁', '🐰', '🐨', '🐙', '🦄', '🐧', '🦉', '🐢', '🐳', '🦖', '🐝', '🦋', '🤖'];

export const Avatar = ({ n, className }: { n?: number; className?: string }) => {
  // guarda qual número falhou, para um avatar que existe voltar a aparecer depois de outro que não existe
  const [falhouN, setFalhouN] = useState<number | null>(null);
  const falhou = n !== undefined && falhouN === n;
  const k = n ?? 0;
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted', className)}
      style={n && falhou ? { background: `hsl(${(k * 47) % 360} 80% 85%)` } : undefined}
    >
      {n && !falhou ? (
        <img src={caminhoAvatar(n)} alt="" onError={() => setFalhouN(n ?? null)} className="h-full w-full object-cover" draggable={false} />
      ) : (
        <span aria-hidden>{CARINHAS[k % CARINHAS.length]}</span>
      )}
    </span>
  );
};
