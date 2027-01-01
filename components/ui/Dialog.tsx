import { useEffect, useRef } from 'react';

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const touched = useRef(false);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onPointerDownCapture={() => { touched.current = true; }}
      onClickCapture={(e) => {
        // Ao soltar o dedo que segurava a carta, o clique cai aqui: não vale. detail 0 é teclado.
        if (!touched.current && e.detail > 0) { e.preventDefault(); e.stopPropagation(); }
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="stack dialog-in">
        <div className="dialog-head"><h2>{title}</h2><button className="quiet" onClick={onClose}>Fechar</button></div>
        {children}
      </div>
    </dialog>
  );
}
