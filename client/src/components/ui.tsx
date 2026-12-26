import { useEffect, useRef, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

export const Reveal = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 32 }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5, ease: 'easeOut' }}>
    {children}
  </motion.div>
);

export const Heading = ({ eyebrow, title, to }: { eyebrow: string; title: string; to?: string }) => (
  <div className="mb-8 flex items-end justify-between gap-4">
    <div>
      <p className="eyebrow mb-2">{eyebrow}</p>
      <h2 className="display text-4xl sm:text-5xl lg:text-6xl">{title}</h2>
    </div>
    {to && <Link to={to} className="shrink-0 border-b border-lime pb-1 text-sm font-bold hover:text-lime">View all</Link>}
  </div>
);

export const Spinner = () => (
  <div className="grid min-h-[40vh] place-items-center" role="status" aria-label="Loading">
    <motion.div className="size-12 rounded-xl border-4 border-lime" animate={{ rotate: 360, borderRadius: ['20%', '50%', '20%'] }} transition={{ repeat: Infinity, duration: 1.2 }} />
  </div>
);

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="card mx-auto my-10 max-w-lg p-10 text-center">
    <h2 className="display mb-3 text-3xl">{title}</h2>
    <div className="space-y-4 text-muted">{children}</div>
  </div>
);

export const ErrorState = ({ message, retry }: { message: string; retry?: () => void }) => (
  <Empty title="That did not load">
    <p>{message}</p>
    {retry && <button className="btn-primary" onClick={retry}>Try again</button>}
  </Empty>
);

/** Accessible dialog built on the native element, which handles focus trapping and Escape. */
export function Modal({ onClose, children, label, side = false }: { onClose: () => void; children: ReactNode; label: string; side?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);
  return (
    <dialog ref={ref} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`bg-transparent p-0 text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm ${side ? 'mr-0 ml-auto h-dvh max-h-none w-full max-w-md' : 'm-auto max-h-[90dvh] w-[min(56rem,94vw)]'}`}>
      <motion.div initial={side ? { x: '100%' } : { scale: 0.94, opacity: 0 }} animate={side ? { x: 0 } : { scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className={`relative border border-white/10 bg-panel ${side ? 'flex h-dvh flex-col' : 'max-h-[90dvh] overflow-y-auto rounded-3xl'}`}>
        <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 z-10 rounded-full bg-white/10 p-2 hover:bg-lime hover:text-ink"><X size={18} /></button>
        {children}
      </motion.div>
    </dialog>
  );
}

export const Field = ({ label, className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <label className={`block text-sm font-semibold ${className}`}>
    <span className="mb-1.5 block text-muted">{label}</span>
    <input className="field" {...props} />
  </label>
);
