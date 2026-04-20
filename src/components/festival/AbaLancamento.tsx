import { useState, useMemo, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Save, Pencil } from "lucide-react";
import { CATEGORIAS, ORDEM_SUBQUESITOS, type Nota } from "@/lib/fequajuce";
import type { Quadrilha } from "@/hooks/useFestivalData";

export function AbaLancamento({
  festivalId,
  quadrilhas,
  jurados,
  notas,
  penalidades,
  onChange,
}: {
  festivalId: string;
  quadrilhas: Quadrilha[];
  jurados: string[];
  notas: Nota[];
  penalidades: { grupo: string; pontos: number }[];
  onChange: () => void;
}) {
  const [grupo, setGrupo] = useState<string>("");
  const [categoria, setCategoria] = useState<string>("QUADRILHA");
  const [jurado, setJurado] = useState<string>("");
  const [valores, setValores] = useState<Record<string, string>>({});
  const [penalidade, setPenalidade] = useState<string>("0");
  const [busy, setBusy] = useState(false);

  const subs = ORDEM_SUBQUESITOS[categoria] ?? [];

  useEffect(() => {
    if (!grupo && quadrilhas[0]) setGrupo(quadrilhas[0].nome);
  }, [quadrilhas, grupo]);

  useEffect(() => {
    if (!jurado && jurados[0]) setJurado(jurados[0]);
  }, [jurados, jurado]);

  // Pré-carrega notas existentes para edição
  useEffect(() => {
    const novo: Record<string, string> = {};
    for (const s of subs) {
      const n = notas.find(
        (x) =>
          x.grupo === grupo &&
          x.categoria === categoria &&
          x.subcategoria === s &&
          x.jurado === jurado
      );
      novo[s] = n ? String(n.nota) : "";
    }
    setValores(novo);

    const pen = penalidades.find((p) => p.grupo === grupo);
    setPenalidade(pen ? String(pen.pontos) : "0");
  }, [grupo, categoria, jurado, notas, penalidades, subs]);

  // Status de lançamento
  const status = useMemo(() => {
    const out: Record<string, Record<string, number>> = {}; // grupo -> categoria -> count jurados completos
    for (const q of quadrilhas) {
      out[q.nome] = {};
      for (const c of CATEGORIAS) {
        const subsC = ORDEM_SUBQUESITOS[c];
        let completos = 0;
        for (const j of jurados) {
          const todas = subsC.every((s) =>
            notas.some(
              (n) =>
                n.grupo === q.nome &&
                n.categoria === c &&
                n.subcategoria === s &&
                n.jurado === j
            )
          );
          if (todas) completos++;
        }
        out[q.nome][c] = completos;
      }
    }
    return out;
  }, [quadrilhas, notas, jurados]);

  async function salvar() {
    if (!grupo || !categoria || !jurado) {
      toast.error("Selecione grupo, categoria e avaliador");
      return;
    }
    // valida 0..10
    for (const s of subs) {
      const v = parseFloat(valores[s] ?? "");
      if (isNaN(v) || v < 0 || v > 10) {
        toast.error(`Nota inválida em "${s}" (use 0 a 10)`);
        return;
      }
    }
    setBusy(true);

    // Apaga notas antigas dessa combinação
    await supabase
      .from("notas")
      .delete()
      .eq("festival_id", festivalId)
      .eq("grupo", grupo)
      .eq("categoria", categoria)
      .eq("jurado", jurado);

    const inserts = subs.map((s) => ({
      festival_id: festivalId,
      grupo,
      categoria,
      jurado,
      subcategoria: s,
      nota: parseFloat(valores[s]),
    }));
    const { error } = await supabase.from("notas").insert(inserts);

    // Penalidade só faz sentido para QUADRILHA
    if (categoria === "QUADRILHA") {
      const pen = parseFloat(penalidade) || 0;
      await supabase.from("penalidades").delete().eq("festival_id", festivalId).eq("grupo", grupo);
      if (pen > 0) {
        await supabase.from("penalidades").insert({
          festival_id: festivalId,
          grupo,
          pontos: pen,
        });
      }
    }

    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Notas salvas!");
      onChange();
    }
  }

  if (quadrilhas.length === 0) {
    return (
      <Card className="border-gold/20 bg-gradient-card p-8 text-center">
        <p className="text-muted-foreground">
          Cadastre quadrilhas na aba <strong>Quadrilha</strong> antes de lançar notas.
        </p>
      </Card>
    );
  }
  if (jurados.length === 0) {
    return (
      <Card className="border-gold/20 bg-gradient-card p-8 text-center">
        <p className="text-muted-foreground">
          Cadastre os avaliadores na aba <strong>Informações</strong> antes de lançar notas.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-gold/20 bg-gradient-card p-6">
        <h2 className="font-display text-2xl font-bold">Lançamento de Notas</h2>
        <p className="text-sm text-muted-foreground">
          Cada avaliador lança suas notas (0 a 10) por subquesito. Salve para registrar.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <Label>Quadrilha</Label>
            <Select value={grupo} onValueChange={setGrupo}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {quadrilhas.map((q) => (
                  <SelectItem key={q.id} value={q.nome}>{q.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Categoria</Label>
            <Select value={categoria} onValueChange={setCategoria}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CATEGORIAS.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Avaliador</Label>
            <Select value={jurado} onValueChange={setJurado}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {jurados.map((j) => (
                  <SelectItem key={j} value={j}>{j}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {subs.map((s) => (
            <div key={s}>
              <Label>{s}</Label>
              <Input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={valores[s] ?? ""}
                onChange={(e) =>
                  setValores((p) => ({ ...p, [s]: e.target.value }))
                }
              />
            </div>
          ))}
        </div>

        {categoria === "QUADRILHA" && (
          <div className="mt-4 max-w-xs">
            <Label>Penalidade do grupo (pontos a deduzir)</Label>
            <Input
              type="number"
              step="0.1"
              min="0"
              value={penalidade}
              onChange={(e) => setPenalidade(e.target.value)}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Aplicada uma vez por grupo (não por avaliador).
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button onClick={salvar} disabled={busy} className="bg-gradient-primary">
            <Save className="mr-2 h-4 w-4" /> {busy ? "Salvando..." : "Salvar notas"}
          </Button>
        </div>
      </Card>

      <Card className="border-gold/20 bg-gradient-card p-6">
        <h3 className="font-display text-lg font-semibold">
          <Pencil className="mr-2 inline h-4 w-4" />
          Status de lançamento
        </h3>
        <p className="text-xs text-muted-foreground">
          Avaliadores com todas as notas lançadas por categoria. Total: {jurados.length} avaliadores.
        </p>
        <div className="mt-3 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quadrilha</TableHead>
                {CATEGORIAS.map((c) => (
                  <TableHead key={c} className="text-center">{c}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {quadrilhas.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="font-medium">{q.nome}</TableCell>
                  {CATEGORIAS.map((c) => {
                    const n = status[q.nome]?.[c] ?? 0;
                    const ok = n === jurados.length;
                    return (
                      <TableCell
                        key={c}
                        className={`text-center text-sm font-semibold ${
                          ok ? "text-green-700" : n > 0 ? "text-amber-700" : "text-muted-foreground"
                        }`}
                      >
                        {n}/{jurados.length}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
