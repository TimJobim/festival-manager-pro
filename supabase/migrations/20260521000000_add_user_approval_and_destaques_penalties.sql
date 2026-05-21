-- =====================================================
-- FEQUAJUCE 2026 - User Approval & Highlights Penalties
-- =====================================================

-- 1. Adiciona coluna 'approved' em public.profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS approved BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Define todos os perfis existentes como aprovados para evitar lockout de usuários atuais
UPDATE public.profiles SET approved = TRUE;

-- 3. Adiciona colunas de penalidades de destaques (< 60% presença) na tabela public.penalidades
ALTER TABLE public.penalidades ADD COLUMN IF NOT EXISTS destaque_marcador BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.penalidades ADD COLUMN IF NOT EXISTS destaque_rainha BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.penalidades ADD COLUMN IF NOT EXISTS destaque_noivos BOOLEAN NOT NULL DEFAULT FALSE;

-- 4. Exclui a função antiga antes de recriar com a nova coluna
DROP FUNCTION IF EXISTS public.admin_list_users();

-- 5. Redefine public.admin_list_users para retornar também o status de aprovação 'approved'
CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (
  id uuid,
  nome text,
  email text,
  is_admin boolean,
  approved boolean,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.nome,
    p.email,
    EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.id AND ur.role = 'admin'::app_role) AS is_admin,
    p.approved,
    p.created_at
  FROM public.profiles p
  ORDER BY p.created_at DESC;
END;
$$;

-- 5. Cria a função public.admin_approve_user para permitir que administradores aprovem/reprovem usuários de forma segura
CREATE OR REPLACE FUNCTION public.admin_approve_user(_target_user_id uuid, _approved boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores';
  END IF;

  UPDATE public.profiles
  SET approved = _approved
  WHERE id = _target_user_id;
END;
$$;
