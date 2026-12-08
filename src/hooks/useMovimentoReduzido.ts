import { useEffect, useState } from 'react';

const consulta = '(prefers-reduced-motion: reduce)';

/** true quando a pessoa pediu menos movimento no sistema: nesse caso as animações viram o estado final direto */
export const useMovimentoReduzido = () => {
  const [reduzido, setReduzido] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(consulta).matches : false));
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(consulta);
    const aoMudar = () => setReduzido(m.matches);
    m.addEventListener('change', aoMudar);
    return () => m.removeEventListener('change', aoMudar);
  }, []);
  return reduzido;
};
