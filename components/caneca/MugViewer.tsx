import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MUGS, MugKind, MugBuild, buildMug, composeTexture, frameCamera, makeShadow } from './mugModels';

interface Props {
  kind: MugKind;
  design: HTMLCanvasElement | null;
  version: number;
  hot: boolean;
  className?: string;
}

function makeLights(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a95, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(120, 220, -160);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.45);
  fill.position.set(-200, 80, -120);
  scene.add(fill);
}

export interface MugViewerHandle {
  getCanvas: () => HTMLCanvasElement | null;
  /** Durante a gravação o 3D redesenha a cada quadro (normalmente só redesenha quando algo muda). */
  setRecording: (on: boolean) => void;
}

const MugViewer = forwardRef<MugViewerHandle, Props>(function MugViewer({ kind, design, version, hot, className }, ref) {
  const mountRef = useRef<HTMLDivElement>(null);
  const S = useRef<{
    renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; controls: OrbitControls;
    mug: MugBuild | null; shadow: THREE.Mesh | null; need: boolean; heat: number; raf: number; anim: number; rec: boolean;
  } | null>(null);
  useImperativeHandle(ref, () => ({
    getCanvas: () => S.current?.renderer.domElement ?? null,
    setRecording: (on: boolean) => { if (S.current) { S.current.rec = on; S.current.need = true; } },
  }), []);
  const live = useRef({ kind, design, hot });
  live.current = { kind, design, hot };

  // inicialização única
  useEffect(() => {
    const mount = mountRef.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab';

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    makeLights(scene);

    const camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 + 0.15;
    controls.rotateSpeed = 0.9;

    const st = { renderer, scene, camera, controls, mug: null as MugBuild | null, shadow: null as THREE.Mesh | null, need: true, heat: 0, raf: 0, anim: 0, rec: false };
    S.current = st;
    controls.addEventListener('change', () => { st.need = true; });

    const resize = () => {
      const w = mount.clientWidth || 1, h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      st.need = true;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const loop = () => {
      st.raf = requestAnimationFrame(loop);
      if (!st.need && !st.rec) return;
      st.need = false;
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(st.raf);
      cancelAnimationFrame(st.anim);
      ro.disconnect();
      controls.dispose();
      st.mug?.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      S.current = null;
    };
  }, []);

  const redraw = () => {
    const st = S.current;
    if (!st?.mug) return;
    const spec = MUGS[live.current.kind];
    composeTexture(spec, st.mug.texCanvas, live.current.design, spec.magic ? st.heat : 1);
    st.mug.wallTexture.needsUpdate = true;
    st.need = true;
  };

  // troca de modelo
  useEffect(() => {
    const st = S.current;
    if (!st) return;
    const spec = MUGS[kind];
    if (st.mug) { st.scene.remove(st.mug.group); st.mug.dispose(); }
    if (st.shadow) { st.scene.remove(st.shadow); }
    st.mug = buildMug(spec);
    st.scene.add(st.mug.group);
    st.shadow = makeShadow(spec);
    st.scene.add(st.shadow);
    st.heat = 0; // mágica sempre começa fria
    const { target } = frameCamera(st.camera, spec);
    st.controls.target.copy(target);
    st.controls.update();
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  // arte mudou
  useEffect(() => { redraw(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [version, design]);

  // esquentar / esfriar (animação)
  useEffect(() => {
    const st = S.current;
    if (!st) return;
    cancelAnimationFrame(st.anim);
    if (!MUGS[kind].magic) { st.heat = 1; redraw(); return; }
    const from = st.heat, to = hot ? 1 : 0, dur = 3200 * Math.abs(to - from);
    if (dur === 0) { redraw(); return; }
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      st.heat = from + (to - from) * (k * 0.75 + 0.25 * k * k * (3 - 2 * k));
      redraw();
      if (k < 1) st.anim = requestAnimationFrame(step);
    };
    st.anim = requestAnimationFrame(step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hot, kind]);

  return <div ref={mountRef} className={className} />;
});

export default MugViewer;

/** Renderiza uma miniatura (PNG) de cada tipo, sem arte, usando um renderer temporário. */
export function renderThumbnails(size = 240): Record<MugKind, string> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  makeLights(scene);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
  const out = {} as Record<MugKind, string>;
  (Object.keys(MUGS) as MugKind[]).forEach((k) => {
    const spec = MUGS[k];
    const mug = buildMug(spec);
    const shadow = makeShadow(spec);
    scene.add(mug.group, shadow);
    const { target } = frameCamera(camera, spec, -56, 10);
    camera.lookAt(target);
    renderer.render(scene, camera);
    out[k] = renderer.domElement.toDataURL('image/png');
    scene.remove(mug.group, shadow);
    mug.dispose();
  });
  pmrem.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}
