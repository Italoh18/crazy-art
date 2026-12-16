import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Stage, Layer, Rect, Text as KText, Image as KImage, Transformer } from 'react-konva';
import useImage from 'use-image';
import { Type, ImagePlus, Trash2, ArrowUpToLine, Eraser } from 'lucide-react';

export const DESIGN_W = 1000;
const FONTS = ['Outfit', 'Inter', 'Jost', 'Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Impact'];

interface BaseEl { id: string; x: number; y: number; rotation: number }
interface TextEl extends BaseEl { type: 'text'; text: string; fontSize: number; fontFamily: string; fill: string }
interface ImageEl extends BaseEl { type: 'image'; src: string; width: number; height: number }
type El = TextEl | ImageEl;

interface Props {
  printWMm: number;
  printHMm: number;
  onDesign: (canvas: HTMLCanvasElement) => void;
}

const uid = () => Math.random().toString(36).slice(2, 9);
const cm = (mm: number) => String(+(mm / 10).toFixed(1)).replace('.', ',');

function ImageNode({ el, onSelect, onChange, onMove }: {
  el: ImageEl; onSelect: () => void; onChange: (p: Partial<ImageEl>) => void; onMove: () => void;
}) {
  const [img] = useImage(el.src);
  return (
    <KImage
      id={el.id} image={img} x={el.x} y={el.y} width={el.width} height={el.height} rotation={el.rotation}
      draggable onClick={onSelect} onTap={onSelect} onDragMove={onMove} onTransform={onMove}
      onDragEnd={(e) => onChange({ x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const n = e.target;
        const sx = n.scaleX(), sy = n.scaleY();
        n.scaleX(1); n.scaleY(1);
        onChange({ x: n.x(), y: n.y(), rotation: n.rotation(), width: Math.max(10, n.width() * sx), height: Math.max(10, n.height() * sy) });
      }}
    />
  );
}

export default function MugEditor({ printWMm, printHMm, onDesign }: Props) {
  const DESIGN_H = Math.round((DESIGN_W * printHMm) / printWMm);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<any>(null);
  const trRef = useRef<any>(null);
  const trLayerRef = useRef<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [boxW, setBoxW] = useState(640);
  const [bg, setBg] = useState('#ffffff');
  const [els, setEls] = useState<El[]>([]);
  const [sel, setSel] = useState<string | null>(null);

  const scale = boxW / DESIGN_W;
  const selected = els.find((e) => e.id === sel) || null;

  useEffect(() => {
    const ro = new ResizeObserver(() => { if (wrapRef.current) setBoxW(Math.max(280, wrapRef.current.clientWidth)); });
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  // exporta a arte como textura: rápido durante o arraste, em alta qualidade ao parar
  const timers = useRef<{ raf: number; hq: number }>({ raf: 0, hq: 0 });
  const exportNow = useCallback((width: number) => {
    const stage = stageRef.current;
    const trLayer = trLayerRef.current;
    if (!stage || !trLayer) return;
    trLayer.hide();
    const c: HTMLCanvasElement = stage.toCanvas({ pixelRatio: width / stage.width() });
    trLayer.show();
    onDesign(c);
  }, [onDesign]);
  const schedule = useCallback(() => {
    cancelAnimationFrame(timers.current.raf);
    timers.current.raf = requestAnimationFrame(() => exportNow(900));
    window.clearTimeout(timers.current.hq);
    timers.current.hq = window.setTimeout(() => exportNow(1600), 220);
  }, [exportNow]);
  useEffect(() => () => { cancelAnimationFrame(timers.current.raf); window.clearTimeout(timers.current.hq); }, []);
  useEffect(() => { schedule(); }, [els, bg, boxW, printWMm, printHMm, schedule]);

  // transformer acompanha a seleção
  useEffect(() => {
    const tr = trRef.current, stage = stageRef.current;
    if (!tr || !stage) return;
    const node = sel ? stage.findOne('#' + sel) : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [sel, els]);

  // Delete apaga o item selecionado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { setEls((l) => l.filter((x) => x.id !== sel)); setSel(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sel]);

  const patch = (id: string, p: Partial<El>) => setEls((l) => l.map((e) => (e.id === id ? ({ ...e, ...p } as El) : e)));

  const isDark = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 128;
  };

  const addText = () => {
    const id = uid();
    const fontSize = Math.round(DESIGN_H * 0.2);
    setEls((l) => [...l, { id, type: 'text', text: 'Seu texto', x: DESIGN_W * 0.3, y: DESIGN_H * 0.38, rotation: 0, fontSize, fontFamily: 'Outfit', fill: isDark(bg) ? '#ffffff' : '#111111' }]);
    setSel(id);
  };

  const addImage = (file: File) => {
    const url = URL.createObjectURL(file);
    const im = new window.Image();
    im.onload = () => {
      const k = Math.min((DESIGN_W * 0.8) / im.naturalWidth, (DESIGN_H * 0.8) / im.naturalHeight);
      const w = im.naturalWidth * k, h = im.naturalHeight * k;
      const id = uid();
      setEls((l) => [...l, { id, type: 'image', src: url, x: (DESIGN_W - w) / 2, y: (DESIGN_H - h) / 2, rotation: 0, width: w, height: h }]);
      setSel(id);
    };
    im.src = url;
  };

  const changeFont = (id: string, font: string) => {
    patch(id, { fontFamily: font } as Partial<TextEl>);
    (document as any).fonts?.load(`40px "${font}"`).then(() => { stageRef.current?.batchDraw(); schedule(); });
  };

  const bringFront = (id: string) => setEls((l) => { const e = l.find((x) => x.id === id); return e ? [...l.filter((x) => x.id !== id), e] : l; });
  const remove = (id: string) => { setEls((l) => l.filter((x) => x.id !== id)); setSel(null); };

  const btn = 'flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition border';

  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-4 md:p-5">
      <div ref={wrapRef} className="w-full">
        <div
          className="mx-auto rounded-xl overflow-hidden border border-zinc-700 shadow-inner"
          style={{ width: boxW, height: DESIGN_H * scale, backgroundImage: 'repeating-conic-gradient(#27272a 0% 25%, #18181b 0% 50%)', backgroundSize: '16px 16px' }}
        >
          <Stage
            ref={stageRef} width={boxW} height={DESIGN_H * scale} scaleX={scale} scaleY={scale}
            onMouseDown={(e) => { if (e.target === e.target.getStage() || e.target.name() === 'bg') setSel(null); }}
            onTouchStart={(e) => { if (e.target === e.target.getStage() || e.target.name() === 'bg') setSel(null); }}
          >
            <Layer>
              <Rect name="bg" x={0} y={0} width={DESIGN_W} height={DESIGN_H} fill={bg} />
              {els.map((el) =>
                el.type === 'text' ? (
                  <KText
                    key={el.id} id={el.id} x={el.x} y={el.y} text={el.text} fontSize={el.fontSize} fontFamily={el.fontFamily}
                    fill={el.fill} rotation={el.rotation} draggable
                    onClick={() => setSel(el.id)} onTap={() => setSel(el.id)} onDragMove={schedule} onTransform={schedule}
                    onDragEnd={(e) => patch(el.id, { x: e.target.x(), y: e.target.y() })}
                    onTransformEnd={(e) => {
                      const n = e.target;
                      const k = Math.max(n.scaleX(), n.scaleY());
                      n.scaleX(1); n.scaleY(1);
                      patch(el.id, { x: n.x(), y: n.y(), rotation: n.rotation(), fontSize: Math.max(8, el.fontSize * k) } as Partial<TextEl>);
                    }}
                  />
                ) : (
                  <ImageNode key={el.id} el={el} onSelect={() => setSel(el.id)} onMove={schedule} onChange={(p) => patch(el.id, p)} />
                ),
              )}
            </Layer>
            <Layer ref={trLayerRef}>
              <Transformer
                ref={trRef} rotateEnabled keepRatio
                enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
                anchorSize={12} anchorCornerRadius={6} borderStroke="#F59E0B" anchorStroke="#F59E0B"
                boundBoxFunc={(o, n) => (n.width < 12 || n.height < 12 ? o : n)}
              />
            </Layer>
          </Stage>
        </div>
      </div>

      {/* barra do item selecionado */}
      <div className="min-h-[44px] mt-3 flex flex-wrap items-center gap-2">
        {selected?.type === 'text' && (
          <>
            <input
              value={selected.text} onChange={(e) => patch(selected.id, { text: e.target.value } as Partial<TextEl>)}
              className="bg-black/50 border border-zinc-700 text-white text-sm rounded-xl px-3 py-2 w-44 focus:border-primary outline-none" placeholder="Texto"
            />
            <select
              value={selected.fontFamily} onChange={(e) => changeFont(selected.id, e.target.value)}
              className="bg-black/50 border border-zinc-700 text-white text-sm rounded-xl px-2 py-2 focus:border-primary outline-none"
            >
              {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
            <label className="flex items-center gap-2 text-[10px] text-zinc-400 font-bold uppercase">
              Cor
              <input type="color" value={selected.fill} onChange={(e) => patch(selected.id, { fill: e.target.value } as Partial<TextEl>)} className="w-8 h-8 rounded-lg bg-transparent border border-zinc-700 cursor-pointer" />
            </label>
            <label className="flex items-center gap-2 text-[10px] text-zinc-400 font-bold uppercase">
              Tamanho
              <input
                type="range" min={12} max={Math.round(DESIGN_H * 0.9)} value={Math.round(selected.fontSize)}
                onChange={(e) => patch(selected.id, { fontSize: Number(e.target.value) } as Partial<TextEl>)} className="w-28 accent-amber-500"
              />
            </label>
          </>
        )}
        {selected && (
          <>
            <button type="button" onClick={() => bringFront(selected.id)} className={`${btn} border-zinc-700 text-zinc-300 hover:border-zinc-500`}><ArrowUpToLine size={14} /> Frente</button>
            <button type="button" onClick={() => remove(selected.id)} className={`${btn} border-red-500/40 text-red-300 hover:bg-red-500/10`}><Trash2 size={14} /> Excluir</button>
          </>
        )}
        {!selected && <p className="text-[11px] text-zinc-500">Toque num item para editar, mover, girar ou redimensionar pelos cantos.</p>}
      </div>

      {/* barra de baixo, como no esboço */}
      <div className="mt-3 pt-3 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-400 font-bold">{cm(printHMm)}cm de altura x {cm(printWMm)}cm de largura</p>
        <div className="flex items-center gap-2 flex-wrap">
          <label className="flex items-center gap-2 text-[10px] text-zinc-400 font-bold uppercase leading-tight cursor-pointer">
            <span className="relative w-9 h-9 rounded-full border-2 border-zinc-600 overflow-hidden block" style={{ backgroundColor: bg }}>
              <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="absolute inset-0 opacity-0 w-full h-full cursor-pointer" />
            </span>
            Cor de<br />fundo
          </label>
          <button type="button" onClick={addText} className={`${btn} bg-white/5 border-white/10 text-white hover:border-primary/60`}><Type size={14} /> Adicionar texto</button>
          <button type="button" onClick={() => fileRef.current?.click()} className={`${btn} bg-white/5 border-white/10 text-white hover:border-primary/60`}><ImagePlus size={14} /> Adicionar imagem</button>
          {(els.length > 0 || bg !== '#ffffff') && (
            <button type="button" onClick={() => { setEls([]); setSel(null); setBg('#ffffff'); }} className={`${btn} border-zinc-700 text-zinc-400 hover:text-white`}><Eraser size={14} /> Limpar</button>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) addImage(f); e.target.value = ''; }} />
        </div>
      </div>
    </div>
  );
}
