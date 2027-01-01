/** Página só com um recado e o próximo passo: sala fechada, erro, endereço errado. */
export function Notice({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <main className="home">
      <h1 className="logo">Cara a Cara</h1>
      <div className="panel stack">
        <h2>{title}</h2>
        <p>{text}</p>
        {children}
      </div>
    </main>
  );
}
