import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ClipboardCopy, Compass, CopyPlus, Download, ImageUp, MoveVertical, Plus, RotateCcw, RotateCw, Shuffle, Trash2, Undo2, Upload, X } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { usePageMeta } from '@/hooks/usePageMeta';

// Tapete com a proporção da imagem oficial (12700 x 11814): 100 cm de altura, 107,5 cm de largura.
// O canvas desenha 10 px por cm.
const MAT_W_CM = 107.5;
const MAT_H_CM = 100;
const PX_PER_CM = 10;
const ROBOT_CM = 10;
// Na imagem, a base é o quadrado do canto inferior esquerdo, com ~15,5% da altura.
const BASE_CM = 15.5;
// Imagem opcional do tapete. Se o arquivo não existir, aparece uma grade de 10 em 10 cm.
const DEFAULT_BG = '/images/tapete-tbr.jpg';
const ROUTE_COLORS = ['#ea580c', '#2563eb', '#16a34a', '#9333ea', '#dc2626', '#0891b2', '#ca8a04', '#db2777'];

type Command = { type: 'reto'; cm: number } | { type: 'virar'; deg: number } | { type: 'girar'; deg: number };

type Route = { id: number; name: string; color: string; commands: Command[] };

type Pose = { x: number; y: number; heading: number };

// Posição inicial: centro da base, no canto inferior esquerdo, virado para cima (0º).
const START: Pose = { x: BASE_CM / 2, y: MAT_H_CM - BASE_CM / 2, heading: 0 };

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
    if (c.type === 'girar') {
      pose = { ...pose, heading: (((pose.heading + c.deg) % 360) + 360) % 360 };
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

// Formato do JSON de salvar/carregar:
// { "rotas": [ { "nome": "Rota 1", "cor": "#ea580c", "comandos": [
//   { "tipo": "reto", "cm": 30 }, { "tipo": "virar", "graus": 90 }, { "tipo": "girar", "graus": -45 } ] } ] }
const toJson = (routes: Route[]) =>
  JSON.stringify(
    {
      rotas: routes.map((r) => ({
        nome: r.name,
        cor: r.color,
        comandos: r.commands.map((c) => (c.type === 'reto' ? { tipo: 'reto', cm: c.cm } : { tipo: c.type, graus: c.deg })),
      })),
    },
    null,
    2
  );

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

// Aceita {rotas:[...]}, uma lista de rotas ou uma rota só. Lança Error com a mensagem para o usuário.
const parseRoutes = (text: string): Omit<Route, 'id'>[] => {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('O texto não é um JSON válido.');
  }
  const list = Array.isArray(data) ? data : Array.isArray((data as { rotas?: unknown })?.rotas) ? (data as { rotas: unknown[] }).rotas : [data];
  if (!list.length) throw new Error('O JSON não tem nenhuma rota.');
  return list.map((raw, i) => {
    const r = raw as { nome?: unknown; cor?: unknown; comandos?: unknown };
    if (!r || typeof r !== 'object' || !Array.isArray(r.comandos)) throw new Error(`A rota ${i + 1} não tem a lista "comandos".`);
    const commands = r.comandos.map((raw, j): Command => {
      const c = raw as { tipo?: unknown; cm?: unknown; graus?: unknown };
      const where = `rota ${i + 1}, comando ${j + 1}`;
      if (c?.tipo === 'reto' && isNum(c.cm)) return { type: 'reto', cm: c.cm };
      if (c?.tipo === 'virar' && isNum(c.graus)) return { type: 'virar', deg: c.graus };
      if (c?.tipo === 'girar' && isNum(c.graus)) return { type: 'girar', deg: c.graus };
      throw new Error(`Comando inválido (${where}). Use tipo "reto" com "cm", ou "virar"/"girar" com "graus".`);
    });
    return {
      name: typeof r.nome === 'string' && r.nome.trim() ? r.nome.trim() : `Rota ${i + 1}`,
      color: typeof r.cor === 'string' && /^#[0-9a-f]{3,8}$/i.test(r.cor) ? r.cor : ROUTE_COLORS[i % ROUTE_COLORS.length],
      commands,
    };
  });
};

