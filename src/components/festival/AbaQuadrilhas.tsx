import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Users } from "lucide-react";
import type { Quadrilha } from "@/hooks/useFestivalData";
import { formatDateBR } from "@/lib/fequajuce";

export function AbaQuadrilhas({
  festivalId,
  quadrilhas,
  cidadePadrao,
  onChange,
}: {
  festivalId: string;
  quadrilhas: Quadrilha[];
  cidadePadrao: string;
  onChange: () => void;
}) {
  const [nome, setNome] = useState("");
  const [cidade, setCidade] = useState(cidadePadrao);
  const [data, setData] = useState(new Date().toISOString().split("T")[0]);
  const [busy, setBusy] = useState(false);

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    setBusy(true);
    const { error } = await supabase.from("quadrilhas").insert({
      festival_id: festivalId,
      nome: nome.trim(),
      cidade: cidade.trim() || cidadePadrao,
      data_apresentacao: data,
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success(`Quadrilha "${nome}" cadastrada`);
      setNome("");
      onChange();
    }
  }

  async function remover(id: string, nm: string) {
    if (!confirm(`Remover a quadrilha "${nm}" e todas as suas notas/penalidades?`)) return;
    const { error } = await supabase.from("quadrilhas").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      // notas e penalidades não têm cascade — limpamos manualmente por nome do grupo
      await supabase.from("notas").delete().eq("festival_id", festivalId).eq("grupo", nm);
      await supabase.from("penalidades").delete().eq("festival_id", festivalId).eq("grupo", nm);
      toast.success("Quadrilha removida");
      onChange();
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-gold/20 bg-gradient-card p-6">
        <h2 className="font-display text-2xl font-bold">Cadastro de Quadrilhas</h2>
        <p className="text-sm text-muted-foreground">
          As quadrilhas cadastradas aqui aparecem nos lançamentos de notas.
        </p>

        <form onSubmit={adicionar} className="mt-4 grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
          <div>
            <Label>Nome da quadrilha</Label>
            <Input value={nome} onChange={(e) => setNome(e.target.value)} required />
          </div>
          <div>
            <Label>Cidade</Label>
            <Input value={cidade} onChange={(e) => setCidade(e.target.value)} />
          </div>
          <div>
            <Label>Apresentação</Label>
            <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={busy} className="w-full bg-gradient-primary">
              <Plus className="mr-2 h-4 w-4" /> Adicionar
            </Button>
          </div>
        </form>
      </Card>

      <Card className="border-gold/20 bg-gradient-card p-6">
        <div className="mb-3 flex items-center gap-2">
          <Users className="h-5 w-5 text-bronze" />
          <h3 className="font-display text-lg font-semibold">
            {quadrilhas.length} quadrilha{quadrilhas.length === 1 ? "" : "s"} cadastrada{quadrilhas.length === 1 ? "" : "s"}
          </h3>
        </div>
        {quadrilhas.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhuma quadrilha ainda — cadastre acima.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Cidade</TableHead>
                <TableHead>Apresentação</TableHead>
                <TableHead className="w-16"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {quadrilhas.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="font-medium">{q.nome}</TableCell>
                  <TableCell>{q.cidade}</TableCell>
                  <TableCell>{formatDateBR(q.data_apresentacao)}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => remover(q.id, q.nome)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
