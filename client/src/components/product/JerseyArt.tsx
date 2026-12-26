import { useId } from 'react';
import type { Product } from '../../lib/types';
import { isLight } from '../../lib/pattern';

type Props = {
  product: Pick<Product, 'colors' | 'pattern' | 'images' | 'name'>;
  view?: 'front' | 'back';
  playerName?: string;
  playerNumber?: string;
  className?: string;
};

const BODY = 'M70 34 Q100 52 130 34 L156 44 L150 92 L148 214 Q100 224 52 214 L50 92 L44 44 Z';
const BACK = 'M70 34 Q100 40 130 34 L156 44 L150 92 L148 214 Q100 224 52 214 L50 92 L44 44 Z';

/** Shows uploaded photos when present, otherwise an original placeholder drawing. */
export function JerseyArt({ product, view = 'front', playerName, playerNumber, className = '' }: Props) {
  const id = useId().replace(/:/g, '');
  const image = product.images[view === 'front' ? 0 : 1];
  if (image) return <img src={image} alt={`${product.name}, ${view}`} loading="lazy" decoding="async" className={`object-contain ${className}`} />;

  const a = product.colors[0]?.hex ?? '#444444';
  const b = product.colors[1]?.hex ?? '#ffffff';
  const ink = isLight(a) ? '#111111' : '#ffffff';
  const path = view === 'front' ? BODY : BACK;

  return (
    <svg viewBox="0 0 200 240" className={className} role="img" aria-label={`${product.name}, ${view} (placeholder artwork)`}>
      <defs>
        <clipPath id={`c${id}`}><path d={path} /></clipPath>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
        <linearGradient id={`s${id}`} x1="0" x2="1">
          <stop stopColor="#000" stopOpacity=".35" /><stop offset=".3" stopColor="#000" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".1" /><stop offset=".72" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".35" />
        </linearGradient>
      </defs>
      {[1, -1].map((s) => (
        <g key={s} transform={s < 0 ? 'translate(200 0) scale(-1 1)' : undefined}>
          <path d="M46 43 L12 78 L30 112 L56 92 Z" fill={product.pattern === 'halves' && s < 0 ? b : a} />
          <path d="M12 78 L30 112 L36 107.5 L18 72 Z" fill={b} />
          <path d="M46 43 L12 78 L30 112 L56 92 Z" fill="#000" opacity=".14" />
        </g>
      ))}
      <g clipPath={`url(#c${id})`}>
        <rect width="200" height="240" fill={product.pattern === 'gradient' ? `url(#g${id})` : a} />
        {product.pattern === 'stripes' && [56, 80, 104, 128].map((x) => <rect key={x} x={x} width="14" height="240" fill={b} />)}
        {product.pattern === 'pinstripes' && Array.from({ length: 11 }, (_, i) => <rect key={i} x={48 + i * 10} width="1.6" height="240" fill={b} />)}
        {product.pattern === 'hoops' && [70, 106, 142, 178].map((y) => <rect key={y} y={y} width="200" height="16" fill={b} />)}
        {product.pattern === 'sash' && <path d="M40 40 L72 30 L172 200 L150 230 Z" fill={b} />}
        {product.pattern === 'halves' && <rect x="100" width="100" height="240" fill={b} />}
        {product.pattern === 'chevron' && <path d="M40 78 L100 122 L160 78 L160 104 L100 148 L40 104 Z" fill={b} />}
        <rect width="200" height="240" fill={`url(#s${id})`} />
      </g>
      <path d={view === 'front' ? 'M70 34 Q100 52 130 34' : 'M70 34 Q100 40 130 34'} fill="none" stroke={b} strokeWidth="6" strokeLinecap="round" />
      {view === 'back' && (
        <g fill={ink} stroke={ink === '#ffffff' ? '#111111' : '#ffffff'} strokeWidth="1" paintOrder="stroke" textAnchor="middle" fontFamily="Anton, sans-serif">
          {playerName && <text x="100" y="80" fontSize="15" letterSpacing="1.5">{playerName.toUpperCase()}</text>}
          {playerNumber && <text x="100" y="150" fontSize="66">{playerNumber}</text>}
        </g>
      )}
    </svg>
  );
}
