import { useState, useMemo, useEffect, useCallback } from "react";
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
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Save, Minus, Plus, ChevronRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { CATEGORIAS, ORDEM_SUBQUESITOS, type Nota } from "@/lib/fequajuce";
import type { Quadrilha } from "@/hooks/useFestivalData";

type ValoresPorJurado = Record<string, Record<string, number>>; // jurado -> sub -> nota

const NOTA_PADRAO = 10;
const NOTA_MIN = 0;
const NOTA_MAX = 10;
const STEP = 0.1;

function clampNota(n: number) {
  if (isNaN(n)) return NOTA_PADRAO;
  return Math.max(NOTA_MIN, Math.min(NOTA_MAX, Math.round(n * 10) / 10));
}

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
  const [valores, setValores] = useState<ValoresPorJurado>({});
  const [penalidade, setPenalidade] = useState<string>("0");
  const [busy, setBusy] = useState(false);

  const subs = ORDEM_SUBQUESITOS[categoria] ?? [];

  useEffect(() => {
    if (!grupo && quadrilhas[0]) setGrupo(quadrilhas[0].nome);
  }, [quadrilhas, grupo]);

  // Carrega notas existentes para todos os jurados (ou usa padrão 10)
  useEffect(() => {
    const novo: ValoresPorJurado = {};
    for (const j of jurados) {
      novo[j] = {};
      for (const s of subs) {
        const n = notas.find(
          (x) =>
            x.grupo === grupo &&
            x.categoria === categoria &&
            x.subcategoria === s &&
            x.jurado === j
        );
        novo[j][s] = n ? n.nota : NOTA_PADRAO;
      }
    }
    setValores(novo);

    const pen = penalidades.find((p) => p.grupo === grupo);
    setPenalidade(pen ? String(pen.pontos) : "0");
  }, [grupo, categoria, jurados, notas, penalidades, subs]);

  // Mostra apenas o que está faltando
  const faltantes = useMemo(() => {
    const out: { grupo: string; categoria: string; jurado: string; subs: string[] }[] = [];
    for (const q of quadrilhas) {
      for (const c of CATEGORIAS) {
        const subsC = ORDEM_SUBQUESITOS[c];
        for (const j of jurados) {
          const faltando = subsC.filter(
            (s) =>
              !notas.some(
                (n) =>
                  n.grupo === q.nome &&
                  n.categoria === c &&
                  n.subcategoria === s &&
                  n.jurado === j
              )
          );
          if (faltando.length > 0) {
            out.push({ grupo: q.nome, categoria: c, jurado: j, subs: faltando });
          }
        }
      }
    }
    return out;
  }, [quadrilhas, notas, jurados]);

  const ajustar = useCallback(
    (jurado: string, sub: string, delta: number) => {
      setValores((prev) => ({
        ...prev,
        [jurado]: {
          ...prev[jurado],
          [sub]: clampNota((prev[jurado]?.[sub] ?? NOTA_PADRAO) + delta),
        },
      }));
    },
    []
  );

  const setNotaDireto = useCallback(
    (jurado: string, sub: string, valor: string) => {
      const n = parseFloat(valor);
      setValores((prev) => ({
        ...prev,
        [jurado]: {
          ...prev[jurado],
          [sub]: isNaN(n) ? NOTA_PADRAO : clampNota(n),
        },
      }));
    },
    []
  );

  async function salvar(opts: { irParaProximo: boolean }) {
    if (!grupo || !categoria) {
      toast.error("Selecione grupo e categoria");
      return;
    }
    setBusy(true);

    // Apaga TODAS as notas dessa combinação grupo+categoria (todos os jurados) e reinsere
    await supabase
      .from("notas")
      .delete()
      .eq("festival_id", festivalId)
      .eq("grupo", grupo)
      .eq("categoria", categoria);

    const inserts: Omit<Nota, "id">[] = [];
    for (const j of jurados) {
      for (const s of subs) {
        inserts.push({
          festival_id: festivalId,
          grupo,
          categoria,
          jurado: j,
          subcategoria: s,
          nota: valores[j]?.[s] ?? NOTA_PADRAO,
        });
      }
    }
    const { error } = await supabase.from("notas").insert(inserts);

    // Penalidade só para QUADRILHA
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
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Notas de "${grupo}" salvas!`);
    onChange();

    if (opts.irParaProximo) {
      const idx = quadrilhas.findIndex((q) => q.nome === grupo);
      const proximo = quadrilhas[idx + 1];
      if (proximo) {
        setGrupo(proximo.nome);
        toast.info(`Avançando para "${proximo.nome}"`);
      } else {
        toast.success("Todos os grupos avaliados nesta categoria! 🎉");
      }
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
          Todas as notas começam em <strong>10,0</strong>. Use os botões{" "}
          <Minus className="inline h-3 w-3" /> e <Plus className="inline h-3 w-3" /> para
          ajustar. Ao salvar, todos os 4 avaliadores são gravados ao mesmo tempo.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
        </div>

        <Accordion
          type="multiple"
          defaultValue={jurados}
          className="mt-6 space-y-2"
        >
          {jurados.map((j) => {
            const totalJ = subs.reduce((acc, s) => acc + (valores[j]?.[s] ?? NOTA_PADRAO), 0);
            return (
              <AccordionItem
                key={j}
                value={j}
                className="rounded-md border border-gold/20 bg-background/40 px-3"
              >
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex w-full items-center justify-between pr-2">
                    <span className="font-display text-base font-semibold">{j}</span>
                    <span className="font-mono text-sm text-bronze">
                      Total: <strong>{totalJ.toFixed(1)}</strong>
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="grid gap-3 pb-2 sm:grid-cols-2">
                    {subs.map((s) => {
                      const valor = valores[j]?.[s] ?? NOTA_PADRAO;
                      return (
                        <div key={s} className="space-y-1">
                          <Label className="text-xs">{s}</Label>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-9 w-9 shrink-0"
                              onClick={() => ajustar(j, s, -STEP)}
                              disabled={valor <= NOTA_MIN}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <Input
                              type="number"
                              step={STEP}
                              min={NOTA_MIN}
                              max={NOTA_MAX}
                              value={valor.toFixed(1)}
                              onChange={(e) => setNotaDireto(j, s, e.target.value)}
                              className="h-9 text-center font-mono text-base font-bold"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-9 w-9 shrink-0"
                              onClick={() => ajustar(j, s, STEP)}
                              disabled={valor >= NOTA_MAX}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>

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

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button
            onClick={() => salvar({ irParaProximo: false })}
            disabled={busy}
            variant="outline"
          >
            <Save className="mr-2 h-4 w-4" />
            {busy ? "Salvando..." : "Salvar e continuar aqui"}
          </Button>
          <Button
            onClick={() => salvar({ irParaProximo: true })}
            disabled={busy}
            className="bg-gradient-primary"
          >
            <ChevronRight className="mr-2 h-4 w-4" />
            {busy ? "Salvando..." : "Salvar e próximo grupo"}
          </Button>
        </div>
      </Card>

      <Card className="border-gold/20 bg-gradient-card p-6">
        <h3 className="font-display text-lg font-semibold">
          {faltantes.length === 0 ? (
            <>
              <CheckCircle2 className="mr-2 inline h-5 w-5 text-green-700" />
              Todas as notas foram lançadas!
            </>
          ) : (
            <>
              <AlertCircle className="mr-2 inline h-5 w-5 text-amber-700" />
              Faltam {faltantes.length} lançamento{faltantes.length === 1 ? "" : "s"}
            </>
          )}
        </h3>
        {faltantes.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm">
            {faltantes.map((f, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-1.5 rounded border border-amber-200/30 bg-amber-50/5 px-2 py-1">
                <strong className="text-foreground">{f.grupo}</strong>
                <span className="text-muted-foreground">·</span>
                <span className="text-bronze">{f.categoria}</span>
                <span className="text-muted-foreground">·</span>
                <span>{f.jurado}</span>
                <span className="text-muted-foreground">→</span>
                <span className="text-xs text-amber-700">{f.subs.join(", ")}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
