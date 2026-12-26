import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import type { ViewerProps } from './Viewer';

const Viewer = lazy(() => import('./Viewer'));

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const hasWebGL = () => {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; }
};

/** Loads three.js only when needed and falls back to flat images if 3D cannot run. */
export function LazyViewer({ fallback, ...props }: ViewerProps & { fallback: ReactNode }) {
  const [ok] = useState(hasWebGL);
  if (!ok) return <>{fallback}</>;
  return (
    <Boundary key={props.modelUrl} fallback={fallback}>
      <Suspense fallback={<div className="grid h-full place-items-center"><span className="size-10 animate-spin rounded-full border-2 border-lime border-t-transparent" /></div>}>
        <Viewer {...props} />
      </Suspense>
    </Boundary>
  );
}
