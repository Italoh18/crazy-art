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
