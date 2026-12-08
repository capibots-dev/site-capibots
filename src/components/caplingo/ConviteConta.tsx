import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FormConta } from '@/components/caplingo/FormConta';
import { lerProgresso } from '@/lib/caplingo';

// Aparece no fim de cada missão para quem ainda não tem conta. A primeira missão pode ser feita sem conta; depois
// dela, e de cada missão seguinte, o convite volta. "Agora não" deixa seguir jogando só neste aparelho.
export const ConviteConta = ({ ativo, atraso = 900 }: { ativo: boolean; atraso?: number }) => {
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (!ativo || lerProgresso().jogador) return;
    const t = setTimeout(() => setAberto(true), atraso);
    return () => clearTimeout(t);
  }, [ativo, atraso]);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogContent className="max-h-[92vh] max-w-sm overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Guarde seu progresso</DialogTitle>
          <DialogDescription>Crie sua conta (só apelido, senha e avatar) para entrar no ranking e continuar de onde parou em outro aparelho.</DialogDescription>
        </DialogHeader>
        <FormConta aoConcluir={() => setAberto(false)} />
        <Button variant="ghost" className="w-full" onClick={() => setAberto(false)}>
          Agora não
        </Button>
      </DialogContent>
    </Dialog>
  );
};
