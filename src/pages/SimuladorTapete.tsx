import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpDown, Download, ImageUp, Plus, RotateCcw, Trash2, Undo2, X } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePageMeta } from '@/hooks/usePageMeta';

// Tapete de 100 cm x 100 cm. O canvas desenha 10 px por cm, então 1000 x 1000 px.
const MAT_W_CM = 100;
const MAT_H_CM = 100;
const PX_PER_CM = 10;
const ROBOT_CM = 15;
const BASE_CM = 25;
// Imagem opcional do tapete. Se o arquivo não existir, aparece uma grade de 10 em 10 cm.
const DEFAULT_BG = '/images/tapete-tbr.jpg';
const ROUTE_COLORS = ['#ea580c', '#2563eb', '#16a34a', '#9333ea', '#dc2626', '#0891b2', '#ca8a04', '#db2777'];

type Command = { type: 'reto'; cm: number } | { type: 'virar'; deg: number };

type Route = { id: number; name: string; color: string; commands: Command[] };

type Pose = { x: number; y: number; heading: number };

// Posição inicial: centro da base, no canto inferior esquerdo, virado para cima (0º).
const START: Pose = { x: BASE_CM / 2 + 2, y: MAT_H_CM - BASE_CM / 2 - 2, heading: 0 };

const rad = (deg: number) => (deg * Math.PI) / 180;

// 0º aponta para cima do tapete e o ângulo cresce no sentido horário (como uma bússola).
const run = (commands: Command[]) => {
  const points = [{ x: START.x, y: START.y }];
  let pose = { ...START };
  let hitEdge = false;
  for (const c of commands) {
    if (c.type === 'virar') {
      pose = { ...pose, heading: ((c.deg % 360) + 360) % 360 };
      continue;
    }
    let x = pose.x + Math.sin(rad(pose.heading)) * c.cm;
    let y = pose.y - Math.cos(rad(pose.heading)) * c.cm;
    const cx = Math.min(MAT_W_CM, Math.max(0, x));
    const cy = Math.min(MAT_H_CM, Math.max(0, y));
    if (cx !== x || cy !== y) hitEdge = true;
    x = cx;
    y = cy;
    pose = { ...pose, x, y };
    points.push({ x, y });
  }
  return { points, pose, hitEdge };
};

const describe = (c: Command) => (c.type === 'reto' ? (c.cm >= 0 ? `Andar ${c.cm} cm para frente` : `Andar ${-c.cm} cm para trás`) : `Virar para ${c.deg}º`);

