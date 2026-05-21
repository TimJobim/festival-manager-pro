import { useCallback, useEffect, useMemo, useState } from "react";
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
import { Save, Minus, Plus } from "lucide-react";
import type { Quadrilha } from "@/hooks/useFestivalData";

// ═══════════════════════════════════════════════════
// Constantes RPF
// ═══════════════════════════════════════════════════

export const RPF_CATEGORIAS_GRUPO = [
  "PONTUALIDADE",
  "RECEPÇÃO E ACOMODAÇÃO",
  "QUALIDADE DO SOM",
  "SEGURANÇA",
  "ILUMINAÇÃO",
  "ORNAMENTAÇÃO",
  "ATENÇÃO DA MESA",
  "PISO",
  "ESPAÇO DE APRESENTAÇÃO",
  "ACOMODAÇÃO PÚBLICO",
] as const;

export const RPF_CATEGORIAS_COMISSAO = [
  "PONTUALIDADE",
  "SOM",
  "SEGURANÇA",
  "ILUMINAÇÃO",
  "ORNAMENTAÇÃO",
  "PISO",
  "ESPAÇO APRESEN",
  "TRATAMENTO",
  "ALIMENTAÇÃO",
  "HOSPEDAGEM",
] as const;

const NOTA_PADRAO = 10;
const NOTA_MIN = 0;
const NOTA_MAX = 10;
const STEP = 0.5;

function clampNota(n: number) {
  if (isNaN(n)) return NOTA_PADRAO;
  return Math.max(NOTA_MIN, Math.min(NOTA_MAX, Math.round(n * 10) / 10));
}

export type NotaRpf = {
  id?: string;
  festival_id: string;
  tipo: "grupo" | "comissao";
  avaliador: string;
  categoria: string;
  nota: number;
};

// ═══════════════════════════════════════════════════
// Input de nota RPF (com highlight azul escuro fora da faixa 7-10)
// ═══════════════════════════════════════════════════

function RpfNotaInput({
  valor,
  busy,
  onChange,
}: {
  valor: number;
  busy: boolean;
  onChange: (valor: string) => void;
}) {
  const [texto, setTexto] = useState(String(valor));

  useEffect(() => {
    setTexto(String(valor));
  }, [valor]);

  const isForaDaFaixa = valor < 8 || valor > 10;

  return (
    <Input
      type="number"
      step="0.5"
      min="0"
      max="10"
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value);
        if (e.target.value !== "" && !isNaN(parseFloat(e.target.value.replace(",", ".")))) {
          onChange(e.target.value);
        }
      }}
      onBlur={() => {
        if (texto !== "" && isNaN(parseFloat(texto.replace(",", ".")))) {
          setTexto(String(valor));
        }
      }}
      className={`h-8 w-16 px-1 text-center font-mono text-xs font-bold ${
        isForaDaFaixa ? "bg-blue-800 text-white dark:bg-blue-900 dark:text-blue-100" : ""
      }`}
      disabled={busy}
    />
  );
}

// ═══════════════════════════════════════════════════
// Componente AbaRPF
// ═══════════════════════════════════════════════════

