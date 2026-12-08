import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { sincronizar, sincronizarDepois } from '@/lib/caplingo';
import { registrarOffline } from '@/lib/caplingoOffline';

// Rota-mãe de /caplingo: enquanto o jogo está aberto, a página deixa de parecer o site da Capibots.
// Troca ícone, nome do app, cor da barra e fonte, esconde o aviso de cookies do site e devolve tudo ao sair.
const COR = '#059669';
const FONTE = 'https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700;800;900&display=swap';

const criar = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string>) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.head.appendChild(el);
  return el;
};

export const RaizApp = () => {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('caplingo');

    // ícones do site viram o do CapLingo (e voltam ao sair)
    const trocados = [...document.head.querySelectorAll<HTMLLinkElement>('link[rel~="icon"], link[rel="apple-touch-icon"]')].map((el) => {
      const antes = { el, href: el.getAttribute('href'), type: el.getAttribute('type'), sizes: el.getAttribute('sizes') };
      el.setAttribute('href', el.rel === 'apple-touch-icon' ? '/caplingo/apple-touch-icon.png' : '/caplingo/icone-192.png');
      el.setAttribute('type', 'image/png');
      el.removeAttribute('sizes');
      return antes;
    });
    const criados = [
      criar('link', { rel: 'manifest', href: '/caplingo/manifest.webmanifest' }),
      criar('meta', { name: 'theme-color', content: COR }),
      criar('meta', { name: 'application-name', content: 'CapLingo' }),
      criar('meta', { name: 'apple-mobile-web-app-title', content: 'CapLingo' }),
      criar('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }),
      criar('meta', { name: 'mobile-web-app-capable', content: 'yes' }),
      criar('link', { rel: 'stylesheet', href: FONTE }),
    ];

    // com conta, traz o que os outros aparelhos fizeram: ao abrir, ao voltar para a aba e ao recuperar a internet
    sincronizarDepois(300);
    const aoVoltar = () => document.visibilityState === 'visible' && void sincronizar();
    const aoFicarOnline = () => void sincronizar();
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('online', aoFicarOnline);
    // na estrada o sinal vai e volta: tenta de novo a cada poucos minutos; se falhar, o jogo segue normal
    const periodico = window.setInterval(() => document.visibilityState === 'visible' && navigator.onLine && void sincronizar(), 4 * 60 * 1000);
    registrarOffline();

    return () => {
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener('online', aoFicarOnline);
      window.clearInterval(periodico);
      html.classList.remove('caplingo');
      criados.forEach((el) => el.remove());
      trocados.forEach(({ el, href, type, sizes }) => {
        if (href !== null) el.setAttribute('href', href);
        if (type !== null) el.setAttribute('type', type);
        else el.removeAttribute('type');
        if (sizes !== null) el.setAttribute('sizes', sizes);
      });
    };
  }, []);

  return <Outlet />;
};
