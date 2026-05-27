import { supabase } from "@/integrations/supabase/client";

/**
 * Registra uma ação administrativa no log de auditoria.
 * Chamada silenciosa — não bloqueia a UI nem mostra erro ao usuário.
 */
export async function logAdminAction(
  user: { id: string; nome: string; email: string },
  acao: string,
  detalhes?: string
) {
  try {
    await supabase.from("admin_audit_log").insert({
      user_id: user.id,
      user_nome: user.nome,
      user_email: user.email,
      acao,
      detalhes: detalhes ?? null,
    });
  } catch (err) {
    console.error("[Audit] Falha ao registrar log:", err);
  }
}
