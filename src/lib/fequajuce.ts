// =====================================================
// Lógica de apuração FEQUAJUCE
// Portada do código Streamlit original
// =====================================================

export const ORDEM_SUBQUESITOS: Record<string, string[]> = {
  QUADRILHA: [
    "Casamento",
    "Temática",
    "Coreografia",
    "Evolução",
    "Harmonia",
    "Animação",
    "Figurino",
    "Repertório",
  ],
  "CASAL DE NOIVOS": [
    "Desenvoltura",
    "Interpretação",
    "Animação",
    "Figurino",
    "Jocosidade",
    "Integração",
  ],
  MARCADOR: [
    "Liderança",
    "Desenvoltura",
    "Animação",
    "Figurino",
    "Integração",
  ],
  "RAINHA/PRINCESA": [
    "Desenvoltura",
    "Animação",
    "Figurino",
    "Jocosidade",
    "Integração",
  ],
};

export const CATEGORIAS = Object.keys(ORDEM_SUBQUESITOS);

export type Nota = {
  id?: string;
  festival_id: string;
  grupo: string;
  jurado: string;
  categoria: string;
  subcategoria: string;
  nota: number;
};

export type Penalidade = {
  festival_id: string;
  grupo: string;
  pontos: number;
  destaque_marcador?: boolean;
  destaque_rainha?: boolean;
  destaque_noivos?: boolean;
};

// Linha do espelho consolidado: subcategoria x jurados, mais soma válida/bruta/descarte
export type EspelhoLinha = {
  grupo: string;
  categoria: string;
  subcategoria: string;
  notas: Record<string, number | undefined>; // jurado -> nota
  somaBruta: number;
  somaValida: number;
  descarte: number | null;
  descarteJurado: string | null; // jurado que tem a nota descartada (em caso de empate, o primeiro)
  descarteMaior?: number | null;
  descarteMaiorJurado?: string | null;
};

export function r1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Calcula soma bruta, soma válida (descartando a menor de 4) e o valor descartado.
 * Se houver apenas 3 jurados, completa com 0 (mantém regra original).
 * Retorna também qual jurado tem a nota descartada (em caso de empate, o primeiro).
 */
export function calcTotaisLinha(
  notasDosJurados: Array<number | undefined>,
  jurados: string[],
  numJuradosAtivos: number
): { somaBruta: number; somaValida: number; descarte: number | null; descarteJurado: string | null; descarteMaior?: number | null; descarteMaiorJurado?: string | null } {
  const notasComIndice = notasDosJurados
    .map((n, i) => ({ nota: n, jurado: jurados[i] }))
    .filter((x): x is { nota: number; jurado: string } => typeof x.nota === "number");
  
  const somaBruta = r1(notasComIndice.reduce((a, b) => a + b.nota, 0));
  
  if (numJuradosAtivos === 5) {
    if (notasComIndice.length < 5) {
      return { somaBruta, somaValida: somaBruta, descarte: null, descarteJurado: null, descarteMaior: null, descarteMaiorJurado: null };
    }
    
    // Encontra a menor nota e a maior nota
    const sorted = [...notasComIndice].sort((a, b) => a.nota - b.nota);
    const menorObj = sorted[0];
    const maiorObj = sorted[sorted.length - 1];
    
    const validas = sorted.slice(1, -1);
    const somaValida = r1(validas.reduce((a, b) => a + b.nota, 0));
    
    return {
      somaBruta,
      somaValida,
      descarte: menorObj.nota,
      descarteJurado: menorObj.jurado,
      descarteMaior: maiorObj.nota,
      descarteMaiorJurado: maiorObj.jurado
    };
  }

  if (numJuradosAtivos === 3) {
    notasComIndice.push({ nota: 0, jurado: "ZERO" });
  }
  
  if (notasComIndice.length < 4) {
    return { somaBruta, somaValida: somaBruta, descarte: null, descarteJurado: null };
  }
  
  // Encontra a menor nota
  const menor = Math.min(...notasComIndice.map((x) => x.nota));
  
  // Em caso de empate, pega o primeiro jurado com essa nota
  const linhaDescarte = notasComIndice.find((x) => x.nota === menor);
  
  const somaValida = r1(somaBruta - menor);
  return { 
    somaBruta, 
    somaValida, 
    descarte: menor,
    descarteJurado: linhaDescarte?.jurado ?? null
  };
}

