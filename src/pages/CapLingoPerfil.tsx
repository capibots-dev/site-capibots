import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Trash2, WifiOff } from 'lucide-react';
import { AppShell } from '@/components/caplingo/AppShell';
import { Avatar } from '@/components/caplingo/Avatar';
import { IconeAnim } from '@/components/caplingo/Mascote';
import { FormConta } from '@/components/caplingo/FormConta';
import { Placar as Cartao } from '@/components/caplingo/Comum';
import { Button } from '@/components/ui/button';
import { usePageMeta } from '@/hooks/usePageMeta';
import { jogoGuardado } from '@/lib/caplingoOffline';
import { INDICE, TRILHAS, apagarProgresso, coberturaDe, definirSenha, estadoDaSincronizacao, estrelas, formatarTempo, lerProgresso, sairDaConta, sequenciaAtual, sincronizar, sortearAvatar, trocarAvatar } from '@/lib/caplingo';

const meta = { title: 'Perfil | CapLingo', description: 'Seus números no CapLingo.', noindex: true };

const CapLingoPerfil = () => {
  usePageMeta(meta);
  const [versao, setVersao] = useState(0);
  const [mensagem, setMensagem] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [rolando, setRolando] = useState(0);
  const [guardado, setGuardado] = useState<boolean | null>(null);
  useEffect(() => {
    void jogoGuardado().then(setGuardado);
  }, []);
  // relê o progresso depois de trocar o avatar, sair do placar ou apagar tudo
  const p = useMemo(() => lerProgresso(), [versao]); // eslint-disable-line react-hooks/exhaustive-deps
  const jogador = p.jogador;

  const unidades = TRILHAS.flatMap((t) => t.unidades.map((u) => ({ trilha: t, unidade: u, dados: p.unidades[`${t.id}/${u.id}`] })));
  const concluidas = unidades.filter((u) => u.dados?.vezes).length;
  const estrelasGanhas = unidades.reduce((soma, u) => soma + estrelas(u.dados), 0);
  const geral = coberturaDe(p, INDICE);
  const dominio = geral.total ? Math.round((geral.dominada / geral.total) * 100) : 0;
  const melhorSimulado = p.simulado.melhor;

  const sortearOutro = () => {
    if (jogador && trocarAvatar(sortearAvatar(jogador.avatar))) {
      setVersao((v) => v + 1);
      setRolando((r) => r + 1);
    }
  };

  const sair = async () => {
    if (!window.confirm('Sair da conta neste aparelho? Seu progresso fica guardado na conta, e este aparelho volta ao começo.')) return;
    setOcupado(true);
    const r = await sairDaConta();
    setOcupado(false);
    if (r.ok === false) setMensagem(r.erro);
    else {
      setMensagem('');
      setVersao((v) => v + 1);
    }
  };

  const sincronizarAgora = async () => {
    setOcupado(true);
    const ok = await sincronizar();
    setOcupado(false);
    setMensagem(ok ? 'Tudo guardado na sua conta.' : 'Sem internet agora. O jogo continua, e o progresso fica guardado no aparelho até dar para sincronizar.');
    setVersao((v) => v + 1);
  };

  const guardarSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    const r = await definirSenha(novaSenha);
    setOcupado(false);
    if (r.ok === false) setMensagem(r.erro);
    else {
      setNovaSenha('');
      setMensagem('Senha criada! Agora você pode entrar em outros aparelhos.');
      setVersao((v) => v + 1);
    }
  };

  const apagar = () => {
    if (!window.confirm('Apagar TODO o seu progresso neste aparelho (XP, estrelas, sequência, erros e apelido)? Isso não pode ser desfeito.')) return;
    apagarProgresso();
    setVersao((v) => v + 1);
  };

  return (
    <AppShell estreito>
      {jogador ? (
        <section className="flex flex-col items-center gap-3 rounded-3xl border-2 p-5 text-center" aria-label="Seu perfil">
          <Avatar key={rolando} n={jogador.avatar} className={`h-28 w-28 border-4 border-primary/40 text-6xl ${rolando ? 'cap-giro' : ''}`} />
          <h1 className="break-all text-2xl font-black">{jogador.apelido}</h1>
          <Button variant="outline" size="sm" onClick={sortearOutro}>
            <IconeAnim key={rolando} nome="dados" className={`mr-1.5 h-5 w-5 ${rolando ? 'cap-rola' : ''}`} />
            Trocar avatar
          </Button>
          <p className="text-xs text-muted-foreground" role="status">
            {estadoDaSincronizacao() === 'erro' ? 'Sem sinal para guardar o último progresso na conta. Tudo está salvo neste aparelho e tentamos de novo daqui a pouco.' : 'Seu progresso é guardado na sua conta e vale em qualquer aparelho.'}
          </p>
          <Button variant="outline" size="sm" onClick={() => void sincronizarAgora()} disabled={ocupado}>
            <RefreshCw className="mr-1.5 h-4 w-4" />
            Sincronizar agora
          </Button>
        </section>
      ) : (
        <section className="rounded-3xl border-2 p-5" aria-label="Criar conta ou entrar">
          <h1 className="mb-1 text-2xl font-black">Seu perfil</h1>
          <p className="mb-4 text-sm text-muted-foreground">
            Crie sua conta para guardar o progresso, entrar no placar e continuar em outro aparelho. Já tem conta? Entre com o mesmo apelido e a mesma senha.
            {p.aviso === 'sessao' && ' Sua sessão terminou neste aparelho, mas o que você fez aqui não se perdeu.'}
          </p>
          <FormConta aoConcluir={() => setVersao((v) => v + 1)} />
        </section>
      )}

      {jogador && !jogador.senha && (
        <form onSubmit={guardarSenha} className="mt-4 space-y-2 rounded-2xl border-2 border-yellow-300 bg-yellow-50 p-4">
          <p className="font-bold text-yellow-900">Crie uma senha para a sua conta</p>
          <p className="text-sm text-yellow-900">Sem senha você não consegue entrar em outros aparelhos nem sair desta conta sem perder o acesso.</p>
          <input
            type="password"
            value={novaSenha}
            onChange={(e) => setNovaSenha(e.target.value)}
            autoComplete="new-password"
            maxLength={64}
            placeholder="Pelo menos 4 caracteres"
            aria-label="Nova senha"
            className="w-full rounded-xl border-2 bg-background px-3 py-2 text-lg"
          />
          <Button type="submit" className="w-full" disabled={ocupado || novaSenha.length < 4}>
            Guardar senha
          </Button>
        </form>
      )}

      {mensagem && (
        <p role="status" className="cap-aparece mt-4 flex items-center gap-2 rounded-2xl border-2 p-3 text-sm font-semibold">
          {/^(Tudo guardado|Senha criada)/.test(mensagem) && <IconeAnim nome="certo" className="cap-pop h-7 w-7 shrink-0" />}
          {mensagem}
        </p>
      )}

      <h2 className="mb-3 mt-8 text-lg font-black">Seus números</h2>
      <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-3">
        <Cartao rotulo="XP total" valor={`${p.xp} ⚡`} cor="text-yellow-600" />
        <Cartao rotulo="Sequência atual" valor={`${sequenciaAtual(p)} 🔥`} cor="text-orange-600" />
        <Cartao rotulo="Melhor sequência" valor={`${p.sequencia.melhor} 🔥`} cor="text-orange-600" />
        <Cartao rotulo="Estrelas" valor={`${estrelasGanhas} de ${unidades.length * 3} ⭐`} cor="text-yellow-600" />
        <Cartao rotulo="Unidades concluídas" valor={`${concluidas} de ${unidades.length}`} cor="text-primary" />
        <Cartao rotulo="Perguntas dominadas" valor={`${dominio}%`} cor="text-green-600" />
        <Cartao rotulo="Recorde no Relâmpago" valor={p.relampago.recorde ? `${p.relampago.recorde} acertos` : '-'} cor="text-yellow-600" />
        <Cartao
          rotulo="Melhor simulado"
          valor={melhorSimulado ? `${melhorSimulado.total} de ${melhorSimulado.de}` : '-'}
          cor="text-sky-600"
        />
        <Cartao rotulo="Tempo do melhor simulado" valor={melhorSimulado ? formatarTempo(melhorSimulado.segundos) : '-'} cor="text-sky-600" />
      </div>

      <h2 className="mb-3 mt-8 text-lg font-black">Por trabalho</h2>
      <ul className="space-y-3">
        {TRILHAS.map((t) => {
          const feitas = t.unidades.filter((u) => p.unidades[`${t.id}/${u.id}`]?.vezes).length;
          const c = coberturaDe(p, INDICE.filter((i) => i.trilhaId === t.id));
          return (
            <li key={t.id} className="rounded-2xl border-2 p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-bold">
                  <span aria-hidden>{t.emoji}</span> {t.titulo}
                </span>
                <span className="shrink-0 text-sm text-muted-foreground">
                  {feitas}/{t.unidades.length} unidades
                </span>
              </div>
              <div
                className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label={`${t.titulo}: ${feitas} de ${t.unidades.length} unidades concluídas`}
                aria-valuenow={feitas}
                aria-valuemin={0}
                aria-valuemax={t.unidades.length}
              >
                <div className="h-full rounded-full bg-primary" style={{ width: `${(feitas / t.unidades.length) * 100}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {c.dominada} de {c.total} perguntas dominadas
              </p>
            </li>
          );
        })}
      </ul>

      <h2 className="mb-3 mt-8 text-lg font-black">Neste aparelho</h2>
      <div className="space-y-3 rounded-2xl border-2 border-dashed p-4">
        {jogador ? (
          <>
            <p className="text-sm text-muted-foreground">Vai usar outro aparelho ou emprestar este? Saia da conta: o progresso fica guardado e este aparelho recomeça do zero.</p>
            <Button variant="outline" className="w-full" onClick={() => void sair()} disabled={ocupado || !jogador.senha}>
              Sair da conta
            </Button>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">Sem conta, o progresso fica guardado só neste aparelho.</p>
            <Button variant="outline" className="w-full border-red-300 text-red-700 hover:bg-red-50" onClick={apagar}>
              <Trash2 className="mr-1.5 h-4 w-4" />
              Apagar meu progresso
            </Button>
          </>
        )}
      </div>
      <section className="mt-4 flex items-start gap-3 rounded-3xl border-2 p-4 text-sm" aria-label="Jogar sem internet">
        <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <p>
          {guardado
            ? <><b>Pronto para jogar sem internet.</b> Todo o jogo está guardado neste aparelho. Sem sinal, o progresso fica salvo aqui e vai para a conta quando a internet voltar.</>
            : guardado === false
              ? <><b>Para jogar sem internet:</b> abra o CapLingo uma vez com internet e espere um minuto. Quando tudo estiver guardado, esta mensagem avisa.</>
              : 'Verificando se o jogo já está guardado neste aparelho…'}
        </p>
      </section>
    </AppShell>
  );
};

export default CapLingoPerfil;
