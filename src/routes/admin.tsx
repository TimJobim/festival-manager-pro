import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Shield, ShieldOff, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { SareFooter } from "@/components/SareFooter";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administração — WebSARE | FEQUAJUCE" },
      { name: "description", content: "Gestão de usuários e permissões do WebSARE." },
    ],
  }),
  component: AdminPage,
});

type AdminUser = {
  id: string;
  nome: string;
  email: string;
  is_admin: boolean;
  approved: boolean;
  created_at: string;
};

function AdminPage() {
  const navigate = useNavigate();
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{
    id: string;
    nome: string;
    type: "role" | "delete";
    makeAdmin?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate({ to: "/auth" });
    } else if (!authLoading && user && !isAdmin) {
      toast.error("Acesso restrito a administradores");
      navigate({ to: "/" });
    }
  }, [authLoading, user, isAdmin, navigate]);

  useEffect(() => {
    if (isAdmin) loadUsers();
  }, [isAdmin]);

  async function loadUsers() {
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_list_users");
    setLoading(false);
    if (error) {
      toast.error("Erro ao carregar usuários: " + error.message);
      return;
    }
    setUsers((data as AdminUser[]) ?? []);
  }

  async function toggleRole(targetId: string, makeAdmin: boolean) {
    setBusyId(targetId);
    const { error } = await supabase.rpc("admin_set_role", {
      _target_user_id: targetId,
      _make_admin: makeAdmin,
    });
    setBusyId(null);
    setConfirm(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(makeAdmin ? "Usuário promovido a administrador" : "Permissão removida");
    loadUsers();
  }

  async function approveUser(targetId: string, approved: boolean) {
    setBusyId(targetId);
    const { error } = await supabase.rpc("admin_approve_user", {
      _target_user_id: targetId,
      _approved: approved,
    });
    setBusyId(null);
    if (error) {
      toast.error("Erro ao alterar aprovação: " + error.message);
      return;
    }
    toast.success(approved ? "Usuário aprovado com sucesso!" : "Aprovação suspensa");
    loadUsers();
  }

  async function deleteUser(targetId: string) {
    setBusyId(targetId);
    const { error } = await supabase.rpc("admin_delete_user", {
      _target_user_id: targetId,
    });
    setBusyId(null);
    setConfirm(null);
    if (error) {
      toast.error("Erro ao excluir usuário: " + error.message);
      return;
    }
    toast.success("Usuário excluído com sucesso");
    loadUsers();
  }

  if (authLoading || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card/50 px-4 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/">
                <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
              </Link>
            </Button>
            <div>
              <h1 className="font-display text-2xl font-bold">Administração</h1>
              <p className="text-xs text-muted-foreground">
                Gerencie usuários e permissões do WebSARE
              </p>
            </div>
          </div>
          <Shield className="h-6 w-6 text-primary" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="overflow-hidden">
            <div className="border-b border-border bg-muted/30 px-6 py-4">
              <h2 className="font-display text-lg font-semibold">Usuários do sistema</h2>
              <p className="text-xs text-muted-foreground">
                Promova usuários a administrador para que tenham acesso a todos os festivais
                cadastrados, independentemente do criador.
              </p>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Permissão</TableHead>
                    <TableHead className="text-right">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => {
                    const isSelf = u.id === user?.id;
                    return (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.nome}</TableCell>
                        <TableCell className="text-muted-foreground">{u.email}</TableCell>
                        <TableCell>
                          {u.approved ? (
                            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-none font-semibold">
                              Aprovado
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-amber-500 border-amber-500/40 font-semibold animate-pulse">
                              Pendente
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {u.is_admin ? (
                            <Badge className="bg-primary text-primary-foreground">
                              <Shield className="mr-1 h-3 w-3" /> Administrador
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Usuário</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {isSelf ? (
                            <span className="text-xs text-muted-foreground">Você</span>
                          ) : (
                            <div className="flex justify-end gap-2">
                              {!u.approved ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-emerald-500/50 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
                                  disabled={busyId === u.id}
                                  onClick={() => approveUser(u.id, true)}
                                >
                                  Aprovar
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-amber-500/50 bg-amber-500/10 text-amber-500 hover:bg-amber-500/20"
                                  disabled={busyId === u.id}
                                  onClick={() => approveUser(u.id, false)}
                                >
                                  Suspender
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant={u.is_admin ? "outline" : "default"}
                                disabled={busyId === u.id}
                                onClick={() =>
                                  setConfirm({
                                    id: u.id,
                                    nome: u.nome,
                                    type: "role",
                                    makeAdmin: !u.is_admin,
                                  })
                                }
                              >
                                {u.is_admin ? (
                                  <>
                                    <ShieldOff className="mr-1 h-4 w-4" /> Remover admin
                                  </>
                                ) : (
                                  <>
                                    <Shield className="mr-1 h-4 w-4" /> Promover
                                  </>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={busyId === u.id}
                                onClick={() =>
                                  setConfirm({ id: u.id, nome: u.nome, type: "delete" })
                                }
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {users.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                        Nenhum usuário cadastrado.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </Card>
        </motion.div>
      </main>

      <SareFooter />

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.type === "delete"
                ? "Excluir conta permanentemente?"
                : confirm?.makeAdmin
                  ? "Promover a administrador?"
                  : "Remover permissão de admin?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.type === "delete" ? (
                <div className="space-y-2">
                  <p>
                    Tem certeza que deseja excluir a conta de <strong>{confirm?.nome}</strong>?
                    Esta ação é irreversível e removerá todos os dados vinculados a este usuário.
                  </p>
                  <p className="font-bold text-destructive">Aviso: usuários não observados.</p>
                </div>
              ) : confirm?.makeAdmin ? (
                `${confirm?.nome} terá acesso completo a todos os festivais e poderá gerenciar outros usuários.`
              ) : (
                `${confirm?.nome} perderá o acesso de administrador e voltará a ser usuário comum.`
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className={confirm?.type === "delete" ? "bg-destructive hover:bg-destructive/90" : ""}
              onClick={() => {
                if (!confirm) return;
                if (confirm.type === "role") {
                  toggleRole(confirm.id, confirm.makeAdmin!);
                } else {
                  deleteUser(confirm.id);
                }
              }}
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
