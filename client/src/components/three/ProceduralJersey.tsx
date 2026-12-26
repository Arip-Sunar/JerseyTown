import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { paintJersey } from '../../lib/pattern';
import type { Color, Pattern } from '../../lib/types';

export interface JerseyLook { colors: Color[]; pattern: Pattern; playerName?: string; playerNumber?: string; patch?: string }

const HEM = -1.3, CHEST = 0.5, NECK = 1.18;

/** A shirt built from rings: an oval body that narrows into sloping shoulders and a neckline. */
function torsoGeometry() {
  const cols = 120, body = 36, shoulder = 18;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let r = 0; r <= body + shoulder; r++) {
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const a = Math.PI - u * Math.PI * 2; // u 0.25 is the front
      const cos = Math.cos(a), sin = Math.sin(a);
      let x: number, y: number, z: number;
      const oval = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8;
      if (r <= body) {
        const t = r / body;
        y = HEM + (CHEST - HEM) * t;
        const w = 0.77 - 0.06 * Math.sin(Math.PI * t) + 0.08 * t * t;
        const d = 0.3 + 0.05 * Math.sin(Math.PI * t);
        const fold = 1 + 0.018 * Math.sin(a * 7 + y * 4) * (1 - t);
        x = w * oval(cos) * fold;
        z = d * oval(sin) * fold;
      } else {
        const s = (r - body) / shoulder;
        const dip = sin > 0 ? 0.17 * sin * sin : 0.04 * sin * sin;
        x = THREE.MathUtils.lerp(0.79 * oval(cos), 0.3 * cos, s);
        z = THREE.MathUtils.lerp(0.3 * oval(sin), 0.21 * sin, s * s);
        y = THREE.MathUtils.lerp(CHEST, NECK - dip, s) + 0.05 * Math.sin(Math.PI * s);
      }
      pos.push(x, y, z);
      uv.push(u, (y - HEM) / (NECK - HEM + 0.02));
    }
  }
  const row = cols + 1;
  for (let r = 0; r < body + shoulder; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * row + c;
      idx.push(i, i + 1, i + row, i + 1, i + row + 1, i + row);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function Sleeve({ side, color, trim, patch }: { side: 1 | -1; color: string; trim: string; patch?: boolean }) {
  const { geometry, end, quaternion } = useMemo(() => {
    const from = new THREE.Vector3(side * 0.57, 0.7, 0);
    const end = new THREE.Vector3(side * 1.25, 0.14, 0);
    const dir = end.clone().sub(from);
    const geometry = new THREE.CylinderGeometry(0.2, 0.33, dir.length(), 40, 8, true);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    geometry.applyQuaternion(quaternion);
    geometry.translate(...from.clone().add(end).multiplyScalar(0.5).toArray());
    geometry.scale(1, 1, 0.72);
    return { geometry, end, quaternion };
  }, [side]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <group>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial color={color} roughness={0.75} side={THREE.DoubleSide} />
      </mesh>
      <group scale={[1, 1, 0.72]}>
        <group position={end} quaternion={quaternion}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.2, 0.028, 12, 48]} />
            <meshStandardMaterial color={trim} roughness={0.6} />
          </mesh>
        </group>
      </group>
      {patch && (
        <mesh position={[side * 0.98, 0.4, 0.195]} rotation={[0, side * 0.12, side * -0.68]}>
          <circleGeometry args={[0.085, 32]} />
          <meshStandardMaterial color="#D7FF3F" roughness={0.4} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      )}
    </group>
  );
}

export function ProceduralJersey({ colors, pattern, playerName, playerNumber, patch }: JerseyLook) {
  const geometry = useMemo(torsoGeometry, []);
  const [{ canvas, texture }] = useState(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return { canvas, texture };
  });

  useEffect(() => {
    let live = true;
    const draw = () => {
      if (!live) return;
      paintJersey(canvas, colors, pattern, playerName, playerNumber);
      texture.needsUpdate = true;
    };
    draw();
    document.fonts.load('100px Anton').then(draw); // repaint once the lettering font arrives
    return () => { live = false; };
  }, [canvas, texture, colors, pattern, playerName, playerNumber]);
  useEffect(() => () => { geometry.dispose(); texture.dispose(); }, [geometry, texture]);

  const a = colors[0]?.hex ?? '#444444';
  const b = colors[1]?.hex ?? '#ffffff';
  const collar = useMemo(() => {
    const points = Array.from({ length: 64 }, (_, i) => {
      const t = (i / 64) * Math.PI * 2;
      const sin = Math.sin(t);
      return new THREE.Vector3(0.3 * Math.cos(t), NECK - (sin > 0 ? 0.17 : 0.04) * sin * sin, 0.21 * sin);
    });
    return new THREE.CatmullRomCurve3(points, true);
  }, []);

  return (
    <group position={[0, 0.05, 0]}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial map={texture} roughness={0.75} side={THREE.DoubleSide} />
      </mesh>
      <mesh>
        <tubeGeometry args={[collar, 96, 0.04, 12, true]} />
        <meshStandardMaterial color={b} roughness={0.6} />
      </mesh>
      <Sleeve side={1} color={a} trim={b} patch={Boolean(patch)} />
      <Sleeve side={-1} color={pattern === 'halves' ? b : a} trim={b} />
    </group>
  );
}
