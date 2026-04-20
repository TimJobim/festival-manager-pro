import { useMemo } from "react";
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
import { CATEGORIAS, construirEspelho, type Nota } from "@/lib/fequajuce";

export function AbaConferencia({
  notas,
  jurados,
}: {
  notas: Nota[];
  jurados: string[];
}) {
  const espelho = useMemo(() => construirEspelho(notas, jurados), [notas, jurados]);

  if (notas.length === 0) {
    return (
      <Card className="border-gold/20 bg-gradient-card p-8 text-center">
        <p className="text-muted-foreground">
          Nenhuma nota lançada ainda para conferir.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="border-gold/20 bg-gradient-card p-6">
        <h2 className="font-display text-2xl font-bold">Conferência (Espelho)</h2>
        <p className="text-sm text-muted-foreground">
          Notas individuais por avaliador, com identificação do <em>descarte</em> (menor
          nota) e somas válidas.
        </p>
      </Card>

      <Tabs defaultValue={CATEGORIAS[0]}>
        <TabsList className="flex w-full flex-wrap gap-1 bg-secondary/50 p-1">
          {CATEGORIAS.map((c) => (
            <TabsTrigger key={c} value={c} className="flex-1">
              {c}
            </TabsTrigger>
          ))}
        </TabsList>
        {CATEGORIAS.map((c) => {
          const linhas = espelho.filter((l) => l.categoria === c);
          const grupos = Array.from(new Set(linhas.map((l) => l.grupo))).sort();
          return (
            <TabsContent key={c} value={c} className="space-y-4">
              {grupos.length === 0 ? (
                <Card className="border-gold/20 bg-gradient-card p-6 text-center text-muted-foreground">
                  Sem notas em {c}.
                </Card>
              ) : (
                grupos.map((g) => {
                  const linhasG = linhas.filter((l) => l.grupo === g);
                  const totalV = linhasG.reduce((a, b) => a + b.somaValida, 0);
                  return (
                    <Card key={g} className="border-gold/20 bg-gradient-card p-4">
                      <h3 className="mb-2 font-display text-lg font-semibold">
                        {g} <span className="ml-2 text-sm font-normal text-muted-foreground">— Total válido: <strong>{totalV.toFixed(1)}</strong></span>
                      </h3>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Subquesito</TableHead>
                              {jurados.map((j) => (
                                <TableHead key={j} className="text-center">{j}</TableHead>
                              ))}
                              <TableHead className="text-center">Descarte</TableHead>
                              <TableHead className="text-right">Bruta</TableHead>
                              <TableHead className="text-right">Válida</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {linhasG.map((l) => (
                              <TableRow key={l.subcategoria}>
                                <TableCell className="font-medium">{l.subcategoria}</TableCell>
                                {jurados.map((j) => {
                                  const n = l.notas[j];
                                  const isDescarte = n !== undefined && n === l.descarte;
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
                                <TableCell className="text-center font-mono text-destructive">
                                  {l.descarte !== null ? l.descarte.toFixed(1) : "—"}
                                </TableCell>
                                <TableCell className="text-right font-mono">{l.somaBruta.toFixed(1)}</TableCell>
                                <TableCell className="text-right font-mono font-bold">{l.somaValida.toFixed(1)}</TableCell>
                              </TableRow>
                            ))}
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
