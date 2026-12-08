import { useEffect, useRef } from 'react';
import { CORES_CONFETE } from '@/lib/animacao';
import { useMovimentoReduzido } from '@/hooks/useMovimentoReduzido';

type Peca = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; cor: string; redonda: boolean };

// Chuva de confete em tela cheia, desenhada num canvas (sem imagem e sem biblioteca). Não bloqueia toques.
// Para tocar de novo, monte com outra `key`.
export const Confete = ({ quantidade = 90, duracao = 2600 }: { quantidade?: number; duracao?: number }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduzido = useMovimentoReduzido();

  useEffect(() => {
    const canvas = ref.current;
    if (reduzido || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const L = window.innerWidth;
    const A = window.innerHeight;
    canvas.width = L * dpr;
    canvas.height = A * dpr;
    ctx.scale(dpr, dpr);

    const pecas: Peca[] = Array.from({ length: quantidade }, () => ({
      x: L * (0.15 + Math.random() * 0.7),
      y: -20 - Math.random() * A * 0.35,
      vx: (Math.random() - 0.5) * 4,
      vy: 2 + Math.random() * 3.5,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      w: 6 + Math.random() * 6,
      h: 9 + Math.random() * 7,
      cor: CORES_CONFETE[Math.floor(Math.random() * CORES_CONFETE.length)],
      redonda: Math.random() < 0.25,
    }));

    let quadro = 0;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const t = agora - inicio;
      ctx.clearRect(0, 0, L, A);
      ctx.globalAlpha = t > duracao - 600 ? Math.max(0, (duracao - t) / 600) : 1;
      for (const p of pecas) {
        p.vy += 0.06; // gravidade
        p.vx *= 0.995;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.cor;
        if (p.redonda) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (t < duracao) quadro = requestAnimationFrame(passo);
      else ctx.clearRect(0, 0, L, A);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [quantidade, duracao, reduzido]);

  if (reduzido) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[60] h-full w-full" />;
};
