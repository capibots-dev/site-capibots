import { useState } from 'react';
import { toast } from 'sonner';
import team from '@/data/team.json';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { META_PADRAO, chamarRifa } from '@/lib/rifa';

export type VendedorDados = { slug: string; meta: number; fisico: number };

type Props = {
  senha: string;
  pedidos: { vendedor: string | null; quantidade: number; status: string }[];
  vendedores: VendedorDados[];
  ultimo: number;
  primeiro: number;
  aoMudar: () => void;
};

// Painel de vendas por criança: físico (lançado à mão) + digital (pedidos creditados) contra a meta
const RifaVendedores = ({ senha, pedidos, vendedores, ultimo, primeiro, aoMudar }: Props) => {
  const [novoUltimo, setNovoUltimo] = useState(String(ultimo));

  const salvarFisico = async (slug: string, fisico: number, meta: number) => {
    try {
      await chamarRifa('admin/fisico', { metodo: 'POST', corpo: { vendedor: slug, fisico, meta }, senha });
      aoMudar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível salvar.');
    }
  };

  const salvarLimite = async () => {
    try {
      await chamarRifa('admin/limite', { metodo: 'POST', corpo: { ultimo: Number(novoUltimo) }, senha });
      toast.success('Limite de bilhetes digitais atualizado.');
      aoMudar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível atualizar o limite.');
    }
  };

  const copiar = async (slug: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/rifa?v=${slug}`);
      toast.success('Link copiado.');
    } catch {
      toast.error('Não foi possível copiar. Copie o endereço /rifa?v=' + slug);
    }
  };

  return (
    <div className="space-y-4 rounded-md border p-4">
      <div>
        <h2 className="font-semibold">Vendas por criança</h2>
        <p className="text-sm text-muted-foreground">
          Cada criança tem um link próprio. Os bilhetes digitais usam números a partir de {primeiro}, então não tiram venda dos bloquinhos. Em cada pedido, dá para passar o crédito para um colega.
        </p>
      </div>

      <ul className="space-y-2">
        {team.map((m) => {
          const d = vendedores.find((v) => v.slug === m.slug);
          const meta = d?.meta ?? META_PADRAO;
          const fisico = d?.fisico ?? 0;
          const digital = pedidos.filter((p) => p.vendedor === m.slug && p.status !== 'cancelado').reduce((t, p) => t + p.quantidade, 0);
          const total = fisico + digital;
          return (
            <li key={m.slug} className="flex flex-wrap items-center gap-3 text-sm">
              <span className="w-24 font-medium">{m.name}</span>
              <label className="flex items-center gap-1">
                físico
                <Input
                  key={`${m.slug}-${fisico}`}
                  type="number"
                  min={0}
                  className="h-8 w-16"
                  defaultValue={fisico}
                  onBlur={(e) => Number(e.target.value) !== fisico && salvarFisico(m.slug, Number(e.target.value), meta)}
                />
              </label>
              <span className="text-muted-foreground">+ {digital} digital = <strong className={total >= meta ? 'text-secondary' : 'text-foreground'}>{total}</strong> / {meta}</span>
              <Button size="sm" variant="outline" className="ml-auto" onClick={() => copiar(m.slug)}>Copiar link</Button>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-end gap-2 border-t pt-4">
        <label className="text-sm">
          Último número digital à venda
          <Input type="number" min={primeiro} className="mt-1 w-28" value={novoUltimo} onChange={(e) => setNovoUltimo(e.target.value)} />
        </label>
        <Button size="sm" variant="outline" onClick={salvarLimite} disabled={Number(novoUltimo) === ultimo}>Salvar</Button>
        <p className="text-xs text-muted-foreground">Aumente se o digital estiver vendendo bem. Vale na hora, sem publicar o site de novo.</p>
      </div>
    </div>
  );
};

export default RifaVendedores;
