import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace, type PerspectiveCamera } from 'three';
import { Bounds, Center, ContactShadows, Environment, Lightformer, OrbitControls, useGLTF, useProgress } from '@react-three/drei';
import { Minus, Plus, RotateCw } from 'lucide-react';
import type { OrbitControls as Controls } from 'three-stdlib';
import { ProceduralJersey, type JerseyLook } from './ProceduralJersey';

function Model({ url, playerName, playerNumber }: { url: string; playerName?: string; playerNumber?: string }) {
  const { scene } = useGLTF(url);
  // A model opts into live lettering with text-free planes named "PlayerName" / "PlayerNumber".
  useEffect(() => {
    const cleanups: (() => void)[] = [];
    for (const [node, value] of [['PlayerName', playerName], ['PlayerNumber', playerNumber]] as const) {
      const mesh = scene.getObjectByName(node) as any;
      if (!mesh?.isMesh) continue;
      mesh.visible = Boolean(value);
      if (!value) continue;
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = node === 'PlayerName' ? 128 : 512;
      const ctx = canvas.getContext('2d')!;
      ctx.font = `${canvas.height * 0.8}px Anton, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 8;
      ctx.strokeText(value.toUpperCase(), 256, canvas.height / 2, 500);
      ctx.fillText(value.toUpperCase(), 256, canvas.height / 2, 500);
      const original = mesh.material;
      const map = new CanvasTexture(canvas);
      map.colorSpace = SRGBColorSpace;
      map.flipY = false;
      mesh.material = new MeshStandardMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
      cleanups.push(() => { mesh.material = original; });
    }
    return () => cleanups.forEach((c) => c());
  }, [scene, playerName, playerNumber]);

  return (
    <Bounds fit clip observe margin={1.15}>
      <Center><primitive object={scene} /></Center>
    </Bounds>
  );
}

/** Plain HTML over the canvas while model files download. */
function Loader() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <div role="status" className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-3 text-xs font-bold text-muted">
      <span className="size-10 animate-spin rounded-full border-2 border-lime border-t-transparent" />
      {Math.round(progress)}%
    </div>
  );
}

/** Widens the lens on tall, narrow screens so the sleeves stay in frame. */
function FitLens() {
  const { camera, size } = useThree();
  useEffect(() => {
    const lens = camera as PerspectiveCamera;
    const aspect = size.width / size.height;
    lens.fov = aspect >= 1 ? 35 : Math.min(52, (2 * Math.atan(Math.tan((35 * Math.PI) / 360) / aspect) * 180) / Math.PI);
    lens.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

function Spin({ controls, target, auto }: { controls: React.RefObject<Controls | null>; target: React.RefObject<number | null>; auto: boolean }) {
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    if (target.current !== null) {
      const now = c.getAzimuthalAngle();
      let diff = target.current - now;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      if (Math.abs(diff) < 0.01) target.current = null;
      c.setAzimuthalAngle(now + diff * Math.min(1, dt * 7));
    } else if (auto) {
      c.setAzimuthalAngle(c.getAzimuthalAngle() + dt * 0.45);
    }
    c.update();
  });
  return null;
}

export interface ViewerProps extends JerseyLook {
  modelUrl?: string;
  /** Decorative mode for the home page: spins on its own and lets the page scroll. */
  showcase?: boolean;
  view?: 'front' | 'back';
}

export default function Viewer({ modelUrl, showcase = false, view, ...look }: ViewerProps) {
  const controls = useRef<Controls>(null);
  const target = useRef<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [auto, setAuto] = useState(!reduced);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  const face = (angle: number) => { setAuto(false); target.current = angle; };
  // Typing a name or number turns the shirt around so the buyer sees it.
  useEffect(() => { if (view) face(view === 'back' ? Math.PI : 0); }, [view, look.playerName, look.playerNumber]);

  const zoom = (factor: number) => {
    const c = controls.current;
    if (!c) return;
    const offset = c.object.position.clone().sub(c.target);
    const length = Math.min(c.maxDistance, Math.max(c.minDistance, offset.length() * factor));
    c.object.position.copy(c.target).add(offset.setLength(length));
    c.update();
  };

  return (
    <div ref={box} className="relative h-full w-full">
      <Canvas shadows dpr={[1, 1.75]} camera={{ position: [0, 0.15, 5.2], fov: 35 }} frameloop={visible ? 'always' : 'never'}
        style={{ touchAction: showcase ? 'pan-y' : 'none' }} aria-label="3D jersey preview. Drag to rotate.">
        <FitLens />
        <ambientLight intensity={0.55} />
        <spotLight position={[3, 4, 4]} angle={0.45} penumbra={1} intensity={60} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
        <spotLight position={[-4, 2, -3]} angle={0.5} penumbra={1} intensity={45} color="#D7FF3F" />
        <directionalLight position={[-3, 1, 3]} intensity={0.6} />
        <Suspense fallback={null}>
          {modelUrl ? <Model url={modelUrl} playerName={look.playerName} playerNumber={look.playerNumber} /> : <ProceduralJersey {...look} />}
          <Environment resolution={128}>
            <Lightformer intensity={1.6} position={[0, 3, 3]} scale={[6, 2, 1]} />
            <Lightformer intensity={0.8} position={[-4, 0, 1]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} />
            <Lightformer intensity={0.8} position={[4, 0, 1]} rotation-y={-Math.PI / 2} scale={[4, 3, 1]} />
          </Environment>
        </Suspense>
        <ContactShadows position={[0, -1.45, 0]} opacity={0.65} scale={6} blur={2.4} far={3} />
        <OrbitControls ref={controls as never} enablePan={false} enableZoom={!showcase} minDistance={3} maxDistance={7.5}
          minPolarAngle={Math.PI / 3} maxPolarAngle={Math.PI / 1.75} onStart={() => { setAuto(false); target.current = null; }} />
        <Spin controls={controls} target={target} auto={auto} />
      </Canvas>
      {modelUrl && <Loader />}
      {!showcase && (
        <div className="glass absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full p-1 text-xs font-bold whitespace-nowrap">
          <button className="rounded-full px-3 py-2 hover:bg-white/10" onClick={() => face(0)}>Front</button>
          <button className="rounded-full px-3 py-2 hover:bg-white/10" onClick={() => face(Math.PI)}>Back</button>
          <button className={`rounded-full p-2 ${auto ? 'bg-lime text-ink' : 'hover:bg-white/10'}`} aria-label="Auto rotate" aria-pressed={auto} onClick={() => setAuto(!auto)}><RotateCw size={15} /></button>
          <button className="rounded-full p-2 hover:bg-white/10" aria-label="Zoom in" onClick={() => zoom(0.85)}><Plus size={15} /></button>
          <button className="rounded-full p-2 hover:bg-white/10" aria-label="Zoom out" onClick={() => zoom(1.18)}><Minus size={15} /></button>
        </div>
      )}
    </div>
  );
}
