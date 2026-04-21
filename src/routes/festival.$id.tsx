import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Info,
  PenTool,
  ListOrdered,
  Eye,
  Music2,
  Heart,
  Flag,
  Crown,
} from "lucide-react";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useFestivalData } from "@/hooks/useFestivalData";
import { AbaInformacoes } from "@/components/festival/AbaInformacoes";
import { AbaQuadrilhas } from "@/components/festival/AbaQuadrilhas";
import { AbaLancamento } from "@/components/festival/AbaLancamento";
import { AbaClassificacao } from "@/components/festival/AbaClassificacao";
import { AbaConferencia } from "@/components/festival/AbaConferencia";

type SearchParams = { tab?: string };

export const Route = createFileRoute("/festival/$id")({
  component: FestivalPainel,
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),
});

function FestivalPainel() {
  const { id } = Route.useParams();
  const { tab } = useSearch({ from: "/festival/$id" });
  const navigate = useNavigate({ from: "/festival/$id" });
  const { user, loading: authLoading } = useAuth();
  const {
    festival,
    quadrilhas,
    notas,
    penalidades,
    jurados,
    loading,
    error,
    reload,
  } = useFestivalData(id);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth" });
  }, [authLoading, user, navigate]);

  const activeTab = tab ?? "info";
  const setTab = (v: string) => {
    navigate({ search: { tab: v }, replace: true });
  };

  if (loading || authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Carregando festival...</p>
      </div>
    );
  }

  if (error || !festival) {
    return (
      <div className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-2xl">
          <Link to="/">
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
            </Button>
          </Link>
          <Card className="border-destructive/50 bg-destructive/10 p-8 text-center">
            <p className="text-destructive">{error ?? "Festival não encontrado"}</p>
          </Card>
        </div>
      </div>
    );
  }

  const tabs = [
    { value: "info", label: "Informações", icon: Info },
    { value: "quadrilha", label: "Quadrilha", icon: Music2 },
    { value: "lancamento", label: "Lançamento", icon: PenTool },
    { value: "conferencia", label: "Conferência", icon: Eye },
    { value: "classificacao", label: "Classificação", icon: ListOrdered },
    { value: "noivos", label: "Noivos", icon: Heart },
    { value: "marcador", label: "Marcador", icon: Flag },
    { value: "rainha", label: "Rainha", icon: Crown },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-gradient-hero shadow-elegant">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <Link to="/">
            <Button
              variant="ghost"
              size="sm"
              className="mb-2 text-foreground/80 hover:bg-foreground/10 hover:text-foreground"
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Meus festivais
            </Button>
          </Link>
          <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
            <div>
              <h1 className="font-display text-2xl font-black text-foreground sm:text-3xl">
                {festival.nome}
              </h1>
              <p className="text-sm text-foreground/70">
                {festival.cidade} · Categoria {festival.categoria}
              </p>
            </div>
            <div className="text-xs font-semibold text-foreground">
              {quadrilhas.length} quadrilhas · {jurados.length} avaliadores · {notas.length} notas
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-2 py-6 sm:px-4">
        <Tabs value={activeTab} onValueChange={setTab} className="w-full">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-secondary/50 p-1">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <TabsTrigger
                  key={t.value}
                  value={t.value}
                  className="flex items-center gap-1.5 text-xs sm:text-sm"
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          <TabsContent value="info" className="mt-4">
            <AbaInformacoes festival={festival} onSaved={reload} />
          </TabsContent>

          <TabsContent value="quadrilha" className="mt-4">
            <AbaQuadrilhas
              festivalId={festival.id}
              quadrilhas={quadrilhas}
              cidadePadrao={festival.cidade}
              onChange={reload}
            />
          </TabsContent>

          <TabsContent value="lancamento" className="mt-4">
            <AbaLancamento
              festivalId={festival.id}
              quadrilhas={quadrilhas}
              jurados={jurados}
              notas={notas}
              penalidades={penalidades}
              onChange={reload}
            />
          </TabsContent>

          <TabsContent value="conferencia" className="mt-4">
            <AbaConferencia notas={notas} jurados={jurados} />
          </TabsContent>

          <TabsContent value="classificacao" className="mt-4">
            <AbaClassificacao
              festival={festival}
              notas={notas}
              penalidades={penalidades}
              jurados={jurados}
            />
          </TabsContent>

          <TabsContent value="noivos" className="mt-4">
            <AbaClassificacao
              festival={festival}
              notas={notas}
              penalidades={penalidades}
              jurados={jurados}
              categoriaFiltro="CASAL DE NOIVOS"
            />
          </TabsContent>

          <TabsContent value="marcador" className="mt-4">
            <AbaClassificacao
              festival={festival}
              notas={notas}
              penalidades={penalidades}
              jurados={jurados}
              categoriaFiltro="MARCADOR"
            />
          </TabsContent>

          <TabsContent value="rainha" className="mt-4">
            <AbaClassificacao
              festival={festival}
              notas={notas}
              penalidades={penalidades}
              jurados={jurados}
              categoriaFiltro="RAINHA/PRINCESA"
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
