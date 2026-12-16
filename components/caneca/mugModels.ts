import * as THREE from 'three';

export type MugKind = 'comum' | 'magica' | 'xicara';

export interface MugSpec {
  kind: MugKind;
  label: string;
  short: string;
  fallbackPrice: number;
  magic: boolean;
  soon?: boolean;    // aparece como "Em breve" e não pode ser selecionada
  heightMm: number;
  rTop: number;      // raio externo no topo (mm)
  rBottom: number;   // raio externo na base (mm)
  printWMm: number;  // área de impressão (mm)
  printHMm: number;
  handle: { yTop: number; yBottom: number; reach: number; tube: number };
}

// Medidas em mm. Caneca: 9,7 cm de altura, 26 cm de circunferência, área de impressão 20 x 9,3 cm.
// ATENÇÃO: a área de impressão da xícara (14 x 4,5 cm) é estimativa — ajustar aqui se for diferente.
export const MUGS: Record<MugKind, MugSpec> = {
  comum: {
    kind: 'comum', label: 'Caneca de Porcelana', short: 'Porcelana comum', fallbackPrice: 32, magic: false,
    heightMm: 97, rTop: 41.4, rBottom: 41.4, printWMm: 200, printHMm: 93,
    handle: { yTop: 82, yBottom: 24, reach: 31, tube: 6 },
  },
  magica: {
    kind: 'magica', label: 'Caneca Mágica', short: 'Porcelana mágica', fallbackPrice: 42, magic: true,
    heightMm: 97, rTop: 41.4, rBottom: 41.4, printWMm: 200, printHMm: 93,
    handle: { yTop: 82, yBottom: 24, reach: 31, tube: 6 },
  },
  xicara: {
    kind: 'xicara', label: 'Xícara de Porcelana', short: 'Xícara', fallbackPrice: 25, magic: false, soon: true,
    heightMm: 60, rTop: 36, rBottom: 25, printWMm: 140, printHMm: 45,
    handle: { yTop: 50, yBottom: 22, reach: 20, tube: 4 },
  },
};

export const MUG_ORDER: MugKind[] = ['comum', 'magica', 'xicara'];

export const TEX_PX_PER_MM = 7;
const WALL = 3.5;
const FLOOR = 6;
export const HANDLE_COLD_MAGIC = '#101012';

export function textureSize(spec: MugSpec) {
  const circ = 2 * Math.PI * ((spec.rTop + spec.rBottom) / 2);
  return { w: Math.round(circ * TEX_PX_PER_MM), h: Math.round(spec.heightMm * TEX_PX_PER_MM), circ };
}

