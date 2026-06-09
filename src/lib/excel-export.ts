// =====================================================
// Exportação Excel — Resultados Oficiais + Auditoria
// =====================================================
import * as XLSX from "xlsx-js-style";
import {
  ORDEM_SUBQUESITOS,
  type EspelhoLinha,
  type Nota,
  type Penalidade,
  type RankingLinha,
} from "./fequajuce";
import {
  RPF_CATEGORIAS_GRUPO,
  RPF_CATEGORIAS_COMISSAO,
  type NotaRpf,
} from "@/components/festival/AbaRPF";

type FestivalInfo = {
  nome: string;
  cidade: string;
  categoria: string;
  data_inicio: string;
  data_fim: string;
  presidente: string;
};

const HEADER_STYLE = {
  font: { bold: true, sz: 14, color: { rgb: "000000" } },
  fill: { fgColor: { rgb: "D9D9D9" } },
};
const SUBHEADER_STYLE = {
  font: { bold: true, sz: 11 },
};
const TABLE_HEADER_STYLE = {
  font: { bold: true, color: { rgb: "FFFFFF" } },
  fill: { fgColor: { rgb: "8B0000" } },
  alignment: { horizontal: "center", vertical: "center" },
};
const GOLD_STYLE = {
  fill: { fgColor: { rgb: "FFD700" } },
  font: { bold: true },
};
const SILVER_STYLE = {
  fill: { fgColor: { rgb: "C0C0C0" } },
  font: { bold: true },
};
const BRONZE_STYLE = {
  fill: { fgColor: { rgb: "CD7F32" } },
  font: { bold: true, color: { rgb: "FFFFFF" } },
};

function safeCat(cat: string): string {
  return cat.replace(/[\[\]:*?/\\]/g, "_");
}

function autoFitWorksheetColumns(
  ws: XLSX.WorkSheet,
  startRow: number = 5,
  minWidth: number = 12,
  maxWidth: number = 60,
  padding: number = 3
) {
  if (!ws["!ref"]) return;
  const range = XLSX.utils.decode_range(ws["!ref"]);
  const colWidths: Record<number, number> = {};

  for (let r = startRow; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cellRef = XLSX.utils.encode_cell({ r, c });
      const cell = ws[cellRef];
      if (cell) {
        const valStr = cell.w || (cell.v !== undefined && cell.v !== null ? String(cell.v) : "");
        if (valStr.length > 0) {
          const lines = valStr.split("\n");
          const maxLineLen = Math.max(...lines.map((line: string) => line.length));
          colWidths[c] = Math.max(colWidths[c] || minWidth, maxLineLen + padding);
        }
      }
    }
  }

  const cols: { wch: number }[] = [];
  for (let c = range.s.c; c <= range.e.c; c++) {
    const width = colWidths[c] || minWidth;
    cols.push({ wch: Math.min(width, maxWidth) });
  }

  ws["!cols"] = cols;
}


function buildSheetWithHeader(
  info: FestivalInfo,
  rows: (string | number | null)[][],
  headerRow: string[],
  podiumCount: number
): XLSX.WorkSheet {
  const allRows: (string | number | null)[][] = [
    ["FEQUAJUCE - FEDERAÇÃO DE QUADRILHAS JUNINAS DO CEARÁ"],
    [`Festival: ${info.nome} | Cidade: ${info.cidade} | Categoria: ${info.categoria}`],
    [`Data de realização: de ${info.data_inicio} a ${info.data_fim}`],
    [`Nome do presidente: ${info.presidente}`],
    [],
    headerRow,
    ...rows,
  ];

  const ws = XLSX.utils.aoa_to_sheet(allRows);

  // Estilos cabeçalho
  const headerCells = ["A1", "A2", "A3", "A4"];
  headerCells.forEach((c, idx) => {
    if (ws[c]) ws[c].s = idx === 0 ? HEADER_STYLE : SUBHEADER_STYLE;
  });

  // Cabeçalho da tabela (linha 6, índice 5)
  for (let c = 0; c < headerRow.length; c++) {
    const cell = XLSX.utils.encode_cell({ r: 5, c });
    if (ws[cell]) ws[cell].s = TABLE_HEADER_STYLE;
  }

  // Pódio
  for (let r = 0; r < rows.length; r++) {
    const pos = Number(rows[r][0]);
    let style: any = null;
    if (pos === 1 && pos <= podiumCount) style = GOLD_STYLE;
    else if (pos === 2 && podiumCount >= 2) style = SILVER_STYLE;
    else if (pos === 3 && podiumCount >= 3) style = BRONZE_STYLE;
    if (style) {
      for (let c = 0; c < headerRow.length; c++) {
        const cell = XLSX.utils.encode_cell({ r: 6 + r, c });
        if (ws[cell]) ws[cell].s = { ...(ws[cell].s || {}), ...style };
      }
    }
  }

  // Larguras automáticas
  autoFitWorksheetColumns(ws, 5);

  return ws;
}

