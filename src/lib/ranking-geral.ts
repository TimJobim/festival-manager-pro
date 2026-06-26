// =====================================================
// Ranking Geral Cross-Festival (Art. 47 e 48 FEQUAJUCE)
// Calcula a média de cada quadrilha considerando todos
// os festivais, aplica critérios de fase 1 e 2, e
// distribui vagas conforme regulamento.
// =====================================================

import {
  type MacroRegiao,
  type CategoriaRegiao,
  getRegiao,
  getCategoriaRegiao,
  getMinimoFestivais,
  MACRO_REGIOES,
  VAGAS_ADULTA_TECNICA,
  VAGAS_INFANTIL,
} from "./regioes-ceara";
import {
  construirEspelho,
  processarRanking,
  getJuradosAtivos,
  type Nota,
  type Penalidade,
} from "./fequajuce";
import { QUADRILHAS_ADULTA, QUADRILHAS_INFANTIL } from "./quadrilhas-cadastradas";

// ----- Types -----

export type FestivalComDados = {
  id: string;
  nome: string;
  cidade: string;
  categoria: string; // "Adulta" | "Infantil"
  j1: string | null;
  j2: string | null;
  j3: string | null;
  j4: string | null;
  j5: string | null;
};

export type NotaFestival = {
  festivalNome: string;
  festivalId: string;
  totalValido: number;
};

export type TipoVaga = "regional" | "tecnica" | "suplente";

export type RankingGeralEntry = {
  posicao: number;
  quadrilha: string; // Nome completo "NOME - CIDADE"
  cidade: string;
  regiao: MacroRegiao | null;
  categoriaRegiao: CategoriaRegiao | null;
  festivaisParticipados: number;
  minimoExigido: number;
  qualificada: boolean; // atende a Fase 1
  notasPorFestival: NotaFestival[];
  notasUsadas: number[]; // as N melhores notas usadas no cálculo
  media: number;
  tipoVaga: TipoVaga;
};

// ----- Engine -----

export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove acentos
    .toUpperCase()
    .trim()
    .replace(/\s+/g, " "); // Trata múltiplos espaços
}

const PREFIXOS_IGNORADOS = /^(QUADRILHA JUNINA |QUADRILHA |JUNINA |ARRAIA |ARRAIAL |CIA DE DANCA |CIA JUNINA |CIA |GRUPO DE TRADICOES CEARENSES |GRUPO FOLCLORICO |GRUPO )/g;

function cleanNameForMatch(name: string): string {
  // Normalize and remove all non-alphanumeric (except spaces) for a pure comparison
  let cleaned = normalizeName(name);
  cleaned = cleaned.replace(PREFIXOS_IGNORADOS, "").trim();
  return cleaned;
}

/**
 * Tenta encontrar a quadrilha na lista oficial do sistema.
 * Remove prefixos comuns apenas para a comparação, garantindo o nome oficial.
 */
export function resolverQuadrilha(
  rawName: string,
  festivalCity: string,
  categoria: "Adulta" | "Infantil"
): { nomeOriginal: string; cidade: string; idUnico: string } {
  const parts = rawName.split(" - ");
  const extractedName = parts[0];
  const extractedCity = parts.length > 1 ? parts[parts.length - 1].trim() : festivalCity;

  const cleanedInputName = cleanNameForMatch(extractedName);
  const normalizedInputCity = normalizeName(extractedCity);

  const listaOficial = categoria === "Adulta" ? QUADRILHAS_ADULTA : QUADRILHAS_INFANTIL;

  // 1. Tentar match exato do nome limpo
  const matches = listaOficial.filter((q) => cleanNameForMatch(q.nome) === cleanedInputName);

  if (matches.length === 1) {
    // Match perfeito e único
    return {
      nomeOriginal: matches[0].nome,
      cidade: matches[0].cidade,
      idUnico: `${normalizeName(matches[0].nome)} - ${normalizeName(matches[0].cidade)}`,
    };
  } else if (matches.length > 1) {
    // Nomes repetidos na oficial (ex: FLOR DO SERTÃO). Desempatar pela cidade!
    const matchComCidade = matches.find((q) => normalizeName(q.cidade) === normalizedInputCity);
    if (matchComCidade) {
      return {
        nomeOriginal: matchComCidade.nome,
        cidade: matchComCidade.cidade,
        idUnico: `${normalizeName(matchComCidade.nome)} - ${normalizeName(matchComCidade.cidade)}`,
      };
    }
  }

  // Fallback: não achou na lista oficial ou não conseguiu desempatar
  const fallbackName = normalizeName(extractedName);
  return {
    nomeOriginal: rawName, // Mantém como foi digitado para não perder a informação original
    cidade: extractedCity,
    idUnico: `${fallbackName} - ${normalizedInputCity}`,
  };
}

