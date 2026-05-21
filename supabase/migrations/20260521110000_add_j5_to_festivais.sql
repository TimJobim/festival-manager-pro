-- Adiciona suporte para o 5º Avaliador na tabela de festivais
ALTER TABLE public.festivais ADD COLUMN IF NOT EXISTS j5 TEXT DEFAULT NULL;
