import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Avatar } from '@/components/caplingo/Avatar';
import { Confete } from '@/components/caplingo/Confete';
import { IconeAnim, Mascote } from '@/components/caplingo/Mascote';
import { Button } from '@/components/ui/button';
import { cadastrar, entrarNaConta, lerProgresso, sortearAvatar } from '@/lib/caplingo';
import { cn } from '@/lib/utils';

const campo = 'w-full rounded-xl border-2 bg-background px-3 py-2 text-lg';

// Criar conta (apelido, senha e avatar) ou entrar numa conta que já existe. Sem nome real e sem e-mail.
export const FormConta = ({ modoInicial = 'criar', aoConcluir }: { modoInicial?: 'criar' | 'entrar'; aoConcluir?: () => void }) => {
  const [modo, setModo] = useState(modoInicial);
  const [apelido, setApelido] = useState('');
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  const [avatar, setAvatar] = useState(() => sortearAvatar());
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [rolando, setRolando] = useState(0);
  const [boasVindas, setBoasVindas] = useState<{ criou: boolean; apelido: string; avatar: number } | null>(null);

  const criar = modo === 'criar';
  const pronto = apelido.trim().length >= 2 && senha.length >= 4;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pronto || enviando) return;
    setErro('');
    setEnviando(true);
    const r = criar ? await cadastrar(apelido.trim(), senha, avatar) : await entrarNaConta(apelido.trim(), senha);
    setEnviando(false);
    if (r.ok === false) {
      setErro(r.erro);
      return;
    }
    // a conta já existe; a tela de boas-vindas dá um instante de festa antes de seguir
    const j = lerProgresso().jogador;
    setBoasVindas({ criou: criar, apelido: j?.apelido ?? apelido.trim(), avatar: j?.avatar ?? avatar });
  };

  if (boasVindas) {
    return (
      <div className="flex flex-col items-center gap-3 py-2 text-center" role="status">
        {boasVindas.criou && <Confete />}
        <div className="flex items-end gap-2">
          <Avatar n={boasVindas.avatar} className="cap-pop h-24 w-24 border-4 border-primary/40 text-5xl" />
          <Mascote pose="mascoteAcenando" className="cap-pop h-24 w-auto" />
        </div>
        <h2 className="text-2xl font-black text-primary">{boasVindas.criou ? `Conta criada, ${boasVindas.apelido}!` : `Que bom te ver, ${boasVindas.apelido}!`}</h2>
        <p className="text-sm text-muted-foreground">{boasVindas.criou ? 'Seu progresso agora fica guardado e vale em qualquer aparelho.' : 'Seu progresso foi trazido para este aparelho.'}</p>
        <Button size="lg" className="w-full" onClick={() => aoConcluir?.()}>
          {boasVindas.criou ? 'Vamos lá!' : 'Continuar'}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="flex rounded-2xl bg-muted p-1" role="tablist" aria-label="Criar conta ou entrar">
        {(['criar', 'entrar'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={modo === m}
            onClick={() => {
              setModo(m);
              setErro('');
            }}
            className={cn('flex-1 rounded-xl py-2 text-sm font-bold transition', modo === m ? 'bg-background shadow' : 'text-muted-foreground')}
          >
            {m === 'criar' ? 'Criar conta' : 'Já tenho conta'}
          </button>
        ))}
      </div>

      {criar && (
        <div className="flex flex-col items-center gap-2">
          <Avatar key={rolando} n={avatar} className={`h-24 w-24 border-4 border-primary/40 text-5xl ${rolando ? 'cap-giro' : ''}`} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setAvatar((a) => sortearAvatar(a));
              setRolando((r) => r + 1);
            }}
          >
            <IconeAnim key={rolando} nome="dados" className={`mr-1.5 h-5 w-5 ${rolando ? 'cap-rola' : ''}`} />
            Sortear outro avatar
          </Button>
        </div>
      )}

      <div>
        <label htmlFor="conta-apelido" className="mb-1 block font-bold">
          {criar ? 'Escolha um apelido' : 'Seu apelido'}
        </label>
        <input
          id="conta-apelido"
          value={apelido}
          onChange={(e) => setApelido(e.target.value)}
          maxLength={16}
          autoComplete="username"
          autoCapitalize="off"
          placeholder="Ex.: Capi Veloz"
          className={campo}
        />
        {criar && <p className="mt-1 text-xs text-muted-foreground">De 2 a 16 letras ou números. Não use seu nome completo nem seus dados.</p>}
      </div>

      <div>
        <label htmlFor="conta-senha" className="mb-1 block font-bold">
          {criar ? 'Crie uma senha' : 'Sua senha'}
        </label>
        <div className="relative">
          <input
            id="conta-senha"
            type={ver ? 'text' : 'password'}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            maxLength={64}
            autoComplete={criar ? 'new-password' : 'current-password'}
            className={cn(campo, 'pr-12')}
          />
          <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? 'Esconder a senha' : 'Mostrar a senha'} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground">
            {ver ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        {criar && <p className="mt-1 text-xs text-muted-foreground">Pelo menos 4 caracteres. Anote num lugar seguro: se esquecer, peça ajuda a um adulto da equipe.</p>}
      </div>

      {erro && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {erro}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={!pronto || enviando}>
        {enviando ? 'Um instante…' : criar ? 'Criar minha conta' : 'Entrar'}
      </Button>
    </form>
  );
};
