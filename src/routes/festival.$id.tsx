import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Construction } from "lucide-react";

export const Route = createFileRoute("/festival/$id")({
  component: FestivalPainel,
});

function FestivalPainel() {
  const { id } = Route.useParams();
  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <Link to="/">
          <Button variant="ghost" size="sm" className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
          </Button>
        </Link>

        <Card className="border-gold/30 bg-gradient-card p-10 text-center shadow-elegant">
          <Construction className="mx-auto mb-4 h-12 w-12 text-gold" />
          <h1 className="font-display text-3xl font-bold">
            Painel do Festival
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Festival ID: <code className="rounded bg-muted px-2 py-0.5">{id}</code>
          </p>
          <div className="mt-6 rounded-lg bg-secondary/50 p-4 text-left text-sm">
            <p className="font-semibold text-foreground">
              ✅ Fundação completa instalada:
            </p>
            <ul className="mt-2 space-y-1 text-muted-foreground">
              <li>• Banco com RLS (festivais, quadrilhas, notas, penalidades)</li>
              <li>• Autenticação real com email/senha + roles (admin/user)</li>
              <li>• Lógica de apuração portada (descarte, desempate Art. 36/37/38)</li>
              <li>• Exportação Excel oficial + auditoria pronta</li>
              <li>• Design system junino (vermelho/dourado/creme)</li>
            </ul>
            <p className="mt-3 font-semibold text-primary">
              🚧 Próxima iteração: as 8 abas (Informações, Lançamento, Classificação,
              Conferência, Quadrilha, Noivos, Marcador, Rainha).
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
