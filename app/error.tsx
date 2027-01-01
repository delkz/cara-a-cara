'use client';

import { useEffect } from 'react';
import { Notice } from '@/components/ui/Notice';

/** O site quebrou no celular. A sala continua no servidor: recarregar volta para o mesmo lugar. */
export default function ErrorPage({ error }: { error: Error }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Notice title="Algo deu errado na tela" text="Sua sala e seus pontos continuam guardados.">
      <button className="btn btn-red" onClick={() => location.reload()}>Recarregar</button>
    </Notice>
  );
}
