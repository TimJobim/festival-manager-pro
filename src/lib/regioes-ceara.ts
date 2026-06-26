// =====================================================
// Mapeamento de Cidades do Ceará → Macrorregiões FEQUAJUCE
// Art. 47 e 48 do regulamento
// Baseado na Lei Complementar Estadual nº 154/2015 (IPECE)
// =====================================================

export type MacroRegiao =
  | "Capital"
  | "Região Metropolitana"
  | "Cariri"
  | "Centro Sul"
  | "Litoral Leste"
  | "Litoral Norte"
  | "Litoral Oeste/Vale do Curu"
  | "Maciço de Baturité"
  | "Serra da Ibiapaba"
  | "Sertão Central"
  | "Sertão de Canindé"
  | "Sertão dos Crateús"
  | "Sertão de Sobral"
  | "Sertão dos Inhamuns"
  | "Vale do Jaguaribe";

/**
 * Mapeamento completo cidade → macrorregião.
 * Baseado na classificação oficial usada pela FEQUAJUCE e IPECE.
 */
const CIDADE_REGIAO: Record<string, MacroRegiao> = {
  // === Capital ===
  "FORTALEZA": "Capital",

  // === Região Metropolitana ===
  "AQUIRAZ": "Região Metropolitana",
  "CASCAVEL": "Região Metropolitana",
  "CAUCAIA": "Região Metropolitana",
  "CHOROZINHO": "Região Metropolitana",
  "EUSÉBIO": "Região Metropolitana",
  "GUAIÚBA": "Região Metropolitana",
  "HORIZONTE": "Região Metropolitana",
  "ITAITINGA": "Região Metropolitana",
  "MARACANAÚ": "Região Metropolitana",
  "MARANGUAPE": "Região Metropolitana",
  "PACAJUS": "Região Metropolitana",
  "PACATUBA": "Região Metropolitana",
  "PARACURU": "Região Metropolitana",
  "PARAIPABA": "Região Metropolitana",
  "PINDORETAMA": "Região Metropolitana",
  "SÃO GONÇALO DO AMARANTE": "Região Metropolitana",
  "SÃO LUÍS DO CURU": "Região Metropolitana",
  "TRAIRI": "Região Metropolitana",

  // === Cariri ===
  "ABAIARA": "Cariri",
  "ALTANEIRA": "Cariri",
  "ANTONINA DO NORTE": "Cariri",
  "ARARIPE": "Cariri",
  "AURORA": "Cariri",
  "BARBALHA": "Cariri",
  "BARRO": "Cariri",
  "BREJO SANTO": "Cariri",
  "CAMPOS SALES": "Cariri",
  "CARIRIAÇU": "Cariri",
  "CRATO": "Cariri",
  "FARIAS BRITO": "Cariri",
  "GRANJEIRO": "Cariri",
  "JARDIM": "Cariri",
  "JATI": "Cariri",
  "JUAZEIRO DO NORTE": "Cariri",
  "LAVRAS DA MANGABEIRA": "Cariri",
  "MAURITI": "Cariri",
  "MILAGRES": "Cariri",
  "MISSÃO VELHA": "Cariri",
  "NOVA OLINDA": "Cariri",
  "PENAFORTE": "Cariri",
  "PORTEIRAS": "Cariri",
  "POTENGI": "Cariri",
  "SALITRE": "Cariri",
  "SANTANA DO CARIRI": "Cariri",
  "TARRAFAS": "Cariri",
  "VÁRZEA ALEGRE": "Cariri",

  // === Centro Sul ===
  "ACOPIARA": "Centro Sul",
  "BAIXIO": "Centro Sul",
  "CARIÚS": "Centro Sul",
  "CATARINA": "Centro Sul",
  "CEDRO": "Centro Sul",
  "ICÓ": "Centro Sul",
  "IGUATU": "Centro Sul",
  "IPAUMIRIM": "Centro Sul",
  "JUCÁS": "Centro Sul",
  "ORÓS": "Centro Sul",
  "QUIXELÔ": "Centro Sul",
  "SABOEIRO": "Centro Sul",
  "UMARI": "Centro Sul",

  // === Litoral Leste ===
  "ARACATI": "Litoral Leste",
  "BEBERIBE": "Litoral Leste",
  "FORTIM": "Litoral Leste",
  "ICAPUÍ": "Litoral Leste",
  "ITAIÇABA": "Litoral Leste",
  "JAGUARUANA": "Litoral Leste",

  // === Litoral Norte ===
  "ACARAÚ": "Litoral Norte",
  "BARROQUINHA": "Litoral Norte",
  "BELA CRUZ": "Litoral Norte",
  "CAMOCIM": "Litoral Norte",
  "CHAVAL": "Litoral Norte",
  "CRUZ": "Litoral Norte",
  "GRANJA": "Litoral Norte",
  "ITAREMA": "Litoral Norte",
  "JIJOCA DE JERICOACOARA": "Litoral Norte",
  "MARCO": "Litoral Norte",
  "MARTINÓPOLE": "Litoral Norte",
  "MORAÚJO": "Litoral Norte",
  "MORRINHOS": "Litoral Norte",
  "URUOCA": "Litoral Norte",

  // === Litoral Oeste / Vale do Curu ===
  "AMONTADA": "Litoral Oeste/Vale do Curu",
  "APUIARÉS": "Litoral Oeste/Vale do Curu",
  "GENERAL SAMPAIO": "Litoral Oeste/Vale do Curu",
  "IRAUÇUBA": "Litoral Oeste/Vale do Curu",
  "ITAPAJÉ": "Litoral Oeste/Vale do Curu",
  "ITAPIPOCA": "Litoral Oeste/Vale do Curu",
  "PENTECOSTE": "Litoral Oeste/Vale do Curu",
  "TEJUÇUOCA": "Litoral Oeste/Vale do Curu",
  "TURURU": "Litoral Oeste/Vale do Curu",
  "UMIRIM": "Litoral Oeste/Vale do Curu",
  "URUBURETAMA": "Litoral Oeste/Vale do Curu",

  // === Maciço de Baturité ===
  "ACARAPE": "Maciço de Baturité",
  "ARACOIABA": "Maciço de Baturité",
  "ARATUBA": "Maciço de Baturité",
  "BARREIRA": "Maciço de Baturité",
  "BATURITÉ": "Maciço de Baturité",
  "CAPISTRANO": "Maciço de Baturité",
  "GUARAMIRANGA": "Maciço de Baturité",
  "ITAPIÚNA": "Maciço de Baturité",
  "MULUNGU": "Maciço de Baturité",
  "OCARA": "Maciço de Baturité",
  "PACOTI": "Maciço de Baturité",
  "PALMÁCIA": "Maciço de Baturité",
  "REDENÇÃO": "Maciço de Baturité",

  // === Serra da Ibiapaba ===
  "CARNAUBAL": "Serra da Ibiapaba",
  "CROATÁ": "Serra da Ibiapaba",
  "GUARACIABA DO NORTE": "Serra da Ibiapaba",
  "IBIAPINA": "Serra da Ibiapaba",
  "IPU": "Serra da Ibiapaba",
  "SÃO BENEDITO": "Serra da Ibiapaba",
  "TIANGUÁ": "Serra da Ibiapaba",
  "UBAJARA": "Serra da Ibiapaba",
  "VIÇOSA DO CEARÁ": "Serra da Ibiapaba",

  // === Sertão Central ===
  "BANABUIÚ": "Sertão Central",
  "CHORÓ": "Sertão Central",
  "DEPUTADO IRAPUAN PINHEIRO": "Sertão Central",
  "IBARETAMA": "Sertão Central",
  "IBICUITINGA": "Sertão Central",
  "MILHÃ": "Sertão Central",
  "MOMBAÇA": "Sertão Central",
  "PEDRA BRANCA": "Sertão Central",
  "PIQUET CARNEIRO": "Sertão Central",
  "QUIXADÁ": "Sertão Central",
  "QUIXERAMOBIM": "Sertão Central",
  "SENADOR POMPEU": "Sertão Central",
  "SOLONÓPOLE": "Sertão Central",

  // === Sertão de Canindé ===
  "BOA VIAGEM": "Sertão de Canindé",
  "CANINDÉ": "Sertão de Canindé",
  "CARIDADE": "Sertão de Canindé",
  "ITATIRA": "Sertão de Canindé",
  "MADALENA": "Sertão de Canindé",
  "PARAMOTI": "Sertão de Canindé",

  // === Sertão dos Crateús ===
  "ARARENDÁ": "Sertão dos Crateús",
  "CATUNDA": "Sertão dos Crateús",
  "CRATEÚS": "Sertão dos Crateús",
  "HIDROLÂNDIA": "Sertão dos Crateús",
  "INDEPENDÊNCIA": "Sertão dos Crateús",
  "IPAPORANGA": "Sertão dos Crateús",
  "IPUEIRAS": "Sertão dos Crateús",
  "MONSENHOR TABOSA": "Sertão dos Crateús",
  "NOVA RUSSAS": "Sertão dos Crateús",
  "NOVO ORIENTE": "Sertão dos Crateús",
  "PORANGA": "Sertão dos Crateús",
  "QUITERIANÓPOLIS": "Sertão dos Crateús",
  "TAMBORIL": "Sertão dos Crateús",

  // === Sertão de Sobral ===
  "ALCÂNTARAS": "Sertão de Sobral",
  "CARIRÉ": "Sertão de Sobral",
  "COREAÚ": "Sertão de Sobral",
  "FORQUILHA": "Sertão de Sobral",
  "FRECHEIRINHA": "Sertão de Sobral",
  "GRAÇA": "Sertão de Sobral",
  "GROAÍRAS": "Sertão de Sobral",
  "MASSAPÊ": "Sertão de Sobral",
  "MERUOCA": "Sertão de Sobral",
  "MIRAÍMA": "Sertão de Sobral",
  "MUCAMBO": "Sertão de Sobral",
  "PACUJÁ": "Sertão de Sobral",
  "PIRES FERREIRA": "Sertão de Sobral",
  "RERIUTABA": "Sertão de Sobral",
  "SANTA QUITÉRIA": "Sertão de Sobral",
  "SANTANA DO ACARAÚ": "Sertão de Sobral",
  "SENADOR SÁ": "Sertão de Sobral",
  "SOBRAL": "Sertão de Sobral",
  "VARJOTA": "Sertão de Sobral",

  // === Sertão dos Inhamuns ===
  "AIUABA": "Sertão dos Inhamuns",
  "ARNEIROZ": "Sertão dos Inhamuns",
  "PARAMBU": "Sertão dos Inhamuns",
  "TAUÁ": "Sertão dos Inhamuns",

  // === Vale do Jaguaribe ===
  "ALTO SANTO": "Vale do Jaguaribe",
  "ERERÉ": "Vale do Jaguaribe",
  "IRACEMA": "Vale do Jaguaribe",
  "JAGUARETAMA": "Vale do Jaguaribe",
  "JAGUARIBARA": "Vale do Jaguaribe",
  "JAGUARIBE": "Vale do Jaguaribe",
  "LIMOEIRO DO NORTE": "Vale do Jaguaribe",
  "MORADA NOVA": "Vale do Jaguaribe",
  "PALHANO": "Vale do Jaguaribe",
  "PEREIRO": "Vale do Jaguaribe",
  "POTIRETAMA": "Vale do Jaguaribe",
  "QUIXERÉ": "Vale do Jaguaribe",
  "RUSSAS": "Vale do Jaguaribe",
  "SÃO JOÃO DO JAGUARIBE": "Vale do Jaguaribe",
  "TABULEIRO DO NORTE": "Vale do Jaguaribe",
};

