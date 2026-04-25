
-- Função para excluir um usuário (apenas admins podem chamar)
CREATE OR REPLACE FUNCTION public.admin_delete_user(_target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- 1. Verifica se quem está chamando é admin
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores';
  END IF;

  -- 2. Impede deletar a si mesmo (evita ficar sem acesso ao sistema)
  IF _target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Você não pode excluir sua própria conta pela administração';
  END IF;

  -- 3. Deleta o usuário da tabela auth.users
  -- Como as tabelas profiles, user_roles e festivais têm ON DELETE CASCADE,
  -- tudo o que for vinculado a este usuário será removido automaticamente.
  DELETE FROM auth.users WHERE id = _target_user_id;
END;
$$;