/**
 * Calcula o ranking geral para uma categoria (Adulta ou Infantil).
 *
 * @param festivais Lista de todos os festivais da categoria
 * @param notasPorFestival Map: festivalId → Nota[]
 * @param penalidadesPorFestival Map: festivalId → Penalidade[]
 * @param categoriaConcurso "Adulta" ou "Infantil"
 */
export function calcularRankingGeral(
  festivais: FestivalComDados[],
  notasPorFestival: Map<string, Nota[]>,
  penalidadesPorFestival: Map<string, Penalidade[]>,
  categoriaConcurso: "Adulta" | "Infantil",
): RankingGeralEntry[] {
  // 1. Para cada festival, calcular o ranking de QUADRILHA e extrair totalValido por grupo
  const quadrilhaNotas = new Map<
    string,
    { nomeOriginal: string; cidade: string; festivais: NotaFestival[] }
  >();

  for (const fest of festivais) {
    const notas = notasPorFestival.get(fest.id) ?? [];
    const penalidades = penalidadesPorFestival.get(fest.id) ?? [];
    const jurados = getJuradosAtivos(fest);

    if (notas.length === 0 || jurados.length === 0) continue;

    const espelho = construirEspelho(notas, jurados);
    const ranking = processarRanking(espelho, "QUADRILHA", penalidades);

    for (const r of ranking) {
      const resolvida = resolverQuadrilha(r.quadrilha, fest.cidade, categoriaConcurso);
      const chaveUnica = resolvida.idUnico;

      if (!quadrilhaNotas.has(chaveUnica)) {
        quadrilhaNotas.set(chaveUnica, {
          nomeOriginal: resolvida.nomeOriginal,
          cidade: resolvida.cidade,
          festivais: [],
        });
      }
      quadrilhaNotas.get(chaveUnica)!.festivais.push({
        festivalNome: fest.nome,
        festivalId: fest.id,
        totalValido: r.totalValido,
      });
    }
  }

  // 2. Para cada quadrilha, calcular a média conforme Art. 47 Fase 2
  const entries: RankingGeralEntry[] = [];

  for (const [quadrilhaNorm, dados] of quadrilhaNotas) {
    const quadrilha = dados.nomeOriginal;
    const regiao = getRegiao(dados.cidade);
    const categoriaRegiao = regiao ? getCategoriaRegiao(regiao) : null;
    const minimo = categoriaRegiao
      ? getMinimoFestivais(categoriaConcurso, categoriaRegiao)
      : getMinimoFestivais(categoriaConcurso, "Interior");

    const participados = dados.festivais.length;
    const qualificada = participados >= minimo;

    // Art. 47 Fase 2: Calcular média
    let notasUsadas: number[] = [];
    let media = 0;

    if (qualificada) {
      const todasNotas = dados.festivais.map((f) => f.totalValido);

      if (participados === minimo) {
        // Soma todas as notas e divide pela quantidade
        notasUsadas = [...todasNotas];
      } else {
        // Seleciona as N melhores notas (N = mínimo exigido)
        const sorted = [...todasNotas].sort((a, b) => b - a);
        notasUsadas = sorted.slice(0, minimo);
      }

      const soma = notasUsadas.reduce((a, b) => a + b, 0);
      // Casas decimais: tantas quanto necessárias para desempate
      media = soma / notasUsadas.length;
    }

    entries.push({
      posicao: 0,
      quadrilha,
      cidade: dados.cidade,
      regiao,
      categoriaRegiao,
      festivaisParticipados: participados,
      minimoExigido: minimo,
      qualificada,
      notasPorFestival: dados.festivais,
      notasUsadas,
      media,
      tipoVaga: "suplente",
    });
  }

  // 3. Ordenar por média decrescente (qualificadas primeiro)
  entries.sort((a, b) => {
    // Qualificadas primeiro
    if (a.qualificada !== b.qualificada) return a.qualificada ? -1 : 1;
    // Maior média primeiro
    if (b.media !== a.media) return b.media - a.media;
    // Desempate: maior número de festivais participados
    return b.festivaisParticipados - a.festivaisParticipados;
  });

  // 4. Distribuir vagas conforme Art. 48
  distribuirVagas(entries, categoriaConcurso);

  // 5. Atribuir posições
  let pos = 0;
  let lastMedia = -1;
  let lastFestivais = -1;
  for (const entry of entries) {
    if (!entry.qualificada) {
      entry.posicao = 0; // Não classificada
      continue;
    }
    if (entry.media !== lastMedia || entry.festivaisParticipados !== lastFestivais) {
      pos++;
      lastMedia = entry.media;
      lastFestivais = entry.festivaisParticipados;
    }
    entry.posicao = pos;
  }

  return entries;
}

