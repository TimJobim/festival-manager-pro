import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — SARE" },
      { name: "description", content: "Defina uma nova senha para acessar o SARE." },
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
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (!senha) {
      toast.error("Informe uma nova senha");
      return;
    }
    if (senha !== confirmar) {
      toast.error("As senhas não coincidem");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setBusy(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Senha atualizada! Você já está logado.");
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
        </div>

        <Card className="border-gold/20 bg-card/95 p-6 shadow-elegant backdrop-blur">
          {!pronta ? (
            <p className="text-center text-sm text-muted-foreground">
              Validando link de recuperação...
            </p>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <Label htmlFor="nova">Nova senha</Label>
                <Input
                  id="nova"
                  type="password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="qualquer senha"
                />
              </div>
              <div>
                <Label htmlFor="conf">Confirmar nova senha</Label>
                <Input
                  id="conf"
                  type="password"
                  required
                  value={confirmar}
                  onChange={(e) => setConfirmar(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-gradient-primary shadow-elegant"
                disabled={busy}
              >
                {busy ? "Salvando..." : "Salvar nova senha"}
              </Button>
            </form>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