const CIDADE_REGIAO_NORMALIZED: Record<string, MacroRegiao> = {};
for (const [cidade, regiao] of Object.entries(CIDADE_REGIAO)) {
  const norm = cidade.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  CIDADE_REGIAO_NORMALIZED[norm] = regiao;
}

/**
 * Retorna a macrorregião de uma cidade do Ceará.
 * Normaliza acentos e caixa para busca.
 */
export function getRegiao(cidade: string): MacroRegiao | null {
  const norm = cidade.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim();
  return CIDADE_REGIAO_NORMALIZED[norm] ?? null;
}

/**
 * Classifica uma região como "Capital", "Região Metropolitana" ou "Interior".
 */
export type CategoriaRegiao = "Capital" | "Região Metropolitana" | "Interior";

export function getCategoriaRegiao(regiao: MacroRegiao): CategoriaRegiao {
  if (regiao === "Capital") return "Capital";
  if (regiao === "Região Metropolitana") return "Região Metropolitana";
  return "Interior";
}

/**
 * Mínimo de festivais por categoria e região (Art. 47 - Fase 1).
 */
export function getMinimoFestivais(
  categoriaConcurso: "Adulta" | "Infantil",
  categoriaRegiao: CategoriaRegiao,
): number {
  if (categoriaConcurso === "Adulta") {
    if (categoriaRegiao === "Capital") return 8;
    if (categoriaRegiao === "Região Metropolitana") return 6;
    return 4; // Interior
  }
  // Infantil
  if (categoriaRegiao === "Capital" || categoriaRegiao === "Região Metropolitana") return 3;
  return 2; // Interior
}

/**
 * Todas as 15 macrorregiões na ordem oficial.
 */
export const MACRO_REGIOES: MacroRegiao[] = [
  "Capital",
  "Região Metropolitana",
  "Cariri",
  "Centro Sul",
  "Litoral Leste",
  "Litoral Norte",
  "Litoral Oeste/Vale do Curu",
  "Maciço de Baturité",
  "Serra da Ibiapaba",
  "Sertão Central",
  "Sertão de Canindé",
  "Sertão dos Crateús",
  "Sertão de Sobral",
  "Sertão dos Inhamuns",
  "Vale do Jaguaribe",
];

/**
 * Vagas por macrorregião para a categoria adulta (Art. 48 I-a): 1 por região.
 * As 15 vagas restantes são por critério técnico (I-b).
 */
export const VAGAS_ADULTA_REGIONAL = 15;
export const VAGAS_ADULTA_TECNICA = 15;
export const VAGAS_ADULTA_TOTAL = 30;

/**
 * Vagas para a categoria infantil (Art. 48 II).
 */
export const VAGAS_INFANTIL: Record<string, number> = {
  "Capital": 5,
  "Região Metropolitana": 3,
  "Interior": 2,
};
export const VAGAS_INFANTIL_TOTAL = 10;