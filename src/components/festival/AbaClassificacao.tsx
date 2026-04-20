import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, FileSpreadsheet, Trophy } from "lucide-react";
import {
  CATEGORIAS,
  construirEspelho,
  processarRanking,
  type Nota,
  type Penalidade,
} from "@/lib/fequajuce";
import {
  exportarResultadosOficiais,
  exportarAuditoria,
  downloadBlob,
} from "@/lib/excel-export";
import type { Festival } from "@/hooks/useFestivalData";
import { formatDateBR } from "@/lib/fequajuce";

export function AbaClassificacao({
  festival,
  notas,
  penalidades,
  jurados,
  categoriaFiltro,
}: {
  festival: Festival;
  notas: Nota[];
  penalidades: Penalidade[];
  jurados: string[];
  categoriaFiltro?: string; // se passado, mostra só essa
}) {
  const espelho = useMemo(() => construirEspelho(notas, jurados), [notas, jurados]);

  const rankings = useMemo(() => {
    const r: Record<string, ReturnType<typeof processarRanking>> = {};
    for (const c of CATEGORIAS) {
      r[c] = processarRanking(espelho, c, penalidades);
    }
    return r;
  }, [espelho, penalidades]);

  const info = {
    nome: festival.nome,
    cidade: festival.cidade,
    categoria: festival.categoria,
    data_inicio: formatDateBR(festival.data_inicio),
    data_fim: formatDateBR(festival.data_fim),
    presidente: festival.presidente ?? "",
  };

  function baixarOficial() {
    const blob = exportarResultadosOficiais(info, rankings);
    downloadBlob(blob, `${festival.nome}_resultados_oficiais.xlsx`);
  }
  function baixarAuditoria() {
    const blob = exportarAuditoria(info, rankings, espelho, notas, penalidades, jurados);
    downloadBlob(blob, `${festival.nome}_auditoria.xlsx`);
  }

  const cats = categoriaFiltro ? [categoriaFiltro] : CATEGORIAS;

  return (
    <div className="space-y-6">
      {!categoriaFiltro && (
        <Card className="border-gold/30 bg-gradient-card p-6">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                <Trophy className="h-6 w-6 text-gold" /> Classificação Geral
              </h2>
              <p className="text-sm text-muted-foreground">
                Apuração com regras Art. 36 / 36 P.Ú. / 37 / 38.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={baixarAuditoria}>
                <FileSpreadsheet className="mr-2 h-4 w-4" /> Auditoria
              </Button>
              <Button onClick={baixarOficial} className="bg-gradient-primary">
                <Download className="mr-2 h-4 w-4" /> Resultado Oficial
              </Button>
            </div>
          </div>
        </Card>
      )}

      {categoriaFiltro ? (
        <RankingTable categoria={categoriaFiltro} ranking={rankings[categoriaFiltro] ?? []} />
      ) : (
        <Tabs defaultValue={CATEGORIAS[0]}>
          <TabsList className="flex w-full flex-wrap gap-1 bg-secondary/50 p-1">
            {cats.map((c) => (
              <TabsTrigger key={c} value={c} className="flex-1">
                {c}
              </TabsTrigger>
            ))}
          </TabsList>
          {cats.map((c) => (
            <TabsContent key={c} value={c}>
              <RankingTable categoria={c} ranking={rankings[c] ?? []} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}

function RankingTable({
  categoria,
  ranking,
}: {
  categoria: string;
  ranking: ReturnType<typeof processarRanking>;
}) {
  if (ranking.length === 0) {
    return (
      <Card className="border-gold/20 bg-gradient-card p-8 text-center">
        <p className="text-muted-foreground">
          Sem notas lançadas para <strong>{categoria}</strong> ainda.
        </p>
      </Card>
    );
  }
  return (
    <Card className="border-gold/20 bg-gradient-card p-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16 text-center">Pos.</TableHead>
            <TableHead>Quadrilha</TableHead>
            <TableHead className="text-right">Total Válido</TableHead>
            {categoria === "QUADRILHA" && (
              <TableHead className="text-right">Penalidade</TableHead>
            )}
            <TableHead>Critério de Desempate</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ranking.map((r) => {
            const isPodio = r.posicao <= (categoria === "QUADRILHA" ? 3 : 1);
            const cor =
              r.posicao === 1
                ? "bg-gold/20 font-bold"
                : r.posicao === 2 && categoria === "QUADRILHA"
                ? "bg-zinc-200/40 font-semibold dark:bg-zinc-700/40"
                : r.posicao === 3 && categoria === "QUADRILHA"
                ? "bg-bronze/20 font-semibold"
                : "";
            return (
              <TableRow key={r.quadrilha} className={cor}>
                <TableCell className="text-center text-lg">
                  {r.posicao}
                  {isPodio && r.posicao === 1 && " 🥇"}
                  {isPodio && r.posicao === 2 && categoria === "QUADRILHA" && " 🥈"}
                  {isPodio && r.posicao === 3 && categoria === "QUADRILHA" && " 🥉"}
                </TableCell>
                <TableCell className="font-medium">{r.quadrilha}</TableCell>
                <TableCell className="text-right font-mono">
                  {r.totalValido.toFixed(1)}
                </TableCell>
                {categoria === "QUADRILHA" && (
                  <TableCell className="text-right font-mono text-destructive">
                    {(r.penalidade ?? 0) > 0 ? `-${r.penalidade!.toFixed(1)}` : "—"}
                  </TableCell>
                )}
                <TableCell className="text-xs text-muted-foreground">
                  {r.desempate || "—"}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
