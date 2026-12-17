import React, { useEffect, useRef, useState } from 'react';
import { Video, Square, Download } from 'lucide-react';

interface Props {
  getCanvas: () => HTMLCanvasElement | null;
  /** liga/desliga o redesenho contínuo do 3D enquanto grava */
  onRecordingChange: (on: boolean) => void;
  maxSeconds?: number;
}

const pickMime = (): string => {
  const list = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const MR: any = (window as any).MediaRecorder;
  if (!MR?.isTypeSupported) return '';
  return list.find((t) => MR.isTypeSupported(t)) || '';
};

export default function RecordButton({ getCanvas, onRecordingChange, maxSeconds = 10 }: Props) {
  const [rec, setRec] = useState(false);
  const [secs, setSecs] = useState(0);
  const [saved, setSaved] = useState<{ url: string; name: string } | null>(null);
  const [err, setErr] = useState('');
  const R = useRef<{ mr: MediaRecorder | null; raf: number; timer: number; tick: number; stop: () => void }>({ mr: null, raf: 0, timer: 0, tick: 0, stop: () => {} });

  const supported = typeof window !== 'undefined' && !!(window as any).MediaRecorder && !!HTMLCanvasElement.prototype.captureStream;

  useEffect(() => () => { R.current.stop(); if (saved) URL.revokeObjectURL(saved.url); /* eslint-disable-next-line */ }, []);

  const start = () => {
    const src = getCanvas();
    if (!src) { setErr('A visualização 3D ainda não está pronta.'); return; }
    setErr('');
    if (saved) { URL.revokeObjectURL(saved.url); setSaved(null); }

    // canvas 2D com o fundo do site + o 3D por cima (o canvas do WebGL é transparente)
    const W = src.width, H = src.height;
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const ctx = out.getContext('2d')!;
    const draw = () => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#18181b'); g.addColorStop(1, '#09090b');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.drawImage(src, 0, 0, W, H);
      R.current.raf = requestAnimationFrame(draw);
    };

    const mime = pickMime();
    let mr: MediaRecorder;
    try {
      const stream = out.captureStream(30);
      mr = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 4_000_000 } : undefined);
    } catch {
      setErr('Seu navegador não permite gravar vídeo.');
      return;
    }
    const chunks: BlobPart[] = [];
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = () => {
      cancelAnimationFrame(R.current.raf);
      clearTimeout(R.current.timer); clearInterval(R.current.tick);
      onRecordingChange(false);
      setRec(false);
      const type = mr.mimeType || mime || 'video/webm';
      const blob = new Blob(chunks, { type });
      if (!blob.size) { setErr('Não consegui gravar. Tente de novo.'); return; }
      const name = `caneca-3d.${type.includes('mp4') ? 'mp4' : 'webm'}`;
      const url = URL.createObjectURL(blob);
      setSaved({ url, name });
      const a = document.createElement('a'); // baixa sozinho
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
    };

    R.current.mr = mr;
    R.current.stop = () => { if (mr.state !== 'inactive') mr.stop(); };
    onRecordingChange(true);
    draw();
    mr.start(250);
    setRec(true); setSecs(0);
    const t0 = Date.now();
    R.current.tick = window.setInterval(() => setSecs(Math.min(maxSeconds, Math.floor((Date.now() - t0) / 1000))), 250);
    R.current.timer = window.setTimeout(() => R.current.stop(), maxSeconds * 1000);
  };

  if (!supported) return null;

  return (
    <div className="absolute bottom-4 right-4 z-10 flex flex-col items-end gap-2">
      {saved && !rec && (
        <a href={saved.url} download={saved.name} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/70 border border-zinc-700 text-[10px] font-black uppercase tracking-wider text-white">
          <Download size={12} /> Baixar de novo
        </a>
      )}
      {err && <span className="px-3 py-1.5 rounded-xl bg-black/70 text-[10px] font-bold text-red-400">{err}</span>}
      <button
        type="button" onClick={rec ? () => R.current.stop() : start}
        className={`flex items-center gap-2 px-4 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl transition active:scale-95 ${rec ? 'bg-red-600 text-white' : 'bg-black/60 backdrop-blur-sm border border-zinc-600 text-white'}`}
        aria-label={rec ? 'Parar gravação' : 'Gravar vídeo'}
      >
        {rec ? <><Square size={14} className="fill-white" /> Parar {secs}/{maxSeconds}s</> : <><Video size={16} /> Gravar</>}
      </button>
    </div>
  );
}
