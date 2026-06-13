import { Outlet, Link, createRootRoute, HeadContent, Scripts, useLocation } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { PrintScreenBlocker } from "@/components/PrintScreenBlocker";
import sareLogo from "../brand/sare-logo.png";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-bold text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          O endereço que você procura não existe ou foi movido.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "WebSARE | FEQUAJUCE 2026" },
      { name: "description", content: "WebSARE — Sistema profissional de apuração de festivais de quadrilhas juninas." },
      { name: "author", content: "FEQUAJUCE" },
      { property: "og:title", content: "WebSARE — Sistema de Apuração" },
      { property: "og:description", content: "Gestão profissional de festivais de quadrilhas juninas com o WebSARE." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "icon", type: "image/png", href: sareLogo },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;700;900&family=Inter:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function ApprovalBarrier({ children }: { children: React.ReactNode }) {
  const { user, profile, isAdmin, loading, signOut } = useAuth();
  const location = useLocation();

  // Rotas públicas ou de autenticação/recuperação não devem ser bloqueadas pela barreira de aprovação
  const isBypassRoute = ["/auth", "/reset-password"].includes(location.pathname);

  if (isBypassRoute) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gold border-t-transparent"></div>
          <p className="text-sm font-semibold text-muted-foreground animate-pulse">
            Carregando o sistema...
          </p>
        </div>
      </div>
    );
  }

  // Admins sempre passam — não precisam de aprovação
  if (isAdmin) {
    return <>{children}</>;
  }

  // Se está autenticado, mas a conta não foi aprovada pelo admin
  if (user && profile && !profile.approved) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-gold/30 bg-card p-8 text-center shadow-elegant">
          <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-gold/10 blur-2xl" />
          <div className="absolute -left-16 -bottom-16 h-32 w-32 rounded-full bg-primary/10 blur-2xl" />

          <img
            src={sareLogo}
            alt="WebSARE Logo"
            className="mx-auto mb-6 h-24 w-24 object-contain logo-shadow"
          />

          <h2 className="font-display text-2xl font-bold text-foreground">
            Aguardando Aprovação
          </h2>
          
          <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
            Olá, <strong className="text-foreground">{profile.nome}</strong>! Sua conta como presidente de mesa foi criada com sucesso.
          </p>

          <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
            Por medida de segurança, o acesso necessita ser <strong className="text-foreground">verificado e autorizado por um administrador</strong>.
          </p>

          <div className="my-6 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-300/40 dark:border-amber-700/40 p-4 text-center">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
              Status da Conta
            </p>
            <p className="mt-1 text-sm font-bold text-amber-900 dark:text-amber-200 flex items-center justify-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500 animate-ping" />
              Sala de Espera Ativa
            </p>
          </div>

          <p className="text-xs text-muted-foreground">
            Assim que a sua conta for aceita pelo administrador, o acesso a este painel será liberado automaticamente.
          </p>

          <div className="mt-8 flex justify-center">
            <button
              onClick={signOut}
              className="inline-flex items-center justify-center rounded-lg border border-border bg-secondary hover:bg-secondary/80 px-6 py-2.5 text-sm font-semibold text-foreground transition-all shadow-soft"
            >
              Sair da Conta
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}


function RootComponent() {
  return (
    <AuthProvider>
      <PrintScreenBlocker />
      <ApprovalBarrier>
        <Outlet />
      </ApprovalBarrier>
      <Toaster
        position="top-right"
        closeButton
        toastOptions={{
          style: {
            background: "oklch(0.22 0.04 35)",
            color: "oklch(0.98 0.012 85)",
            border: "2px solid oklch(0.78 0.16 85)",
          },
        }}
      />
    </AuthProvider>
  );
}
