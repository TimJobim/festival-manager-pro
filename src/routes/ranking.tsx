import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import React, { useEffect, useState, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  ArrowLeft,
  Trophy,
  Medal,
  Crown,
  Users,
  Info,
  Loader2,
  RefreshCw,
  Star,
  ChevronDown,
  ChevronUp,
  MapPin,
  Hash,
  BarChart3,
  CheckCircle2,
  XCircle,
  Sparkles,
  CalendarDays,
} from "lucide-react";
import { fetchAllRows } from "@/hooks/useFestivalData";
import {
  calcularRankingGeral,
  type FestivalComDados,
  type RankingGeralEntry,
} from "@/lib/ranking-geral";
import type { Nota, Penalidade } from "@/lib/fequajuce";
import { MACRO_REGIOES, VAGAS_INFANTIL } from "@/lib/regioes-ceara";
import sareLogo from "@/brand/sare-logo.png";

export const Route = createFileRoute("/ranking")({
  head: () => ({
    meta: [{ title: "Ranking Geral — WebSARE | FEQUAJUCE" }],
  }),
  component: RankingPage,
});

function RankingPage() {
  const { user, profile, isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const anoAtual = new Date().getFullYear();
  const [anoSelecionado, setAnoSelecionado] = useState<number>(anoAtual);
  const [anosDisponiveis, setAnosDisponiveis] = useState<number[]>([anoAtual]);
  const [categoria, setCategoria] = useState<"Adulta" | "Infantil">("Adulta");
  const [tipoRanking, setTipoRanking] = useState<"Classificadas" | "Suplentes">("Classificadas");
  const [carregando, setCarregando] = useState(true);
  const [ranking, setRanking] = useState<RankingGeralEntry[]>([]);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState<Date | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate({ to: "/auth" });
      } else if (!isAdmin) {
        navigate({ to: "/" });
      }
    }
  }, [authLoading, user, isAdmin, navigate]);

  useEffect(() => {
    if (user?.id) {
      // Clear stale ranking data immediately on category/year switch
      setRanking([]);
      setExpandedRow(null);
      carregarRanking();
    }
  }, [user?.id, categoria, anoSelecionado]);

  // Load available years on mount
  useEffect(() => {
    if (user?.id) {
      carregarAnosDisponiveis();
    }
  }, [user?.id]);

  async function carregarAnosDisponiveis() {
    const { data, error } = await supabase
      .from("festivais")
      .select("data_inicio");
    if (!error && data) {
      const anos = Array.from(
        new Set(data.map((f: any) => new Date(f.data_inicio).getFullYear()))
      ).sort((a, b) => b - a);
      if (!anos.includes(anoAtual)) anos.unshift(anoAtual);
      setAnosDisponiveis(anos);
    }
  }

  async function carregarRanking() {
    // Increment request ID to track the latest request and ignore stale ones
    const thisRequestId = ++requestIdRef.current;
    setCarregando(true);
    try {
      // 1. Buscar todos os festivais da categoria filtrados pelo ano
      const anoInicio = `${anoSelecionado}-01-01`;
      const anoFim = `${anoSelecionado}-12-31`;
      const { data: festivaisRaw, error: festErr } = await supabase
        .from("festivais")
        .select("id, nome, cidade, categoria, j1, j2, j3, j4, j5")
        .eq("categoria", categoria)
        .gte("data_inicio", anoInicio)
        .lte("data_inicio", anoFim);

      // If a newer request was started, discard this result
      if (thisRequestId !== requestIdRef.current) return;

      if (festErr) {
        toast.error("Erro ao carregar festivais: " + festErr.message);
        setCarregando(false);
        return;
      }

      const festivais = (festivaisRaw ?? []) as FestivalComDados[];

      if (festivais.length === 0) {
        setRanking([]);
        setCarregando(false);
        setUltimaAtualizacao(new Date());
        return;
      }

      // 2. Para cada festival, buscar notas e penalidades
      const notasPorFestival = new Map<string, Nota[]>();
      const penalidadesPorFestival = new Map<string, Penalidade[]>();

      // Buscar todos em paralelo (agrupando em batches para não sobrecarregar)
      const BATCH_SIZE = 10;
      for (let i = 0; i < festivais.length; i += BATCH_SIZE) {
        const batch = festivais.slice(i, i + BATCH_SIZE);
        const promises = batch.map(async (f) => {
          const filter = [{ column: "festival_id", value: f.id }];
          const [notas, penalidades] = await Promise.all([
            fetchAllRows<Nota>("notas", filter),
            fetchAllRows<Penalidade>("penalidades", filter),
          ]);
          return { id: f.id, notas, penalidades };
        });

        const results = await Promise.all(promises);
        // Check again after each batch in case the user switched categories
        if (thisRequestId !== requestIdRef.current) return;
        for (const r of results) {
          notasPorFestival.set(r.id, r.notas);
          penalidadesPorFestival.set(r.id, r.penalidades);
        }
      }

      // Final staleness check before updating state
      if (thisRequestId !== requestIdRef.current) return;

      // 3. Calcular ranking
      const result = calcularRankingGeral(
        festivais,
        notasPorFestival,
        penalidadesPorFestival,
        categoria,
      );

      setRanking(result);
      setUltimaAtualizacao(new Date());
    } catch (err: any) {
      // Only show error if this is still the latest request
      if (thisRequestId === requestIdRef.current) {
        toast.error("Erro ao calcular ranking: " + err.message);
      }
    } finally {
      // Only clear loading if this is still the latest request
      if (thisRequestId === requestIdRef.current) {
        setCarregando(false);
      }
    }
  }

  const stats = useMemo(() => {
    const qualificadas = ranking.filter((e) => e.qualificada);
    const classificadas = ranking.filter(
      (e) => e.tipoVaga === "regional" || e.tipoVaga === "tecnica",
    );
    const regionais = ranking.filter((e) => e.tipoVaga === "regional");
    const tecnicas = ranking.filter((e) => e.tipoVaga === "tecnica");
    return {
      total: ranking.length,
      qualificadas: qualificadas.length,
      classificadas: classificadas.length,
      regionais: regionais.length,
      tecnicas: tecnicas.length,
      naoQualificadas: ranking.length - qualificadas.length,
    };
  }, [ranking]);

  const rankingExibido = useMemo(() => {
    const getPriority = (entry: RankingGeralEntry) => {
      if (!entry.qualificada) return 4;
      if (entry.tipoVaga === "regional") return 1;
      if (entry.tipoVaga === "tecnica") return 2;
      return 3;
    };

    const fullSorted = [...ranking].sort((a, b) => {
      if (b.media !== a.media) return b.media - a.media;
      return b.festivaisParticipados - a.festivaisParticipados;
    });

    let pos = 0;
    let lastMedia = -1;
    let lastPriority = -1;
    let lastFestivais = -1;
    
    const rankingComPosicao = fullSorted.map((entry) => {
      if (!entry.qualificada) return { ...entry, displayPos: 0 };
      const priority = getPriority(entry);
      if (priority !== lastPriority || entry.media !== lastMedia || entry.festivaisParticipados !== lastFestivais) {
         pos++;
         lastMedia = entry.media;
         lastPriority = priority;
         lastFestivais = entry.festivaisParticipados;
      }
      return { ...entry, displayPos: pos };
    });

    return rankingComPosicao.filter(entry => {
      if (tipoRanking === "Classificadas") {
        return entry.qualificada && (entry.tipoVaga === "regional" || entry.tipoVaga === "tecnica");
      } else {
        return !entry.qualificada || entry.tipoVaga === "suplente";
      }
    });
  }, [ranking, tipoRanking]);

  function exportarExcel() {
    const csvContent = [
      ["Posicao", "Quadrilha", "Cidade", "Regiao", "Apresentacoes", "Media", "Vaga"].join(";"),
      ...rankingExibido.map(entry => {
        let vaga = "Não Qualificada";
        if (entry.qualificada) {
           if (entry.tipoVaga === "regional") vaga = categoria === "Adulta" ? "Maior Média Regional" : "Classificada";
           else if (entry.tipoVaga === "tecnica") vaga = categoria === "Adulta" ? "Média Geral" : "Redistribuída";
           else if (entry.tipoVaga === "suplente") vaga = "Suplente";
        }
        return [
          entry.qualificada ? entry.displayPos : "-",
          entry.quadrilha,
          entry.cidade,
          entry.regiao ?? "N/D",
          `${entry.festivaisParticipados}/${entry.minimoExigido}`,
          entry.qualificada ? entry.media.toFixed(3).replace(".", ",") : "-",
          vaga
        ].join(";");
      })
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ranking_${categoria.toLowerCase()}_${tipoRanking.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-gradient-hero shadow-elegant">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <Link to="/">
            <Button
              variant="ghost"
              size="sm"
              className="mb-2 text-white hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Meus festivais
            </Button>
          </Link>
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-3">
              <img
                src={sareLogo}
                alt="WebSARE"
                className="h-14 w-14 object-contain logo-shadow"
              />
              <div>
                <h1 className="font-arial text-2xl text-white sm:text-3xl flex items-center gap-2">
                  Ranking Geral
                </h1>
                <p className="text-xs font-semibold text-white/80">
                  Classificação para o Festival Cearense — Art. 47/48
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {ultimaAtualizacao && (
                <span className="text-[10px] text-white/60">
                  Atualizado: {ultimaAtualizacao.toLocaleTimeString("pt-BR")}
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={carregarRanking}
                disabled={carregando}
                className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${carregando ? "animate-spin" : ""}`} />
                Atualizar
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        {/* Abas por Ano */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Temporada</span>
          </div>
          <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-secondary/50 p-1">
            {anosDisponiveis.map((ano) => (
              <button
                key={ano}
                onClick={() => setAnoSelecionado(ano)}
                className={`rounded-md px-4 py-2 text-sm font-semibold transition-all ${
                  anoSelecionado === ano
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                }`}
              >
                {ano}
              </button>
            ))}
          </div>
        </div>

        {/* Toggle Adulta/Infantil e Tipo Ranking */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex rounded-lg border border-border bg-secondary/50 p-1">
              <button
                onClick={() => setCategoria("Adulta")}
                className={`flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold transition-all ${
                  categoria === "Adulta"
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Users className="h-4 w-4" />
                Adulta
              </button>
              <button
                onClick={() => setCategoria("Infantil")}
                className={`flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold transition-all ${
                  categoria === "Infantil"
                    ? "bg-pink-600 text-white shadow-md"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Star className="h-4 w-4" />
                Infantil
              </button>
            </div>

            <div className="flex rounded-lg border border-border bg-secondary/50 p-1">
              <button
                onClick={() => setTipoRanking("Classificadas")}
                className={`flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-all ${
                  tipoRanking === "Classificadas"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Classificadas
              </button>
              <button
                onClick={() => setTipoRanking("Suplentes")}
                className={`flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-all ${
                  tipoRanking === "Suplentes"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Suplentes
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          {!carregando && rankingExibido.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                {stats.classificadas} classificadas
              </span>
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                {stats.total} inscritas
              </span>
              {stats.naoQualificadas > 0 && (
                <span className="rounded-full bg-destructive/15 px-3 py-1 text-xs font-bold text-destructive">
                  <XCircle className="mr-1 inline h-3.5 w-3.5" />
                  {stats.naoQualificadas} não qualificadas
                </span>
              )}
            </div>
          )}
        </div>

        {/* Info Card - Critérios */}
        <Card className="mb-6 border-primary/20 bg-card p-4">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="text-sm text-muted-foreground">
              {categoria === "Adulta" ? (
                <>
                  <p className="font-semibold text-foreground mb-1">
                    Categoria Adulta — 30 vagas (Art. 48 I)
                  </p>
                  <p>
                    <strong>15 vagas regionais</strong> — 1ª colocada de cada macrorregião
                    (Capital, RM, Cariri, Centro Sul, Litoral Leste, Litoral Norte, Litoral
                    Oeste/Vale do Curu, Maciço de Baturité, Serra da Ibiapaba, Sertão Central,
                    Sertão de Canindé, Sertão de Crateús, Sertão de Sobral, Sertão dos
                    Inhamuns, Vale do Jaguaribe).
                  </p>
                  <p className="mt-1">
                    <strong>15 vagas técnicas</strong> — maiores médias das não selecionadas
                    por região.
                  </p>
                  <p className="mt-1 text-xs">
                    Mínimo: Capital 8 festivais · RM 6 festivais · Interior 4 festivais.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-foreground mb-1">
                    Categoria Infantil — 10 vagas (Art. 48 II)
                  </p>
                  <p>
                    Capital: 5 vagas · Região Metropolitana: 3 vagas · Interior: 2 vagas.
                  </p>
                  <p className="mt-1 text-xs">
                    Mínimo: Capital/RM 3 festivais · Interior 2 festivais.
                  </p>
                </>
              )}
            </div>
          </div>
        </Card>

        {/* Ranking Table */}
        {carregando ? (
          <Card className="border-primary/20 bg-card p-12 text-center">
            <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground">
              Calculando ranking de todas as quadrilhas...
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Buscando notas de todos os festivais da categoria {categoria}
            </p>
          </Card>
        ) : ranking.length === 0 ? (
          <Card className="border-dashed border-gold/30 bg-gradient-card p-12 text-center">
            <img
              src={sareLogo}
              alt="SARE"
              className="mx-auto mb-4 h-20 w-20 object-contain opacity-50"
            />
            <h3 className="font-display text-xl font-semibold">
              Nenhuma quadrilha encontrada
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Não há festivais da categoria {categoria} com notas lançadas.
            </p>
          </Card>
        ) : (
          <Card className="border-primary/20 bg-card overflow-hidden">
            {/* Legenda */}
            <div className="border-b border-border bg-muted/30 px-4 py-3 flex flex-wrap items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full bg-emerald-500" />
                <span className="font-semibold">
                  {categoria === "Adulta" ? "Maior Média Regional" : "Classificada"}
                </span>
              </span>
              {categoria === "Adulta" && (
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-full bg-blue-500" />
                  <span className="font-semibold">Média Geral</span>
                </span>
              )}
              {categoria === "Infantil" && (
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded-full bg-blue-500" />
                  <span className="font-semibold">Vaga Redistribuída</span>
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full bg-muted-foreground/30" />
                <span>Suplente</span>
              </span>
              <span className="flex items-center gap-1.5">
                <XCircle className="h-3 w-3 text-destructive" />
                <span className="text-destructive">Não qualificada (mínimo não atingido)</span>
              </span>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14 text-center">Pos.</TableHead>
                    <TableHead className="min-w-[200px]">Quadrilha</TableHead>
                    <TableHead className="text-center">
                      <MapPin className="mx-auto h-4 w-4" />
                    </TableHead>
                    <TableHead>Região</TableHead>
                    <TableHead className="text-center">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <Hash className="mx-auto h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent>Festivais participados / Mínimo exigido</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableHead>
                    <TableHead className="bg-gold/20 text-right font-bold text-foreground">
                      Média
                    </TableHead>
                    <TableHead className="text-center">Vaga</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rankingExibido.map((entry, idx) => {
                    const isClassificada =
                      entry.tipoVaga === "regional" || entry.tipoVaga === "tecnica";
                    const isExpanded = expandedRow === entry.quadrilha;

                    // Cores por tipo de vaga
                    let rowBg = "";
                    if (!entry.qualificada) {
                      rowBg = "bg-destructive/5 opacity-60";
                    } else if (entry.tipoVaga === "regional") {
                      rowBg = "bg-emerald-500/10 font-semibold";
                    } else if (entry.tipoVaga === "tecnica") {
                      rowBg = "bg-blue-500/8 font-semibold";
                    }

                    return (
                      <React.Fragment key={`${entry.quadrilha}-${idx}`}>
                        <motion.tr
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: Math.min(idx * 0.02, 0.5) }}
                          className={`border-b border-border/50 ${rowBg}`}
                        >
                          <TableCell className="text-center font-bold">
                            {entry.qualificada ? (
                              <span className="text-muted-foreground">
                                {entry.displayPos}º
                              </span>
                            ) : (
                              <span className="text-muted-foreground/50">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span
                              className={
                                isClassificada
                                  ? "font-semibold text-foreground"
                                  : entry.qualificada
                                    ? "text-foreground"
                                    : "text-muted-foreground"
                              }
                            >
                              {entry.quadrilha}
                            </span>
                          </TableCell>
                          <TableCell className="text-center text-xs text-muted-foreground">
                            {entry.cidade}
                          </TableCell>
                          <TableCell className="text-xs">
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
                              {entry.regiao ?? "N/D"}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`font-mono text-xs ${
                                entry.qualificada
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-destructive"
                              }`}
                            >
                              {entry.festivaisParticipados}/{entry.minimoExigido}
                            </span>
                          </TableCell>
                          <TableCell className="bg-gold/10 text-right font-mono font-bold">
                            {entry.qualificada ? (
                              entry.media.toFixed(3).replace(".", ",")
                            ) : (
                              <span className="text-muted-foreground/50">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {!entry.qualificada ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-1 text-[10px] font-bold text-destructive uppercase">
                                <XCircle className="h-3 w-3" />
                                N/Q
                              </span>
                            ) : entry.tipoVaga === "regional" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase">
                                <Sparkles className="h-3 w-3" />
                                {categoria === "Adulta" ? "Maior Média Regional" : "Classificada"}
                              </span>
                            ) : entry.tipoVaga === "tecnica" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/20 px-2.5 py-1 text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase">
                                <BarChart3 className="h-3 w-3" />
                                {categoria === "Adulta" ? "Média Geral" : "Redistribuída"}
                              </span>
                            ) : (
                              <span className="rounded-full bg-muted/60 px-2.5 py-1 text-[10px] font-medium text-muted-foreground uppercase">
                                Suplente
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {entry.notasPorFestival.length > 0 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0"
                                onClick={() =>
                                  setExpandedRow(
                                    isExpanded ? null : entry.quadrilha,
                                  )
                                }
                              >
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </Button>
                            )}
                          </TableCell>
                        </motion.tr>
                        {/* Expanded detail row */}
                        {isExpanded && entry.notasPorFestival.length > 0 && (
                          <tr>
                            <td
                              colSpan={8}
                              className="bg-muted/20 px-6 py-3 border-b border-border"
                            >
                              <DetailPanel entry={entry} />
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}
        
        {/* Botão de Exportar */}
        {!carregando && rankingExibido.length > 0 && (
          <div className="mt-6 flex justify-end">
            <Button onClick={exportarExcel} variant="outline" className="border-primary/20 bg-card text-foreground">
              <BarChart3 className="mr-2 h-4 w-4" />
              Exportar para Excel (CSV)
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}

/**
 * Panel showing the details of a quadrilha's notes across festivals.
 */
function DetailPanel({ entry }: { entry: RankingGeralEntry }) {
  const notasOrdenadas = [...entry.notasPorFestival].sort(
    (a, b) => b.totalValido - a.totalValido,
  );

  const hasUsedNotes = entry.notasUsadas.length > 0;

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-foreground mb-2">
        Notas por festival ({entry.festivaisParticipados} participações · mínimo{" "}
        {entry.minimoExigido}{hasUsedNotes ? ` · ${entry.notasUsadas.length} notas usadas` : " · não qualificada"})
      </p>
      <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {notasOrdenadas.map((nf, i) => {
          const usada = hasUsedNotes && entry.notasUsadas.includes(nf.totalValido);
          return (
            <div
              key={nf.festivalId + "-" + i}
              className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs ${
                usada
                  ? "border-emerald-500/30 bg-emerald-500/5"
                  : "border-border/40 bg-background/50 opacity-60"
              }`}
            >
              <span className="truncate mr-2 flex-1">{nf.festivalNome}</span>
              <span
                className={`font-mono font-bold ${usada ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}`}
              >
                {nf.totalValido.toFixed(1)}
              </span>
              {usada && <CheckCircle2 className="ml-1.5 h-3.5 w-3.5 text-emerald-500" />}
            </div>
          );
        })}
      </div>
      {hasUsedNotes && (
        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <span>
            Soma usada:{" "}
            <strong className="text-foreground">
              {entry.notasUsadas.reduce((a, b) => a + b, 0).toFixed(1)}
            </strong>
          </span>
          <span>÷</span>
          <span>
            <strong className="text-foreground">{entry.notasUsadas.length}</strong>{" "}
            apresentações
          </span>
          <span>=</span>
          <span className="font-bold text-primary">
            {entry.media.toFixed(3)}
          </span>
        </div>
      )}
      {!hasUsedNotes && (
        <div className="mt-2 text-xs text-muted-foreground italic">
          Faltam {entry.minimoExigido - entry.festivaisParticipados} festival(is) para atingir o mínimo exigido.
        </div>
      )}
    </div>
  );
}
