import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useSearchParams } from 'react-router-dom';
import { Map as MapaIcone, Route, Trophy, User } from 'lucide-react';
import { IconeAnim } from '@/components/caplingo/Mascote';
import { dia, lerProgresso, sequenciaAtual } from '@/lib/caplingo';
import { cn } from '@/lib/utils';

// Casca do CapLingo como aplicativo próprio: barra de cima com a marca e os pontos, navegação embaixo.
// Não usa o cabeçalho, o rodapé nem o menu do site. As telas de jogo (lição, baralho, história...) são
// tela cheia e não usam esta casca.
const ABAS = [
  { para: '/caplingo', rotulo: 'Trilhas', icone: Route, fim: true },
  { para: '/caplingo/mapa', rotulo: 'Mapa', icone: MapaIcone },
  { para: '/caplingo/placar', rotulo: 'Placar', icone: Trophy },
  { para: '/caplingo/perfil', rotulo: 'Perfil', icone: User },
];

const useOnline = () => {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const muda = () => setOnline(navigator.onLine);
    window.addEventListener('online', muda);
    window.addEventListener('offline', muda);
    return () => {
      window.removeEventListener('online', muda);
      window.removeEventListener('offline', muda);
    };
  }, []);
  return online;
};

export const AppShell = ({ children, estreito = false }: { children: ReactNode; estreito?: boolean }) => {
  const [busca] = useSearchParams();
  const sufixo = busca.has('liberar') ? '?liberar' : '';
  const progresso = lerProgresso();
  const online = useOnline();
  // a chama só fica acesa depois da primeira missão do dia; apagada, avisa que a sequência precisa de treino hoje
  const joguHoje = progresso.sequencia.ultimoDia === dia();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2.5">
            <img src="/caplingo/logo.png" alt="CapLingo" className="h-11 w-auto" draggable={false} />
            <span className="text-xl font-black tracking-tight text-primary">CapLingo</span>
          </div>
          <div className="flex shrink-0 gap-3 text-base font-extrabold">
            <span className="flex items-center gap-1 text-orange-600" title={joguHoje ? 'Dias seguidos treinando' : 'Treine hoje para manter a sequência'}>
              <IconeAnim nome={joguHoje ? 'chama' : 'chamaApagada'} className="h-6 w-6" />
              {sequenciaAtual(progresso)}
            </span>
            <span className="flex items-center gap-1 text-yellow-600" title="Pontos de experiência">
              <IconeAnim nome="raio" className="h-6 w-6" />
              {progresso.xp}
            </span>
          </div>
        </div>
      </header>
      {!online && (
        <p role="status" className="bg-amber-100 px-4 py-1.5 text-center text-xs font-bold text-amber-900">
          Sem internet: pode jogar normalmente. O progresso fica salvo e sobe quando o sinal voltar.
        </p>
      )}

      <main className={cn('mx-auto px-4 pb-28 pt-5', estreito ? 'max-w-xl' : 'max-w-3xl')}>{children}</main>

      <nav aria-label="Navegação do CapLingo" className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-3xl grid-cols-4">
          {ABAS.map(({ para, rotulo, icone: Icone, fim }) => (
            <li key={para}>
              <NavLink
                to={`${para}${sufixo}`}
                end={fim}
                className={({ isActive }) =>
                  cn('flex flex-col items-center gap-0.5 py-2 text-xs font-bold transition-colors', isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground')
                }
              >
                <Icone className="h-6 w-6" />
                {rotulo}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
};
