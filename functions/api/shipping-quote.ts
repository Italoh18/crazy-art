import type { Env } from './_auth';
import { profileForProduct } from '../services/shipping-config';

// POST /api/shipping-quote  { zip: "14160000", items: [{ catalogId: 84, quantity: 2 }] }
// Calcula o frete na Melhor Envio. Pesos, medidas e valores vêm do SERVIDOR (nunca do navegador).
// Variáveis (Cloudflare Pages > Settings > Variables and Secrets):
//   MELHOR_ENVIO_TOKEN         (secret, com permissão shipping-calculate)
//   MELHOR_ENVIO_ENV           "production" (padrão) ou "sandbox"
//   SHIPPING_FROM_ZIP          CEP de origem (só números)
//   SHIPPING_CONTACT_EMAIL     e-mail de contato exigido no User-Agent (opcional; usa ADMIN_EMAIL)
interface ShippingEnv extends Env {
  DB: any;
  MELHOR_ENVIO_TOKEN?: string;
  MELHOR_ENVIO_ENV?: string;
  SHIPPING_FROM_ZIP?: string;
  SHIPPING_CONTACT_EMAIL?: string;
  ADMIN_EMAIL?: string;
}

const json = (body: any, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const MAX_ITEMS = 10;
const MAX_TOTAL_QTY = 100; // a Melhor Envio falha acima de 100 unidades por cotação

export const onRequest: any = async ({ request, env }: { request: Request; env: ShippingEnv }) => {
  if (request.method !== 'POST') return json({ error: 'Método não permitido' }, 405);

  try {
    let body: any;
    try { body = await request.json(); } catch { return json({ error: 'Corpo inválido' }, 400); }

    const zip = String(body?.zip ?? '').replace(/\D/g, '');
    if (zip.length !== 8) return json({ error: 'CEP inválido. Digite os 8 números.' }, 400);

    const rawItems = Array.isArray(body?.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > MAX_ITEMS) return json({ error: 'Itens inválidos' }, 400);

    const wanted = new Map<number, number>();
    let totalQty = 0;
    for (const it of rawItems) {
      const id = Number(it?.catalogId);
      const qty = Number(it?.quantity);
      if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(qty) || qty <= 0) return json({ error: 'Itens inválidos' }, 400);
      totalQty += qty;
      wanted.set(id, (wanted.get(id) || 0) + qty);
    }
    if (totalQty > MAX_TOTAL_QTY) {
      return json({ error: `Para mais de ${MAX_TOTAL_QTY} unidades, fale com a gente para um frete sob medida.` }, 400);
    }

    const token = env.MELHOR_ENVIO_TOKEN;
    const fromZip = String(env.SHIPPING_FROM_ZIP ?? '').replace(/\D/g, '');
    if (!token || fromZip.length !== 8) {
      console.error('[shipping-quote] MELHOR_ENVIO_TOKEN ou SHIPPING_FROM_ZIP não configurado');
      return json({ error: 'Cálculo de frete indisponível no momento.' }, 503);
    }

    // preço e nome vêm do banco (leitura apenas)
    const ids = [...wanted.keys()];
    const { results } = await env.DB.prepare(
      `SELECT id, name, price FROM catalog WHERE active = 1 AND id IN (${ids.map(() => '?').join(',')})`
    ).bind(...ids).all();
    const byId = new Map<number, any>((results || []).map((r: any) => [Number(r.id), r]));

    const products: any[] = [];
    for (const [id, quantity] of wanted) {
      const row = byId.get(id);
      if (!row) return json({ error: 'Produto não encontrado' }, 404);
      const profile = profileForProduct(row.name);
      if (!profile) return json({ error: `Frete ainda não disponível para "${row.name}".` }, 422);
      products.push({
        id: String(id),
        width: profile.width,
        height: profile.height,
        length: profile.length,
        weight: profile.weight,
        insurance_value: Math.round(Number(row.price || 0) * 100) / 100,
        quantity,
      });
    }

    const base = String(env.MELHOR_ENVIO_ENV || 'production').toLowerCase() === 'sandbox'
      ? 'https://sandbox.melhorenvio.com.br'
      : 'https://melhorenvio.com.br';
    const contact = env.SHIPPING_CONTACT_EMAIL || env.ADMIN_EMAIL || 'contato@crazyart.com.br';

    const res = await fetch(`${base}/api/v2/me/shipment/calculate`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'User-Agent': `Crazy Art (${contact})`,
      },
      body: JSON.stringify({
        from: { postal_code: fromZip },
        to: { postal_code: zip },
        products,
        options: { receipt: false, own_hand: false, collect: false },
      }),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.error('[shipping-quote] Melhor Envio respondeu', res.status, txt.slice(0, 300));
      return json({ error: 'Não foi possível calcular o frete agora. Tente novamente.' }, 502);
    }

    const data: any = await res.json();
    const list: any[] = Array.isArray(data) ? data : [];
    const num = (v: any) => (v === undefined || v === null || v === '' ? NaN : Number(v));

    const options = list
      .filter((s) => s && !s.error && Number.isFinite(num(s.custom_price ?? s.price)))
      .map((s) => {
        const days = num(s.custom_delivery_time ?? s.delivery_time);
        return {
          id: Number(s.id),
          name: String(s.name || ''),
          company: String(s.company?.name || ''),
          price: Math.round(num(s.custom_price ?? s.price) * 100) / 100,
          deliveryDays: Number.isFinite(days) ? days : null,
        };
      })
      .sort((a, b) => a.price - b.price);

    if (options.length === 0) return json({ options: [], message: 'Nenhuma transportadora atende esse CEP.' });
    return json({ options });
  } catch (e: any) {
    console.error('[shipping-quote] erro', e?.message || e);
    return json({ error: 'Erro ao calcular o frete.' }, 500);
  }
};
