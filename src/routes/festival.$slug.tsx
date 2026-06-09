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
  ClipboardList,
  Lock,
} from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useFestivalData } from "@/hooks/useFestivalData";
import { AbaInformacoes } from "@/components/festival/AbaInformacoes";
import { AbaQuadrilhas } from "@/components/festival/AbaQuadrilhas";
import { AbaLancamento } from "@/components/festival/AbaLancamento";
import { AbaClassificacao } from "@/components/festival/AbaClassificacao";
import { AbaConferencia } from "@/components/festival/AbaConferencia";
import { AbaRPF } from "@/components/festival/AbaRPF";
import { SareFooter } from "@/components/SareFooter";

type SearchParams = { tab?: string };

export const Route = createFileRoute("/festival/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `Painel — WebSARE | FEQUAJUCE` },
    ],
  }),
  component: FestivalPainel,
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),
});

function FestivalPainel() {
  const { slug } = Route.useParams();
  const { tab } = useSearch({ from: "/festival/$slug" });
  const navigate = useNavigate({ from: "/festival/$slug" });
  const { user, profile, isAdmin, loading: authLoading } = useAuth();
  const {
    festival,
    quadrilhas,
    notas,
    penalidades,
    notasRpf,
    jurados,
    loading,
    error,
    reload,
  } = useFestivalData(slug);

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
    { value: "rpf", label: "RPF", icon: ClipboardList },
  ];

  const presidente = festival.presidente?.trim() || profile?.nome || user?.email || "";
  const isReadOnly = festival.locked && !isAdmin;

  return (
    <div className="min-h-screen bg-background">
      {/* Header — fundo azul sólido, sem degrade */}
      <header className="bg-primary shadow-elegant">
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
          <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
            <div>
              <h1 className="font-display text-2xl font-black text-white sm:text-3xl">
                {festival.nome}
              </h1>
              <p className="text-sm font-semibold text-white">
                {festival.cidade} · Categoria {festival.categoria}
              </p>
              {presidente && (
                <p className="text-xs text-white/85">
                  Presidente de Mesa: <strong>{presidente}</strong>
                </p>
              )}
            </div>
            <div className="text-xs font-bold text-white">
              {quadrilhas.length} quadrilhas · {jurados.length} avaliadores · {notas.length} notas
            </div>
          </div>
        </div>
      </header>

      {isReadOnly && (
        <div className="bg-destructive/10 border-b border-destructive/20 p-2 text-center text-sm font-semibold text-destructive">
          <Lock className="inline-block mr-2 h-4 w-4" />
          Este festival foi encerrado e travado por um administrador. Você pode apenas visualizar os dados e baixar a auditoria/resultado na aba Classificação.
        </div>
      )}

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
                  <span>{t.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {/* Abas bloqueadas quando festival travado (exceto Classificação que permite downloads) */}
            <TabsContent value="info" className="mt-4">
              <div className={cn(isReadOnly && "pointer-events-none opacity-90 select-none")}>
                <AbaInformacoes festival={festival} onSaved={reload} />
              </div>
            </TabsContent>

            <TabsContent value="quadrilha" className="mt-4">
              <div className={cn(isReadOnly && "pointer-events-none opacity-90 select-none")}>
                <AbaQuadrilhas
                  festivalId={festival.id}
                  quadrilhas={quadrilhas}
                  cidadePadrao={festival.cidade}
                  dataPadrao={festival.data_inicio}
                  observacoes={festival.observacoes ?? ""}
                  categoriaFestival={festival.categoria}
                  onChange={reload}
                />
              </div>
            </TabsContent>

            <TabsContent value="lancamento" className="mt-4">
              <div className={cn(isReadOnly && "pointer-events-none opacity-90 select-none")}>
                <AbaLancamento
                  festivalId={festival.id}
                  quadrilhas={quadrilhas}
                  jurados={jurados}
                  notas={notas}
                  penalidades={penalidades}
                  onChange={reload}
                />
              </div>
            </TabsContent>

            <TabsContent value="conferencia" className="mt-4">
              <div className={cn(isReadOnly && "pointer-events-none opacity-90 select-none")}>
                <AbaConferencia notas={notas} jurados={jurados} penalidades={penalidades} />
              </div>
            </TabsContent>

            {/* Classificação: permite downloads mesmo com festival travado */}
            <TabsContent value="classificacao" className="mt-4">
              <AbaClassificacao
                festival={festival}
                notas={notas}
                penalidades={penalidades}
                jurados={jurados}
                notasRpf={notasRpf}
              />
            </TabsContent>

            <TabsContent value="rpf" className="mt-4">
              <div className={cn(isReadOnly && "pointer-events-none opacity-90 select-none")}>
                <AbaRPF
                  festivalId={festival.id}
                  quadrilhas={quadrilhas}
                  jurados={jurados}
                  presidente={presidente}
                  notasRpf={notasRpf}
                  onChange={reload}
                />
              </div>
            </TabsContent>
        </Tabs>
      </main>

      <SareFooter />
    </div>
  );
}
