import { useEffect, useState } from 'react';

/** Pede um segundo toque antes de fazer algo que pode ter sido sem querer. */
export function ConfirmButton({ label, confirm, onConfirm, disabled, className = '' }: {
  label: string; confirm: string; onConfirm: () => void; disabled: boolean; className?: string;
}) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const timer = setTimeout(() => setAsking(false), 5000);
    return () => clearTimeout(timer);
  }, [asking]);
  return (
    <button
      className={`quiet ${asking ? 'is-asking' : ''} ${className}`}
      disabled={disabled}
      onClick={() => { setAsking(!asking); if (asking) onConfirm(); }}
    >
      {asking ? confirm : label}
    </button>
  );
}
