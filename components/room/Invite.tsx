import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { CODE_LENGTH } from '@/lib/game/rules';
import { Eye, EyeButton } from '../ui/EyeButton';

/** Convite da sala. Código e QR começam escondidos: alguém pode estar transmitindo a tela. */
export function Invite({ code }: { code: string }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = () => `${location.origin}/s/${code}`;

  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: 'Cara a Cara', url: url() });
      await navigator.clipboard.writeText(url());
      setCopied(true);
    } catch {}
  };
  return (
    <div className="invite">
      {shown ? (
        <div className="qr"><QRCodeSVG value={url()} title="Entrar na sala" /></div>
      ) : (
        <button className="qr qr-hidden" onClick={() => setShown(true)}><Eye />Mostrar QR Code</button>
      )}
      <div className="invite-text">
        <p className="invite-label">Código da sala</p>
        <p className="invite-code">
          <span className={shown ? '' : 'is-hidden'} aria-label={shown ? undefined : 'escondido'}>{shown ? code : '•'.repeat(CODE_LENGTH)}</span>
          <EyeButton shown={shown} onToggle={() => setShown(!shown)} />
        </p>
        <button className="quiet" onClick={share}>{copied ? 'Link copiado' : 'Enviar link'}</button>
      </div>
    </div>
  );
}
