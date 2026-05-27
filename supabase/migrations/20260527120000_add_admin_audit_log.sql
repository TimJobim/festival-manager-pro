-- Tabela de auditoria de ações administrativas
CREATE TABLE public.admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  user_nome TEXT NOT NULL,
  user_email TEXT NOT NULL,
  acao TEXT NOT NULL,
  detalhes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

-- Apenas admins podem ver e inserir logs
CREATE POLICY "Admin visualiza logs"
  ON public.admin_audit_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Usuários autenticados inserem logs"
  ON public.admin_audit_log FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