/**
 * Constrói o espelho consolidado a partir das notas brutas.
 */
export function construirEspelho(
  notas: Nota[],
  jurados: string[]
): EspelhoLinha[] {
  // Agrupa por grupo+categoria+subcategoria
  const map = new Map<string, EspelhoLinha>();
  for (const n of notas) {
    const key = `${n.grupo}||${n.categoria}||${n.subcategoria}`;
    if (!map.has(key)) {
      map.set(key, {
        grupo: n.grupo,
        categoria: n.categoria,
        subcategoria: n.subcategoria,
        notas: {},
        somaBruta: 0,
        somaValida: 0,
        descarte: null,
        descarteJurado: null,
        descarteMaior: null,
        descarteMaiorJurado: null,
      });
    }
    const linha = map.get(key)!;
    linha.notas[n.jurado] = n.nota;
  }

  // Calcula totais
  for (const linha of map.values()) {
    const arr = jurados.map((j) => linha.notas[j]);
    const { somaBruta, somaValida, descarte, descarteJurado, descarteMaior, descarteMaiorJurado } = calcTotaisLinha(arr, jurados, jurados.length);
    linha.somaBruta = somaBruta;
    linha.somaValida = somaValida;
    linha.descarte = descarte;
    linha.descarteJurado = descarteJurado;
    linha.descarteMaior = descarteMaior;
    linha.descarteMaiorJurado = descarteMaiorJurado;
  }

  return Array.from(map.values());
}

export type RankingLinha = {
  posicao: number;
  quadrilha: string;
  totalValido: number;
  penalidade?: number;
  totalBruto?: number;
  subnotas: Record<string, number>;
  desempate: string;
  // Para QUADRILHA com critérios extras
  desempateNoivos?: number;
  brutoNoivos?: number;
  desempateMarcador?: number;
  brutoMarcador?: number;
  desempateRainha?: number;
  brutoRainha?: number;
  totalBrutoGeral?: number;
  posicaoQuadrilha?: number;
};

/**
 * Calcula totais por grupo para todas as categorias (usado no desempate de QUADRILHA).
 */
function calcularGlobaisDesempate(espelho: EspelhoLinha[]) {
  const validos: Record<string, Record<string, number>> = {}; // grupo -> categoria -> total
  const brutos: Record<string, Record<string, number>> = {};
  const totalBrutoGeral: Record<string, number> = {};

  for (const linha of espelho) {
    if (!validos[linha.grupo]) validos[linha.grupo] = {};
    if (!brutos[linha.grupo]) brutos[linha.grupo] = {};
    validos[linha.grupo][linha.categoria] = r1(
      (validos[linha.grupo][linha.categoria] || 0) + linha.somaValida
    );
    brutos[linha.grupo][linha.categoria] = r1(
      (brutos[linha.grupo][linha.categoria] || 0) + linha.somaBruta
    );
    totalBrutoGeral[linha.grupo] = r1(
      (totalBrutoGeral[linha.grupo] || 0) + linha.somaBruta
    );
  }

  return { validos, brutos, totalBrutoGeral };
}

/**
 * Compara dois grupos por critérios sequenciais. Retorna >0 se a deve vir antes de b.
 */
function compararPorCriterios(
  vals: number[][],
  i: number,
  j: number
): number {
  for (const arr of vals) {
    if (arr[i] !== arr[j]) return arr[j] - arr[i];
  }
  return 0;
}

/**
 * Processa o ranking de uma categoria com regras de desempate (Art. 36, 37, 38).
 */
