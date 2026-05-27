import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, ArrowUp, Plus, Minus, Save } from "lucide-react";
import { CATEGORIAS, ORDEM_SUBQUESITOS, type Nota, type Penalidade } from "@/lib/fequajuce";
import type { Quadrilha } from "@/hooks/useFestivalData";
import { LancamentoAvaliadorAccordion } from "@/components/festival/LancamentoAvaliadorAccordion";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/useAuth";
import { logAdminAction } from "@/lib/audit";

type Valores = Record<string, Record<string, Record<string, number>>>;

const NOTA_PADRAO = 10;
const NOTA_MIN = 0;
const NOTA_MAX = 10;
const STEP = 0.1;

function clampNota(n: number) {
  if (isNaN(n)) return NOTA_PADRAO;
  return Math.max(NOTA_MIN, Math.min(NOTA_MAX, Math.round(n * 10) / 10));
}

function montarValoresGrupo(grupo: string, jurados: string[], notas: Nota[]) {
  const novo: Valores = {};

  for (const jurado of jurados) {
    novo[jurado] = {};
    for (const categoria of CATEGORIAS) {
      novo[jurado][categoria] = {};
      for (const subcategoria of ORDEM_SUBQUESITOS[categoria]) {
        const notaExistente = notas.find(
          (nota) =>
            nota.grupo === grupo &&
            nota.categoria === categoria &&
            nota.subcategoria === subcategoria &&
            nota.jurado === jurado,
        );

        novo[jurado][categoria][subcategoria] = notaExistente?.nota ?? NOTA_PADRAO;
      }
    }
  }

  return novo;
}