export function exportarResultadosOficiais(
  info: FestivalInfo,
  resultadosPorCategoria: Record<string, RankingLinha[]>
): Blob {
  const wb = XLSX.utils.book_new();

  for (const [cat, ranking] of Object.entries(resultadosPorCategoria)) {
    if (ranking.length === 0) continue;

    const headers =
      cat === "QUADRILHA"
        ? ["Posição", "Quadrilha", "TOTAL VÁLIDO", "Penalidade", "Desempate"]
        : ["Posição", "Quadrilha", "TOTAL VÁLIDO", "Penalidade", "Desempate"];

    const rows = ranking.map((r) => {
      if (cat === "QUADRILHA") {
        return [
          r.posicao,
          r.quadrilha,
          r.totalValido.toFixed(1),
          (r.penalidade || 0).toFixed(1),
          r.desempate || "",
        ];
      }
      return [
        r.posicao,
        r.quadrilha,
        r.totalValido.toFixed(1),
        (r.penalidade || 0).toFixed(1),
        r.desempate || "",
      ];
    });

    const podium = cat === "QUADRILHA" ? 3 : 1;
    const ws = buildSheetWithHeader(info, rows, headers, podium);
    XLSX.utils.book_append_sheet(wb, ws, safeCat(cat).slice(0, 31));
  }

  const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  return new Blob([wbout], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function exportarAuditoria(
  info: FestivalInfo,
  resultadosPorCategoria: Record<string, RankingLinha[]>,
  espelho: EspelhoLinha[],
  notas: Nota[],
  penalidades: Penalidade[],
  jurados: string[],
  notasRpf: NotaRpf[] = [],
  observacoes: string = ""
): Blob {
  const wb = XLSX.utils.book_new();
  const headerCells = ["A1", "A2", "A3", "A4"];

  function addAuditHeader(rows: (string | number | null)[][], titulo: string): (string | number | null)[][] {
    return [
      ["FEQUAJUCE - Auditoria Oficial"],
      [`Festival: ${info.nome} | Categoria: ${info.categoria}`],
      [`Data: ${info.data_inicio} a ${info.data_fim}`],
      [`Presidente: ${info.presidente} | Relatório: ${titulo}`],
      [],
      ...rows,
    ];
  }

  // Classificação por categoria
  for (const [cat, ranking] of Object.entries(resultadosPorCategoria)) {
    if (ranking.length === 0) continue;
    const subOrdem = ORDEM_SUBQUESITOS[cat];
    const headers = ["Posição", "Quadrilha", "TOTAL VÁLIDO", ...subOrdem, "Penalidade", "Desempate"];

    const rows = ranking.map((r) => {
      const base: (string | number)[] = [
        r.posicao,
        r.quadrilha,
        r.totalValido.toFixed(1),
        ...subOrdem.map((s) => (r.subnotas[s] || 0).toFixed(1)),
        (r.penalidade || 0).toFixed(1),
        r.desempate || ""
      ];
      return base;
    });

    const all = addAuditHeader([headers, ...rows], `Classificação - ${cat}`);
    const ws = XLSX.utils.aoa_to_sheet(all);
    headerCells.forEach((c, idx) => {
      if (ws[c]) ws[c].s = idx === 0 ? HEADER_STYLE : SUBHEADER_STYLE;
    });
    for (let c = 0; c < headers.length; c++) {
      const cell = XLSX.utils.encode_cell({ r: 5, c });
      if (ws[cell]) ws[cell].s = TABLE_HEADER_STYLE;
    }
    autoFitWorksheetColumns(ws, 5);
    XLSX.utils.book_append_sheet(wb, ws, `Classif_${safeCat(cat).slice(0, 20)}`);
  }

  // Matriz de descartes
  const descarteHeaders = [
    "Grupo",
    "Categoria",
    "Subcategoria",
    ...jurados,
    "Descarte(s)",
    "Soma Bruta",
    "Soma Válida",
  ];
  const descarteRows: (string | number | null)[][] = [];
  const sortedEspelho = [...espelho].sort((a, b) => {
    if (a.grupo !== b.grupo) return a.grupo.localeCompare(b.grupo);
    return a.categoria.localeCompare(b.categoria);
  });
  let lastGrupo = "";
  for (const l of sortedEspelho) {
    if (lastGrupo && l.grupo !== lastGrupo) {
      descarteRows.push(descarteHeaders.map(() => null));
    }
    descarteRows.push([
      l.grupo,
      l.categoria,
      l.subcategoria,
      ...jurados.map((j) => l.notas[j] ?? null),
      l.descarteMaior !== null && l.descarteMaior !== undefined 
        ? `${l.descarte} e ${l.descarteMaior}` 
        : l.descarte,
      l.somaBruta,
      l.somaValida,
    ]);
    lastGrupo = l.grupo;
  }
  const wsDesc = XLSX.utils.aoa_to_sheet(
    addAuditHeader([descarteHeaders, ...descarteRows], "Matriz de Descartes")
  );
  headerCells.forEach((c, idx) => {
    if (wsDesc[c]) wsDesc[c].s = idx === 0 ? HEADER_STYLE : SUBHEADER_STYLE;
  });
  for (let c = 0; c < descarteHeaders.length; c++) {
    const cell = XLSX.utils.encode_cell({ r: 5, c });
    if (wsDesc[cell]) wsDesc[cell].s = TABLE_HEADER_STYLE;
  }
  autoFitWorksheetColumns(wsDesc, 5);
  XLSX.utils.book_append_sheet(wb, wsDesc, "Matriz_Descartes");

  // Notas brutas
  const notasHeaders = ["Grupo", "Categoria", "Subcategoria", "Jurado", "Nota"];
  const notasSorted = [...notas].sort((a, b) => {
    if (a.grupo !== b.grupo) return a.grupo.localeCompare(b.grupo);
    if (a.categoria !== b.categoria) return a.categoria.localeCompare(b.categoria);
    return a.jurado.localeCompare(b.jurado);
  });
  const notasRows = notasSorted.map((n) => [
    n.grupo,
    n.categoria,
    n.subcategoria,
    n.jurado,
    n.nota,
  ]);
  const wsNotas = XLSX.utils.aoa_to_sheet(
    addAuditHeader([notasHeaders, ...notasRows], "Notas Lançadas")
  );
  headerCells.forEach((c, idx) => {
    if (wsNotas[c]) wsNotas[c].s = idx === 0 ? HEADER_STYLE : SUBHEADER_STYLE;
  });
  for (let c = 0; c < notasHeaders.length; c++) {
    const cell = XLSX.utils.encode_cell({ r: 5, c });
    if (wsNotas[cell]) wsNotas[cell].s = TABLE_HEADER_STYLE;
  }
  autoFitWorksheetColumns(wsNotas, 5);
  XLSX.utils.book_append_sheet(wb, wsNotas, "Notas_Lancadas");

  // Penalidades
  const penRows = penalidades.map((p) => [p.grupo, p.pontos]);
  const wsPen = XLSX.utils.aoa_to_sheet(
    addAuditHeader([["Grupo", "Pontos"], ...penRows], "Penalidades Aplicadas")
  );
  headerCells.forEach((c, idx) => {
    if (wsPen[c]) wsPen[c].s = idx === 0 ? HEADER_STYLE : SUBHEADER_STYLE;
  });
  for (let c = 0; c < 2; c++) {
    const cell = XLSX.utils.encode_cell({ r: 5, c });
    if (wsPen[cell]) wsPen[cell].s = TABLE_HEADER_STYLE;
  }
  autoFitWorksheetColumns(wsPen, 5);
  XLSX.utils.book_append_sheet(wb, wsPen, "Penalidades");

  // ─── RPF (Relatórios de Participação do Festival) ───
  if (notasRpf.length > 0) {
    const rpfRows: (string | number | null)[][] = [];

    // Cabeçalho da seção
    rpfRows.push(["FEQUAJUCE - Relatório de Participação do Festival (RPF)"]);
    rpfRows.push([`Festival: ${info.nome} | Categoria: ${info.categoria}`]);
    rpfRows.push([`Data: ${info.data_inicio} a ${info.data_fim}`]);
    rpfRows.push([`Presidente: ${info.presidente}`]);
    rpfRows.push([]);

    // ── Tabela 1: Avaliação dos Grupos ──
    rpfRows.push(["AVALIAÇÃO DOS GRUPOS"]);
    const grupoHeaders: string[] = ["GRUPO", ...RPF_CATEGORIAS_GRUPO, "TOTAL"];
    rpfRows.push(grupoHeaders);

    const rpfGrupos = notasRpf.filter((n) => n.tipo === "grupo");
    const gruposUnicos = Array.from(new Set(rpfGrupos.map((n) => n.avaliador))).sort();

    for (const grupo of gruposUnicos) {
      const notasDoGrupo = rpfGrupos.filter((n) => n.avaliador === grupo);
      const row: (string | number)[] = [grupo];
      let total = 0;
      for (const cat of RPF_CATEGORIAS_GRUPO) {
        const nota = notasDoGrupo.find((n) => n.categoria === cat)?.nota ?? 0;
        row.push(Number(nota));
        total += Number(nota);
      }
      row.push(Math.round(total * 10) / 10);
      rpfRows.push(row);
    }

    rpfRows.push([]);
    rpfRows.push([]);

    // ── Tabela 2: Avaliação da Comissão Avaliadora ──
    rpfRows.push(["AVALIAÇÃO DA COMISSÃO AVALIADORA"]);
    const comissaoHeaders: string[] = ["MEMBRO", ...RPF_CATEGORIAS_COMISSAO, "TOTAL"];
    rpfRows.push(comissaoHeaders);

    const rpfComissao = notasRpf.filter((n) => n.tipo === "comissao");
    const membrosUnicos = Array.from(new Set(rpfComissao.map((n) => n.avaliador))).sort();

    for (const membro of membrosUnicos) {
      const notasDoMembro = rpfComissao.filter((n) => n.avaliador === membro);
      const row: (string | number)[] = [membro];
      let total = 0;
      for (const cat of RPF_CATEGORIAS_COMISSAO) {
        const nota = notasDoMembro.find((n) => n.categoria === cat)?.nota ?? 0;
        row.push(Number(nota));
        total += Number(nota);
      }
      row.push(Math.round(total * 10) / 10);
      rpfRows.push(row);
    }

    const wsRpf = XLSX.utils.aoa_to_sheet(rpfRows);

    // Estilos para cabeçalhos
    if (wsRpf["A1"]) wsRpf["A1"].s = HEADER_STYLE;
    if (wsRpf["A2"]) wsRpf["A2"].s = SUBHEADER_STYLE;
    if (wsRpf["A3"]) wsRpf["A3"].s = SUBHEADER_STYLE;
    if (wsRpf["A4"]) wsRpf["A4"].s = SUBHEADER_STYLE;

    // Título da tabela de grupos (linha 6 = index 5)
    const grupoTitleRow = 5;
    const grupoTitleCell = XLSX.utils.encode_cell({ r: grupoTitleRow, c: 0 });
    if (wsRpf[grupoTitleCell]) wsRpf[grupoTitleCell].s = { font: { bold: true, sz: 12 } };

    // Header da tabela de grupos (linha 7 = index 6)
    for (let c = 0; c < grupoHeaders.length; c++) {
      const cell = XLSX.utils.encode_cell({ r: grupoTitleRow + 1, c });
      if (wsRpf[cell]) wsRpf[cell].s = TABLE_HEADER_STYLE;
    }

    // Título da tabela da comissão
    const comissaoTitleRow = grupoTitleRow + 2 + gruposUnicos.length + 2;
    const comissaoTitleCell = XLSX.utils.encode_cell({ r: comissaoTitleRow, c: 0 });
    if (wsRpf[comissaoTitleCell]) wsRpf[comissaoTitleCell].s = { font: { bold: true, sz: 12 } };

    // Header da tabela da comissão
    for (let c = 0; c < comissaoHeaders.length; c++) {
      const cell = XLSX.utils.encode_cell({ r: comissaoTitleRow + 1, c });
      if (wsRpf[cell]) wsRpf[cell].s = TABLE_HEADER_STYLE;
    }

    // Larguras automáticas
    autoFitWorksheetColumns(wsRpf, 5);

    XLSX.utils.book_append_sheet(wb, wsRpf, "RPF");
  }

  // ─── Observações do Festival ───
  if (observacoes && observacoes.trim()) {
    const obsRows: (string | number | null)[][] = [
      ["FEQUAJUCE - Auditoria Oficial"],
      [`Festival: ${info.nome} | Categoria: ${info.categoria}`],
      [`Data: ${info.data_inicio} a ${info.data_fim}`],
      [`Presidente: ${info.presidente} | Relatório: Observações do Festival`],
      [],
      ["Relatório de Ocorrências e Observações Gerais:"],
      [observacoes.trim()],
    ];
    const wsObs = XLSX.utils.aoa_to_sheet(obsRows);
    if (wsObs["A1"]) wsObs["A1"].s = HEADER_STYLE;
    if (wsObs["A2"]) wsObs["A2"].s = SUBHEADER_STYLE;
    if (wsObs["A3"]) wsObs["A3"].s = SUBHEADER_STYLE;
    if (wsObs["A4"]) wsObs["A4"].s = SUBHEADER_STYLE;
    // Título da seção em negrito
    const obsLabelCell = XLSX.utils.encode_cell({ r: 5, c: 0 });
    if (wsObs[obsLabelCell]) wsObs[obsLabelCell].s = { font: { bold: true, sz: 11 } };
    // Texto das observações em negrito
    const obsTextCell = XLSX.utils.encode_cell({ r: 6, c: 0 });
    if (wsObs[obsTextCell]) wsObs[obsTextCell].s = { font: { bold: true, sz: 11 } };
    // Largura generosa e automática (limite de 80)
    autoFitWorksheetColumns(wsObs, 5, 12, 80);
    XLSX.utils.book_append_sheet(wb, wsObs, "Observacoes");
  }

  const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  return new Blob([wbout], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
