import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { CATEGORIAS, construirEspelho, processarRanking, type Nota, type Penalidade } from "@/lib/fequajuce";
import type { Quadrilha } from "@/hooks/useFestivalData";
import { ListFilter } from "lucide-react";

export function AbaConferencia({
  notas,
  jurados,
  penalidades,
  quadrilhas,
}: {
  notas: Nota[];
  jurados: string[];
  penalidades: Penalidade[];
  quadrilhas: Quadrilha[];
}) {
  const espelho = useMemo(() => construirEspelho(notas, jurados), [notas, jurados]);
  const [categoriaAtiva, setCategoriaAtiva] = useState(CATEGORIAS[0]);
  const [visualizacao, setVisualizacao] = useState<string>("total_cadastro");

  // Obter rankings para ordenar as quadrilhas
  const rankings = useMemo(() => {
    const r: Record<string, ReturnType<typeof processarRanking>> = {};
    for (const c of CATEGORIAS) {
      r[c] = processarRanking(espelho, c, penalidades);
    }
    return r;
  }, [espelho, penalidades]);

  if (notas.length === 0) {
    return (
      <Card className="border-primary/20 bg-card p-8 text-center">
        <p className="text-muted-foreground">
          Nenhuma nota lançada ainda para conferir.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="border-primary/20 bg-card p-6">
        <h2 className="font-display text-2xl font-bold">Conferência de Notas</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Confira o espelho consolidado de todas as notas lançadas, por categoria e quadrilha.
        </p>
      </Card>

      <Tabs value={categoriaAtiva} onValueChange={setCategoriaAtiva} className="w-full">
        <TabsList className="flex w-full h-auto flex-wrap gap-1 bg-secondary/50 p-1 mb-2">
          {CATEGORIAS.map((c) => (
            <TabsTrigger key={c} value={c} className="flex-1">
              {c}
            </TabsTrigger>
          ))}
        </TabsList>
        {CATEGORIAS.map((c) => {
          const linhas = espelho.filter((l) => l.categoria === c);
          const gruposExistentes = Array.from(new Set(linhas.map((l) => l.grupo)));
          
          // Ordenar grupos baseados na opção selecionada
          const gruposOrdenados = useMemo(() => {
            if (visualizacao === "total_ranking" && rankings[c]) {
              return rankings[c]
                .filter(r => gruposExistentes.includes(r.quadrilha))
                .map(r => r.quadrilha);
            }

            if (visualizacao === "total_alfabetica") {
              return gruposExistentes.sort((a, b) => a.localeCompare(b));
            }

            if (visualizacao === "total_cadastro") {
              return quadrilhas
                .filter(q => gruposExistentes.includes(q.nome))
                .map(q => q.nome);
            }

            // Seleção individual
            return [visualizacao].filter(g => gruposExistentes.includes(g));
          }, [visualizacao, gruposExistentes, rankings, c, quadrilhas]);

          return (
            <TabsContent key={c} value={c} className="space-y-4">
              <Card className="border-primary/20 bg-card p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Label className="text-xs">Visualizar</Label>
                    <Select value={visualizacao} onValueChange={setVisualizacao}>
                      <SelectTrigger className="w-full sm:w-64">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="total_cadastro">Tudo (Ordem de Cadastro)</SelectItem>
                        <SelectItem value="total_alfabetica">Tudo (Ordem Alfabética)</SelectItem>
                        <SelectItem value="total_ranking">Tudo (Por Ranking)</SelectItem>
                        <div className="my-1 h-px bg-muted" />
                        {quadrilhas
                          .filter(q => gruposExistentes.includes(q.nome))
                          .map((q) => (
                            <SelectItem key={q.id} value={q.nome}>
                              {q.nome}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </Card>

              {gruposOrdenados.length === 0 ? (
                <Card className="border-primary/20 bg-card p-6 text-center text-muted-foreground">
                  Sem notas em {c}.
                </Card>
              ) : (
                gruposOrdenados.map((g) => {
                  const linhasG = linhas.filter((l) => l.grupo === g);
                  const totalV = linhasG.reduce((a, b) => a + b.somaValida, 0);
                  const totalB = linhasG.reduce((a, b) => a + b.somaBruta, 0);
                  return (
                    <Card key={g} className="border-primary/20 bg-card p-4">
                      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-lg font-semibold">{g}</h3>
                        <div className="flex flex-wrap gap-3 text-xs">
                          <span className="rounded bg-secondary/40 px-2 py-1">
                            Total Bruto: <strong className="font-mono">{totalB.toFixed(1)}</strong>
                          </span>
                          <span className="rounded bg-gold/30 px-2 py-1 font-bold text-foreground">
                            Total: <strong className="font-mono">{totalV.toFixed(1)}</strong>
                          </span>
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Subquesito</TableHead>
                              {jurados.map((j) => (
                                <TableHead key={j} className="text-center">{j}</TableHead>
                              ))}
                              <TableHead className="text-center">Descarte</TableHead>
                              <TableHead className="text-right">Total Bruto</TableHead>
                              <TableHead className="bg-gold/30 text-right font-bold text-foreground">
                                Total
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {linhasG.map((l) => (
                              <TableRow key={l.subcategoria}>
                                <TableCell className="font-medium">{l.subcategoria}</TableCell>
                                {jurados.map((j) => {
                                  const n = l.notas[j];
                                  // Marca apenas UMA nota descartada (a do jurado registrado em descarteJurado)
                                  const isDescarte =
                                    l.descarte !== null &&
                                    j === l.descarteJurado &&
                                    n !== undefined;
                                  return (
                                    <TableCell
                                      key={j}
                                      className={`text-center font-mono ${
                                        isDescarte ? "text-destructive line-through" : ""
                                      }`}
                                    >
                                      {n !== undefined ? n.toFixed(1) : "—"}
                                    </TableCell>
                                  );
                                })}
                                <TableCell className="text-center font-mono text-destructive font-semibold">
                                  {l.descarte !== null ? l.descarte.toFixed(1) : "—"}
                                </TableCell>
                                <TableCell className="text-right font-mono">
                                  {l.somaBruta.toFixed(1)}
                                </TableCell>
                                <TableCell className="bg-gold/20 text-right font-mono font-bold">
                                  {l.somaValida.toFixed(1)}
                                </TableCell>
                              </TableRow>
                            ))}
                            <TableRow className="border-t-2 border-primary/30 bg-secondary/20 font-semibold">
                              <TableCell>TOTAIS</TableCell>
                              {jurados.map((j) => {
                                const somaJ = linhasG.reduce(
                                  (acc, l) => acc + (l.notas[j] ?? 0),
                                  0
                                );
                                return (
                                  <TableCell key={j} className="text-center font-mono">
                                    {somaJ.toFixed(1)}
                                  </TableCell>
                                );
                              })}
                              <TableCell></TableCell>
                              <TableCell className="text-right font-mono">
                                {totalB.toFixed(1)}
                              </TableCell>
                              <TableCell className="bg-gold/40 text-right font-mono font-bold text-foreground">
                                {totalV.toFixed(1)}
                              </TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </div>
                    </Card>
                  );
                })
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
