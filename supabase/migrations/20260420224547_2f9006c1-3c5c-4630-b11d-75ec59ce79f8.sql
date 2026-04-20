
-- =====================================================
-- FEQUAJUCE 2026 - Schema Completo
-- =====================================================

-- 1. ENUM de roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- 2. Tabela user_roles (separada de profiles, por segurança)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 3. Tabela profiles (nome de exibição)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 4. Função has_role (SECURITY DEFINER para evitar recursão de RLS)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 5. Trigger para criar profile + role 'user' no signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. Tabela festivais
CREATE TABLE public.festivais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  nome TEXT NOT NULL,
  cidade TEXT NOT NULL,
  categoria TEXT NOT NULL CHECK (categoria IN ('Adulta', 'Infantil')),
  data_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
  data_fim DATE NOT NULL DEFAULT CURRENT_DATE,
  presidente TEXT,
  j1 TEXT DEFAULT 'Avaliador 01',
  j2 TEXT DEFAULT 'Avaliador 02',
  j3 TEXT DEFAULT 'Avaliador 03',
  j4 TEXT DEFAULT 'Avaliador 04',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.festivais ENABLE ROW LEVEL SECURITY;

-- 7. Tabela quadrilhas
CREATE TABLE public.quadrilhas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  festival_id UUID REFERENCES public.festivais(id) ON DELETE CASCADE NOT NULL,
  nome TEXT NOT NULL,
  cidade TEXT NOT NULL,
  data_apresentacao DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(festival_id, nome, cidade)
);

ALTER TABLE public.quadrilhas ENABLE ROW LEVEL SECURITY;

-- 8. Tabela notas
CREATE TABLE public.notas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  festival_id UUID REFERENCES public.festivais(id) ON DELETE CASCADE NOT NULL,
  grupo TEXT NOT NULL,
  jurado TEXT NOT NULL,
  categoria TEXT NOT NULL,
  subcategoria TEXT NOT NULL,
  nota REAL NOT NULL CHECK (nota >= 0 AND nota <= 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(festival_id, grupo, jurado, categoria, subcategoria)
);

ALTER TABLE public.notas ENABLE ROW LEVEL SECURITY;

-- 9. Tabela penalidades
CREATE TABLE public.penalidades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  festival_id UUID REFERENCES public.festivais(id) ON DELETE CASCADE NOT NULL,
  grupo TEXT NOT NULL,
  pontos REAL NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(festival_id, grupo)
);

ALTER TABLE public.penalidades ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- POLICIES RLS
-- =====================================================

-- user_roles: cada um vê seu próprio role; admin vê tudo
CREATE POLICY "Usuários veem seus próprios roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Apenas admin gerencia roles"
  ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- profiles: cada um vê e edita o próprio; admin vê todos
CREATE POLICY "Ver próprio profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Atualizar próprio profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id);

-- festivais: dono vê o seu; admin vê todos
CREATE POLICY "Ver próprios festivais"
  ON public.festivais FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Criar próprios festivais"
  ON public.festivais FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Atualizar próprios festivais"
  ON public.festivais FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Apagar próprios festivais"
  ON public.festivais FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- quadrilhas: acesso baseado no festival
CREATE POLICY "Ver quadrilhas do festival"
  ON public.quadrilhas FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.festivais f
    WHERE f.id = festival_id
      AND (f.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  ));

CREATE POLICY "Gerenciar quadrilhas do festival"
  ON public.quadrilhas FOR ALL TO authenticated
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

-- notas: idem
CREATE POLICY "Ver notas do festival"
  ON public.notas FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.festivais f
    WHERE f.id = festival_id
      AND (f.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  ));

CREATE POLICY "Gerenciar notas do festival"
  ON public.notas FOR ALL TO authenticated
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

-- penalidades: idem
CREATE POLICY "Ver penalidades do festival"
  ON public.penalidades FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.festivais f
    WHERE f.id = festival_id
      AND (f.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  ));

CREATE POLICY "Gerenciar penalidades do festival"
  ON public.penalidades FOR ALL TO authenticated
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
