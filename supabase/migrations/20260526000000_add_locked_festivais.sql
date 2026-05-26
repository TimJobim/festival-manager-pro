-- Adiciona a coluna locked na tabela de festivais para permitir que admins travem a edição
ALTER TABLE public.festivais ADD COLUMN IF NOT EXISTS locked BOOLEAN DEFAULT false;
