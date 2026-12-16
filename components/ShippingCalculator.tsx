import React, { useEffect, useRef, useState } from 'react';
import { Truck, Loader2, Check } from 'lucide-react';
import { quoteShipping, ShippingItem, ShippingOption } from '../src/services/shipping';

interface Props {
  items: ShippingItem[];
  /** Chamado ao escolher uma opção (ou null se o CEP/itens mudarem e a escolha deixar de valer). */
  onSelect: (option: ShippingOption | null, zip: string) => void;
}

const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const maskZip = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

export default function ShippingCalculator({ items, onSelect }: Props) {
  const [zip, setZip] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [options, setOptions] = useState<ShippingOption[] | null>(null);
  const [message, setMessage] = useState('');
  const [picked, setPicked] = useState<number | null>(null);
  const itemsKey = JSON.stringify(items);
  const lastKey = useRef(itemsKey);

  // se o carrinho mudar, o frete calculado deixa de valer
  useEffect(() => {
    if (lastKey.current !== itemsKey) {
      lastKey.current = itemsKey;
      if (options) { setOptions(null); setPicked(null); onSelect(null, zip); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey]);

  const calc = async () => {
    const digits = zip.replace(/\D/g, '');
    if (digits.length !== 8) { setError('Digite o CEP com 8 números.'); return; }
    if (items.length === 0) { setError('Adicione um produto primeiro.'); return; }
    setLoading(true); setError(''); setMessage(''); setOptions(null); setPicked(null); onSelect(null, digits);
    try {
      const r = await quoteShipping(digits, items);
      setOptions(r.options);
      setMessage(r.message || '');
    } catch (e: any) {
      setError(e?.message || 'Erro ao calcular o frete.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-3 text-white">
        <Truck size={18} className="text-primary" />
        <span className="text-xs font-black uppercase tracking-widest">Calcular frete</span>
      </div>

      <div className="flex gap-2">
        <input
          value={zip}
          onChange={(e) => { setZip(maskZip(e.target.value)); setError(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') calc(); }}
          inputMode="numeric" placeholder="00000-000" maxLength={9}
          className="flex-1 min-w-0 bg-black/50 border border-zinc-700 text-white text-sm rounded-xl px-3 py-2.5 focus:border-primary outline-none"
        />
        <button
          type="button" onClick={calc} disabled={loading}
          className="px-4 rounded-xl bg-primary text-white text-[11px] font-black uppercase tracking-wider disabled:opacity-60 flex items-center gap-2"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : 'Calcular'}
        </button>
      </div>

      {error && <p className="mt-3 text-xs text-red-400 font-bold">{error}</p>}
      {message && !error && <p className="mt-3 text-xs text-zinc-400 font-bold">{message}</p>}

      {options && options.length > 0 && (
        <div className="mt-3 space-y-2">
          {options.map((o) => {
            const active = picked === o.id;
            return (
              <button
                key={o.id} type="button"
                onClick={() => { setPicked(o.id); onSelect(o, zip.replace(/\D/g, '')); }}
                className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${active ? 'border-primary bg-primary/10' : 'border-zinc-700 hover:border-zinc-500'}`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{o.company} {o.name}</p>
                  <p className="text-[11px] text-zinc-400">{o.deliveryDays ? `Até ${o.deliveryDays} dia${o.deliveryDays > 1 ? 's' : ''} úteis` : 'Prazo indisponível'}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-black text-primary">{brl(o.price)}</span>
                  {active && <Check size={16} className="text-primary" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
