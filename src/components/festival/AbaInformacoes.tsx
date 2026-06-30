import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Save, Trash2 } from "lucide-react";
import { CIDADES_CEARA } from "@/lib/cidades-ceara";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Festival } from "@/hooks/useFestivalData";
import { useAuth } from "@/hooks/useAuth";
import { logAdminAction } from "@/lib/audit";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";

// Valores default do banco que devem ser tratados como vazio
const AVALIADOR_DEFAULTS = ["Avaliador 01", "Avaliador 02", "Avaliador 03", "Avaliador 04", "Avaliador 05"];

function limparDefault(val: string | null | undefined): string {
  const v = val ?? "";
  return AVALIADOR_DEFAULTS.includes(v) ? "" : v;
}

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
    j1: limparDefault(festival.j1),
    j2: limparDefault(festival.j2),
    j3: limparDefault(festival.j3),
    j4: limparDefault(festival.j4),
    j5: limparDefault(festival.j5),
  });
  const [use5Judges, setUse5Judges] = useState(!!festival.j5 && !AVALIADOR_DEFAULTS.includes(festival.j5 ?? ""));
  const [busy, setBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const { user, profile, isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setForm({
      nome: festival.nome,
      cidade: festival.cidade,
      categoria: festival.categoria,
      data_inicio: festival.data_inicio,
      data_fim: festival.data_fim,
      presidente: festival.presidente ?? "",
      j1: limparDefault(festival.j1),
      j2: limparDefault(festival.j2),
      j3: limparDefault(festival.j3),
      j4: limparDefault(festival.j4),
      j5: limparDefault(festival.j5),
    });
    setUse5Judges(!!festival.j5 && !AVALIADOR_DEFAULTS.includes(festival.j5 ?? ""));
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
      if (profile && user) {
        logAdminAction(
          { id: user.id, nome: profile.nome, email: profile.email },
          "Editou informações do festival",
          `Festival: ${festival.nome}`,
        );
      }
      onSaved();
    }
  }

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function excluirFestival() {
    setDeleteBusy(true);
    const { error } = await supabase.from("festivais").delete().eq("id", festival.id);
    setDeleteBusy(false);
    if (error) {
      toast.error("Erro ao excluir: " + error.message);
    } else {
      toast.success("Festival excluído com sucesso!");
      if (profile && user) {
        logAdminAction(
          { id: user.id, nome: profile.nome, email: profile.email },
          "Excluiu festival",
          `Festival: ${festival.nome}`,
        );
      }
      navigate({ to: "/" });
    }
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
          <Input
            value={form.cidade}
            onChange={(e) => set("cidade", e.target.value)}
            required
            list="cidades-ceara-info"
            autoComplete="off"
          />
          <datalist id="cidades-ceara-info">
            {CIDADES_CEARA.map((cidade) => (
              <option key={cidade} value={cidade} />
            ))}
          </datalist>
        </div>
        <div>
          <Label>Categoria</Label>
          <Select value={form.categoria} onValueChange={(v) => set("categoria", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Adulta">Adulta</SelectItem>
              <SelectItem value="Infantil">Infantil</SelectItem>
            </SelectContent>
          </Select>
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

        {isAdmin && (
          <div className="sm:col-span-2 mt-2 flex items-center space-x-2">
            <Switch 
              id="enable-5-judge"
              checked={use5Judges} 
              onCheckedChange={(checked) => {
                setUse5Judges(checked);
                if (!checked) {
                  set("j5", ""); // Limpa o campo se desativar
                }
              }} 
            />
            <Label htmlFor="enable-5-judge" className="cursor-pointer font-normal">Habilitar 5º Avaliador</Label>
          </div>
        )}
        
        {use5Judges && (
          <div>
            <Label>Avaliador 5</Label>
            <Input value={form.j5} onChange={(e) => set("j5", e.target.value)} placeholder={`Nome do avaliador 5`} />
          </div>
        )}

        <div className="sm:col-span-2 mt-4 flex flex-col-reverse sm:flex-row gap-3 justify-end items-center border-t border-border/40 pt-6">
          {isAdmin && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="w-full sm:w-auto">
                  <Trash2 className="mr-2 h-4 w-4" /> Excluir Festival
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Tem certeza absoluta?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação não pode ser desfeita. Isso excluirá permanentemente o festival <strong>{festival.nome}</strong>, incluindo todas as quadrilhas, notas e avaliadores vinculados a ele.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={excluirFestival} className="bg-destructive hover:bg-destructive/90">
                    {deleteBusy ? "Excluindo..." : "Sim, Excluir Festival"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          <Button type="submit" disabled={busy} className="bg-gradient-primary w-full sm:w-auto">
            <Save className="mr-2 h-4 w-4" /> {busy ? "Salvando..." : "Salvar informações"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
