// Tamanhos das listas de pedido. Mesma grade da Tabela de Moldes (EG = XG).
// Mantenha só aqui: todas as telas de lista importam daqui.
export const ADULT_SIZES = ['P', 'M', 'G', 'GG', 'EG', 'XG1', 'XG2', 'XG3', 'XG4', 'XG5'];
export const INFANT_SIZES = ['RN', '2', '4', '6', '8', '10', '12', '14', '16'];

export const LIST_SIZES: Record<string, string[]> = {
  unisex: ADULT_SIZES,
  feminina: ADULT_SIZES,
  infantil: INFANT_SIZES,
};

/** Tamanho inicial de uma linha nova: M para adulto; para infantil mantém o 3º da lista (4). */
export const defaultSize = (arr: string[]): string => (arr.includes('M') ? 'M' : arr[2] ?? arr[0]);

/** Lista para o <select>, mantendo visível um tamanho antigo já salvo (ex.: PP) que não está mais na grade. */
export const withCurrent = (arr: string[], current?: string | null): string[] =>
  current && !arr.includes(current) ? [...arr, current] : arr;

// Ordem das listas: primeiro por tipo (Unissex, Infantil, Feminina), depois do maior para o menor tamanho.
// Inclui tamanhos antigos (PP, XG, XGG) para listas já salvas; XG e EG valem o mesmo.
const CATEGORY_ORDER: Record<string, number> = { unisex: 1, infantil: 2, feminina: 3 };
const ADULT_DESC = ['XG5', 'XG4', 'XG3', 'XG2', 'XG1', 'XGG', 'EG|XG', 'GG', 'G', 'M', 'P', 'PP'];
const INFANT_DESC = ['16', '14', '12', '10', '8', '6', '4', '2', 'RN'];

const sizeWeight = (category: string, size: string): number => {
  const s = (size || '').replace(/\(.*?\)/g, '').trim().toUpperCase();
  const order = category === 'infantil' ? INFANT_DESC : ADULT_DESC;
  const idx = order.findIndex((o) => o.split('|').includes(s));
  return idx === -1 ? 999 : idx;
};

export const sortSizeListItems = <T extends { category?: string; size?: string }>(items: T[]): T[] =>
  [...items].sort((a, b) => {
    const ca = CATEGORY_ORDER[a.category || ''] || 999;
    const cb = CATEGORY_ORDER[b.category || ''] || 999;
    if (ca !== cb) return ca - cb;
    return sizeWeight(a.category || '', a.size || '') - sizeWeight(b.category || '', b.size || '');
  });
