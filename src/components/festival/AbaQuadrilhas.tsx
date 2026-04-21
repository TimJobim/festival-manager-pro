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
import { Plus, Trash2, Users, Pencil, Save, X } from "lucide-react";
import type { Quadrilha } from "@/hooks/useFestivalData";
import { formatDateBR } from "@/lib/fequajuce";

export function AbaQuadrilhas({
  festivalId,
  quadrilhas,
  cidadePadrao,
  dataPadrao,
  onChange,
}: {
  festivalId: string;
  quadrilhas: Quadrilha[];
  cidadePadrao: string;
  dataPadrao: string;
  onChange: () => void;
}) {
  const [nome, setNome] = useState("");
  const [cidade, setCidade] = useState(cidadePadrao);
  const [data, setData] = useState(dataPadrao);
  const [busy, setBusy] = useState(false);

  // Estados de edição inline
  const [editId, setEditId] = useState<string | null>(null);
  const [eNome, setENome] = useState("");
  const [eCidade, setECidade] = useState("");
  const [eData, setEData] = useState("");

  // Identificador único = "Nome - Cidade" (já que pode haver grupos com mesmo nome)
  function rotuloUnico(nm: string, cd: string) {
    return `${nm.trim()} - ${cd.trim()}`;
  }

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return;
    const cid = (cidade.trim() || cidadePadrao).trim();
    const novoRotulo = rotuloUnico(nome, cid);

    if (quadrilhas.some((q) => q.nome === novoRotulo)) {
      toast.error("Já existe uma quadrilha com esse nome e cidade.");
      return;
    }

    setBusy(true);
    const { error } = await supabase.from("quadrilhas").insert({
      festival_id: festivalId,
      nome: novoRotulo,
      cidade: cid,
      data_apresentacao: data,
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success(`Quadrilha "${novoRotulo}" cadastrada`);
      setNome("");
      onChange();
    }
  }

  function iniciarEdicao(q: Quadrilha) {
    setEditId(q.id);
    // tentar separar nome puro do rótulo
    const partes = q.nome.split(" - ");
    setENome(partes.length > 1 ? partes.slice(0, -1).join(" - ") : q.nome);
    setECidade(q.cidade);
    setEData(q.data_apresentacao);
  }

  async function salvarEdicao(qOriginal: Quadrilha) {
    if (!eNome.trim() || !eCidade.trim()) {
      toast.error("Nome e cidade são obrigatórios");
      return;
    }
    const novoRotulo = rotuloUnico(eNome, eCidade);

    if (
      novoRotulo !== qOriginal.nome &&
      quadrilhas.some((q) => q.nome === novoRotulo && q.id !== qOriginal.id)
    ) {
      toast.error("Já existe outra quadrilha com esse nome e cidade.");
      return;
    }

    setBusy(true);
    const { error } = await supabase
      .from("quadrilhas")
      .update({
        nome: novoRotulo,
        cidade: eCidade.trim(),
        data_apresentacao: eData,
      })
      .eq("id", qOriginal.id);

    // se o rótulo mudou, atualizamos as notas/penalidades para o novo grupo
    if (!error && novoRotulo !== qOriginal.nome) {
      await supabase
        .from("notas")
        .update({ grupo: novoRotulo })
        .eq("festival_id", festivalId)
        .eq("grupo", qOriginal.nome);
      await supabase
        .from("penalidades")
        .update({ grupo: novoRotulo })
        .eq("festival_id", festivalId)
        .eq("grupo", qOriginal.nome);
    }

    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Quadrilha atualizada");
      setEditId(null);
      onChange();
    }
  }

  async function remover(id: string, nm: string) {
    if (!confirm(`Remover a quadrilha "${nm}" e todas as suas notas/penalidades?`)) return;
    const { error } = await supabase.from("quadrilhas").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      await supabase.from("notas").delete().eq("festival_id", festivalId).eq("grupo", nm);
      await supabase.from("penalidades").delete().eq("festival_id", festivalId).eq("grupo", nm);
      toast.success("Quadrilha removida");
      onChange();
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-card p-6">
        <h2 className="font-display text-2xl font-bold">Cadastro de Quadrilhas</h2>
        <p className="text-sm text-muted-foreground">
          O nome final é gravado como <strong>"Nome - Cidade"</strong> para diferenciar
          grupos homônimos de cidades distintas.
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

      <Card className="border-primary/20 bg-card p-6">
        <div className="mb-3 flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <h3 className="font-display text-lg font-semibold">
            {quadrilhas.length} quadrilha{quadrilhas.length === 1 ? "" : "s"} cadastrada{quadrilhas.length === 1 ? "" : "s"}
          </h3>
        </div>
        {quadrilhas.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhuma quadrilha ainda — cadastre acima.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cidade</TableHead>
                  <TableHead>Apresentação</TableHead>
                  <TableHead className="w-32 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {quadrilhas.map((q) => {
                  const editando = editId === q.id;
                  return (
                    <TableRow key={q.id}>
                      {editando ? (
                        <>
                          <TableCell>
                            <Input value={eNome} onChange={(e) => setENome(e.target.value)} />
                          </TableCell>
                          <TableCell>
                            <Input value={eCidade} onChange={(e) => setECidade(e.target.value)} />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="date"
                              value={eData}
                              onChange={(e) => setEData(e.target.value)}
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => salvarEdicao(q)}
                              disabled={busy}
                            >
                              <Save className="h-4 w-4 text-primary" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditId(null)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell className="font-medium">{q.nome}</TableCell>
                          <TableCell>{q.cidade}</TableCell>
                          <TableCell>{formatDateBR(q.data_apresentacao)}</TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => iniciarEdicao(q)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => remover(q.id, q.nome)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
