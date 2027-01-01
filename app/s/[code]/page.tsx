import { Room } from '@/components/Room';

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <Room code={decodeURIComponent((await params).code).trim().toUpperCase().slice(0, 8)} />;
}
