export function Notes({ value, onChange }: { value: string; onChange: (notes: string) => void }) {
  return (
    <section className="notes">
      <label htmlFor="notes">Suas notas</label>
      <textarea id="notes" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Anote aqui o que já descobriu" />
      <small>Só aparecem neste celular.</small>
    </section>
  );
}