export function AbaRPF({
  festivalId,
  quadrilhas,
  jurados,
  presidente,
  notasRpf,
  onChange,
}: {
  festivalId: string;
  quadrilhas: Quadrilha[];
  jurados: string[];
  presidente: string;
  notasRpf: NotaRpf[];
  onChange: () => void | Promise<void>;
}) {
  // Estado local: avaliador -> categoria -> nota
  const [valoresGrupos, setValoresGrupos] = useState<Record<string, Record<string, number>>>({});
  const [valoresComissao, setValoresComissao] = useState<Record<string, Record<string, number>>>({});
  const [salvandoGrupos, setSalvandoGrupos] = useState(false);
  const [salvandoComissoes, setSalvandoComissoes] = useState(false);
  const [busyGrupo, setBusyGrupo] = useState<string | null>(null);
  const [dirtyGrupos, setDirtyGrupos] = useState<Set<string>>(new Set());
  const [dirtyComissao, setDirtyComissao] = useState<Set<string>>(new Set());

  // Membros da comissão = presidente + jurados
  const membrosComissao = useMemo(() => {
    const m: string[] = [];
    if (presidente.trim()) m.push(presidente.trim());
    for (const j of jurados) {
      if (j.trim() && !m.includes(j.trim())) m.push(j.trim());
    }
    return m;
  }, [presidente, jurados]);

  // Nomes dos grupos (quadrilhas)
  const nomesGrupos = useMemo(() => quadrilhas.map((q) => q.nome), [quadrilhas]);

  // Carregar notas existentes
  useEffect(() => {
    const vg: Record<string, Record<string, number>> = {};
    const vc: Record<string, Record<string, number>> = {};

    // Inicializar com NOTA_PADRAO
    for (const g of nomesGrupos) {
      vg[g] = {};
      for (const cat of RPF_CATEGORIAS_GRUPO) vg[g][cat] = NOTA_PADRAO;
    }
    for (const m of membrosComissao) {
      vc[m] = {};
      for (const cat of RPF_CATEGORIAS_COMISSAO) vc[m][cat] = NOTA_PADRAO;
    }

    // Sobrescrever com dados existentes
    for (const n of notasRpf) {
      if (n.tipo === "grupo" && vg[n.avaliador]) {
        vg[n.avaliador][n.categoria] = n.nota;
      } else if (n.tipo === "comissao" && vc[n.avaliador]) {
        vc[n.avaliador][n.categoria] = n.nota;
      }
    }

    setValoresGrupos(vg);
    setValoresComissao(vc);
    setDirtyGrupos(new Set());
    setDirtyComissao(new Set());
  }, [notasRpf, nomesGrupos, membrosComissao]);

  const setNotaGrupo = useCallback((avaliador: string, categoria: string, valor: string) => {
    const num = parseFloat(valor.replace(",", "."));
    setValoresGrupos((prev) => ({
      ...prev,
      [avaliador]: { ...prev[avaliador], [categoria]: isNaN(num) ? NOTA_PADRAO : clampNota(num) },
    }));
    setDirtyGrupos((prev) => new Set(prev).add(avaliador));
  }, []);

  const ajustarGrupo = useCallback((avaliador: string, categoria: string, delta: number) => {
    setValoresGrupos((prev) => ({
      ...prev,
      [avaliador]: {
        ...prev[avaliador],
        [categoria]: clampNota((prev[avaliador]?.[categoria] ?? NOTA_PADRAO) + delta),
      },
    }));
    setDirtyGrupos((prev) => new Set(prev).add(avaliador));
  }, []);

  const setNotaComissao = useCallback((avaliador: string, categoria: string, valor: string) => {
    const num = parseFloat(valor.replace(",", "."));
    setValoresComissao((prev) => ({
      ...prev,
      [avaliador]: { ...prev[avaliador], [categoria]: isNaN(num) ? NOTA_PADRAO : clampNota(num) },
    }));
    setDirtyComissao((prev) => new Set(prev).add(avaliador));
  }, []);

  const ajustarComissao = useCallback((avaliador: string, categoria: string, delta: number) => {
    setValoresComissao((prev) => ({
      ...prev,
      [avaliador]: {
        ...prev[avaliador],
        [categoria]: clampNota((prev[avaliador]?.[categoria] ?? NOTA_PADRAO) + delta),
      },
    }));
    setDirtyComissao((prev) => new Set(prev).add(avaliador));
  }, []);

  async function salvarGrupo(avaliador: string) {
    setBusyGrupo(avaliador);
    try {
      await supabase
        .from("notas_rpf")
        .delete()
        .eq("festival_id", festivalId)
        .eq("tipo", "grupo")
        .eq("avaliador", avaliador);

      const notas = RPF_CATEGORIAS_GRUPO.map((cat) => ({
        festival_id: festivalId,
        tipo: "grupo" as const,
        avaliador,
        categoria: cat,
        nota: valoresGrupos[avaliador]?.[cat] ?? NOTA_PADRAO,
      }));

      const { error } = await supabase.from("notas_rpf").insert(notas);
      
      if (error) {
        throw error;
      }

      const temNotaMenorQue8 = RPF_CATEGORIAS_GRUPO.some(
        (cat) => (valoresGrupos[avaliador]?.[cat] ?? NOTA_PADRAO) < 8
      );
      if (temNotaMenorQue8) {
        toast.warning("Atenção: Existem avaliações com notas menores que 8.0.");
      }
      toast.success(`RPF de "${avaliador}" salvo.`);
      setDirtyGrupos((prev) => {
        const n = new Set(prev);
        n.delete(avaliador);
        return n;
      });
      await onChange();
    } catch (error: any) {
      toast.error("Erro ao salvar: " + (error.message || "Erro desconhecido"));
    } finally {
      setBusyGrupo(null);
    }
  }

  async function salvarTodosGrupos() {
    setSalvandoGrupos(true);
    try {
      await supabase
        .from("notas_rpf")
        .delete()
        .eq("festival_id", festivalId)
        .eq("tipo", "grupo");

      const notas = [];
      for (const g of nomesGrupos) {
        for (const cat of RPF_CATEGORIAS_GRUPO) {
          notas.push({
            festival_id: festivalId,
            tipo: "grupo" as const,
            avaliador: g,
            categoria: cat,
            nota: valoresGrupos[g]?.[cat] ?? NOTA_PADRAO,
          });
        }
      }

      const { error } = await supabase.from("notas_rpf").insert(notas);
      
      if (error) {
        throw error;
      }

      let temNotaMenorQue8 = false;
      for (const g of nomesGrupos) {
        for (const cat of RPF_CATEGORIAS_GRUPO) {
          if ((valoresGrupos[g]?.[cat] ?? NOTA_PADRAO) < 8) {
            temNotaMenorQue8 = true;
            break;
          }
        }
      }
      if (temNotaMenorQue8) {
        toast.warning("Atenção: Existem avaliações com notas menores que 8.0.");
      }
      toast.success("Avaliações dos grupos salvas.");
      setDirtyGrupos(new Set());
      await onChange();
    } catch (error: any) {
      toast.error("Erro ao salvar: " + (error.message || "Erro desconhecido"));
    } finally {
      setSalvandoGrupos(false);
    }
  }

  async function salvarTodasComissoes() {
    setSalvandoComissoes(true);
    try {
      await supabase
        .from("notas_rpf")
        .delete()
        .eq("festival_id", festivalId)
        .eq("tipo", "comissao");

      const notas = [];
      for (const m of membrosComissao) {
        for (const cat of RPF_CATEGORIAS_COMISSAO) {
          notas.push({
            festival_id: festivalId,
            tipo: "comissao" as const,
            avaliador: m,
            categoria: cat,
            nota: valoresComissao[m]?.[cat] ?? NOTA_PADRAO,
          });
        }
      }

      const { error } = await supabase.from("notas_rpf").insert(notas);
      
      if (error) {
        throw error;
      }

      let temNotaMenorQue8 = false;
      for (const m of membrosComissao) {
        for (const cat of RPF_CATEGORIAS_COMISSAO) {
          if ((valoresComissao[m]?.[cat] ?? NOTA_PADRAO) < 8) {
            temNotaMenorQue8 = true;
            break;
          }
        }
      }
      if (temNotaMenorQue8) {
        toast.warning("Atenção: Existem avaliações com notas menores que 8.0.");
      }
      toast.success("Avaliações da comissão salvas.");
      setDirtyComissao(new Set());
      await onChange();
    } catch (error: any) {
      toast.error("Erro ao salvar: " + (error.message || "Erro desconhecido"));
    } finally {
      setSalvandoComissoes(false);
    }
  }

  if (nomesGrupos.length === 0 && membrosComissao.length === 0) {
    return (
      <Card className="border-primary/20 bg-card p-8 text-center">
        <p className="text-muted-foreground">
          Cadastre quadrilhas e avaliadores antes de preencher o RPF.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Avaliação dos Grupos */}
      <Card className="border-primary/20 bg-card p-6">
        <h2 className="font-display text-2xl font-bold">Relatório de Participação do Festival (RPF)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Avaliações dos grupos e da comissão avaliadora sobre a infraestrutura e organização do festival.
          Notas de 8 a 10 (variando 0,5). Notas menores que 8 são marcadas em <span className="inline-block rounded bg-blue-800 px-1 text-[10px] text-white">azul escuro</span>.
        </p>
      </Card>

      {/* Tabela 1: Grupos avaliam o festival */}
      {nomesGrupos.length > 0 && (
        <Card className="border-primary/20 bg-card p-4 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-bronze mb-4">
            Avaliação dos Grupos
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            Cada grupo que se apresentou no festival avalia a infraestrutura do evento.
          </p>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[180px]">Grupo</TableHead>
                  {RPF_CATEGORIAS_GRUPO.map((cat) => (
                    <TableHead key={cat} className="text-center text-[10px] min-w-[80px]">
                      {cat}
                    </TableHead>
                  ))}
                  <TableHead className="text-center font-bold bg-gold/30 min-w-[70px]">TOTAL</TableHead>
                  <TableHead className="w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {nomesGrupos.map((g) => {
                  const vals = valoresGrupos[g] ?? {};
                  const total = RPF_CATEGORIAS_GRUPO.reduce(
                    (acc, cat) => acc + (vals[cat] ?? NOTA_PADRAO),
                    0
                  );
                  const isBusy = salvandoGrupos || busyGrupo === g;
                  const isDirty = dirtyGrupos.has(g);

                  return (
                    <TableRow key={g}>
                      <TableCell className="font-medium text-xs">{g}</TableCell>
                      {RPF_CATEGORIAS_GRUPO.map((cat) => (
                        <TableCell key={cat} className="p-1">
                          <div className="flex items-center justify-center gap-0.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-6 w-6 shrink-0"
                              onClick={() => ajustarGrupo(g, cat, -STEP)}
                              disabled={isBusy || (vals[cat] ?? NOTA_PADRAO) <= NOTA_MIN}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <RpfNotaInput
                              valor={vals[cat] ?? NOTA_PADRAO}
                              busy={isBusy}
                              onChange={(v) => setNotaGrupo(g, cat, v)}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-6 w-6 shrink-0"
                              onClick={() => ajustarGrupo(g, cat, STEP)}
                              disabled={isBusy || (vals[cat] ?? NOTA_PADRAO) >= NOTA_MAX}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      ))}
                      <TableCell className="text-center font-mono font-bold bg-gold/20">
                        {total.toFixed(1)}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          onClick={() => salvarGrupo(g)}
                          disabled={isBusy}
                          variant="default"
                          className="bg-gradient-primary"
                        >
                          <Save className="mr-1 h-3 w-3" />
                          {isBusy ? "..." : "Salvar"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 flex justify-end">
            <Button
              onClick={salvarTodosGrupos}
              disabled={salvandoGrupos}
              className="bg-gradient-primary"
            >
              <Save className="mr-2 h-4 w-4" />
              {salvandoGrupos ? "Salvando..." : "Salvar Notas dos Grupos"}
            </Button>
          </div>
        </Card>
      )}

      {/* Tabela 2: Comissão avaliadora avalia o festival */}
      {membrosComissao.length > 0 && (
        <Card className="border-primary/20 bg-card p-4 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-bronze mb-4">
            Avaliação da Comissão Avaliadora
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            Presidente e avaliadores avaliam a infraestrutura do festival.
          </p>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[180px]">Membro</TableHead>
                  {RPF_CATEGORIAS_COMISSAO.map((cat) => (
                    <TableHead key={cat} className="text-center text-[10px] min-w-[80px]">
                      {cat}
                    </TableHead>
                  ))}
                  <TableHead className="text-center font-bold bg-gold/30 min-w-[70px]">TOTAL</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {membrosComissao.map((m) => {
                  const vals = valoresComissao[m] ?? {};
                  const total = RPF_CATEGORIAS_COMISSAO.reduce(
                    (acc, cat) => acc + (vals[cat] ?? NOTA_PADRAO),
                    0
                  );
                  const isBusy = salvandoComissoes;
                  const isDirty = dirtyComissao.has(m);

                  return (
                    <TableRow key={m}>
                      <TableCell className="font-medium text-xs">{m}</TableCell>
                      {RPF_CATEGORIAS_COMISSAO.map((cat) => (
                        <TableCell key={cat} className="p-1">
                          <div className="flex items-center justify-center gap-0.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-6 w-6 shrink-0"
                              onClick={() => ajustarComissao(m, cat, -STEP)}
                              disabled={isBusy || (vals[cat] ?? NOTA_PADRAO) <= NOTA_MIN}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <RpfNotaInput
                              valor={vals[cat] ?? NOTA_PADRAO}
                              busy={isBusy}
                              onChange={(v) => setNotaComissao(m, cat, v)}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-6 w-6 shrink-0"
                              onClick={() => ajustarComissao(m, cat, STEP)}
                              disabled={isBusy || (vals[cat] ?? NOTA_PADRAO) >= NOTA_MAX}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      ))}
                      <TableCell className="text-center font-mono font-bold bg-gold/20">
                        {total.toFixed(1)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 flex justify-end">
            <Button
              onClick={salvarTodasComissoes}
              disabled={salvandoComissoes}
              className="bg-gradient-primary"
            >
              <Save className="mr-2 h-4 w-4" />
              {salvandoComissoes ? "Salvando..." : "Salvar Notas da Comissão"}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
