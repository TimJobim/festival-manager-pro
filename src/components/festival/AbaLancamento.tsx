import { useState, useMemo, useEffect, useCallback, useRef } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Save, Minus, Plus, AlertCircle, CheckCircle2, SaveAll } from "lucide-react";
import { CATEGORIAS, ORDEM_SUBQUESITOS, type Nota } from "@/lib/fequajuce";
import type { Quadrilha } from "@/hooks/useFestivalData";

// jurado -> categoria -> sub -> nota
type Valores = Record<string, Record<string, Record<string, number>>>;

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
  const [juradoAtivo, setJuradoAtivo] = useState<string>("");
  const [valores, setValores] = useState<Valores>({});
  const [penalidade, setPenalidade] = useState<string>("0");
  const [busy, setBusy] = useState<string | null>(null);

  // Marca quais jurados foram modificados localmente (cache pendente).
  // Quando salvamos, esses jurados são removidos do "dirty" set.
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  // Guarda o grupo que carregamos por último — só recarregamos `valores` do
  // servidor quando o grupo realmente mudar. Isso evita o "reset" ao salvar.
  const grupoCarregado = useRef<string>("");

  // Inicializa o grupo apenas uma vez. NÃO depende de `quadrilhas` para evitar
  // reset ao recarregar dados via onChange.
  useEffect(() => {
    if (quadrilhas.length === 0) return;
    setGrupo((atual) => {
      if (atual && quadrilhas.some((q) => q.nome === atual)) return atual;
      return quadrilhas[0].nome;
    });
  }, [quadrilhas]);

  // Inicializa avaliador ativo apenas uma vez.
  useEffect(() => {
    if (jurados.length === 0) return;
    setJuradoAtivo((atual) => (atual && jurados.includes(atual) ? atual : jurados[0]));
  }, [jurados]);

  // Carrega notas do servidor APENAS quando o grupo muda (ou na primeira vez).
  // Não recarrega quando `notas` é atualizado pelo onChange — assim o cache local
  // do avaliador atual permanece intacto.
  useEffect(() => {
    if (!grupo || jurados.length === 0) return;
    if (grupoCarregado.current === grupo) return;
    grupoCarregado.current = grupo;

    const novo: Valores = {};
    for (const j of jurados) {
      novo[j] = {};
      for (const c of CATEGORIAS) {
        novo[j][c] = {};
        for (const s of ORDEM_SUBQUESITOS[c]) {
          const n = notas.find(
            (x) =>
              x.grupo === grupo &&
              x.categoria === c &&
              x.subcategoria === s &&
              x.jurado === j
          );
          novo[j][c][s] = n ? n.nota : NOTA_PADRAO;
        }
      }
    }
    setValores(novo);
    setDirty(new Set());

    const pen = penalidades.find((p) => p.grupo === grupo);
    setPenalidade(pen ? String(pen.pontos) : "0");
  }, [grupo, jurados, notas, penalidades]);

  const faltantes = useMemo(() => {
    const out: { grupo: string; categoria: string; jurado: string }[] = [];
    for (const q of quadrilhas) {
      for (const c of CATEGORIAS) {
        const subsC = ORDEM_SUBQUESITOS[c];
        for (const j of jurados) {
          const algumFaltando = subsC.some(
            (s) =>
              !notas.some(
                (n) =>
                  n.grupo === q.nome &&
                  n.categoria === c &&
                  n.subcategoria === s &&
                  n.jurado === j
              )
          );
          if (algumFaltando) {
            out.push({ grupo: q.nome, categoria: c, jurado: j });
          }
        }
      }
    }
    return out;
  }, [quadrilhas, notas, jurados]);

  const marcarDirty = (jurado: string) =>
    setDirty((prev) => {
      if (prev.has(jurado)) return prev;
      const n = new Set(prev);
      n.add(jurado);
      return n;
    });

  const ajustar = useCallback(
    (jurado: string, cat: string, sub: string, delta: number) => {
      setValores((prev) => ({
        ...prev,
        [jurado]: {
          ...prev[jurado],
          [cat]: {
            ...prev[jurado]?.[cat],
            [sub]: clampNota((prev[jurado]?.[cat]?.[sub] ?? NOTA_PADRAO) + delta),
          },
        },
      }));
      marcarDirty(jurado);
    },
    []
  );

  const setNotaDireto = useCallback(
    (jurado: string, cat: string, sub: string, valor: string) => {
      const n = parseFloat(valor);
      setValores((prev) => ({
        ...prev,
        [jurado]: {
          ...prev[jurado],
          [cat]: {
            ...prev[jurado]?.[cat],
            [sub]: isNaN(n) ? NOTA_PADRAO : clampNota(n),
          },
        },
      }));
      marcarDirty(jurado);
    },
    []
  );

  // Salva um único avaliador (substitui as notas dele para o grupo) +
  // sempre regrava a penalidade do grupo. NÃO dispara reload — mantemos o cache
  // local intacto para que o presidente continue na mesma tela.
  async function salvarAvaliador(jurado: string, opts?: { silencioso?: boolean }) {
    if (!grupo) {
      toast.error("Selecione uma quadrilha");
      return false;
    }
    if (!opts?.silencioso) setBusy(jurado);

    await supabase
      .from("notas")
      .delete()
      .eq("festival_id", festivalId)
      .eq("grupo", grupo)
      .eq("jurado", jurado);

    const inserts: Omit<Nota, "id">[] = [];
    for (const c of CATEGORIAS) {
      for (const s of ORDEM_SUBQUESITOS[c]) {
        inserts.push({
          festival_id: festivalId,
          grupo,
          categoria: c,
          jurado,
          subcategoria: s,
          nota: valores[jurado]?.[c]?.[s] ?? NOTA_PADRAO,
        });
      }
    }
    const { error } = await supabase.from("notas").insert(inserts);

    // Penalidade do grupo (regravada sempre)
    const pen = parseFloat(penalidade) || 0;
    await supabase
      .from("penalidades")
      .delete()
      .eq("festival_id", festivalId)
      .eq("grupo", grupo);
    if (pen > 0) {
      await supabase.from("penalidades").insert({
        festival_id: festivalId,
        grupo,
        pontos: pen,
      });
    }

    if (!opts?.silencioso) setBusy(null);

    if (error) {
      toast.error(error.message);
      return false;
    }

    // limpa o "dirty" desse jurado
    setDirty((prev) => {
      if (!prev.has(jurado)) return prev;
      const n = new Set(prev);
      n.delete(jurado);
      return n;
    });

    if (!opts?.silencioso) toast.success(`Notas de ${jurado} salvas em "${grupo}"`);
    return true;
  }

  // Salva todos os avaliadores de uma vez (atalho do último avaliador).
  async function salvarTodos() {
    if (!grupo) return;
    setBusy("__todos__");
    let okCount = 0;
    for (const j of jurados) {
      const ok = await salvarAvaliador(j, { silencioso: true });
      if (ok) okCount++;
    }
    setBusy(null);
    if (okCount === jurados.length) {
      toast.success(`Todos os ${jurados.length} avaliadores salvos em "${grupo}"`);
    } else {
      toast.warning(`Salvos ${okCount}/${jurados.length} avaliadores`);
    }
    // Sincroniza dados do app só agora — sem alterar grupo/avaliador atuais.
    onChange();
  }

  // Quando o presidente troca de grupo manualmente, sincroniza o servidor
  // para refletir o que ele acabou de salvar nas demais telas.
  function trocarGrupo(novoGrupo: string) {
    if (dirty.size > 0) {
      const ok = confirm(
        `Há ${dirty.size} avaliador(es) com notas não salvas em "${grupo}". Trocar de grupo mesmo assim?`
      );
      if (!ok) return;
    }
    setGrupo(novoGrupo);
    onChange();
  }

  if (quadrilhas.length === 0) {
    return (
      <Card className="border-primary/20 bg-card p-8 text-center">
        <p className="text-muted-foreground">
          Cadastre quadrilhas na aba <strong>Quadrilha</strong> antes de lançar notas.
        </p>
      </Card>
    );
  }
  if (jurados.length === 0) {
    return (
      <Card className="border-primary/20 bg-card p-8 text-center">
        <p className="text-muted-foreground">
          Cadastre os avaliadores na aba <strong>Informações</strong> antes de lançar notas.
        </p>
      </Card>
    );
  }

  const ultimoJurado = jurados[jurados.length - 1];

  return (
    <div className="space-y-4">
      <Card className="border-primary/20 bg-card p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            <h2 className="font-display text-2xl font-bold">Lançamento de Notas</h2>
            <p className="text-xs text-muted-foreground">
              Ajuste apenas as notas diferentes de 10. As notas ficam em cache local —
              salve cada avaliador (ou todos de uma vez no último) antes de trocar de grupo.
            </p>
          </div>
          <div className="min-w-[260px]">
            <Label className="text-xs">Quadrilha</Label>
            <Select value={grupo} onValueChange={trocarGrupo}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {quadrilhas.map((q) => (
                  <SelectItem key={q.id} value={q.nome}>
                    {q.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Penalidade aplicável uma vez ao grupo */}
        <div className="mt-4 flex flex-wrap items-end gap-3 rounded-md border border-primary/15 bg-secondary/30 p-3">
          <div className="flex-1 min-w-[180px]">
            <Label className="text-xs">Penalidade do grupo (pts a deduzir de QUADRILHA)</Label>
            <Input
              type="number"
              step="0.1"
              min="0"
              value={penalidade}
              onChange={(e) => {
                setPenalidade(e.target.value);
                // marca todos como dirty para forçar regravação da penalidade
                setDirty(new Set(jurados));
              }}
            />
          </div>
          <p className="flex-1 text-xs text-muted-foreground">
            A penalidade é gravada quando você salvar qualquer avaliador.
          </p>
        </div>

        {/* Micro-abas por avaliador (controlado para não resetar) */}
        <Tabs value={juradoAtivo} onValueChange={setJuradoAtivo} className="mt-5">
          <TabsList className="flex w-full flex-wrap justify-start gap-1 bg-secondary/40 p-1">
            {jurados.map((j) => (
              <TabsTrigger key={j} value={j} className="text-xs sm:text-sm">
                {j}
                {dirty.has(j) && <span className="ml-1 text-amber-600">●</span>}
              </TabsTrigger>
            ))}
          </TabsList>

          {jurados.map((j) => (
            <TabsContent key={j} value={j} className="mt-3">
              <div className="rounded-md border border-primary/15 bg-background/40 p-3 sm:p-4">
                <div className="mb-3">
                  <h3 className="font-display text-base font-semibold">
                    Ficha de {j} — {grupo}
                  </h3>
                </div>

                <div className="space-y-4">
                  {CATEGORIAS.map((cat) => (
                    <div
                      key={cat}
                      className="rounded-md border border-border bg-card/50 p-3"
                    >
                      <h4 className="mb-2 text-sm font-bold uppercase tracking-wide text-primary">
                        {cat}
                      </h4>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {ORDEM_SUBQUESITOS[cat].map((s) => {
                          const valor = valores[j]?.[cat]?.[s] ?? NOTA_PADRAO;
                          return (
                            <div key={s} className="space-y-0.5">
                              <Label className="text-[10px] leading-tight">{s}</Label>
                              <div className="flex items-center gap-0.5">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7 shrink-0"
                                  onClick={() => ajustar(j, cat, s, -STEP)}
                                  disabled={valor <= NOTA_MIN}
                                >
                                  <Minus className="h-3 w-3" />
                                </Button>
                                <Input
                                  type="number"
                                  step={STEP}
                                  min={NOTA_MIN}
                                  max={NOTA_MAX}
                                  value={valor.toFixed(1)}
                                  onChange={(e) =>
                                    setNotaDireto(j, cat, s, e.target.value)
                                  }
                                  className="h-7 px-1 text-center font-mono text-xs font-bold"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7 shrink-0"
                                  onClick={() => ajustar(j, cat, s, STEP)}
                                  disabled={valor >= NOTA_MAX}
                                >
                                  <Plus className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <Button
                    onClick={() => salvarAvaliador(j)}
                    disabled={busy !== null}
                    className="bg-gradient-primary"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {busy === j ? "Salvando..." : `Salvar Notas - ${j}`}
                  </Button>

                  {/* Atalho exclusivo do último avaliador */}
                  {j === ultimoJurado && jurados.length > 1 && (
                    <Button
                      onClick={salvarTodos}
                      disabled={busy !== null}
                      variant="secondary"
                    >
                      <SaveAll className="mr-2 h-4 w-4" />
                      {busy === "__todos__"
                        ? "Salvando todos..."
                        : `Salvar TODOS os ${jurados.length} avaliadores`}
                    </Button>
                  )}
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </Card>

      {faltantes.length > 0 && (
        <Card className="border-amber-300/40 bg-amber-50/40 p-4 dark:bg-amber-900/20">
          <h3 className="font-display text-base font-semibold text-amber-900 dark:text-amber-200">
            <AlertCircle className="mr-2 inline h-4 w-4" />
            Faltam {faltantes.length} lançamento{faltantes.length === 1 ? "" : "s"}
          </h3>
          <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs">
            {faltantes.map((f, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-1.5">
                <strong className="text-foreground">{f.grupo}</strong>
                <span className="text-muted-foreground">·</span>
                <span className="text-primary">{f.categoria}</span>
                <span className="text-muted-foreground">·</span>
                <span>{f.jurado}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {faltantes.length === 0 && notas.length > 0 && (
        <Card className="border-green-400/30 bg-green-50/40 p-4 dark:bg-green-900/20">
          <p className="text-sm font-semibold text-green-900 dark:text-green-200">
            <CheckCircle2 className="mr-2 inline h-4 w-4" />
            Todas as notas foram lançadas!
          </p>
        </Card>
      )}
    </div>
  );
}