/**
 * Distribui vagas conforme Art. 48 do regulamento.
 */
function distribuirVagas(
  entries: RankingGeralEntry[],
  categoria: "Adulta" | "Infantil",
) {
  // Só distribui para qualificadas
  const qualificadas = entries.filter((e) => e.qualificada);

  if (categoria === "Adulta") {
    distribuirVagasAdulta(qualificadas);
  } else {
    distribuirVagasInfantil(qualificadas);
  }
}

/**
 * Art. 48 I — Adulta: 30 vagas
 * a) 15 vagas por macrorregião (1 por região)
 * b) 15 vagas por critério técnico (maiores médias restantes)
 */
function distribuirVagasAdulta(qualificadas: RankingGeralEntry[]) {
  // a) 1 vaga por macrorregião — a quadrilha com maior média de cada região
  const vagasRegionais = new Set<string>();

  for (const regiao of MACRO_REGIOES) {
    const candidata = qualificadas.find(
      (e) => e.regiao === regiao && !vagasRegionais.has(`${e.quadrilha}-${e.cidade}`),
    );
    if (candidata) {
      candidata.tipoVaga = "regional";
      vagasRegionais.add(`${candidata.quadrilha}-${candidata.cidade}`);
    }
  }

  // b) 15 vagas por critério técnico
  let vagasTecnicas = 0;
  // Vagas regionais não preenchidas são redistribuídas (Parágrafo único)
  const vagasRegionaisPreenchidas = vagasRegionais.size;
  const vagasRegionaisNaoPreenchidas = MACRO_REGIOES.length - vagasRegionaisPreenchidas;
  const totalTecnicas = VAGAS_ADULTA_TECNICA + vagasRegionaisNaoPreenchidas;

  for (const entry of qualificadas) {
    if (vagasTecnicas >= totalTecnicas) break;
    if (entry.tipoVaga === "regional") continue; // já tem vaga
    entry.tipoVaga = "tecnica";
    vagasTecnicas++;
  }
}

/**
 * Art. 48 II — Infantil: 10 vagas
 * a) Capital: 5 vagas
 * b) Região Metropolitana: 3 vagas
 * c) Demais regiões do Interior: 2 vagas
 * Parágrafo único: vagas não preenchidas vão para a melhor média na sequência.
 */
function distribuirVagasInfantil(qualificadas: RankingGeralEntry[]) {
  const vagasAtribuidas = new Set<string>();
  const contadorPorCategoria: Record<string, number> = {
    Capital: 0,
    "Região Metropolitana": 0,
    Interior: 0,
  };

  // Distribui vagas por categoria de região
  for (const entry of qualificadas) {
    const catRegiao = entry.categoriaRegiao ?? "Interior";
    const max = VAGAS_INFANTIL[catRegiao] ?? 2;

    if (contadorPorCategoria[catRegiao] < max && !vagasAtribuidas.has(`${entry.quadrilha}-${entry.cidade}`)) {
      entry.tipoVaga = "regional"; // Para infantil, todas as vagas são "regionais" (por grupo de regiões)
      vagasAtribuidas.add(`${entry.quadrilha}-${entry.cidade}`);
      contadorPorCategoria[catRegiao]++;
    }
  }

  // Parágrafo único: vagas não preenchidas
  const totalPreenchidas =
    contadorPorCategoria["Capital"] +
    contadorPorCategoria["Região Metropolitana"] +
    contadorPorCategoria["Interior"];

  const vagasRestantes =
    (VAGAS_INFANTIL["Capital"] ?? 5) +
    (VAGAS_INFANTIL["Região Metropolitana"] ?? 3) +
    (VAGAS_INFANTIL["Interior"] ?? 2) -
    totalPreenchidas;

  if (vagasRestantes > 0) {
    let extras = 0;
    for (const entry of qualificadas) {
      if (extras >= vagasRestantes) break;
      if (vagasAtribuidas.has(`${entry.quadrilha}-${entry.cidade}`)) continue;
      entry.tipoVaga = "tecnica"; // Vaga redistribuída
      vagasAtribuidas.add(`${entry.quadrilha}-${entry.cidade}`);
      extras++;
    }
  }
}
