import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Nota, Penalidade } from "@/lib/fequajuce";
import { getJuradosAtivos } from "@/lib/fequajuce";
import type { NotaRpf } from "@/components/festival/AbaRPF";

export type Festival = {
  id: string;
  user_id: string;
  nome: string;
  cidade: string;
  categoria: string;
  data_inicio: string;
  data_fim: string;
  observacoes: string | null;
  presidente: string | null;
  j1: string | null;
  j2: string | null;
  j3: string | null;
  j4: string | null;
  j5: string | null;
  locked?: boolean;
};

export type Quadrilha = {
  id: string;
  festival_id: string;
  nome: string;
  cidade: string;
  data_apresentacao: string;
  created_at: string;
};

export function useFestivalData(slug: string) {
  const [festival, setFestival] = useState<Festival | null>(null);
  const [quadrilhas, setQuadrilhas] = useState<Quadrilha[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [penalidades, setPenalidades] = useState<Penalidade[]>([]);
  const [notasRpf, setNotasRpf] = useState<NotaRpf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialLoaded = useRef(false);

  const reload = useCallback(async () => {
    // Só mostra "Carregando festival..." no primeiro carregamento.
    // Reloads subsequentes (após salvar notas) atualizam silenciosamente
    // para evitar flash de loading que desmonta os componentes.
    if (!initialLoaded.current) {
      setLoading(true);
    }

    // 1. Fetch festival by slug
    const { data: f, error: fe } = await supabase
      .from("festivais")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (fe || !f) {
      setError(fe?.message ?? "Festival não encontrado");
      setLoading(false);
      return;
    }

    const festivalId = f.id;

    // 2. Fetch related data using the festival's UUID
    // Supabase PostgREST retorna no máximo 1000 linhas por padrão.
    // Com até 40 quadrilhas × 24 subquesitos × 5 jurados = 4800 notas,
    // precisamos de um limit explícito para não truncar silenciosamente.
    const [{ data: q }, { data: n }, { data: p }, { data: rpf }] = await Promise.all([
      supabase.from("quadrilhas").select("*").eq("festival_id", festivalId).order("created_at").limit(200),
      supabase.from("notas").select("*").eq("festival_id", festivalId).limit(10000),
      supabase.from("penalidades").select("*").eq("festival_id", festivalId).limit(200),
      supabase.from("notas_rpf").select("*").eq("festival_id", festivalId).limit(500),
    ]);

    setFestival(f as Festival);
    setQuadrilhas((q ?? []) as Quadrilha[]);
    setNotas((n ?? []) as Nota[]);
    setPenalidades((p ?? []) as Penalidade[]);
    setNotasRpf((rpf ?? []) as NotaRpf[]);
    setLoading(false);
    initialLoaded.current = true;
  }, [slug]);

  useEffect(() => {
    // Reseta quando muda de festival (slug diferente)
    initialLoaded.current = false;
    setLoading(true);
    reload();
  }, [reload]);

  const jurados = festival ? getJuradosAtivos(festival) : [];

  return {
    festival,
    quadrilhas,
    notas,
    penalidades,
    notasRpf,
    jurados,
    loading,
    error,
    reload,
    setFestival,
    setQuadrilhas,
    setNotas,
    setPenalidades,
    setNotasRpf,
  };
}
