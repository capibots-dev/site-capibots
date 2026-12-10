import { cn } from '@/lib/utils';

/** Capivara robô da forca: 6 peças (antena, cabeça, corpo, braços, rodas, hub). `pecas` é quantas ainda estão no lugar. */
export const CapivaraForca = ({ pecas, className }: { pecas: number; className?: string }) => (
  <svg viewBox="0 0 120 120" role="img" aria-label={`Capivara robô com ${pecas} de 6 peças`} className={cn('h-36 w-36', className)}>
    <g className="transition-opacity duration-300" opacity={pecas >= 1 ? 1 : 0.12}>
      {/* antena */}
      <line x1="60" y1="8" x2="60" y2="24" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="8" r="4" fill="#f97316" />
    </g>
    <g opacity={pecas >= 2 ? 1 : 0.12}>
      {/* cabeça */}
      <rect x="38" y="24" width="44" height="30" rx="12" fill="#b45309" />
      <circle cx="51" cy="38" r="4" fill="#fff" />
      <circle cx="69" cy="38" r="4" fill="#fff" />
      <circle cx="51" cy="38" r="2" fill="#1e293b" />
      <circle cx="69" cy="38" r="2" fill="#1e293b" />
      <rect x="52" y="45" width="16" height="6" rx="3" fill="#78350f" />
    </g>
    <g opacity={pecas >= 3 ? 1 : 0.12}>
      {/* corpo */}
      <rect x="34" y="56" width="52" height="34" rx="10" fill="#d97706" />
    </g>
    <g opacity={pecas >= 4 ? 1 : 0.12}>
      {/* braços */}
      <rect x="18" y="60" width="14" height="8" rx="4" fill="#92400e" />
      <rect x="88" y="60" width="14" height="8" rx="4" fill="#92400e" />
    </g>
    <g opacity={pecas >= 5 ? 1 : 0.12}>
      {/* rodas */}
      <circle cx="44" cy="102" r="11" fill="#334155" />
      <circle cx="76" cy="102" r="11" fill="#334155" />
      <circle cx="44" cy="102" r="4" fill="#94a3b8" />
      <circle cx="76" cy="102" r="4" fill="#94a3b8" />
    </g>
    <g opacity={pecas >= 6 ? 1 : 0.12}>
      {/* hub (o cérebro do robô) */}
      <rect x="48" y="66" width="24" height="16" rx="3" fill="#0ea5e9" />
      <circle cx="54" cy="74" r="2" fill="#fff" />
      <circle cx="66" cy="74" r="2" fill="#fff" />
    </g>
  </svg>
);