const SimuladorTapete = () => {
  usePageMeta({
    title: 'Simulador do tapete | Capibots',
    description: 'Simulador de rotas do tapete do TBR: o robô anda e gira e deixa um rastro, como a tartaruga do Logo.',
    noindex: true,
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [routes, setRoutes] = useState<Route[]>([{ id: 1, name: 'Rota 1', color: ROUTE_COLORS[0], commands: [] }]);
  const [activeId, setActiveId] = useState(1);
  const nextId = useRef(2);
  const [action, setAction] = useState<'reto' | 'virar'>('reto');
  const [value, setValue] = useState('');
  const [bgUrl, setBgUrl] = useState<string>(DEFAULT_BG);
  const [bg, setBg] = useState<HTMLImageElement | null>(null);

  const active = routes.find((r) => r.id === activeId) ?? routes[0];
  const commands = active.commands;
  const runs = useMemo(() => routes.map((r) => ({ route: r, ...run(r.commands) })), [routes]);
  const { pose, hitEdge } = runs.find((r) => r.route.id === active.id)!;

  const setCommands = (fn: (c: Command[]) => Command[]) =>
    setRoutes((rs) => rs.map((r) => (r.id === active.id ? { ...r, commands: fn(r.commands) } : r)));

  const addRoute = () => {
    const id = nextId.current++;
    const color = ROUTE_COLORS.find((c) => !routes.some((r) => r.color === c)) ?? ROUTE_COLORS[(id - 1) % ROUTE_COLORS.length];
    setRoutes((rs) => [...rs, { id, name: `Rota ${id}`, color, commands: [] }]);
    setActiveId(id);
  };

  const removeRoute = (id: number) => {
    const left = routes.filter((r) => r.id !== id);
    if (!left.length) return;
    setRoutes(left);
    if (id === activeId) setActiveId(left[left.length - 1].id);
  };

  useEffect(() => {
    const img = new Image();
    img.onload = () => setBg(img);
    img.onerror = () => setBg(null);
    img.src = bgUrl;
    return () => {
      if (bgUrl.startsWith('blob:')) img.onload = null;
    };
  }, [bgUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const W = MAT_W_CM * PX_PER_CM;
    const H = MAT_H_CM * PX_PER_CM;
    const px = (cm: number) => cm * PX_PER_CM;

    ctx.clearRect(0, 0, W, H);
    if (bg) {
      ctx.drawImage(bg, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, W, H);
      ctx.lineWidth = 1;
      for (let cm = 0; cm <= MAT_W_CM; cm += 10) {
        ctx.strokeStyle = cm % 50 === 0 ? '#94a3b8' : '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(px(cm), 0);
        ctx.lineTo(px(cm), H);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, px(cm));
        ctx.lineTo(W, px(cm));
        ctx.stroke();
      }
    }

    // Base (área de saída)
    ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 4;
    ctx.fillRect(px(2), px(MAT_H_CM - BASE_CM - 2), px(BASE_CM), px(BASE_CM));
    ctx.strokeRect(px(2), px(MAT_H_CM - BASE_CM - 2), px(BASE_CM), px(BASE_CM));

    // Rastros e robôs de todas as rotas; a rota ativa é desenhada por cima
    const ordered = [...runs].sort((x, y) => Number(x.route.id === activeId) - Number(y.route.id === activeId));
    for (const { route, points, pose: p } of ordered) {
      const isActive = route.id === activeId;
      ctx.globalAlpha = isActive ? 1 : 0.75;
      ctx.strokeStyle = route.color;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      points.forEach((pt, i) => (i === 0 ? ctx.moveTo(px(pt.x), px(pt.y)) : ctx.lineTo(px(pt.x), px(pt.y))));
      ctx.stroke();

      // Robô: quadrado com uma ponta indicando a frente
      ctx.save();
      ctx.translate(px(p.x), px(p.y));
      ctx.rotate(rad(p.heading));
      const s = px(ROBOT_CM);
      ctx.fillStyle = route.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = isActive ? 4 : 2;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(0, -s / 2 - 2);
      ctx.lineTo(-s / 4, -s / 8);
      ctx.lineTo(s / 4, -s / 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }, [bg, runs, activeId]);

  const add = () => {
    const n = Number(value.replace(',', '.'));
    if (value.trim() === '' || !Number.isFinite(n)) return;
    if (action === 'reto') {
      if (n === 0) return;
      setCommands((c) => [...c, { type: 'reto', cm: n }]);
    } else {
      if (n < 0 || n > 360) return;
      setCommands((c) => [...c, { type: 'virar', deg: n }]);
    }
    setValue('');
  };

  const onBgFile = (file?: File) => {
    if (!file) return;
    setBgUrl((old) => {
      if (old.startsWith('blob:')) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
  };

  const download = () => {
    const a = document.createElement('a');
    a.href = canvasRef.current!.toDataURL('image/png');
    a.download = 'rota-tapete.png';
    a.click();
  };

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 py-10">
        <h1 className="mb-2 text-3xl font-bold text-gradient">Simulador do tapete</h1>
        <p className="mb-6 max-w-2xl text-muted-foreground">
          Monte uma ou mais rotas, cada uma com sua cor, usando dois comandos: andar em linha reta (em cm) ou virar para uma direção (0º a 360º). O robô deixa o rastro por onde passa.
        </p>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <div className="mx-auto aspect-square w-full max-w-[720px] overflow-hidden rounded-lg border bg-white shadow">
              <canvas ref={canvasRef} width={MAT_W_CM * PX_PER_CM} height={MAT_H_CM * PX_PER_CM} className="block h-full w-full" />
            </div>
            <p className="mx-auto mt-2 max-w-[720px] text-sm text-muted-foreground">
              Tapete de {MAT_W_CM} × {MAT_H_CM} cm. Posição atual: x {pose.x.toFixed(1)} cm, y {(MAT_H_CM - pose.y).toFixed(1)} cm (a partir do canto inferior esquerdo), direção {pose.heading}º.
              {hitEdge && <span className="ml-1 font-medium text-destructive">O robô parou na borda do tapete em algum comando.</span>}
            </p>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Rotas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <ul className="space-y-1">
                  {routes.map((r) => (
                    <li key={r.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setActiveId(r.id)}
                        aria-pressed={r.id === active.id}
                        className={`flex flex-1 items-center gap-2 rounded-md border px-3 py-2 text-left text-sm ${r.id === active.id ? 'border-foreground bg-accent font-medium' : 'hover:bg-accent'}`}
                      >
                        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
                        {r.name}
                        <span className="ml-auto text-xs text-muted-foreground">{r.commands.length} cmd</span>
                      </button>
                      {routes.length > 1 && (
                        <Button variant="ghost" size="icon" aria-label={`Remover ${r.name}`} onClick={() => removeRoute(r.id)}>
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
                <Button variant="outline" size="sm" className="w-full" onClick={addRoute}>
                  <Plus className="mr-1 h-4 w-4" /> Nova rota
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Novo comando em {active.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <Button variant={action === 'reto' ? 'default' : 'outline'} onClick={() => setAction('reto')}>
                    <ArrowUpDown className="mr-1 h-4 w-4" /> Andar reto
                  </Button>
                  <Button variant={action === 'virar' ? 'default' : 'outline'} onClick={() => setAction('virar')}>
                    <RotateCcw className="mr-1 h-4 w-4" /> Virar para
                  </Button>
                </div>
                <div>
                  <Label htmlFor="valor">{action === 'reto' ? 'Distância (cm). Negativo anda para trás.' : 'Ângulo (0 a 360). 0º é para cima, 90º para a direita.'}</Label>
                  <Input
                    id="valor"
                    type="number"
                    inputMode="decimal"
                    value={value}
                    min={action === 'virar' ? 0 : undefined}
                    max={action === 'virar' ? 360 : undefined}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && add()}
                    className="mt-1"
                  />
                </div>
                <Button className="w-full" onClick={add}>
                  Adicionar
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Programa de {active.name} ({commands.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {commands.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum comando ainda. O robô desta rota está na base, virado para cima.</p>
                ) : (
                  <ol className="max-h-64 list-decimal space-y-1 overflow-auto pl-5 text-sm">
                    {commands.map((c, i) => (
                      <li key={i}>{describe(c)}</li>
                    ))}
                  </ol>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" disabled={!commands.length} onClick={() => setCommands((c) => c.slice(0, -1))}>
                    <Undo2 className="mr-1 h-4 w-4" /> Desfazer
                  </Button>
                  <Button variant="outline" size="sm" disabled={!commands.length} onClick={() => setCommands(() => [])}>
                    <Trash2 className="mr-1 h-4 w-4" /> Limpar
                  </Button>
                  <Button variant="outline" size="sm" onClick={download}>
                    <Download className="mr-1 h-4 w-4" /> Salvar PNG
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Imagem do tapete</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <Label htmlFor="bg" className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-3 py-2 hover:bg-accent">
                  <ImageUp className="h-4 w-4" /> Escolher imagem
                </Label>
                <input id="bg" type="file" accept="image/*" className="sr-only" onChange={(e) => onBgFile(e.target.files?.[0])} />
                <p className="text-muted-foreground">
                  A imagem é esticada para {MAT_W_CM} × {MAT_H_CM} cm e fica só no seu navegador. Para deixar uma fixa, salve em <code>public{DEFAULT_BG}</code>.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SimuladorTapete;
