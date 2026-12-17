import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Flame, Snowflake, Move3d } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import MugViewer, { renderThumbnails, MugViewerHandle } from '../components/caneca/MugViewer';
import RecordButton from '../components/caneca/RecordButton';
import MugEditor from '../components/caneca/MugEditor';
import { MUGS, MUG_ORDER, MugKind } from '../components/caneca/mugModels';

const norm = (s: string) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// como achar cada tipo entre os produtos cadastrados
const MATCH: Record<MugKind, (n: string) => boolean> = {
  comum: (n) => n.includes('caneca') && n.includes('comum'),
  magica: (n) => n.includes('caneca') && n.includes('magica'),
  xicara: (n) => n.includes('xicara') || n.includes('chicara'),
};

export default function CanecaSublimacao() {
  const { products } = useData();
  const [kind, setKind] = useState<MugKind>('comum');
  const [hot, setHot] = useState(false);
  const viewerRef = useRef<MugViewerHandle>(null);
  const [design, setDesign] = useState<HTMLCanvasElement | null>(null);
  const [version, setVersion] = useState(0);
  const [thumbs, setThumbs] = useState<Record<MugKind, string> | null>(null);
  const [webglFail, setWebglFail] = useState(false);

  const spec = MUGS[kind];

  const priceOf = useMemo(() => {
    const out = {} as Record<MugKind, number>;
    MUG_ORDER.forEach((k) => {
      const p = products.find((x) => x.type !== 'art' && MATCH[k](norm(x.name)));
      out[k] = p?.price ?? MUGS[k].fallbackPrice;
    });
    return out;
  }, [products]);

  const onDesign = useCallback((c: HTMLCanvasElement) => { setDesign(c); setVersion((v) => v + 1); }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try { setThumbs(renderThumbnails(240)); } catch { setWebglFail(true); }
    }, 50);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => { setHot(false); }, [kind]);

  return (
    <div className="animate-fade-in max-w-5xl mx-auto px-4 py-8 pb-24 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <Link to="/shop" className="flex items-center gap-2 text-zinc-400 hover:text-white text-xs font-black uppercase tracking-widest transition">
          <ArrowLeft size={18} /> Loja
        </Link>
        <div className="text-right">
          <h1 className="text-2xl md:text-4xl font-black text-white uppercase tracking-tighter italic leading-none">
            Caneca <span className="text-primary">Sublimação</span>
          </h1>
          <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-1">Monte sua arte e veja a prévia em 3D</p>
        </div>
      </div>

      {/* 3D + tipos */}
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_200px] md:h-[470px] gap-4">
        <div className="relative rounded-3xl border border-zinc-800 bg-gradient-to-b from-zinc-900 to-zinc-950 overflow-hidden h-[340px] md:h-full">
          {webglFail ? (
            <div className="absolute inset-0 flex items-center justify-center text-zinc-500 text-sm p-6 text-center">
              Seu navegador não conseguiu abrir a visualização 3D.
            </div>
          ) : (
            <MugViewer ref={viewerRef} kind={kind} design={design} version={version} hot={hot} className="absolute inset-0" />
          )}
          <div className="absolute top-3 left-4 right-4 flex items-start justify-between pointer-events-none">
            <div>
              <p className="text-white font-black uppercase tracking-tighter italic text-lg leading-none">{spec.label}</p>
              <p className="text-primary font-black text-sm mt-1">{brl(priceOf[kind])}</p>
            </div>
            <span className="flex items-center gap-1 text-[10px] text-zinc-500 font-bold uppercase tracking-widest"><Move3d size={14} /> Arraste para girar</span>
          </div>
          {/* opções de tipo, compactas dentro do 3D (só no celular) */}
          <div className="md:hidden absolute left-3 top-[88px] z-10 flex flex-col gap-1.5">
            {MUG_ORDER.map((k) => {
              const active = kind === k;
              const soon = !!MUGS[k].soon;
              return (
                <button
                  key={k} type="button" disabled={soon} onClick={() => !soon && setKind(k)} aria-label={MUGS[k].label}
                  className={`w-[54px] rounded-xl border bg-black/50 backdrop-blur-sm flex flex-col items-center pt-1 pb-1 transition ${soon ? 'border-zinc-800 opacity-60' : active ? 'border-primary shadow-[0_0_14px_rgba(245,158,11,0.35)]' : 'border-zinc-700'}`}
                >
                  <div className="h-[38px] w-full flex items-center justify-center">
                    {thumbs && <img src={thumbs[k]} alt="" className="max-h-full max-w-full object-contain" />}
                  </div>
                  <span className="text-[8px] font-black text-white uppercase tracking-wide leading-none mt-0.5">{k === 'comum' ? 'Comum' : k === 'magica' ? 'Mágica' : 'Xícara'}</span>
                  <span className="text-[8px] font-bold text-primary leading-none mt-0.5">{soon ? 'Breve' : brl(priceOf[k]).replace('R$\u00a0', '')}</span>
                </button>
              );
            })}
          </div>
          {!webglFail && <RecordButton getCanvas={() => viewerRef.current?.getCanvas() ?? null} onRecordingChange={(on) => viewerRef.current?.setRecording(on)} />}
          {spec.magic && (
            <button
              type="button" onClick={() => setHot((h) => !h)}
              className={`absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl transition active:scale-95 ${hot ? 'bg-sky-500 text-white' : 'bg-orange-500 text-white'}`}
            >
              {hot ? <><Snowflake size={16} /> Esfriar</> : <><Flame size={16} /> Esquentar</>}
            </button>
          )}
        </div>

        <div className="hidden md:grid md:grid-cols-1 md:grid-rows-3 md:h-full min-h-0 gap-3">
          {MUG_ORDER.map((k) => {
            const active = kind === k;
            return (
              <button
                key={k} type="button" disabled={!!MUGS[k].soon} onClick={() => !MUGS[k].soon && setKind(k)}
                className={`relative min-h-0 rounded-2xl border overflow-hidden flex flex-col items-center justify-end p-2 transition bg-gradient-to-b from-zinc-900 to-zinc-950 ${MUGS[k].soon ? 'border-zinc-800 opacity-60 cursor-not-allowed' : active ? 'border-primary shadow-[0_0_24px_rgba(245,158,11,0.25)]' : 'border-zinc-800 hover:border-zinc-600'}`}
              >
                <div className="flex-1 min-h-0 w-full h-[84px] md:h-auto flex items-center justify-center">
                  {thumbs && <img src={thumbs[k]} alt={MUGS[k].label} className="max-h-full max-w-full object-contain" />}
                </div>
                <span className="text-[10px] font-black text-white uppercase tracking-wider leading-tight text-center">{MUGS[k].short}</span>
                {MUGS[k].soon
                  ? <span className="mt-0.5 px-2 py-0.5 rounded-full bg-white/10 border border-white/10 text-[9px] font-black text-zinc-300 uppercase tracking-widest">Em breve</span>
                  : <span className="text-[10px] font-bold text-primary">{brl(priceOf[k])}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* editor */}
      <MugEditor printWMm={spec.printWMm} printHMm={spec.printHMm} onDesign={onDesign} />
    </div>
  );
}
