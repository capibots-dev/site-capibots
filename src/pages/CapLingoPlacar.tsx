import { useCallback, useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { AppShell } from "@/components/caplingo/AppShell";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/caplingo/Avatar";
import { FormConta } from "@/components/caplingo/FormConta";
import { IconeAnim, Mascote } from "@/components/caplingo/Mascote";
import type { AnimNome } from "@/lib/animacao";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  buscarPlacar,
  placarGuardado,
  lerProgresso,
  sairDaConta,
  sincronizar,
  sortearAvatar,
  trocarAvatar,
  type LinhaPlacar,
  type Placar,
} from "@/lib/caplingo";
import { cn } from "@/lib/utils";

const meta = {
  title: "Placar | CapLingo",
  description: "Mini competição de pontos entre as crianças da Capibots.",
  noindex: true,
};

const MEDALHAS: AnimNome[] = ["medalha1", "medalha2", "medalha3"];

const Tabela = ({
  linhas,
  eu,
  destaque,
}: {
  linhas: LinhaPlacar[];
  eu?: string;
  destaque?: boolean;
}) =>
  linhas.length === 0 ? (
    <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center text-muted-foreground">
      <Mascote pose="mascotePensando" className="h-28 w-auto" />
      Ninguém pontuou ainda. Faça uma lição e abra o placar!
    </div>
  ) : (
    <ol className="space-y-2">
      {linhas.map((l, i) => {
        const sou =
          eu !== undefined && l.apelido.toLowerCase() === eu.toLowerCase();
        return (
          <li
            key={l.apelido}
            className={cn(
              "flex items-center gap-3 rounded-2xl border-2 p-3",
              sou && "border-orange-400 bg-orange-50",
              sou && destaque && "cap-destaque",
            )}
          >
            <span className="flex w-8 shrink-0 items-center justify-center text-xl font-extrabold">
              {MEDALHAS[i] ? (
                <IconeAnim
                  nome={MEDALHAS[i]}
                  className={cn("h-8 w-auto", sou && destaque && "cap-pop")}
                />
              ) : (
                i + 1
              )}
              <span className="sr-only">{i + 1}º lugar</span>
            </span>
            <Avatar n={l.avatar} className="h-11 w-11 text-2xl" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">
                {l.apelido}
                {sou && (
                  <span className="ml-2 text-xs font-semibold text-orange-600">
                    você
                  </span>
                )}
              </span>
              <span className="block text-xs text-muted-foreground">
                {l.licoes} {l.licoes === 1 ? "lição" : "lições"}
                {l.dias > 1 && ` em ${l.dias} dias`}
              </span>
            </span>
            <span className="flex items-center gap-1 font-extrabold text-yellow-600">
              <IconeAnim nome="raio" className="h-5 w-5" />
              {l.xp}
            </span>
          </li>
        );
      })}
    </ol>
  );

// Guarda em que posição a criança estava na última visita, para comemorar quando ela sobe
const CHAVE_POSICAO = "capibots-caplingo-posicao";
const lerPosicoes = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_POSICAO) ?? "{}");
  } catch {
    return {};
  }
};

