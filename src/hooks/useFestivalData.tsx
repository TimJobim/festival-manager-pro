import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Nota, Penalidade } from "@/lib/fequajuce";
import { getJuradosAtivos } from "@/lib/fequajuce";
import type { NotaRpf } from "@/components/festival/AbaRPF";

export type TableName = keyof Database["public"]["Tables"];

/**
 * Busca TODOS os registros de uma tabela paginando em lotes de PAGE_SIZE.
 * O Supabase free tier limita cada request a 1000 linhas (max-rows do PostgREST).
 * Esta função faz requests sequenciais com .range() até esgotar os resultados.
 */
const PAGE_SIZE = 1000;

export async function fetchAllRows<T>(
  table: TableName,
  filters: { column: string; value: string }[],
  orderBy?: string,
): Promise<T[]> {
  const all: T[] = [];
  let from = 0;

  while (true) {
    let query = supabase.from(table).select("*");
    for (const f of filters) {
      query = query.eq(f.column, f.value);
    }
    if (orderBy) {
      query = query.order(orderBy).order("id");
    } else {
      query = query.order("id");
    }
    query = query.range(from, from + PAGE_SIZE - 1);

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as T[];
    all.push(...rows);

    // Se retornou menos que PAGE_SIZE, não há mais páginas
    if (rows.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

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
    const festivalFilter = [{ column: "festival_id", value: festivalId }];

    // 2. Fetch related data using the festival's UUID
    // Usa fetchAllRows para paginar automaticamente e superar o limite de
    // 1000 linhas do PostgREST (Supabase free tier).
    // Com 40 quadrilhas × 24 subquesitos × 5 jurados = 4800 notas.
    const [q, n, p, rpf] = await Promise.all([
      fetchAllRows<Quadrilha>("quadrilhas", festivalFilter, "created_at"),
      fetchAllRows<Nota>("notas", festivalFilter),
      fetchAllRows<Penalidade>("penalidades", festivalFilter),
      fetchAllRows<NotaRpf>("notas_rpf", festivalFilter),
    ]);

    setFestival(f as Festival);
    setQuadrilhas(q);
    setNotas(n);
    setPenalidades(p);
    setNotasRpf(rpf);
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
