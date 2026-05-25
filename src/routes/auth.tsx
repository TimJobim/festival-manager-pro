import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import sareLogo from "@/brand/sare-logo.png";
import { PasswordChecklist, allPasswordRulesMet } from "@/components/PasswordChecklist";
import { VERSION } from "@/lib/version";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acesso — WebSARE | FEQUAJUCE" },
      { name: "description", content: "Sistema de Apuração de Resultados FEQUAJUCE." },
    ],
  }),
  component: AuthPage,
});



/** Traduz erros do Supabase Auth para mensagens amigáveis em PT-BR */
function translateAuthError(msg: string): string {
  if (msg.includes("already registered")) return "Este email já está cadastrado. Tente fazer login.";
  if (msg.includes("weak") || msg.includes("easy to guess"))
    return "Senha muito simples. Tente usar uma combinação diferente de letras, números e símbolos.";
  if (msg === "Invalid login credentials") return "Email ou senha incorretos";
  if (msg.includes("Email not confirmed")) return "Email não confirmado. Verifique sua caixa de entrada.";
  if (msg.includes("Failed to fetch") || msg.includes("NetworkError") || msg.includes("fetch"))
    return "Não foi possível conectar ao servidor. Verifique sua conexão com a internet ou tente novamente em instantes.";
  return msg;
}

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [nome, setNome] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);

  if (!loading && user) {
    navigate({ to: "/" });
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      if (error) {
        toast.error(translateAuthError(error.message));
      } else {
        toast.success("Bem-vindo de volta!");
        navigate({ to: "/" });
      }
    } catch (err: any) {
      toast.error(translateAuthError(err?.message ?? "Erro de conexão. Tente novamente."));
    } finally {
      setBusy(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (!senha) {
      toast.error("Informe uma senha");
      return;
    }
    if (!allPasswordRulesMet(senha)) {
      toast.error("Preencha todos os requisitos de senha indicados abaixo.");
      return;
    }
    if (senha !== confirmar) {
      toast.error("As senhas não coincidem");
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: { data: { nome } },
      });
      if (error) {
        toast.error(translateAuthError(error.message));
      } else {
        // Se o Supabase retornar sessão, o usuário já está logado (confirmação desabilitada)
        if (data.session) {
          toast.success("Conta criada! Bem-vindo ao WebSARE.");
          navigate({ to: "/" });
        } else {
          // Fallback: tenta login automático imediatamente
          try {
            const { error: loginErr } = await supabase.auth.signInWithPassword({ email, password: senha });
            if (loginErr) {
              toast.success("Conta criada! Faça login para continuar.");
            } else {
              toast.success("Conta criada! Bem-vindo ao WebSARE.");
              navigate({ to: "/" });
            }
          } catch {
            toast.success("Conta criada! Faça login para continuar.");
          }
        }
      }
    } catch (err: any) {
      toast.error(translateAuthError(err?.message ?? "Erro de conexão. Tente novamente."));
    } finally {
      setBusy(false);
    }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    if (!forgotEmail) {
      toast.error("Informe seu email");
      return;
    }
    setForgotBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setForgotBusy(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Enviamos um link de recuperação para seu email.");
      setForgotOpen(false);
      setForgotEmail("");
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-hero px-4 py-12">
      <div className="pointer-events-none absolute inset-0 opacity-10">
        <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-gold blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-primary-glow blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-6 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="mx-auto mb-3 flex h-36 w-36 items-center justify-center"
          >
            <img src={sareLogo} alt="SARE" className="h-full w-full object-contain drop-shadow-2xl" />
          </motion.div>
          <h1 className="font-arial text-4xl text-white">WebSARE</h1>
          <p className="mt-1 text-sm font-semibold text-white/90">
            Sistema de Apuração de Resultados
          </p>
        </div>

        <Card className="border-gold/20 bg-card/95 p-6 shadow-elegant backdrop-blur">
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Entrar</TabsTrigger>
              <TabsTrigger value="signup">Criar conta</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4 pt-4">
                <div>
                  <Label htmlFor="email-in">Email</Label>
                  <Input
                    id="email-in"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                  />
                </div>
                <div>
                  <Label htmlFor="senha-in">Senha</Label>
                  <Input
                    id="senha-in"
                    type="password"
                    required
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full bg-gradient-primary shadow-elegant" disabled={busy}>
                  {busy ? "Entrando..." : "Acessar Sistema"}
                </Button>
                {/* 
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotOpen(true);
                  }}
                  className="block w-full text-center text-xs text-primary hover:underline"
                >
                  Esqueci minha senha
                </button>
                */}
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4 pt-4">
                <div>
                  <Label htmlFor="nome">Inserir seu Nome Completo</Label>
                  <Input
                    id="nome"
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Seu nome e sobrenome"
                  />
                </div>
                <div>
                  <Label htmlFor="email-up">Email</Label>
                  <Input
                    id="email-up"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    autoComplete="email"
                  />
                </div>
                <div>
                  <Label htmlFor="senha-up">Senha</Label>
                  <Input
                    id="senha-up"
                    type="password"
                    required
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Crie sua senha"
                  />
                  <PasswordChecklist senha={senha} />
                </div>
                <div>
                  <Label htmlFor="conf-up">Confirmar senha</Label>
                  <Input
                    id="conf-up"
                    type="password"
                    required
                    value={confirmar}
                    onChange={(e) => setConfirmar(e.target.value)}
                    placeholder="Repita a senha"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full bg-gradient-primary shadow-elegant"
                  disabled={busy || !allPasswordRulesMet(senha)}
                >
                  {busy ? "Criando..." : "Criar Conta"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </Card>

        <p className="mt-6 text-center text-xs text-white/70">
          Federação de Quadrilhas Juninas do Ceará — FEQUAJUCE
        </p>
        <p className="mt-2 text-center text-[11px] text-white/60">
          Desenvolvido por Helyson Lucas Bezerra Braz · Suporte (88) 99910-3175
        </p>
        <p className="mt-4 text-center font-mono text-[10px] text-white/40 uppercase tracking-widest">
          WebSARE {VERSION}
        </p>
      </motion.div>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Recuperar senha</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleForgot} className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Informe seu email cadastrado e enviaremos um link para criar uma nova senha.
            </p>
            <div>
              <Label htmlFor="forgot-email">Email</Label>
              <Input
                id="forgot-email"
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="seu@email.com"
              />
            </div>
            <Button type="submit" className="w-full bg-gradient-primary" disabled={forgotBusy}>
              {forgotBusy ? "Enviando..." : "Enviar link de recuperação"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
