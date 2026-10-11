import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, LogOut, Calendar, MapPin, Shield, User, Lock, Unlock, MoreVertical, Trash2, Download, Loader2, CheckSquare, X, FileSpreadsheet, Trophy, CalendarDays } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  formatDateBR,
  getJuradosAtivos,
  construirEspelho,
  processarRanking,
  CATEGORIAS,
  type Nota,
  type Penalidade,
} from "@/lib/fequajuce";
import { exportarResultadosOficiais, exportarAuditoria, downloadBlob } from "@/lib/excel-export";
import { logAdminAction } from "@/lib/audit";
import { fetchAllRows } from "@/hooks/useFestivalData";
import type { NotaRpf } from "@/components/festival/AbaRPF";
import sareLogo from "@/brand/sare-logo.png";
import { generateSlug } from "@/lib/utils";
import { CIDADES_CEARA } from "@/lib/cidades-ceara";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — WebSARE | FEQUAJUCE" },
    ],
  }),
  component: Dashboard,
});

type Festival = {
  id: string;
  nome: string;
  slug: string;
  cidade: string;
  categoria: string;
  data_inicio: string;
  data_fim: string;
  presidente: string | null;
  locked?: boolean | null;
  j1?: string | null;
  j2?: string | null;
  j3?: string | null;
  j4?: string | null;
  j5?: string | null;
  observacoes?: string | null;
  quadrilhasStr?: string; // Para busca
};

