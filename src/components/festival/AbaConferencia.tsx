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
import { CATEGORIAS, ORDEM_SUBQUESITOS, construirEspelho, processarRanking, type Nota, type Penalidade } from "@/lib/fequajuce";

export function AbaConferencia({
  notas,
  jurados,
  penalidades,
}: {
  notas: Nota[];
  jurados: string[];
  penalidades: Penalidade[];
}) {
  const espelho = useMemo(() => construirEspelho(notas, jurados), [notas, jurados]);
  const [categoriaAtiva, setCategoriaAtiva] = useState(CATEGORIAS[0]);
  const [quadrilhaSelecionada, setQuadrilhaSelecionada] = useState<string>("total");

  // Obter rankings para ordenar as quadrilhas
  const rankings = useMemo(() => {
    const r: Record<string, ReturnType<typeof processarRanking>> = {};
    
    // Processa QUADRILHA primeiro para obter as posições para o desempate dos destaques (Art. 39)
    const quadrilhaRanking = processarRanking(espelho, "QUADRILHA", penalidades);
    r["QUADRILHA"] = quadrilhaRanking;

    const quadrilhaPosicoes: Record<string, number> = {};
    quadrilhaRanking.forEach((item) => {
      quadrilhaPosicoes[item.quadrilha] = item.posicao;
    });

    for (const c of CATEGORIAS) {
      if (c === "QUADRILHA") continue;
      r[c] = processarRanking(espelho, c, penalidades, quadrilhaPosicoes);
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
          const grupos = Array.from(new Set(linhas.map((l) => l.grupo)));
          
          // Se "total" estiver selecionado, ordenar pela classificação (padrão da fequajuce)
          const gruposOrdenados = quadrilhaSelecionada === "total" && rankings[c]
            ? rankings[c]
                .filter(r => grupos.includes(r.quadrilha))
                .map(r => r.quadrilha)
            : quadrilhaSelecionada === "total"
            ? grupos
            : [quadrilhaSelecionada].filter(g => grupos.includes(g));

          return (
            <TabsContent key={c} value={c} className="space-y-4">
              <Card className="border-primary/20 bg-card p-4">
                <Label className="text-xs">Visualizar</Label>
                <Select value={quadrilhaSelecionada} onValueChange={setQuadrilhaSelecionada}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="total">Total (Todas as Quadrilhas)</SelectItem>
                    {grupos.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Card>

              {gruposOrdenados.length === 0 ? (
                <Card className="border-primary/20 bg-card p-6 text-center text-muted-foreground">
                  Sem notas em {c}.
                </Card>
              ) : (
                gruposOrdenados.map((g) => {
                  const linhasGRaw = linhas.filter((l) => l.grupo === g);
                  const ordem = ORDEM_SUBQUESITOS[c] || [];
                  const linhasG = [...linhasGRaw].sort((a, b) => {
                    const ia = ordem.indexOf(a.subcategoria);
                    const ib = ordem.indexOf(b.subcategoria);
                    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
                  });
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
                              <TableHead className="text-center">Descarte(s)</TableHead>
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
                                  // Marca as notas descartadas (menor e maior)
                                  const isDescarteMenor =
                                    l.descarte !== null &&
                                    j === l.descarteJurado &&
                                    n !== undefined;
                                  const isDescarteMaior =
                                    l.descarteMaior !== null &&
                                    j === l.descarteMaiorJurado &&
                                    n !== undefined;
                                  const isDescarte = isDescarteMenor || isDescarteMaior;
                                  return (
                                    <TableCell
                                      key={j}
                                      className={`text-center font-mono ${
                                        isDescarteMenor ? "text-destructive line-through" :
                                        isDescarteMaior ? "text-blue-600 dark:text-blue-400 line-through" : ""
                                      }`}
                                    >
                                      {n !== undefined ? n.toFixed(1) : "—"}
                                    </TableCell>
                                  );
                                })}
                                <TableCell className="text-center font-mono font-semibold">
                                  {l.descarte !== null ? (
                                    <div className="flex flex-col text-xs leading-tight">
                                      <span className="text-destructive">{l.descarte.toFixed(1)}</span>
                                      {l.descarteMaior !== null && l.descarteMaior !== undefined && (
                                        <span className="text-blue-600 dark:text-blue-400">{l.descarteMaior.toFixed(1)}</span>
                                      )}
                                    </div>
                                  ) : (
                                    "—"
                                  )}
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
