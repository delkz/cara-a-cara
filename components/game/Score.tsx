export const points = (n: number) => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;

export function Score({ value }: { value: number }) {
  return <b className="score" aria-label={points(value)}>{value}</b>;
}