function Dashboard() {
  const { user, profile, isAdmin, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [festivais, setFestivais] = useState<Festival[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [novoOpen, setNovoOpen] = useState(false);
  const [novoNome, setNovoNome] = useState("");
  const [novaCidade, setNovaCidade] = useState("");
  const [novaCat, setNovaCat] = useState<"Adulta" | "Infantil">("Adulta");
  const hoje = new Date().toISOString().split("T")[0];
  const [dataInicio, setDataInicio] = useState(hoje);
  const [dataFim, setDataFim] = useState(hoje);
  const [busy, setBusy] = useState(false);
  const [busca, setBusca] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState<"Geral" | "Adulta" | "Infantil">("Geral");
  const [ordenacao, setOrdenacao] = useState<"alfabetica" | "data_asc" | "data_desc">("data_desc");
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; nome: string } | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [exportingProgress, setExportingProgress] = useState<string | null>(null);
  const anoAtual = new Date().getFullYear();
  const [anoSelecionado, setAnoSelecionado] = useState<number>(anoAtual);

  // Extrair anos disponíveis dos festivais
  const anosDisponiveis = Array.from(
    new Set(festivais.map((f) => new Date(f.data_inicio).getFullYear()))
  ).sort((a, b) => b - a);

  // Garantir que o ano atual sempre aparece na lista
  if (!anosDisponiveis.includes(anoAtual)) {
    anosDisponiveis.unshift(anoAtual);
  }

  useEffect(() => {
    setSelectedIds([]);
  }, [busca, filtroCategoria, isSelectionMode]);

  async function lockSelecionados(lock: boolean) {
    if (!isAdmin || selectedIds.length === 0) return;
    setBusy(true);
    
    try {
      const { error } = await supabase
        .from("festivais")
        .update({ locked: lock })
        .in("id", selectedIds);
        
      if (error) {
        toast.error("Erro ao alterar status dos festivais: " + error.message);
      } else {
        toast.success(lock ? "Festivais travados com sucesso!" : "Festivais destravados com sucesso!");
        
        if (profile && user) {
          const nomesSelecionados = festivais
            .filter((f) => selectedIds.includes(f.id))
            .map((f) => f.nome)
            .join(", ");
            
          logAdminAction(
            { id: user.id, nome: profile.nome, email: profile.email },
            lock ? "Travou festivais em lote" : "Destravou festivais em lote",
            `Festivais: ${nomesSelecionados}`,
          );
        }
        setSelectedIds([]);
        setIsSelectionMode(false);
        loadFestivais();
      }
    } catch (err: any) {
      toast.error("Erro ao alterar status: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function baixarSelecionados(tipo: "oficial" | "auditoria") {
    if (selectedIds.length === 0) return;
    setExportingProgress(`Iniciando exportação de ${selectedIds.length} festivais...`);
    
    try {
      let count = 0;
      for (const id of selectedIds) {
        const fest = festivais.find((f) => f.id === id);
        if (!fest) continue;
        
        count++;
        setExportingProgress(`Buscando dados de: ${fest.nome} (${count}/${selectedIds.length})...`);
        
        const festivalFilter = [{ column: "festival_id", value: id }];
        let notasData: Nota[] = [];
        try {
          notasData = await fetchAllRows<Nota>("notas", festivalFilter);
        } catch (notasError: any) {
          toast.error(`Erro ao carregar notas de ${fest.nome}: ${notasError.message}`);
          continue;
        }
        
        let penalidadesData: Penalidade[] = [];
        try {
          penalidadesData = await fetchAllRows<Penalidade>("penalidades", festivalFilter);
        } catch (penalidadesError: any) {
          toast.error(`Erro ao carregar penalidades de ${fest.nome}: ${penalidadesError.message}`);
          continue;
        }

        let notasRpfData: NotaRpf[] = [];
        if (tipo === "auditoria") {
          try {
            notasRpfData = await fetchAllRows<NotaRpf>("notas_rpf", festivalFilter);
          } catch (rpfError: any) {
            toast.error(`Erro ao carregar RPF de ${fest.nome}: ${rpfError.message}`);
            continue;
          }
        }

        const jurados = getJuradosAtivos(fest);
        const espelho = construirEspelho(notasData, jurados);
        const rankings: Record<string, ReturnType<typeof processarRanking>> = {};
        
        const quadrilhaRanking = processarRanking(espelho, "QUADRILHA", penalidadesData);
        rankings["QUADRILHA"] = quadrilhaRanking;

        const quadrilhaPosicoes: Record<string, number> = {};
        quadrilhaRanking.forEach((item) => {
          quadrilhaPosicoes[item.quadrilha] = item.posicao;
        });

        for (const c of CATEGORIAS) {
          if (c === "QUADRILHA") continue;
          rankings[c] = processarRanking(espelho, c, penalidadesData, quadrilhaPosicoes);
        }

        const info = {
          nome: fest.nome,
          cidade: fest.cidade,
          categoria: fest.categoria,
          data_inicio: formatDateBR(fest.data_inicio),
          data_fim: formatDateBR(fest.data_fim),
          presidente: fest.presidente ?? "",
        };

        if (tipo === "oficial") {
          const blob = exportarResultadosOficiais(info, rankings);
          downloadBlob(blob, `${fest.nome}_${fest.categoria}_resultados_oficiais.xlsx`);
        } else {
          const blob = exportarAuditoria(
            info,
            rankings,
            espelho,
            notasData,
            penalidadesData,
            jurados,
            notasRpfData,
            fest.observacoes ?? ""
          );
          downloadBlob(blob, `${fest.nome}_${fest.categoria}_auditoria.xlsx`);
        }
        
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
      
      toast.success("Todos os resultados selecionados foram baixados!");
      setSelectedIds([]);
      setIsSelectionMode(false);
    } catch (err: any) {
      toast.error("Erro durante a exportação em lote: " + err.message);
    } finally {
      setExportingProgress(null);
    }
  }

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (user?.id) loadFestivais();
  }, [user?.id]);

  async function loadFestivais() {
    setCarregando(true);
    const { data, error } = await supabase
      .from("festivais")
      .select("*, notas(grupo)")
      .order("created_at", { ascending: false });
      
    if (error) {
      toast.error("Erro ao carregar festivais");
    } else {
      const formatted = (data ?? []).map((f: any) => {
        const uniqueQ = Array.from(new Set((f.notas || []).map((n: any) => n.grupo?.toLowerCase() || "")));
        // Remove a propriedade notas original para não pesar o state
        const { notas, ...rest } = f;
        return {
          ...rest,
          quadrilhasStr: uniqueQ.join(" | ")
        };
      });
      setFestivais(formatted);
    }
    setCarregando(false);
  }

  async function criarFestival(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    const slug = generateSlug(novoNome) + "-" + Math.random().toString(36).substring(2, 4);
    const { data, error } = await supabase
      .from("festivais")
      .insert({
        user_id: user.id,
        nome: novoNome,
        slug: slug,
        cidade: novaCidade,
        categoria: novaCat,
        data_inicio: dataInicio,
        data_fim: dataFim,
        presidente: profile?.nome ?? "",
      })
      .select()
      .single();
    setBusy(false);
    if (error) {
      toast.error("Erro ao criar festival: " + error.message);
    } else {
      toast.success("Festival criado!");
      setNovoOpen(false);
      setNovoNome("");
      setNovaCidade("");
      setDataInicio(hoje);
      setDataFim(hoje);
      navigate({ to: "/festival/$slug", params: { slug: data.slug } });
    }
  }

  async function toggleLock(id: string, currentLocked: boolean) {
    if (!isAdmin) return;
    setBusy(true);
    const { error } = await supabase
      .from("festivais")
      .update({ locked: !currentLocked })
      .eq("id", id);
    setBusy(false);
    if (error) {
      toast.error("Erro ao alterar status: " + error.message);
    } else {
      toast.success(currentLocked ? "Festival destravado!" : "Festival travado!");
      const fest = festivais.find((f) => f.id === id);
      if (profile && user) {
        logAdminAction(
          { id: user.id, nome: profile.nome, email: profile.email },
          currentLocked ? "Destravou festival" : "Travou festival",
          `Festival: ${fest?.nome ?? id}`,
        );
      }
      loadFestivais();
    }
  }

  async function deleteFestival(id: string) {
    if (!isAdmin) return;
    setBusy(true);
    const { error } = await supabase.from("festivais").delete().eq("id", id);
    setBusy(false);
    if (error) {
      toast.error("Erro ao excluir festival: " + error.message);
    } else {
      toast.success("Festival excluído com sucesso!");
      const fest = festivais.find((f) => f.id === id);
      if (profile && user) {
        logAdminAction(
          { id: user.id, nome: profile.nome, email: profile.email },
          "Excluiu festival",
          `Festival: ${fest?.nome ?? id}`,
        );
      }
      setConfirmDelete(null);
      loadFestivais();
    }
  }

  const festivaisFiltrados = festivais
    .filter((f) => new Date(f.data_inicio).getFullYear() === anoSelecionado)
    .filter((f) => {
      const termo = busca.toLowerCase();
      const matchNome = f.nome.toLowerCase().includes(termo);
      const matchPresidente = f.presidente
        ? f.presidente.toLowerCase().includes(termo)
        : false;
      const matchQuadrilha = f.quadrilhasStr
        ? f.quadrilhasStr.includes(termo)
        : false;
      return matchNome || matchPresidente || matchQuadrilha;
    })
    .filter((f) => filtroCategoria === "Geral" || f.categoria === filtroCategoria)
    .sort((a, b) => {
      if (ordenacao === "alfabetica") {
        return a.nome.localeCompare(b.nome);
      } else if (ordenacao === "data_asc") {
        return new Date(a.data_inicio).getTime() - new Date(b.data_inicio).getTime();
      } else {
        return new Date(b.data_inicio).getTime() - new Date(a.data_inicio).getTime();
      }
    });

  if (loading || !user) {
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
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <img
              src={sareLogo}
              alt="WebSARE — logotipo"
              className="h-16 w-16 object-contain logo-shadow"
            />
            <div>
              <h1 className="font-arial text-2xl text-white">WebSARE</h1>
              <p className="text-xs font-semibold text-white/90">
                Sistema de Apuração de Resultados
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-white">{profile?.nome}</p>
              <p className="text-[10px] text-white/70">{user.email}</p>
              {isAdmin && (
                <span className="text-[10px] uppercase tracking-wider text-gold">
                  Administrador
                </span>
              )}
            </div>
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                asChild
                className="border-gold/60 bg-transparent text-gold hover:bg-gold/10 hover:text-gold"
              >
                <Link to="/ranking">
                  <Trophy className="mr-2 h-4 w-4" /> Ranking
                </Link>
              </Button>
            )}
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                asChild
                className="border-gold/60 bg-transparent text-gold hover:bg-gold/10 hover:text-gold"
              >
                <Link to="/admin">
                  <Shield className="mr-2 h-4 w-4" /> Admin
                </Link>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={signOut}
              className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <LogOut className="mr-2 h-4 w-4" /> Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-3xl font-bold">
              Olá, {profile?.nome?.split(" ")[0] ?? "avaliador"}!
            </h2>
            <p className="mt-1 text-muted-foreground">
              {isAdmin
                ? "Você tem acesso a todos os festivais cadastrados."
                : "Gerencie seus festivais ou crie um novo."}
            </p>
          </div>

          <Dialog open={novoOpen} onOpenChange={setNovoOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="bg-gradient-primary shadow-elegant">
                <Plus className="mr-2 h-5 w-5" /> Novo Festival
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">
                  Criar novo festival
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={criarFestival} className="space-y-4 pt-2">
                <div>
                  <Label htmlFor="n-nome">Nome do festival</Label>
                  <Input
                    id="n-nome"
                    required
                    value={novoNome}
                    onChange={(e) => setNovoNome(e.target.value)}
                    placeholder="Ex: I Festival de Quadrilhas de Fortaleza"
                    autoComplete="off"
                  />
                </div>
                <div>
                  <Label htmlFor="n-cidade">Cidade</Label>
                  <Input
                    id="n-cidade"
                    required
                    value={novaCidade}
                    onChange={(e) => setNovaCidade(e.target.value)}
                    placeholder="Nome da cidade"
                    list="cidades-ceara-dashboard"
                    autoComplete="off"
                  />
                  <datalist id="cidades-ceara-dashboard">
                    {CIDADES_CEARA.map((cidade) => (
                      <option key={cidade} value={cidade} />
                    ))}
                  </datalist>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="n-inicio">Data de início</Label>
                    <Input
                      id="n-inicio"
                      type="date"
                      required
                      value={dataInicio}
                      onChange={(e) => setDataInicio(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="n-fim">Data de fim</Label>
                    <Input
                      id="n-fim"
                      type="date"
                      required
                      value={dataFim}
                      onChange={(e) => setDataFim(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label>Categoria</Label>
                  <Select
                    value={novaCat}
                    onValueChange={(v) => setNovaCat(v as "Adulta" | "Infantil")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Adulta">Adulta</SelectItem>
                      <SelectItem value="Infantil">Infantil</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full bg-gradient-primary" disabled={busy}>
                  {busy ? "Criando..." : "Criar Festival"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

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

        {/* Controles de Busca e Ordenação */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-xs">
            <Input
              placeholder="Buscar festival ou quadrilha..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-auto flex flex-col gap-4 sm:flex-row items-stretch sm:items-center">
            {isAdmin && (
              <Button
                variant={isSelectionMode ? "secondary" : "outline"}
                onClick={() => {
                  setIsSelectionMode(!isSelectionMode);
                  setSelectedIds([]);
                }}
                className="flex items-center gap-1.5 text-xs sm:text-sm h-10 px-4"
              >
                {isSelectionMode ? (
                  <>
                    <X className="h-4 w-4" /> Cancelar Seleção
                  </>
                ) : (
                  <>
                    <CheckSquare className="h-4 w-4" /> Selecionar
                  </>
                )}
              </Button>
            )}

            <Select value={filtroCategoria} onValueChange={(v) => setFiltroCategoria(v as "Geral" | "Adulta" | "Infantil")}>
              <SelectTrigger className="w-full sm:w-[150px]">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Geral">Geral</SelectItem>
                <SelectItem value="Adulta">Adulta</SelectItem>
                <SelectItem value="Infantil">Infantil</SelectItem>
              </SelectContent>
            </Select>

            <Select value={ordenacao} onValueChange={(v) => setOrdenacao(v as "alfabetica" | "data_asc" | "data_desc")}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="data_desc">Data (Mais recentes)</SelectItem>
                <SelectItem value="data_asc">Data (Mais antigos)</SelectItem>
                <SelectItem value="alfabetica">Ordem Alfabética</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Barra de Ações em Lote */}
        {isSelectionMode && !carregando && festivaisFiltrados.length > 0 && (
          <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-lg border border-border bg-card/60 p-4 backdrop-blur sm:flex-row sm:items-center animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex items-center gap-3">
              <Checkbox
                id="select-all"
                checked={
                  selectedIds.length > 0 &&
                  festivaisFiltrados.every((f) => selectedIds.includes(f.id))
                }
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSelectedIds(festivaisFiltrados.map((f) => f.id));
                  } else {
                    setSelectedIds([]);
                  }
                }}
              />
              <Label htmlFor="select-all" className="cursor-pointer text-sm font-medium">
                Selecionar Todos ({festivaisFiltrados.length} festivais)
              </Label>
            </div>
            
            <div className="flex flex-wrap items-center justify-between gap-4 w-full sm:w-auto sm:justify-end">
              <span className="text-sm text-muted-foreground font-semibold">
                {selectedIds.length} selecionado{selectedIds.length === 1 ? "" : "s"}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  onClick={() => baixarSelecionados("oficial")}
                  disabled={selectedIds.length === 0 || !!exportingProgress || busy}
                  className="bg-gradient-primary shadow-elegant"
                  size="sm"
                >
                  {exportingProgress ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Exportando...
                    </>
                  ) : (
                    <>
                      <Download className="mr-2 h-4 w-4" />
                      Exportar Oficiais
                    </>
                  )}
                </Button>

                <Button
                  onClick={() => baixarSelecionados("auditoria")}
                  disabled={selectedIds.length === 0 || !!exportingProgress || busy}
                  variant="outline"
                  className="border-primary/45 text-primary hover:bg-primary/10"
                  size="sm"
                >
                  {exportingProgress ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Exportando...
                    </>
                  ) : (
                    <>
                      <FileSpreadsheet className="mr-2 h-4 w-4" />
                      Exportar Auditorias
                    </>
                  )}
                </Button>
                
                {isAdmin && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => lockSelecionados(true)}
                      disabled={selectedIds.length === 0 || !!exportingProgress || busy}
                      className="border-destructive/40 text-destructive hover:bg-destructive/10"
                      size="sm"
                    >
                      <Lock className="mr-2 h-4 w-4" />
                      Travar Selecionados
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => lockSelecionados(false)}
                      disabled={selectedIds.length === 0 || !!exportingProgress || busy}
                      className="border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10"
                      size="sm"
                    >
                      <Unlock className="mr-2 h-4 w-4" />
                      Destravar Selecionados
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
        
        {exportingProgress && (
          <div className="mb-6 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary font-semibold flex items-center gap-2 animate-pulse">
            <Loader2 className="h-4 w-4 animate-spin" />
            {exportingProgress}
          </div>
        )}

        {carregando ? (
          <div className="py-12 text-center text-muted-foreground">
            Carregando festivais...
          </div>
        ) : festivaisFiltrados.length === 0 ? (
          <Card className="border-dashed border-gold/30 bg-gradient-card p-12 text-center">
            <img
              src={sareLogo}
              alt="SARE"
              className="mx-auto mb-4 h-20 w-20 object-contain"
            />
            <h3 className="font-display text-xl font-semibold">
              Nenhum festival encontrado
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Tente mudar a busca ou crie um novo festival.
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {festivaisFiltrados.map((f, idx) => (
              <motion.div
                key={f.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Link
                  to="/festival/$slug"
                  params={{ slug: f.slug }}
                  className="block"
                >
                  <Card className="group h-full overflow-hidden border-border/60 bg-gradient-card p-0 shadow-soft transition-all hover:-translate-y-1 hover:border-gold/40 hover:shadow-elegant">
                    <div className="h-2 bg-gradient-primary" />
                    <div className="p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {isSelectionMode && (
                            <div
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                              }}
                              className="mr-1 animate-in zoom-in-75 duration-150"
                            >
                              <Checkbox
                                checked={selectedIds.includes(f.id)}
                                onCheckedChange={(checked) => {
                                  setSelectedIds((prev) =>
                                    checked
                                      ? [...prev, f.id]
                                      : prev.filter((id) => id !== f.id)
                                  );
                                }}
                              />
                            </div>
                          )}
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
                              f.categoria === "Infantil"
                                ? "bg-pink-500/15 text-pink-700 dark:text-pink-300"
                                : "bg-gold/15 text-bronze"
                            }`}
                          >
                            {f.categoria}
                          </span>
                          {f.locked && (
                            <span className="flex items-center gap-1 rounded-full bg-destructive/15 px-2 py-1 text-[10px] font-bold text-destructive uppercase tracking-wider">
                              <Lock className="h-3 w-3" /> Travado
                            </span>
                          )}
                        </div>
                        {isAdmin && (
                          <div onClick={(e) => e.preventDefault()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-muted-foreground hover:bg-gold/20 hover:text-gold">
                                  <span className="sr-only">Opções</span>
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  className="cursor-pointer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleLock(f.id, !!f.locked);
                                  }}
                                >
                                  {f.locked ? (
                                    <>
                                      <Unlock className="mr-2 h-4 w-4" /> Destravar
                                    </>
                                  ) : (
                                    <>
                                      <Lock className="mr-2 h-4 w-4 text-destructive" /> <span className="text-destructive font-semibold">Travar</span>
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfirmDelete({ id: f.id, nome: f.nome });
                                  }}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" /> Excluir festival
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        )}
                      </div>
                      <h3 className="font-arial text-xl text-foreground group-hover:text-primary">
                        {f.nome}
                      </h3>
                      <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          {f.cidade}
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          {formatDateBR(f.data_inicio)}
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          Presidente: {f.presidente || "Não informado"}
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir festival?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o festival <strong>{confirmDelete?.nome}</strong>?
              Esta ação não pode ser desfeita e todas as notas e quadrilhas vinculadas a ele serão apagadas permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              disabled={busy}
              onClick={() => {
                if (confirmDelete) deleteFestival(confirmDelete.id);
              }}
            >
              {busy ? "Excluindo..." : "Sim, excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
