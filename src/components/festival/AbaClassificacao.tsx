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
  ORDEM_SUBQUESITOS,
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
import type { NotaRpf } from "@/components/festival/AbaRPF";

export function AbaClassificacao({
  festival,
  notas,
  penalidades,
  jurados,
  notasRpf,
}: {
  festival: Festival;
  notas: Nota[];
  penalidades: Penalidade[];
  jurados: string[];
  notasRpf: NotaRpf[];
}) {
  const espelho = useMemo(() => construirEspelho(notas, jurados), [notas, jurados]);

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

  const info = {
    nome: festival.nome,
    cidade: festival.cidade,
    categoria: festival.categoria,
    data_inicio: formatDateBR(festival.data_inicio),
    data_fim: formatDateBR(festival.data_fim),
    presidente: festival.presidente ?? "",
  };

  const observacoes = festival.observacoes ?? "";

  function baixarOficial() {
    const blob = exportarResultadosOficiais(info, rankings);
    downloadBlob(blob, `${festival.nome}_resultados_oficiais.xlsx`);
  }
  function baixarAuditoria() {
    const blob = exportarAuditoria(info, rankings, espelho, notas, penalidades, jurados, notasRpf, observacoes);
    downloadBlob(blob, `${festival.nome}_auditoria.xlsx`);
  }

  return (
    <div className="space-y-4">
      <Card className="border-primary/20 bg-card p-6">
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold flex items-center gap-2">
              <Trophy className="h-6 w-6 text-gold" /> Classificação
            </h2>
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

      <Tabs defaultValue="QUADRILHA">
        <TabsList className="flex w-full flex-wrap gap-1 bg-secondary/50 p-1">
          {CATEGORIAS.map((c) => (
            <TabsTrigger key={c} value={c} className="flex-1 text-xs sm:text-sm">
              {c === "QUADRILHA"
                ? "Quadrilha"
                : c === "CASAL DE NOIVOS"
                ? "Noivos"
                : c === "MARCADOR"
                ? "Marcador"
                : "Rainha/Princesa"}
            </TabsTrigger>
          ))}
        </TabsList>
        {CATEGORIAS.map((c) => (
          <TabsContent key={c} value={c} className="mt-4">
            <RankingDetalhado categoria={c} ranking={rankings[c] ?? []} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function RankingDetalhado({
  categoria,
  ranking,
}: {
  categoria: string;
  ranking: ReturnType<typeof processarRanking>;
}) {
  const isQuadrilha = categoria === "QUADRILHA";
  const subOrdem = ORDEM_SUBQUESITOS[categoria];

  if (ranking.length === 0) {
    return (
      <Card className="border-primary/20 bg-card p-8 text-center">
        <p className="text-muted-foreground">
          Sem notas lançadas para <strong>{categoria}</strong> ainda.
        </p>
      </Card>
    );
  }

  const podio = isQuadrilha ? 3 : 1;

  return (
    <Card className="border-primary/20 bg-card p-3 sm:p-4">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14 text-center">Pos.</TableHead>
              <TableHead className="min-w-[180px]">Quadrilha</TableHead>
              <TableHead className="bg-gold/30 text-right font-bold text-foreground">
                Total
              </TableHead>
              {/* Subquesitos da categoria — ordem de desempate Art. 36 */}
              {subOrdem.map((s) => (
                <TableHead key={s} className="text-right text-[11px]">
                  {s}
                </TableHead>
              ))}
              {/* Para QUADRILHA: critérios extras Art. 36 P.Ú. e Art. 37 */}
              {isQuadrilha && (
                <>
                  <TableHead className="text-right text-[11px]">Noivos</TableHead>
                  <TableHead className="text-right text-[11px]">Noivos Bruto</TableHead>
                  <TableHead className="text-right text-[11px]">Marcador</TableHead>
                  <TableHead className="text-right text-[11px]">Marc. Bruto</TableHead>
                  <TableHead className="text-right text-[11px]">Rainha</TableHead>
                  <TableHead className="text-right text-[11px]">Rainha Bruto</TableHead>
                  <TableHead className="text-right text-[11px]">Total Bruto Geral</TableHead>
                </>
              )}
              {!isQuadrilha && (
                <TableHead className="text-right text-[11px]">Total Bruto</TableHead>
              )}
              {isQuadrilha && (
                <TableHead className="text-right">Penal.</TableHead>
              )}
              <TableHead className="text-[11px]">Desempate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ranking.map((r) => {
              const cor =
                r.posicao === 1
                  ? "bg-gold/20 font-bold"
                  : r.posicao === 2 && isQuadrilha
                  ? "bg-zinc-200/40 font-semibold dark:bg-zinc-700/40"
                  : r.posicao === 3 && isQuadrilha
                  ? "bg-bronze/20 font-semibold"
                  : "";
              return (
                <TableRow key={r.quadrilha} className={cor}>
                  <TableCell className="text-center">
                    {r.posicao}
                  </TableCell>
                  <TableCell className="font-medium">{r.quadrilha}</TableCell>
                  <TableCell className="bg-gold/20 text-right font-mono font-bold">
                    {r.totalValido.toFixed(1)}
                  </TableCell>
                  {subOrdem.map((s) => (
                    <TableCell key={s} className="text-right font-mono text-xs">
                      {(r.subnotas[s] ?? 0).toFixed(1)}
                    </TableCell>
                  ))}
                  {isQuadrilha && (
                    <>
                      <TableCell className="text-right font-mono text-xs">
                        {(r.desempateNoivos ?? 0).toFixed(1)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {(r.brutoNoivos ?? 0).toFixed(1)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {(r.desempateMarcador ?? 0).toFixed(1)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {(r.brutoMarcador ?? 0).toFixed(1)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {(r.desempateRainha ?? 0).toFixed(1)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {(r.brutoRainha ?? 0).toFixed(1)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold">
                        {(r.totalBrutoGeral ?? 0).toFixed(1)}
                      </TableCell>
                    </>
                  )}
                  {!isQuadrilha && (
                    <TableCell className="text-right font-mono text-xs">
                      {(r.totalBruto ?? 0).toFixed(1)}
                    </TableCell>
                  )}
                  {isQuadrilha && (
                    <TableCell className="text-right font-mono text-destructive">
                      {(r.penalidade ?? 0) > 0 ? `-${r.penalidade!.toFixed(1)}` : "—"}
                    </TableCell>
                  )}
                  <TableCell className="text-[10px] text-muted-foreground">
                    {r.desempate || "—"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