const CapLingoPlacar = () => {
  usePageMeta(meta);
  const [jogador, setJogador] = useState(() => lerProgresso().jogador);
  const [aviso, setAviso] = useState(() => lerProgresso().aviso === "sessao");
  const [erroSair, setErroSair] = useState("");
  const [placar, setPlacar] = useState<Placar | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [antigo, setAntigo] = useState(false);
  const [aba, setAba] = useState<"hoje" | "total">("hoje");
  const [subiu, setSubiu] = useState<{
    para: number;
    aba: "hoje" | "total";
  } | null>(null);

  const carregar = useCallback(async () => {
    setFalhou(false);
    setAntigo(false);
    await sincronizar(); // garante que seus pontos de hoje já estão no servidor antes de pedir a lista
    const dados = await buscarPlacar();
    if (!dados) {
      // sem sinal: mostra o último placar que deu para baixar
      const guardado = placarGuardado();
      if (guardado) {
        setPlacar(guardado);
        setAntigo(true);
      } else setFalhou(true);
      return;
    }
    setPlacar(dados);
    const eu = lerProgresso().jogador?.apelido.toLowerCase();
    if (!eu) return;
    const antes = lerPosicoes();
    const novas = { ...antes };
    for (const a of ["hoje", "total"] as const) {
      const pos = dados[a].findIndex((l) => l.apelido.toLowerCase() === eu);
      if (pos < 0) continue;
      novas[`${dados.dia}:${a}`] = pos + 1;
      if (a === "total") novas.total = pos + 1;
      const anterior = a === "total" ? antes.total : antes[`${dados.dia}:${a}`];
      if (anterior !== undefined && pos + 1 < anterior)
        setSubiu({ para: pos + 1, aba: a });
    }
    try {
      localStorage.setItem(CHAVE_POSICAO, JSON.stringify(novas));
    } catch {
      // sem armazenamento: só não comemora a subida
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Troca o avatar por outro sorteado: vale na hora aqui, e o servidor é avisado em segundo plano
  const sortearOutro = () => {
    if (!jogador) return;
    if (trocarAvatar(sortearAvatar(jogador.avatar)))
      setJogador(lerProgresso().jogador);
  };

  const sair = async () => {
    if (
      !window.confirm(
        "Sair da conta neste aparelho? Seu progresso fica guardado na conta, e este aparelho volta ao começo.",
      )
    )
      return;
    const r = await sairDaConta();
    if (r.ok === false) {
      setErroSair(r.erro);
      return;
    }
    setErroSair("");
    setJogador(undefined);
  };

  return (
    <AppShell estreito>
      <h1 className="flex items-center gap-2 text-2xl font-black">
        <Trophy className="h-8 w-8 text-yellow-500" />
        Placar da Capibots
      </h1>
      <p className="mb-6 text-muted-foreground">
        Quem faz mais pontos até o torneio? Cada lição concluída soma XP.
      </p>

      {aviso && !jogador && (
        <p
          role="status"
          className="mb-4 rounded-2xl border-2 border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900"
        >
          Sua sessão terminou neste aparelho. Entre de novo para voltar a
          sincronizar. O que você fez aqui não se perdeu.
        </p>
      )}
      {!jogador && (
        <section
          className="mb-6 rounded-3xl border-2 p-5"
          aria-label="Criar conta ou entrar"
        >
          <p className="mb-4 text-sm text-muted-foreground">
            Crie sua conta para aparecer no placar e guardar seu progresso. Dá
            para entrar em outro aparelho com o mesmo apelido e a mesma senha.
          </p>
          <FormConta
            aoConcluir={() => {
              setJogador(lerProgresso().jogador);
              setAviso(false);
              void carregar();
            }}
          />
        </section>
      )}
      <>
        <div className="mb-4 flex rounded-2xl bg-muted p-1" role="tablist">
          {(["hoje", "total"] as const).map((a) => (
            <button
              key={a}
              role="tab"
              aria-selected={aba === a}
              onClick={() => setAba(a)}
              className={cn(
                "flex-1 rounded-xl py-2 font-bold transition",
                aba === a ? "bg-background shadow" : "text-muted-foreground",
              )}
            >
              {a === "hoje" ? (
                <span className="inline-flex items-center gap-1">
                  <IconeAnim nome="chama" className="h-5 w-5" /> Hoje
                </span>
              ) : (
                "Total"
              )}
            </button>
          ))}
        </div>
        {falhou ? (
          <p className="rounded-2xl border-2 border-red-200 bg-red-50 p-4 text-center text-red-800">
            Sem internet para carregar o placar. O jogo continua normal; abra de novo quando o sinal voltar.
          </p>
        ) : placar ? (
          <>
            {antigo && (
              <p role="status" className="mb-3 rounded-2xl bg-amber-100 p-3 text-center text-sm font-bold text-amber-900">
                Sem internet agora: este é o último placar que baixei. Ele atualiza quando o sinal voltar.
              </p>
            )}
            {subiu && subiu.aba === aba && (
              <p
                role="status"
                className="cap-pop mb-3 flex items-center justify-center gap-2 rounded-2xl bg-orange-100 p-3 text-center font-extrabold text-orange-800"
              >
                <IconeAnim nome="brilho" className="h-6 w-6" />
                Você subiu para o {subiu.para}º lugar!
              </p>
            )}
            <Tabela
              linhas={placar[aba]}
              eu={jogador?.apelido}
              destaque={subiu?.aba === aba}
            />
          </>
        ) : (
          <p className="p-6 text-center text-muted-foreground">Carregando…</p>
        )}
        <div className="mt-6 flex items-center justify-between gap-3 text-sm">
          <Button variant="outline" onClick={() => void carregar()}>
            Atualizar
          </Button>
          {jogador && (
            <span className="flex items-center gap-2 text-muted-foreground">
              <Avatar n={jogador.avatar} className="h-9 w-9 text-xl" />
              <strong>{jogador.apelido}</strong> ·{" "}
              <button onClick={sortearOutro} className="underline">
                trocar avatar
              </button>{" "}
              ·{" "}
              <button onClick={() => void sair()} className="underline">
                sair
              </button>
            </span>
          )}
        </div>
        {erroSair && (
          <p role="alert" className="mt-3 text-sm font-semibold text-red-600">
            {erroSair}
          </p>
        )}
      </>
    </AppShell>
  );
};

export default CapLingoPlacar;
