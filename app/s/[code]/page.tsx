import { Room } from '@/components/room/Room';
import { normalizeCode } from '@/lib/game/rules';

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <Room code={normalizeCode(decodeURIComponent((await params).code)).slice(0, 8)} />;
}