const validValue = (type: Command['type'], n: number) => Number.isFinite(n) && (type === 'virar' ? n >= 0 && n <= 360 : n !== 0);

const withValue = (c: Command, n: number): Command => (c.type === 'reto' ? { type: 'reto', cm: n } : { type: c.type, deg: n });

const valueOf = (c: Command) => (c.type === 'reto' ? c.cm : c.deg);

// Ícones: andar reto = seta nos dois sentidos; virar para = bússola (direção absoluta);
// girar = seta circular, horária para a direita e anti-horária para a esquerda.
const stepIcon = (c: Command) => (c.type === 'reto' ? MoveVertical : c.type === 'virar' ? Compass : c.deg < 0 ? RotateCcw : RotateCw);

const stepLabel = (c: Command) => (c.type === 'reto' ? 'Andar reto' : c.type === 'virar' ? 'Virar para' : 'Girar');

const describe = (c: Command) => {
  if (c.type === 'reto') return c.cm >= 0 ? `Andar ${c.cm} cm para frente` : `Andar ${-c.cm} cm para trás`;
  if (c.type === 'girar') return c.deg >= 0 ? `Girar ${c.deg}º para a direita` : `Girar ${-c.deg}º para a esquerda`;
  return `Virar para ${c.deg}º`;
};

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
  const [action, setAction] = useState<'reto' | 'virar' | 'girar'>('reto');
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

  const [maxErr, setMaxErr] = useState('3');

  // Copia a rota ativa e, em cada "girar", soma um erro inteiro aleatório de 0 até maxErr graus no
  // sentido do giro (o robô passa um pouco do ângulo por causa do embalo quando os motores param).
  const copyWithError = () => {
    const max = Math.min(10, Math.max(0, Math.floor(Number(maxErr)) || 0));
    const id = nextId.current++;
    const color = ROUTE_COLORS.find((c) => !routes.some((r) => r.color === c)) ?? ROUTE_COLORS[(id - 1) % ROUTE_COLORS.length];
    const commands = active.commands.map((c): Command => {
      if (c.type !== 'girar') return c;
      const err = Math.floor(Math.random() * (max + 1));
      return { type: 'girar', deg: c.deg + Math.sign(c.deg) * err };
    });
    setRoutes((rs) => [...rs, { id, name: `${active.name} com erro`, color, commands }]);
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
    ctx.fillStyle = 'rgba(34, 197, 94, 0.15)';
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 4;
    ctx.fillRect(0, px(MAT_H_CM - BASE_CM), px(BASE_CM), px(BASE_CM));
    ctx.strokeRect(0, px(MAT_H_CM - BASE_CM), px(BASE_CM), px(BASE_CM));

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

  // Posição em que o próximo comando entra. Sem escolha, vai para o fim da lista.
  const [insertAt, setInsertAt] = useState<number | null>(null);
  useEffect(() => setInsertAt(null), [active.id]);
  const at = insertAt === null ? commands.length : Math.min(insertAt, commands.length);

  const add = () => {
    const n = Number(value.replace(',', '.'));
    if (value.trim() === '' || !validValue(action, n)) return;
    const cmd: Command = action === 'reto' ? { type: 'reto', cm: n } : { type: action, deg: n };
    setCommands((c) => [...c.slice(0, at), cmd, ...c.slice(at)]);
    if (insertAt !== null) setInsertAt(at + 1);
    setValue('');
  };

  const editStep = (i: number, n: number) => setCommands((c) => c.map((x, j) => (j === i ? withValue(x, n) : x)));
  const removeStep = (i: number) => {
    setCommands((c) => c.filter((_, j) => j !== i));
    setInsertAt(null);
  };
  const duplicateStep = (i: number) => setCommands((c) => [...c.slice(0, i + 1), c[i], ...c.slice(i + 1)]);
  const moveStep = (i: number, dir: -1 | 1) =>
    setCommands((c) => {
      const j = i + dir;
      if (j < 0 || j >= c.length) return c;
      const copy = [...c];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  const [json, setJson] = useState('');
  const [jsonMsg, setJsonMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const copyJson = async () => {
    const text = toJson(routes);
    setJson(text);
    try {
      await navigator.clipboard.writeText(text);
      setJsonMsg({ ok: true, text: 'JSON copiado. Guarde em algum lugar para carregar depois.' });
    } catch {
      setJsonMsg({ ok: true, text: 'JSON gerado na caixa abaixo. Copie de lá.' });
    }
  };

  const loadJson = () => {
    try {
      const loaded = parseRoutes(json);
      const withIds = loaded.map((r, i) => ({ ...r, id: i + 1 }));
      nextId.current = withIds.length + 1;
      setRoutes(withIds);
      setActiveId(1);
      setJsonMsg({ ok: true, text: `${withIds.length} rota(s) carregada(s). As rotas atuais foram substituídas.` });
    } catch (e) {
      setJsonMsg({ ok: false, text: e instanceof Error ? e.message : 'Não foi possível carregar o JSON.' });
    }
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
          Monte uma ou mais rotas, cada uma com sua cor, usando três comandos: andar em linha reta (em cm), virar para uma direção (0º a 360º) ou girar uma quantidade de graus para a esquerda ou para a direita. O robô deixa o rastro por onde passa.
        </p>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div>
            <div className="mx-auto w-full max-w-[780px] overflow-hidden rounded-lg border bg-white shadow">
              <canvas ref={canvasRef} style={{ aspectRatio: `${MAT_W_CM} / ${MAT_H_CM}` }} width={MAT_W_CM * PX_PER_CM} height={MAT_H_CM * PX_PER_CM} className="block h-auto w-full" />
            </div>
            <p className="mx-auto mt-2 max-w-[780px] text-sm text-muted-foreground">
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
                <div className="space-y-1 border-t pt-3">
                  <Label htmlFor="max-err" className="text-sm">
                    Erro máximo por giro (graus)
                  </Label>
                  <div className="flex gap-2">
                    <Input id="max-err" type="number" inputMode="numeric" min={0} max={10} value={maxErr} onChange={(e) => setMaxErr(e.target.value)} className="w-20" />
                    <Button variant="outline" size="sm" className="flex-1" disabled={!commands.some((c) => c.type === 'girar')} onClick={copyWithError}>
                      <Shuffle className="mr-1 h-4 w-4" /> Copiar {active.name} com erro
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Cria uma cópia da rota ativa em que cada "Girar" ganha de 0 a {Math.min(10, Math.max(0, Math.floor(Number(maxErr)) || 0))}º a mais, sorteados, no sentido do giro. Os ângulos sorteados aparecem na lista de comandos.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Novo comando em {active.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <Button variant={action === 'reto' ? 'default' : 'outline'} onClick={() => setAction('reto')}>
                    <MoveVertical className="mr-1 h-4 w-4" /> Andar reto
                  </Button>
                  <Button variant={action === 'virar' ? 'default' : 'outline'} onClick={() => setAction('virar')}>
                    <Compass className="mr-1 h-4 w-4" /> Virar para
                  </Button>
                  <Button variant={action === 'girar' ? 'default' : 'outline'} onClick={() => setAction('girar')}>
                    <RotateCw className="mr-1 h-4 w-4" /> Girar
                  </Button>
                </div>
                <div>
                  <Label htmlFor="valor">{action === 'reto'
                      ? 'Distância (cm). Negativo anda para trás.'
                      : action === 'girar'
                        ? 'Graus a girar a partir da direção atual. Positivo gira para a direita, negativo para a esquerda.'
                        : 'Ângulo (0 a 360). 0º é para cima, 90º para a direita.'}</Label>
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
                  {at === commands.length ? 'Adicionar ao fim' : `Inserir como passo ${at + 1}`}
                </Button>
                {insertAt !== null && (
                  <button type="button" className="text-xs text-muted-foreground underline" onClick={() => setInsertAt(null)}>
                    Inserindo depois do passo {at}. Voltar a adicionar no fim.
                  </button>
                )}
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
                  <ol className="max-h-96 space-y-1 overflow-auto text-sm">
                    {commands.map((c, i) => (
                      <li key={i} className={`flex items-center gap-1 rounded-md border px-2 py-1 ${insertAt === i + 1 ? 'border-primary bg-accent' : ''}`}>
                        <span className="w-5 shrink-0 text-right text-xs text-muted-foreground">{i + 1}</span>
                        {(() => {
                          const Icon = stepIcon(c);
                          return <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />;
                        })()}
                        <span className="min-w-0 flex-1 truncate" title={describe(c)}>
                          {stepLabel(c)}
                        </span>
                        <Input
                          key={`${active.id}-${i}-${valueOf(c)}`}
                          type="number"
                          inputMode="decimal"
                          aria-label={`Valor do passo ${i + 1}: ${describe(c)}`}
                          defaultValue={valueOf(c)}
                          className="h-8 w-20 px-2"
                          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                          onBlur={(e) => {
                            const n = Number(e.target.value.replace(',', '.'));
                            if (e.target.value.trim() !== '' && validValue(c.type, n)) editStep(i, n);
                            else e.target.value = String(valueOf(c));
                          }}
                        />
                        <span className="w-5 shrink-0 text-xs text-muted-foreground">{c.type === 'reto' ? 'cm' : 'º'}</span>
                        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Subir passo ${i + 1}`} disabled={i === 0} onClick={() => moveStep(i, -1)}>
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Descer passo ${i + 1}`} disabled={i === commands.length - 1} onClick={() => moveStep(i, 1)}>
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Duplicar passo ${i + 1}`} onClick={() => duplicateStep(i)}>
                          <CopyPlus className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Inserir novo comando depois do passo ${i + 1}`} onClick={() => setInsertAt(i + 1)}>
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Remover passo ${i + 1}`} onClick={() => removeStep(i)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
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
                <CardTitle className="text-lg">Salvar e carregar rotas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" size="sm" onClick={copyJson}>
                  <ClipboardCopy className="mr-1 h-4 w-4" /> Copiar JSON das rotas
                </Button>
                <Label htmlFor="json" className="block text-sm text-muted-foreground">
                  Para carregar, cole aqui o JSON e clique em Carregar. As rotas atuais serão substituídas.
                </Label>
                <Textarea
                  id="json"
                  value={json}
                  onChange={(e) => {
                    setJson(e.target.value);
                    setJsonMsg(null);
                  }}
                  rows={6}
                  spellCheck={false}
                  className="font-mono text-xs"
                  placeholder='{"rotas":[{"nome":"Rota 1","cor":"#ea580c","comandos":[{"tipo":"reto","cm":30},{"tipo":"girar","graus":90}]}]}'
                />
                <Button size="sm" disabled={!json.trim()} onClick={loadJson}>
                  <Upload className="mr-1 h-4 w-4" /> Carregar
                </Button>
                {jsonMsg && (
                  <p role="status" className={`text-sm ${jsonMsg.ok ? 'text-muted-foreground' : 'font-medium text-destructive'}`}>
                    {jsonMsg.text}
                  </p>
                )}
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
                  Por padrão, o tapete oficial do TBR. Uma imagem escolhida aqui é esticada para {MAT_W_CM} × {MAT_H_CM} cm e fica só no seu navegador.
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
