// Embalagens usadas no cálculo de frete (Melhor Envio). Medidas em cm, peso em kg, já embalado
// para envio. Valores ESTIMADOS: pese e meça uma caneca embalada de verdade e ajuste aqui.
// Obs.: os Correios exigem no mínimo 11 cm de largura e 16 cm de comprimento.
export interface PackageProfile {
  key: string;
  width: number;
  height: number;
  length: number;
  weight: number;
}

export const PACKAGE_PROFILES: Record<string, PackageProfile> = {
  caneca: { key: 'caneca', width: 12, height: 12, length: 16, weight: 0.45 },
  xicara: { key: 'xicara', width: 12, height: 9, length: 16, weight: 0.3 },
};

const norm = (s: string) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Descobre a embalagem pelo nome do produto no catálogo. null = produto sem frete configurado. */
export function profileForProduct(name: string): PackageProfile | null {
  const n = norm(name);
  if (n.includes('caneca')) return PACKAGE_PROFILES.caneca;
  if (n.includes('xicara') || n.includes('chicara')) return PACKAGE_PROFILES.xicara;
  return null;
}