function getJuradosCompletos(grupo: string, jurados: string[], notas: Nota[]) {
  const completos = new Set<string>();

  for (const jurado of jurados) {
    const possuiTudo = CATEGORIAS.every((categoria) =>
      ORDEM_SUBQUESITOS[categoria].every((subcategoria) =>
        notas.some(
          (nota) =>
            nota.grupo === grupo &&
            nota.categoria === categoria &&
            nota.subcategoria === subcategoria &&
            nota.jurado === jurado,
        ),
      ),
    );

    if (possuiTudo) completos.add(jurado);
  }

  return completos;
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
  penalidades: Penalidade[];
  onChange: () => void | Promise<void>;
}) {
  const { user, profile } = useAuth();
  const [grupo, setGrupo] = useState<string>("");
  const [valores, setValores] = useState<Valores>({});
  const [penalidade, setPenalidade] = useState<string>("0");
  const [dm, setDm] = useState(false);
  const [dr, setDr] = useState(false);
  const [dn, setDn] = useState(false);
  const [openAvaliadores, setOpenAvaliadores] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [busyPenalidade, setBusyPenalidade] = useState(false);
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [dirtyPenalidade, setDirtyPenalidade] = useState(false);
  const [salvosNoGrupo, setSalvosNoGrupo] = useState<Set<string>>(new Set());
  const grupoCarregado = useRef<string>("");

  useEffect(() => {
    if (quadrilhas.length === 0) return;
    setGrupo((atual) => {
      if (atual && quadrilhas.some((quadrilha) => quadrilha.nome === atual)) return atual;
      return quadrilhas[0].nome;
    });
  }, [quadrilhas]);

  useEffect(() => {
    if (!grupo || jurados.length === 0) return;
    if (grupoCarregado.current === grupo) return;

    grupoCarregado.current = grupo;
    setValores(montarValoresGrupo(grupo, jurados, notas));
    setDirty(new Set());
    setSalvosNoGrupo(getJuradosCompletos(grupo, jurados, notas));
    setDirtyPenalidade(false);

    const penalidadeGrupo = penalidades.find((item) => item.grupo === grupo);
    setPenalidade(penalidadeGrupo ? String(penalidadeGrupo.pontos) : "0");
    setDm(penalidadeGrupo?.destaque_marcador ?? false);
    setDr(penalidadeGrupo?.destaque_rainha ?? false);
    setDn(penalidadeGrupo?.destaque_noivos ?? false);
  }, [grupo, jurados, notas, penalidades]);

  const handleDmChange = (checked: boolean) => {
    setDm(!!checked);
    setDirtyPenalidade(true);
  };
  const handleDrChange = (checked: boolean) => {
    setDr(!!checked);
    setDirtyPenalidade(true);
  };
  const handleDnChange = (checked: boolean) => {
    setDn(!!checked);
    setDirtyPenalidade(true);
  };

  const faltantes = useMemo(() => {
    const itens: { grupo: string; categoria: string; jurado: string }[] = [];

    for (const quadrilha of quadrilhas) {
      for (const categoria of CATEGORIAS) {
        const subquesitos = ORDEM_SUBQUESITOS[categoria];
        for (const jurado of jurados) {
          const algumFaltando = subquesitos.some(
            (subcategoria) =>
              !notas.some(
                (nota) =>
                  nota.grupo === quadrilha.nome &&
                  nota.categoria === categoria &&
                  nota.subcategoria === subcategoria &&
                  nota.jurado === jurado,
              ),
          );

          if (algumFaltando) {
            itens.push({ grupo: quadrilha.nome, categoria, jurado });
          }
        }
      }
    }

    return itens;
  }, [jurados, notas, quadrilhas]);

  const marcarDirty = useCallback((jurado: string) => {
    setDirty((anterior) => {
      if (anterior.has(jurado)) return anterior;
      const proximo = new Set(anterior);
      proximo.add(jurado);
      return proximo;
    });

    setSalvosNoGrupo((anterior) => {
      if (!anterior.has(jurado)) return anterior;
      const proximo = new Set(anterior);
      proximo.delete(jurado);
      return proximo;
    });
  }, []);

  const ajustar = useCallback(
    (jurado: string, categoria: string, subcategoria: string, delta: number) => {
      setValores((anterior) => ({
        ...anterior,
        [jurado]: {
          ...anterior[jurado],
          [categoria]: {
            ...anterior[jurado]?.[categoria],
            [subcategoria]: clampNota(
              (anterior[jurado]?.[categoria]?.[subcategoria] ?? NOTA_PADRAO) + delta,
            ),
          },
        },
      }));
      marcarDirty(jurado);
    },
    [marcarDirty],
  );

  const setNotaDireto = useCallback(
    (jurado: string, categoria: string, subcategoria: string, valor: string) => {
      // Aceita tanto virgula como ponto como separador decimal
      const numeroString = valor.replace(",", ".");
      const numero = parseFloat(numeroString);
      setValores((anterior) => ({
        ...anterior,
        [jurado]: {
          ...anterior[jurado],
          [categoria]: {
            ...anterior[jurado]?.[categoria],
            [subcategoria]: isNaN(numero) ? NOTA_PADRAO : clampNota(numero),
          },
        },
      }));
      marcarDirty(jurado);
    },
    [marcarDirty],
  );

  async function salvarAvaliador(jurado: string) {
    if (!grupo) {
      toast.error("Selecione uma quadrilha");
      return;
    }

    setBusy(jurado);

    try {
      const notasInserir: Omit<Nota, "id">[] = [];
      for (const categoria of CATEGORIAS) {
        for (const subcategoria of ORDEM_SUBQUESITOS[categoria]) {
          notasInserir.push({
            festival_id: festivalId,
            grupo,
            categoria,
            jurado,
            subcategoria,
            nota: valores[jurado]?.[categoria]?.[subcategoria] ?? NOTA_PADRAO,
          });
        }
      }

      const { error: deleteNotasError } = await supabase
        .from("notas")
        .delete()
        .eq("festival_id", festivalId)
        .eq("grupo", grupo)
        .eq("jurado", jurado);

      if (deleteNotasError) {
        throw new Error(deleteNotasError.message);
      }

      const { error: insertNotasError } = await supabase.from("notas").insert(notasInserir);
      if (insertNotasError) {
        throw new Error(insertNotasError.message);
      }

      const juradosSalvosAtualizados = new Set(salvosNoGrupo);
      juradosSalvosAtualizados.add(jurado);

      setDirty((anterior) => {
        if (!anterior.has(jurado)) return anterior;
        const proximo = new Set(anterior);
        proximo.delete(jurado);
        return proximo;
      });
      setSalvosNoGrupo(juradosSalvosAtualizados);

      await onChange();

      const todosSalvos = jurados.every((j) => juradosSalvosAtualizados.has(j));

      if (todosSalvos) {
        toast.success(`Todos os avaliadores de "${grupo}" foram salvos.`);
      } else {
        toast.success(`Notas de ${jurado} salvas em "${grupo}".`);
      }

      if (profile && user) {
        logAdminAction(
          { id: user.id, nome: profile.nome, email: profile.email },
          "Salvou notas",
          `Avaliador: ${jurado} | Quadrilha: ${grupo}`,
        );
      }
    } catch (error: any) {
      console.error("Erro ao salvar avaliador:", error);
      toast.error("Falha ao salvar: " + (error?.message || "Erro desconhecido"));
    } finally {
      setBusy(null);
    }
  }

  async function salvarPenalidade() {
    if (!grupo) {
      toast.error("Selecione uma quadrilha");
      return;
    }

    setBusyPenalidade(true);

    try {
      const { error: deletePenalidadeError } = await supabase
        .from("penalidades")
        .delete()
        .eq("festival_id", festivalId)
        .eq("grupo", grupo);

      if (deletePenalidadeError) {
        throw new Error(deletePenalidadeError.message);
      }

      const pontosPenalidade = parseFloat(penalidade) || 0;
      if (pontosPenalidade > 0 || dm || dr || dn) {
        const { error: insertPenalidadeError } = await supabase.from("penalidades").insert({
          festival_id: festivalId,
          grupo,
          pontos: pontosPenalidade,
          destaque_marcador: dm,
          destaque_rainha: dr,
          destaque_noivos: dn,
        });

        if (insertPenalidadeError) {
          throw new Error(insertPenalidadeError.message);
        }
      }

      setDirtyPenalidade(false);
      await onChange();
      toast.success("Penalidades salvas com sucesso!");
      if (profile && user) {
        logAdminAction(
          { id: user.id, nome: profile.nome, email: profile.email },
          "Salvou penalidades",
          `Quadrilha: ${grupo} | Pontos: ${parseFloat(penalidade) || 0}${dm ? " | Marcador" : ""}${dr ? " | Rainha" : ""}${dn ? " | Noivos" : ""}`,
        );
      }
    } catch (error: any) {
      console.error("Erro ao salvar penalidade:", error);
      toast.error("Falha ao salvar penalidades: " + (error?.message || "Erro desconhecido"));
    } finally {
      setBusyPenalidade(false);
    }
  }

  function trocarGrupo(novoGrupo: string) {
    if (novoGrupo === grupo) return;

    if (dirty.size > 0) {
      const confirmarTroca = confirm(
        `Há ${dirty.size} avaliador(es) com notas não salvas em "${grupo}". Trocar de grupo mesmo assim?`,
      );
      if (!confirmarTroca) return;
    }

    grupoCarregado.current = "";
    setGrupo(novoGrupo);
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

  return (
    <div className="space-y-4">
      <Card className="border-primary/20 bg-card p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            <h2 className="font-display text-2xl font-bold">Lançamento de Notas</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Lance todos os avaliadores do grupo atual na mesma página.
              Notas de 0 a 10 (variando 0,1). Notas fora da faixa de 8 a 10 são marcadas em <span className="inline-block rounded bg-blue-800 px-1 text-[10px] text-white">azul escuro</span>.
            </p>
          </div>
          <div className="min-w-[260px]">
            <Label className="text-xs">Quadrilha</Label>
            <Select value={grupo} onValueChange={trocarGrupo}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {quadrilhas.map((quadrilha) => (
                  <SelectItem key={quadrilha.id} value={quadrilha.nome}>
                    {quadrilha.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

      </Card>

      <Accordion type="multiple" value={openAvaliadores} onValueChange={setOpenAvaliadores} className="space-y-3">
        {jurados.map((jurado) => (
          <LancamentoAvaliadorAccordion
            key={jurado}
            busy={busy === jurado}
            dirty={dirty.has(jurado)}
            grupo={grupo}
            jurado={jurado}
            isOpen={openAvaliadores.includes(jurado)}
            onAdjust={ajustar}
            onSave={salvarAvaliador}
            onSetNota={setNotaDireto}
            salvo={salvosNoGrupo.has(jurado) && !dirty.has(jurado)}
            saved={salvosNoGrupo.has(jurado) && !dirty.has(jurado)}
            step={STEP}
            valores={valores[jurado] ?? {}}
          />
        ))}
      </Accordion>

      <Accordion type="single" collapsible className="mt-6">
        <AccordionItem value="penalidades" className="border-primary/20 bg-card rounded-lg overflow-hidden border">
          <AccordionTrigger className="px-4 sm:px-6 py-4 hover:no-underline bg-card/50">
            <h3 className="font-display text-xl font-bold">Penalidades do Grupo</h3>
          </AccordionTrigger>
          <AccordionContent className="p-4 sm:p-6 border-t border-border/40">
            <div className="space-y-4">
              {/* Penalidades Gerais */}
              <div className="rounded-md border border-primary/15 bg-secondary/30 p-4">
                <Label className="text-xs font-bold text-foreground uppercase tracking-wide">
                  Penalidades Gerais do Grupo
                </Label>
                <p className="mt-0.5 mb-3 text-xs text-muted-foreground">
                  Pontos deduzidos da nota final da quadrilha.
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => {
                      const novoValor = Math.max(0, parseFloat(penalidade) - 0.5);
                      setPenalidade(novoValor.toFixed(1));
                      setDirtyPenalidade(true);
                    }}
                    disabled={busyPenalidade || parseFloat(penalidade) <= 0}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </Button>
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    value={penalidade}
                    onChange={(e) => {
                      setPenalidade(e.target.value);
                      setDirtyPenalidade(true);
                    }}
                    className="w-20 h-8 px-1 text-center font-mono font-bold"
                    disabled={busyPenalidade}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => {
                      const novoValor = parseFloat(penalidade) + 0.5;
                      setPenalidade(novoValor.toFixed(1));
                      setDirtyPenalidade(true);
                    }}
                    disabled={busyPenalidade}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                  <span className="text-sm text-muted-foreground ml-2">pontos</span>
                </div>
              </div>

              {/* Penalidades de Destaque */}
              <div className="rounded-md border border-amber-400/30 bg-amber-50/30 dark:bg-amber-950/15 p-4">
                <Label className="text-xs font-bold text-foreground uppercase tracking-wide">
                  Penalidades de Destaque
                </Label>
                <p className="mt-0.5 mb-3 text-xs text-muted-foreground">
                  Marque os destaques que permaneceram menos de 60% na apresentação. Cada penalidade deduz 1.0 ponto.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="pen-marcador"
                      checked={dm}
                      onCheckedChange={handleDmChange}
                      disabled={busyPenalidade}
                    />
                    <Label htmlFor="pen-marcador" className="text-sm font-medium cursor-pointer">
                      Marcador
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="pen-rainha"
                      checked={dr}
                      onCheckedChange={handleDrChange}
                      disabled={busyPenalidade}
                    />
                    <Label htmlFor="pen-rainha" className="text-sm font-medium cursor-pointer">
                      Rainha/Princesa
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="pen-noivos"
                      checked={dn}
                      onCheckedChange={handleDnChange}
                      disabled={busyPenalidade}
                    />
                    <Label htmlFor="pen-noivos" className="text-sm font-medium cursor-pointer">
                      Noivos
                    </Label>
                  </div>
                </div>
              </div>

              {/* Botão Salvar Penalidades */}
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <Button
                    onClick={salvarPenalidade}
                    disabled={busyPenalidade || !dirtyPenalidade}
                    variant={dirtyPenalidade ? "default" : "outline"}
                    size="sm"
                    className={dirtyPenalidade ? "bg-gradient-primary" : ""}
                  >
                    <Save className="mr-1.5 h-4 w-4" />
                    {busyPenalidade ? "Salvando..." : "Salvar Penalidades"}
                  </Button>
                  {dirtyPenalidade && (
                    <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
                      Alterações não salvas
                    </span>
                  )}
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {faltantes.length > 0 && (
        <Card className="border-amber-300/40 bg-amber-50/40 p-4 dark:bg-amber-900/20">
          <h3 className="font-display text-base font-semibold text-amber-900 dark:text-amber-200">
            <AlertCircle className="mr-2 inline h-4 w-4" />
            Faltam {faltantes.length} lançamento{faltantes.length === 1 ? "" : "s"}
          </h3>
          <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs">
            {faltantes.map((item, index) => (
              <li key={`${item.grupo}-${item.categoria}-${item.jurado}-${index}`} className="flex flex-wrap items-baseline gap-1.5">
                <strong className="text-foreground">{item.grupo}</strong>
                <span className="text-muted-foreground">·</span>
                <span className="text-primary">{item.categoria}</span>
                <span className="text-muted-foreground">·</span>
                <span>{item.jurado}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {faltantes.length === 0 && notas.length > 0 && (
        <Card className="border-green-400/30 bg-green-50/40 p-4 dark:bg-green-900/20">
          <p className="text-sm font-semibold text-green-900 dark:text-green-200">
            <CheckCircle2 className="mr-2 inline h-4 w-4" />
            Todas as notas foram lançadas.
          </p>
        </Card>
      )}

      <div className="flex justify-center pt-4">
        <Button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="bg-gradient-primary"
        >
          <ArrowUp className="mr-2 h-4 w-4" />
          Voltar ao topo
        </Button>
      </div>
    </div>
  );
}
