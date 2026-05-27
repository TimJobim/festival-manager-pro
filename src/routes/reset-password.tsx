import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Sparkles, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PasswordChecklist, allPasswordRulesMet } from "@/components/PasswordChecklist";

import { VERSION } from "@/lib/version";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — WebSARE" },
      { name: "description", content: "Defina uma nova senha para acessar o WebSARE." },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [busy, setBusy] = useState(false);
  const [pronta, setPronta] = useState(false);
  const [expirado, setExpirado] = useState(false);

  useEffect(() => {
    // Supabase processa o token de recovery automaticamente via fragmento na URL
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setPronta(true);
      }
    });
    // Caso já esteja pronto ao montar
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setPronta(true);
    });

    // Timeout: se após 8 segundos não detectar sessão, mostrar mensagem de link expirado
    const timeout = setTimeout(() => {
      setPronta((atual) => {
        if (!atual) setExpirado(true);
        return atual;
      });
    }, 8000);

    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const senhasCoincidem = senha === confirmar;
  const senhaForte = allPasswordRulesMet(senha);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (!senha) {
      toast.error("Informe uma nova senha");
      return;
    }
    if (!senhaForte) {
      toast.error("Preencha todos os requisitos de senha indicados abaixo.");
      return;
    }
    if (!senhasCoincidem) {
      toast.error("As senhas não coincidem");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setBusy(false);
    if (error) {
      if (error.message.includes("same") || error.message.includes("different")) {
        toast.error("A nova senha deve ser diferente da senha atual.");
      } else {
        toast.error("Erro ao atualizar senha: " + error.message);
      }
    } else {
      toast.success("Senha atualizada com sucesso! Você já está logado.");
      navigate({ to: "/" });
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-hero px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-24 w-24 items-center justify-center rounded-full bg-gold/20 logo-shadow">
            <Sparkles className="h-12 w-12 text-gold" />
          </div>
          <h1 className="font-arial text-3xl text-white">Nova senha</h1>
          <p className="mt-1 text-sm text-white/80">
            Defina sua nova senha para acessar o WebSARE
          </p>
        </div>

        <Card className="border-gold/20 bg-card/95 p-6 shadow-elegant backdrop-blur">
          {expirado && !pronta ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/15">
                <AlertTriangle className="h-7 w-7 text-amber-500" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Link expirado ou inválido</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  O link de recuperação pode ter expirado ou já foi utilizado.
                  Solicite um novo link de recuperação na tela de login.
                </p>
              </div>
              <Link to="/auth">
                <Button className="w-full bg-gradient-primary shadow-elegant">
                  Ir para a tela de login
                </Button>
              </Link>
            </div>
          ) : !pronta ? (
            <div className="space-y-3 text-center py-4">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              <p className="text-sm text-muted-foreground">
                Validando link de recuperação...
              </p>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <Label htmlFor="nova">Nova senha</Label>
                <PasswordInput
                  id="nova"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Crie sua nova senha"
                />
                <PasswordChecklist senha={senha} />
              </div>
              <div>
                <Label htmlFor="conf">Confirmar nova senha</Label>
                <PasswordInput
                  id="conf"
                  required
                  value={confirmar}
                  onChange={(e) => setConfirmar(e.target.value)}
                  placeholder="Repita a nova senha"
                />
                {confirmar && !senhasCoincidem && (
                  <p className="mt-1 text-xs text-destructive">As senhas não coincidem</p>
                )}
                {confirmar && senhasCoincidem && (
                  <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">✓ Senhas coincidem</p>
                )}
              </div>
              <Button
                type="submit"
                className="w-full bg-gradient-primary shadow-elegant"
                disabled={busy || !senhaForte || !senhasCoincidem}
              >
                {busy ? "Salvando..." : "Salvar nova senha"}
              </Button>
            </form>
          )}
        </Card>
        <p className="mt-4 text-center font-mono text-[10px] text-white/40 uppercase tracking-widest">
          WebSARE {VERSION}
        </p>
      </motion.div>
    </div>
  );
}
