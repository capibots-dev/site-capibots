import { urlAnim, type AnimNome } from '@/lib/animacao';
import { cn } from '@/lib/utils';

type Pose = Extract<AnimNome, `mascote${string}`>;

// A capivara do CapLingo em uma das poses da folha de imagens. Decorativa: o texto da tela já diz o que aconteceu.
export const Mascote = ({ pose, className }: { pose: Pose; className?: string }) => (
  <img src={urlAnim(pose)} alt="" aria-hidden draggable={false} className={cn('h-auto w-40 select-none object-contain', className)} />
);

/** Imagem de ícone da folha (estrela, chama, raio...) */
export const IconeAnim = ({ nome, className }: { nome: AnimNome; className?: string }) => (
  <img src={urlAnim(nome)} alt="" aria-hidden draggable={false} className={cn('inline-block select-none object-contain', className)} />
);
