-- =====================================================
-- Limpeza: remove policies conflitantes + adiciona RLS para notas_rpf
-- =====================================================

-- 1. Remove policies problemáticas criadas manualmente para notas
DROP POLICY IF EXISTS "Anyone can view scores" ON public.notas;
DROP POLICY IF EXISTS "Judges can manage scores" ON public.notas;

-- 2. Remove policies problemáticas criadas manualmente para penalidades
DROP POLICY IF EXISTS "Public penalidades are viewable by everyone" ON public.penalidades;
DROP POLICY IF EXISTS "Admins can manage penalidades" ON public.penalidades;

-- 3. Adiciona RLS na tabela notas_rpf (criada sem policies)
ALTER TABLE public.notas_rpf ENABLE ROW LEVEL SECURITY;

-- Policy: ver notas RPF do festival (dono ou admin)
DROP POLICY IF EXISTS "Ver notas RPF do festival" ON public.notas_rpf;
CREATE POLICY "Ver notas RPF do festival"
  ON public.notas_rpf FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.festivais f
    WHERE f.id = festival_id
      AND (f.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  ));

-- Policy: gerenciar notas RPF do festival (dono ou admin)
DROP POLICY IF EXISTS "Gerenciar notas RPF do festival" ON public.notas_rpf;
CREATE POLICY "Gerenciar notas RPF do festival"
  ON public.notas_rpf FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.festivais f
    WHERE f.id = festival_id
      AND (f.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.festivais f
    WHERE f.id = festival_id
      AND (f.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  ));
