'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { saved } from '@/lib/client/storage';
import { Room } from './Room';

/** Abre a sala em que este aparelho está; sem nenhuma, volta ao início. */
export function CurrentRoom() {
  const router = useRouter();
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    const current = saved.current();
    if (current) setCode(current);
    else router.replace('/');
  }, [router]);
  return code ? <Room code={code} /> : <main className="home"><p className="lead" role="status">Abrindo a sala...</p></main>;
}