export function processarRanking(
  espelho: EspelhoLinha[],
  categoria: string,
  penalidades: Penalidade[],
  quadrilhaPosicoes?: Record<string, number>
): RankingLinha[] {
  const subOrdem = ORDEM_SUBQUESITOS[categoria];
  const linhas = espelho.filter((l) => l.categoria === categoria);
  if (linhas.length === 0) return [];

  // Agrupa por quadrilha -> subcategoria -> somaValida/Bruta
  const porGrupo = new Map<
    string,
    {
      subnotas: Record<string, number>;
      totalBruto: number;
    }
  >();

  for (const l of linhas) {
    if (!porGrupo.has(l.grupo)) {
      porGrupo.set(l.grupo, { subnotas: {}, totalBruto: 0 });
    }
    const g = porGrupo.get(l.grupo)!;
    g.subnotas[l.subcategoria] = l.somaValida;
    g.totalBruto = r1(g.totalBruto + l.somaBruta);
  }

  const penMap = new Map<string, Penalidade>(
    penalidades.map((p) => [p.grupo, p])
  );
  const globais = calcularGlobaisDesempate(espelho);

  const grupos = Array.from(porGrupo.keys());
  const dados = grupos.map((g) => {
    const sub = porGrupo.get(g)!.subnotas;
    const somaInicial = r1(
      subOrdem.reduce((acc, s) => acc + (sub[s] || 0), 0)
    );

    const penObj = penMap.get(g);
    const pontosBase = penObj?.pontos || 0;
    const pm = penObj?.destaque_marcador ? 1.0 : 0.0;
    const pr = penObj?.destaque_rainha ? 1.0 : 0.0;
    const pn = penObj?.destaque_noivos ? 1.0 : 0.0;

    let penalidadeCategoria = 0;
    if (categoria === "QUADRILHA") {
      penalidadeCategoria = pontosBase + pm + pr + pn;
    } else if (categoria === "MARCADOR") {
      penalidadeCategoria = pm;
    } else if (categoria === "RAINHA/PRINCESA") {
      penalidadeCategoria = pr;
    } else if (categoria === "CASAL DE NOIVOS") {
      penalidadeCategoria = pn;
    }

    const totalValido = r1(somaInicial - penalidadeCategoria);

    const linha: RankingLinha = {
      posicao: 0,
      quadrilha: g,
      totalValido,
      penalidade: penalidadeCategoria > 0 ? penalidadeCategoria : undefined,
      totalBruto: porGrupo.get(g)!.totalBruto,
      subnotas: sub,
      desempate: "",
    };

    if (categoria === "QUADRILHA") {
      linha.desempateNoivos = globais.validos[g]?.["CASAL DE NOIVOS"] || 0;
      linha.brutoNoivos = globais.brutos[g]?.["CASAL DE NOIVOS"] || 0;
      linha.desempateMarcador = globais.validos[g]?.["MARCADOR"] || 0;
      linha.brutoMarcador = globais.brutos[g]?.["MARCADOR"] || 0;
      linha.desempateRainha = globais.validos[g]?.["RAINHA/PRINCESA"] || 0;
      linha.brutoRainha = globais.brutos[g]?.["RAINHA/PRINCESA"] || 0;
      linha.totalBrutoGeral = globais.totalBrutoGeral[g] || 0;
    } else {
      linha.posicaoQuadrilha = quadrilhaPosicoes ? (quadrilhaPosicoes[g] ?? 999) : 999;
    }

    return linha;
  });

  // Ordenação por critérios em sequência
  // Critérios: TOTAL VÁLIDO -> cada subquesito (na ordem) -> [extras quadrilha] -> Total Bruto
  const criteriosNomes: string[] = ["TOTAL VÁLIDO", ...subOrdem];
  const criteriosVals: number[][] = [
    dados.map((d) => d.totalValido),
    ...subOrdem.map((s) => dados.map((d) => d.subnotas[s] || 0)),
  ];

  if (categoria === "QUADRILHA") {
    criteriosNomes.push(
      "Desemp: Noivos",
      "Bruto: Noivos",
      "Desemp: Marcador",
      "Bruto: Marcador",
      "Desemp: Rainha",
      "Bruto: Rainha",
      "TOTAL BRUTO GERAL"
    );
    criteriosVals.push(
      dados.map((d) => d.desempateNoivos || 0),
      dados.map((d) => d.brutoNoivos || 0),
      dados.map((d) => d.desempateMarcador || 0),
      dados.map((d) => d.brutoMarcador || 0),
      dados.map((d) => d.desempateRainha || 0),
      dados.map((d) => d.brutoRainha || 0),
      dados.map((d) => d.totalBrutoGeral || 0)
    );
  } else {
    criteriosNomes.push("Total Bruto", "Melhor Quadrilha");
    criteriosVals.push(
      dados.map((d) => d.totalBruto || 0),
      dados.map((d) => 1000 - (d.posicaoQuadrilha ?? 999))
    );
  }

  const indices = dados.map((_, i) => i);
  indices.sort((a, b) => compararPorCriterios(criteriosVals, a, b));

  // Posição com ranking DENSO: empates compartilham posição,
  // próximo distinto recebe posição + 1 (ex: 1, 1, 2, 3 — sem pular números)
  const ordenados: RankingLinha[] = [];
  let pos = 0;
  let lastTuple = "";
  indices.forEach((idx) => {
    const tuple = criteriosVals.map((arr) => arr[idx]).join("|");
    if (tuple !== lastTuple) {
      pos = pos + 1;
      lastTuple = tuple;
    }
    ordenados.push({ ...dados[idx], posicao: pos });
  });

  // Marca razão do desempate
  for (let x = 1; x < ordenados.length; x++) {
    const idxAtual = indices[x];
    const idxAnt = indices[x - 1];
    if (criteriosVals[0][idxAnt] === criteriosVals[0][idxAtual]) {
      for (let c = 1; c < criteriosNomes.length; c++) {
        if (criteriosVals[c][idxAnt] !== criteriosVals[c][idxAtual]) {
          const nome = criteriosNomes[c];
          let txt = "";
          if (subOrdem.includes(nome)) txt = `${nome} (Art. 36)`;
          else if (nome.startsWith("Desemp:"))
            txt = `${nome.replace("Desemp: ", "")} (Art. 36 P.Ú.)`;
          else if (nome.startsWith("Bruto:"))
            txt = `${nome.replace("Bruto: ", "")} Bruto (Art. 36 P.Ú.)`;
          else if (nome === "TOTAL BRUTO GERAL")
            txt = "Soma Bruta Geral (Art. 37)";
          else if (nome === "Total Bruto") txt = "Soma Bruta (Art. 38)";
          else if (nome === "Melhor Quadrilha") txt = "Melhor Quadrilha (Art. 39)";
          ordenados[x - 1].desempate = txt;
          break;
        }
      }
    }
  }

  return ordenados;
}

