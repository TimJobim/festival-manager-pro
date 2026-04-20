import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Nota, Penalidade } from "@/lib/fequajuce";
import { getJuradosAtivos } from "@/lib/fequajuce";

export type Festival = {
  id: string;
  user_id: string;
  nome: string;
  cidade: string;
  categoria: string;
  data_inicio: string;
  data_fim: string;
  presidente: string | null;
  j1: string | null;
  j2: string | null;
  j3: string | null;
  j4: string | null;
};

export type Quadrilha = {
  id: string;
  festival_id: string;
  nome: string;
  cidade: string;
  data_apresentacao: string;
};

export function useFestivalData(festivalId: string) {
  const [festival, setFestival] = useState<Festival | null>(null);
  const [quadrilhas, setQuadrilhas] = useState<Quadrilha[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [penalidades, setPenalidades] = useState<Penalidade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const [{ data: f, error: fe }, { data: q }, { data: n }, { data: p }] =
      await Promise.all([
        supabase.from("festivais").select("*").eq("id", festivalId).maybeSingle(),
        supabase.from("quadrilhas").select("*").eq("festival_id", festivalId).order("nome"),
        supabase.from("notas").select("*").eq("festival_id", festivalId),
        supabase.from("penalidades").select("*").eq("festival_id", festivalId),
      ]);
    if (fe || !f) {
      setError(fe?.message ?? "Festival não encontrado");
      setLoading(false);
      return;
    }
    setFestival(f as Festival);
    setQuadrilhas((q ?? []) as Quadrilha[]);
    setNotas((n ?? []) as Nota[]);
    setPenalidades((p ?? []) as Penalidade[]);
    setLoading(false);
  }, [festivalId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const jurados = festival ? getJuradosAtivos(festival) : [];

  return {
    festival,
    quadrilhas,
    notas,
    penalidades,
    jurados,
    loading,
    error,
    reload,
    setFestival,
    setQuadrilhas,
    setNotas,
    setPenalidades,
  };
}
