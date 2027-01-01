import '@fontsource/lilita-one';
import '@fontsource-variable/figtree';
import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Cara a Cara',
  description: 'Descubra quem você é. Para jogar junto, cada um no seu celular.',
};

export const viewport: Viewport = { themeColor: '#1B3FAE', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
