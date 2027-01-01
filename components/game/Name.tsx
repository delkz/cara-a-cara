/** Nome numa carta estreita: a letra encolhe conforme a maior palavra, para caber sem cortar. */
export function Name({ className, children: name }: { className: string; children: string }) {
  const longest = Math.max(...name.split(/[\s-]/).map((word) => word.length));
  return <span className={`fit ${className}`} style={{ '--longest': longest } as React.CSSProperties}>{name}</span>;
}
