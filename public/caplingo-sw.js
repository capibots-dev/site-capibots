// Service worker do CapLingo: guarda o jogo inteiro no aparelho para funcionar sem internet.
// A lista de arquivos e a versão são preenchidas no build (plugin caplingoOffline em vite.config.ts).
// Só cuida de /caplingo; o resto do site não passa por aqui.
const VERSAO = '__VERSAO__';
const ARQUIVOS = /*__ARQUIVOS__*/ [];
const CACHE = `caplingo-${VERSAO}`;
const FONTES = 'caplingo-fontes';
const CASCA = '/caplingo/';
const FONTE_CSS = 'https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700;800;900&display=swap';

// Guarda o que ainda falta. Devolve true quando tudo está no cache. Pode ser chamada de novo para completar.
const preparar = async () => {
  const cache = await caches.open(CACHE);
  const faltando = [];
  for (const url of ARQUIVOS) if (!(await cache.match(url))) faltando.push(url);
  const resultados = await Promise.all(
    faltando.map(async (url) => {
      try {
        const r = await fetch(url, { cache: 'reload' });
        if (!r.ok) return false;
        await cache.put(url, r);
        return true;
      } catch {
        return false;
      }
    }),
  );
  // a fonte Nunito vem do Google; sem ela o jogo continua, só muda a letra
  try {
    const fontes = await caches.open(FONTES);
    if (!(await fontes.match(FONTE_CSS))) {
      const css = await fetch(FONTE_CSS);
      const texto = await css.clone().text();
      await fontes.put(FONTE_CSS, css);
      const urls = [...texto.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
      await Promise.all(urls.map((u) => fontes.add(u).catch(() => undefined)));
    }
  } catch {
    /* sem internet para a fonte: tenta na próxima vez */
  }
  const completo = resultados.every(Boolean);
  if (completo) await cache.put('/__pronto', new Response(VERSAO));
  return completo;
};

self.addEventListener('install', (evento) => {
  evento.waitUntil(preparar().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      for (const nome of await caches.keys()) if (nome.startsWith('caplingo-') && nome !== CACHE && nome !== FONTES) await caches.delete(nome);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (evento) => {
  if (evento.data === 'preparar') evento.waitUntil(preparar());
});

const dosArquivos = (url) => url.origin === self.location.origin && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/caplingo/') || url.pathname.startsWith('/images/caplingo/'));

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return;
  const url = new URL(pedido.url);

  // telas do jogo: devolve a casca guardada na hora (o React Router desenha a rota) e não espera sinal ruim
  if (pedido.mode === 'navigate' && url.origin === self.location.origin && (url.pathname === '/caplingo' || url.pathname.startsWith('/caplingo/'))) {
    evento.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        return (await cache.match(CASCA)) ?? fetch(pedido);
      })(),
    );
    return;
  }

  if (dosArquivos(url)) {
    evento.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const guardado = await cache.match(pedido, { ignoreSearch: true });
        if (guardado) return guardado;
        const r = await fetch(pedido);
        if (r.ok) cache.put(pedido, r.clone());
        return r;
      })(),
    );
    return;
  }

  // fonte do Google: usa a guardada e atualiza por trás
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    evento.respondWith(
      (async () => {
        const cache = await caches.open(FONTES);
        const guardado = await cache.match(pedido);
        const rede = fetch(pedido).then((r) => {
          if (r.ok) cache.put(pedido, r.clone());
          return r;
        });
        if (guardado) {
          rede.catch(() => undefined);
          return guardado;
        }
        return rede;
      })(),
    );
  }
});
