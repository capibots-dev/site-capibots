// Jogo sem internet: registra o service worker do CapLingo (public/caplingo-sw.js), que guarda telas, imagens e
// animações no aparelho. Depois da primeira abertura com internet, o jogo abre e roda sem sinal.
export const registrarOffline = () => {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker
    .register('/caplingo-sw.js', { scope: '/caplingo' })
    .then(() => navigator.serviceWorker.ready)
    .then((reg) => reg.active?.postMessage('preparar')) // completa o que faltou numa abertura anterior com sinal ruim
    .catch(() => undefined);
};

/** true quando o jogo inteiro já está guardado neste aparelho */
export const jogoGuardado = async (): Promise<boolean> => {
  try {
    if (!('caches' in window)) return false;
    for (const nome of await caches.keys()) {
      if (nome.startsWith('caplingo-') && nome !== 'caplingo-fontes' && (await (await caches.open(nome)).match('/__pronto'))) return true;
    }
  } catch {
    /* navegador sem cache: segue sem a marca */
  }
  return false;
};
