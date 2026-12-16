const API_BASE_URL = (import.meta as any).env.VITE_API_BASE_URL || '';

export interface ShippingOption {
  id: number;
  name: string;
  company: string;
  price: number;
  deliveryDays: number | null;
}

export interface ShippingItem {
  catalogId: number;
  quantity: number;
}

/** Calcula o frete pelo servidor (Melhor Envio). Não exige login. */
export async function quoteShipping(zip: string, items: ShippingItem[]): Promise<{ options: ShippingOption[]; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/shipping-quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ zip, items }),
  });
  let data: any = null;
  try { data = await res.json(); } catch { /* resposta sem corpo */ }
  if (!res.ok) throw new Error(data?.error || 'Não foi possível calcular o frete.');
  return { options: data?.options || [], message: data?.message };
}
