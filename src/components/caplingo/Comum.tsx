import type { ReactNode } from 'react';

export const Tela = ({ children }: { children: ReactNode }) => (
  <div className="min-h-screen bg-background px-4">
    <div className="mx-auto max-w-3xl">{children}</div>
  </div>
);

export const Placar = ({ rotulo, valor, cor }: { rotulo: string; valor: ReactNode; cor: string }) => (
  <div className="rounded-2xl border-2 p-3">
    <div className={`text-2xl font-extrabold ${cor}`}>{valor}</div>
    <div className="text-xs text-muted-foreground">{rotulo}</div>
  </div>
);