/** Desenha a textura da parede da caneca. heat: 0 = fria (mágica preta), 1 = quente (revela a arte). */
export function composeTexture(spec: MugSpec, canvas: HTMLCanvasElement, design: HTMLCanvasElement | null, heat: number) {
  const ctx = canvas.getContext('2d')!;
  const W = canvas.width, H = canvas.height;
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  if (design && design.width > 0) {
    const pw = spec.printWMm * TEX_PX_PER_MM, ph = spec.printHMm * TEX_PX_PER_MM;
    ctx.drawImage(design, (W - pw) / 2, (H - ph) / 2, pw, ph);
  }
  if (spec.magic && heat < 1) {
    // O calor sobe pela parede: a parte de baixo clareia primeiro e a frente de revelação vai subindo,
    // com uma borda suave. heat 0 = tudo preto, heat 1 = tudo revelado.
    const band = H * 0.22;
    const front = (1 - heat) * (H + band);          // posição da frente, contada do topo
    const solidH = Math.min(H, front);
    if (solidH > 0) {
      const g = ctx.createLinearGradient(0, front - band, 0, front);
      g.addColorStop(0, 'rgba(11,11,13,1)');
      g.addColorStop(1, 'rgba(11,11,13,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, solidH);
    }
  }
}

export interface MugBuild {
  group: THREE.Group;
  wallTexture: THREE.CanvasTexture;
  texCanvas: HTMLCanvasElement;
  dispose: () => void;
}

export function buildMug(spec: MugSpec): MugBuild {
  const { heightMm: H, rTop, rBottom } = spec;
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(o: T) => { disposables.push(o); return o; };

  const { w, h } = textureSize(spec);
  const texCanvas = document.createElement('canvas');
  texCanvas.width = w; texCanvas.height = h;
  composeTexture(spec, texCanvas, null, 0);
  const wallTexture = track(new THREE.CanvasTexture(texCanvas));
  wallTexture.colorSpace = THREE.SRGBColorSpace;
  wallTexture.anisotropy = 8;

  const glossy = (color: string | number, map?: THREE.Texture) => track(new THREE.MeshPhysicalMaterial({
    color, map: map ?? null, roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06,
  }));
  const white = glossy('#fbfbf8');
  const wallMat = glossy('#ffffff', wallTexture);
  const handleMat = glossy(spec.magic ? HANDLE_COLD_MAGIC : '#fbfbf8');

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, side?: THREE.Side) => {
    track(geo);
    if (side !== undefined) (mat as THREE.MeshPhysicalMaterial).side = side;
    const m = new THREE.Mesh(geo, mat);
    group.add(m);
    return m;
  };

  // parede externa (superfície estampada). Costura (u=0) fica do lado da alça (+Z); centro da arte em -Z.
  const wall = new THREE.CylinderGeometry(rTop, rBottom, H, 128, 1, true);
  wall.translate(0, H / 2, 0);
  add(wall, wallMat);

  // fundo externo
  const bottom = new THREE.CircleGeometry(rBottom, 64);
  bottom.rotateX(Math.PI / 2);
  bottom.translate(0, 0.05, 0);
  add(bottom, spec.magic ? glossy(HANDLE_COLD_MAGIC) : white);

  // borda
  const lip = new THREE.TorusGeometry(rTop - WALL / 2, WALL / 2, 24, 128);
  lip.rotateX(Math.PI / 2);
  lip.translate(0, H, 0);
  add(lip, white);

  // parede interna + chão interno
  const inner = new THREE.CylinderGeometry(rTop - WALL, rBottom - WALL, H - FLOOR, 128, 1, true);
  inner.translate(0, FLOOR + (H - FLOOR) / 2, 0);
  add(inner, glossy('#f4f4f1'), THREE.BackSide);
  const floor = new THREE.CircleGeometry(rBottom - WALL, 64);
  floor.rotateX(-Math.PI / 2);
  floor.translate(0, FLOOR, 0);
  add(floor, glossy('#f4f4f1'));

  // alça em C (plano vertical, saindo para +Z)
  const hd = spec.handle;
  const radiusAt = (y: number) => rBottom + (rTop - rBottom) * (y / H);
  const pts: THREE.Vector3[] = [];
  const mid = (hd.yTop + hd.yBottom) / 2, half = (hd.yTop - hd.yBottom) / 2;
  for (let i = 0; i <= 48; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / 48;
    const y = mid - half * Math.sin(a);
    const edge = Math.abs(a) > Math.PI / 2 - 0.001;
    const z = (edge ? radiusAt(y) - 2.5 : radiusAt(y) - 2) + hd.reach * Math.pow(Math.max(0, Math.cos(a)), 0.8);
    pts.push(new THREE.Vector3(0, y, z));
  }
  const handleGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, hd.tube, 20, false);
  handleGeo.scale(0.82, 1, 1);
  add(handleGeo, handleMat);

  return {
    group, wallTexture, texCanvas,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Posiciona a câmera para enquadrar a peça. az = graus a partir do centro da arte (-Z) em direção a +X. */
export function frameCamera(camera: THREE.PerspectiveCamera, spec: MugSpec, azDeg = -56, elDeg = 10) {
  const ext = Math.max(spec.heightMm, 2 * spec.rTop + spec.handle.reach) * 1.45;
  const d = (ext / 2) / Math.tan((camera.fov * Math.PI) / 360);
  const az = (azDeg * Math.PI) / 180, el = (elDeg * Math.PI) / 180;
  const target = new THREE.Vector3(0, spec.heightMm * 0.5, spec.handle.reach * 0.3);
  camera.position.set(target.x + d * Math.sin(az) * Math.cos(el), target.y + d * Math.sin(el), target.z - d * Math.cos(az) * Math.cos(el));
  camera.lookAt(target);
  return { target, distance: d };
}

export function makeShadow(spec: MugSpec): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const size = (spec.rTop + spec.handle.reach) * 3.4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, -0.4, spec.handle.reach * 0.35);
  return mesh;
}
