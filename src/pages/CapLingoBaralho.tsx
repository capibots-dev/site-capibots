import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CartaoVirado } from '@/components/caplingo/Cartao';
import { Placar, Tela } from '@/components/caplingo/Comum';
import { IconeAnim, Mascote } from '@/components/caplingo/Mascote';
import { usePageMeta } from '@/hooks/usePageMeta';
import { CARTOES_PARA_BARALHO, TRILHAS, cartoesDaUnidade, embaralhar, lerProgresso, registrarBaralho, unidadeAberta, type Cartao } from '@/lib/caplingo';

const meta = { title: 'Baralho | CapLingo', description: 'Estudo livre dos cartões da unidade.', noindex: true };

// Estudo livre: sem vidas, sem XP, sem estrelas, sem sequência e sem registro de desempenho.
// A única coisa que fica salva é o dia da última rodada.
const CapLingoBaralho = () => {
  usePageMeta(meta);
  const { trilha: trilhaId, unidade: unidadeId } = useParams();
  const [busca] = useSearchParams();
  const liberado = busca.has('liberar');
  const sufixo = liberado ? '?liberar' : '';
  const trilha = TRILHAS.find((t) => t.id === trilhaId);
  const indice = trilha?.unidades.findIndex((u) => u.id === unidadeId) ?? -1;
  const unidade = trilha && indice >= 0 ? trilha.unidades[indice] : undefined;
  const cartoes = useMemo(() => (unidade ? cartoesDaUnidade(unidade) : []), [unidade]);
  const aberta = trilha && unidade ? unidadeAberta(trilha, indice, lerProgresso(), liberado) : false;

  const voltar = `/caplingo${sufixo}`;

  if (!trilha || !unidade || cartoes.length < CARTOES_PARA_BARALHO || !aberta) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg">{unidade && !aberta ? 'Termine a unidade anterior para abrir estes cartões.' : 'Esse baralho não existe.'}</p>
        <Button asChild>
          <Link to={voltar}>Voltar ao CapLingo</Link>
        </Button>
      </div>
    );
  }

  return <Rodadas key={`${trilha.id}/${unidade.id}`} cartoes={cartoes} chave={`${trilha.id}/${unidade.id}`} titulo={unidade.titulo} voltar={voltar} licao={`/caplingo/${trilha.id}/${unidade.id}${sufixo}`} />;
};

type Props = { cartoes: Cartao[]; chave: string; titulo: string; voltar: string; licao: string };

const Rodadas = ({ cartoes, chave, titulo, voltar, licao }: Props) => {
  const [rodada, setRodada] = useState(0);
  return <Rodada key={rodada} cartoes={cartoes} chave={chave} titulo={titulo} voltar={voltar} licao={licao} estudarDeNovo={() => setRodada((r) => r + 1)} />;
};

const Rodada = ({ cartoes, chave, titulo, voltar, licao, estudarDeNovo }: Props & { estudarDeNovo: () => void }) => {
  const total = cartoes.length;
  const [fila, setFila] = useState(() => embaralhar(cartoes));
  const [virado, setVirado] = useState(false);
  // cartões em que a criança já disse "Ainda não" ao menos uma vez nesta rodada
  const [adiados, setAdiados] = useState<Set<Cartao>>(new Set());

  const atual = fila[0];
  const fim = fila.length === 0;

  useEffect(() => {
    if (fim) registrarBaralho(chave);
  }, [fim, chave]);

  const responder = (sabia: boolean) => {
    if (sabia) setFila((f) => f.slice(1));
    else {
      setAdiados((s) => new Set(s).add(atual));
      setFila((f) => [...f.slice(1), f[0]]);
    }
    setVirado(false);
  };

  if (fim) {
    const deCara = total - adiados.size;
    return (
      <Tela>
        <div className="flex flex-col items-center gap-6 py-10 text-center">
          <div className="relative flex h-36 items-end justify-center">
            <Mascote pose="mascoteJoinha" className="cap-pop h-36 w-auto" />
            <IconeAnim nome="estrela" className="cap-pop absolute -right-6 top-0 h-12 w-12" />
          </div>
          <h1 className="text-3xl font-extrabold text-gradient">Rodada concluída!</h1>
          <p className="text-muted-foreground">{titulo}</p>
          <div className="grid w-full max-w-xs grid-cols-2 gap-3">
            <Placar rotulo="Já sabia de primeira" valor={`${deCara} de ${total}`} cor="text-green-600" />
            <Placar rotulo="Precisou rever" valor={String(adiados.size)} cor="text-orange-600" />
          </div>
          <p className="max-w-sm text-sm text-muted-foreground">O Baralho é estudo livre: não dá XP nem estrela. Os pontos vêm da lição.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="outline" onClick={estudarDeNovo}>
              Estudar de novo
            </Button>
            <Button asChild size="lg">
              <Link to={licao}>Começar lição</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to={voltar}>Voltar ao CapLingo</Link>
            </Button>
          </div>
        </div>
      </Tela>
    );
  }

  const progresso = ((total - fila.length) / total) * 100;

  return (
    <Tela>
      <header className="flex items-center gap-4 py-4">
        <Link to={voltar} aria-label="Sair do baralho" className="text-muted-foreground hover:text-foreground">
          <X className="h-7 w-7" />
        </Link>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(progresso)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-sky-500 transition-all duration-500" style={{ width: `${Math.max(progresso, 4)}%` }} />
        </div>
        <span className="text-sm font-bold text-muted-foreground">{fila.length} na pilha</span>
      </header>

      <main className="mx-auto max-w-2xl px-1 pb-40 pt-4">
        <p className="mb-3 text-sm text-muted-foreground">{virado ? 'Você já sabia a resposta?' : 'Pense na resposta e toque no cartão para virar.'}</p>
        <CartaoVirado key={atual.id ?? atual.frente} frente={atual.frente} verso={atual.verso} detalhe={atual.explicacao} virado={virado} onVirar={() => setVirado((v) => !v)} />
        {!virado && atual.dica && <p className="mt-6 text-sm text-muted-foreground">💡 {atual.dica}</p>}
      </main>

      <footer className="fixed inset-x-0 bottom-0 border-t-2 bg-background px-4 py-4">
        <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3">
          <Button size="lg" variant="outline" disabled={!virado} onClick={() => responder(false)} className="border-red-300 text-red-700 hover:bg-red-50">
            Ainda não
          </Button>
          <Button size="lg" disabled={!virado} onClick={() => responder(true)} className="bg-green-600 hover:bg-green-700">
            Já sabia
          </Button>
        </div>
      </footer>
    </Tela>
  );
};

export default CapLingoBaralho;
