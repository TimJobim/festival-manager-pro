-- Adiciona campo de observações gerais ao festival
ALTER TABLE public.festivais
ADD COLUMN IF NOT EXISTS observacoes text DEFAULT '';