export function getJuradosAtivos(festival: {
  j1?: string | null;
  j2?: string | null;
  j3?: string | null;
  j4?: string | null;
  j5?: string | null;
}): string[] {
  return [festival.j1, festival.j2, festival.j3, festival.j4, festival.j5].filter(
    (j): j is string => !!j && j.trim() !== ""
  );
}

export function formatDateBR(d: string | Date): string {
  const date = typeof d === "string" ? new Date(d + "T12:00:00") : d;
  if (isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pt-BR");
}

export function dateToISO(d: Date): string {
  return d.toISOString().split("T")[0];
}

export function getQuadrilhaBaseNome(nome: string, cidade: string): string {
  const nomeLimpo = nome.trim();
  const cidadeLimpa = cidade.trim();
  if (!cidadeLimpa) return nomeLimpo;

  const sufixo = ` - ${cidadeLimpa}`;
  return nomeLimpo.endsWith(sufixo)
    ? nomeLimpo.slice(0, -sufixo.length).trim()
    : nomeLimpo;
}

export function getQuadrilhaLabel({ nome, cidade }: { nome: string; cidade: string }): string {
  const base = getQuadrilhaBaseNome(nome, cidade);
  const cidadeLimpa = cidade.trim();
  return cidadeLimpa ? `${base} - ${cidadeLimpa}` : base;
}
