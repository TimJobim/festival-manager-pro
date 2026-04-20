import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Save } from "lucide-react";
import type { Festival } from "@/hooks/useFestivalData";

export function AbaInformacoes({
  festival,
  onSaved,
}: {
  festival: Festival;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    nome: festival.nome,
    cidade: festival.cidade,
    categoria: festival.categoria,
    data_inicio: festival.data_inicio,
    data_fim: festival.data_fim,
    presidente: festival.presidente ?? "",
    j1: festival.j1 ?? "",
    j2: festival.j2 ?? "",
    j3: festival.j3 ?? "",
    j4: festival.j4 ?? "",
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm({
      nome: festival.nome,
      cidade: festival.cidade,
      categoria: festival.categoria,
      data_inicio: festival.data_inicio,
      data_fim: festival.data_fim,
      presidente: festival.presidente ?? "",
      j1: festival.j1 ?? "",
      j2: festival.j2 ?? "",
      j3: festival.j3 ?? "",
      j4: festival.j4 ?? "",
    });
  }, [festival]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase
      .from("festivais")
      .update(form)
      .eq("id", festival.id);
    setBusy(false);
    if (error) toast.error("Erro ao salvar: " + error.message);
    else {
      toast.success("Informações atualizadas!");
      onSaved();
    }
  }

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  return (
    <Card className="border-gold/20 bg-gradient-card p-6">
      <h2 className="font-display text-2xl font-bold">Informações do Festival</h2>
      <p className="text-sm text-muted-foreground">
        Dados oficiais que aparecerão nos relatórios e exportações.
      </p>

      <form onSubmit={salvar} className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Nome do festival</Label>
          <Input value={form.nome} onChange={(e) => set("nome", e.target.value)} required />
        </div>
        <div>
          <Label>Cidade</Label>
          <Input value={form.cidade} onChange={(e) => set("cidade", e.target.value)} required />
        </div>
        <div>
          <Label>Categoria</Label>
          <Input value={form.categoria} onChange={(e) => set("categoria", e.target.value)} required />
        </div>
        <div>
          <Label>Presidente</Label>
          <Input value={form.presidente} onChange={(e) => set("presidente", e.target.value)} />
        </div>
        <div>
          <Label>Data de início</Label>
          <Input type="date" value={form.data_inicio} onChange={(e) => set("data_inicio", e.target.value)} />
        </div>
        <div>
          <Label>Data de término</Label>
          <Input type="date" value={form.data_fim} onChange={(e) => set("data_fim", e.target.value)} />
        </div>

        <div className="sm:col-span-2 mt-4">
          <h3 className="font-display text-lg font-semibold text-bronze">Avaliadores</h3>
          <p className="text-xs text-muted-foreground">
            Deixe um campo vazio para usar apenas 3 avaliadores (regra de descarte completa com 0).
          </p>
        </div>

        {(["j1", "j2", "j3", "j4"] as const).map((j, i) => (
          <div key={j}>
            <Label>Avaliador {i + 1}</Label>
            <Input value={form[j]} onChange={(e) => set(j, e.target.value)} placeholder={`Nome do avaliador ${i + 1}`} />
          </div>
        ))}

        <div className="sm:col-span-2">
          <Button type="submit" disabled={busy} className="bg-gradient-primary">
            <Save className="mr-2 h-4 w-4" /> {busy ? "Salvando..." : "Salvar informações"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
