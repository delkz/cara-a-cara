import Link from 'next/link';
import { Notice } from '@/components/ui/Notice';

export default function NotFound() {
  return (
    <Notice title="Essa página não existe" text="O endereço pode ter vindo incompleto. Para entrar numa sala, use o código de 4 letras.">
      <Link className="btn btn-red" href="/">Ir para o início</Link>
    </Notice>
  );
}
